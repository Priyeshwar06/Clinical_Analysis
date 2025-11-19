import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import { storage } from "./storage";
import { extractPDFText, extractTablesFromPDF, stitchTables, normalizeTable } from "./pdf-processor";
import { analyzePeriods, analyzeVisitMapping, calculateStatistics, convertToObjectArray } from "./analysis";
import { z } from "zod";

const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'));
    }
  }
});

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Get all extractions
  app.get("/api/extractions", async (req, res) => {
    try {
      const extractions = await storage.getAllExtractions();
      res.json(extractions);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch extractions" });
    }
  });

  // Get single extraction
  app.get("/api/extractions/:id", async (req, res) => {
    try {
      const extraction = await storage.getExtraction(req.params.id);
      if (!extraction) {
        return res.status(404).json({ error: "Extraction not found" });
      }
      res.json(extraction);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch extraction" });
    }
  });

  // Upload and process PDF
  app.post("/api/extractions/upload", upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const { originalname, size, buffer } = req.file;

      // Create extraction record
      const extraction = await storage.createExtraction({
        filename: originalname,
        fileSize: size,
        status: "processing",
        completedAt: null,
        rowsExtracted: null,
        extractedData: null,
        periodAnalysis: null,
        visitMapping: null,
        statistics: null,
        errorMessage: null,
      });

      // Return immediately with extraction ID
      res.json({ 
        id: extraction.id,
        status: "processing",
        message: "PDF upload successful, processing started" 
      });

      // Process asynchronously
      processExtraction(extraction.id, buffer).catch(console.error);

    } catch (error) {
      console.error("Upload error:", error);
      res.status(500).json({ error: "Failed to upload PDF" });
    }
  });

  // Delete extraction
  app.delete("/api/extractions/:id", async (req, res) => {
    try {
      const success = await storage.deleteExtraction(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Extraction not found" });
      }
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete extraction" });
    }
  });

  // Export extraction data as CSV
  app.get("/api/extractions/:id/export/csv", async (req, res) => {
    try {
      const extraction = await storage.getExtraction(req.params.id);
      if (!extraction || !extraction.extractedData) {
        return res.status(404).json({ error: "Extraction data not found" });
      }

      const data = extraction.extractedData as any;
      const csv = convertToCSV(data.headers, data.rows);
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="${extraction.filename.replace('.pdf', '')}.csv"`);
      res.send(csv);
    } catch (error) {
      res.status(500).json({ error: "Failed to export CSV" });
    }
  });

  // Export extraction data as JSON
  app.get("/api/extractions/:id/export/json", async (req, res) => {
    try {
      const extraction = await storage.getExtraction(req.params.id);
      if (!extraction || !extraction.extractedData) {
        return res.status(404).json({ error: "Extraction data not found" });
      }

      const exportData = {
        filename: extraction.filename,
        uploadedAt: extraction.uploadedAt,
        rowsExtracted: extraction.rowsExtracted,
        extractedData: extraction.extractedData,
        periodAnalysis: extraction.periodAnalysis,
        visitMapping: extraction.visitMapping,
        statistics: extraction.statistics,
      };

      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="${extraction.filename.replace('.pdf', '')}.json"`);
      res.send(JSON.stringify(exportData, null, 2));
    } catch (error) {
      res.status(500).json({ error: "Failed to export JSON" });
    }
  });

  // Generate AI report using RAG
  app.post("/api/extractions/:id/generate-report", async (req, res) => {
    try {
      const extraction = await storage.getExtraction(req.params.id);
      if (!extraction || !extraction.extractedData) {
        return res.status(404).json({ error: "Extraction data not found" });
      }

      const apiKey = process.env.GROQ_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: "GROQ_API_KEY not configured. Please add your API key." });
      }

      const report = await generateRAGReport(extraction, apiKey);
      res.json({ report });
    } catch (error) {
      console.error("Error generating report:", error);
      const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
      res.status(500).json({ 
        error: "Failed to generate report", 
        details: errorMessage 
      });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

async function processExtraction(extractionId: string, buffer: Buffer) {
  try {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      throw new Error("GROQ_API_KEY not configured");
    }

    console.log(`Starting extraction process for ${extractionId}...`);

    // Step 1: Extract tables from PDF using OCR
    const tableHint = "Extract the Visit Schedule / Document Attribute Matrix table if present";
    const tables = await extractTablesFromPDF(buffer, apiKey, 10, tableHint);

    if (tables.length === 0) {
      console.log(`No tables found in PDF for extraction ${extractionId}`);
      await storage.updateExtraction(extractionId, {
        status: "failed",
        errorMessage: "No table data found in PDF",
        completedAt: new Date(),
      });
      return;
    }

    // Step 2: Stitch multi-page tables
    const stitched = stitchTables(tables);

    // Step 3: Normalize the table
    const normalized = normalizeTable(stitched);

    if (normalized.headers.length === 0 || normalized.rows.length === 0) {
      await storage.updateExtraction(extractionId, {
        status: "failed",
        errorMessage: "Extracted table is empty",
        completedAt: new Date(),
      });
      return;
    }

    // Step 4: Perform analysis
    const periodAnalysis = analyzePeriods(normalized.headers, normalized.rows, 0, 1);
    const visitMapping = analyzeVisitMapping(normalized.headers, normalized.rows, 1, 2);
    const statistics = calculateStatistics(normalized.headers, normalized.rows, periodAnalysis, visitMapping);

    console.log(`Extraction ${extractionId} complete: ${normalized.rows.length} rows, ${normalized.headers.length} columns`);

    // Step 5: Update extraction with results
    await storage.updateExtraction(extractionId, {
      status: "success",
      completedAt: new Date(),
      rowsExtracted: normalized.rows.length,
      extractedData: normalized as any,
      periodAnalysis: periodAnalysis as any,
      visitMapping: visitMapping as any,
      statistics: statistics as any,
    });

  } catch (error) {
    console.error(`Error processing extraction ${extractionId}:`, error);
    await storage.updateExtraction(extractionId, {
      status: "failed",
      errorMessage: error instanceof Error ? error.message : "Unknown error occurred",
      completedAt: new Date(),
    });
  }
}

function convertToCSV(headers: string[], rows: string[][]): string {
  const escapeCsvValue = (value: string) => {
    if (value.includes(',') || value.includes('"') || value.includes('\n')) {
      return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
  };

  const headerRow = headers.map(escapeCsvValue).join(',');
  const dataRows = rows.map(row => 
    row.map(escapeCsvValue).join(',')
  );

  return [headerRow, ...dataRows].join('\n');
}

async function generateRAGReport(extraction: any, apiKey: string): Promise<string> {
  try {
    const data = extraction.extractedData as any;
    const stats = extraction.statistics as any;
    
    // Prepare context for the AI
    const context = {
      filename: extraction.filename,
      totalRows: data.rows.length,
      headers: data.headers,
      sampleRows: data.rows.slice(0, 5),
      statistics: stats,
      periodAnalysis: extraction.periodAnalysis,
      visitMapping: extraction.visitMapping,
    };

    const systemPrompt = `You are an expert clinical trial data analyst. Generate a comprehensive report based on the extracted clinical trial visit schedule data.

Your report should include:
1. Executive Summary
2. Visit Schedule Overview
3. Collection Frequency Analysis
4. Window Periods and Timing
5. Key Findings and Insights
6. Recommendations

Use clear, professional language suitable for clinical research professionals.`;

    const userPrompt = `Generate a detailed analysis report for this clinical trial visit schedule data:

Document: ${context.filename}
Total Rows: ${context.totalRows}
Headers: ${context.headers.join(', ')}

Statistics:
- Total Visits: ${stats.totalVisits || 0}
- Total Assessments: ${stats.totalAssessments || 0}
- Total Periods: ${stats.totalPeriods || 0}

Visit Collection Counts:
${JSON.stringify(stats.visitCollectionCounts || {}, null, 2)}

Collection Item Frequency:
${JSON.stringify(stats.collectionItemFrequency || {}, null, 2)}

Notation Counts:
${JSON.stringify(stats.notationCounts || {}, null, 2)}

Please analyze this data and provide insights about the trial structure, visit frequency, assessment distribution, and any patterns or recommendations.`;

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          {
            role: 'system',
            content: systemPrompt,
          },
          {
            role: 'user',
            content: userPrompt,
          },
        ],
        temperature: 0.3,
        max_tokens: 2000,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Groq API error: ${errorText}`);
    }

    const result = await response.json();
    const report = result.choices?.[0]?.message?.content || "Failed to generate report";
    
    return report;
  } catch (error) {
    console.error('Error generating RAG report:', error);
    throw error;
  }
}
