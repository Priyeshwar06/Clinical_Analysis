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
