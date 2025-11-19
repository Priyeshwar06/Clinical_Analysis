import * as pdfParse from 'pdf-parse';
import { pdfToPng } from 'pdf-to-png-converter';
import { Buffer } from 'buffer';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

interface PDFPage {
  pageNumber: number;
  text: string;
  image?: Buffer;
}

export async function extractPDFText(buffer: Buffer): Promise<{ text: string; numPages: number }> {
  try {
    const pdfParseFunction = pdfParse as any;
    const data = await pdfParseFunction(buffer);
    return {
      text: data.text,
      numPages: data.numpages,
    };
  } catch (error) {
    throw new Error(`Failed to extract PDF text: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

export async function convertPDFToImages(buffer: Buffer, maxPages: number = 10): Promise<Buffer[]> {
  let tempFilePath: string | null = null;
  
  try {
    const tempDir = os.tmpdir();
    tempFilePath = path.join(tempDir, `temp-pdf-${Date.now()}.pdf`);
    
    await fs.promises.writeFile(tempFilePath, buffer);
    
    const pngPages = await pdfToPng(tempFilePath, {
      disableFontFace: false,
      useSystemFonts: false,
      viewportScale: 2.0,
      pagesToProcess: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].slice(0, maxPages),
    });

    return pngPages.map(page => page.content).filter((content): content is Buffer => content !== undefined);
  } catch (error) {
    console.error('Error converting PDF to images:', error);
    throw new Error(`Failed to convert PDF to images: ${error instanceof Error ? error.message : 'Unknown error'}`);
  } finally {
    if (tempFilePath && fs.existsSync(tempFilePath)) {
      try {
        await fs.promises.unlink(tempFilePath);
      } catch (cleanupError) {
        console.error('Error cleaning up temp file:', cleanupError);
      }
    }
  }
}

export interface TableExtractionResult {
  headers: string[];
  rows: string[][];
  metadata?: {
    pageNumber?: number;
    confidence?: number;
  };
}

export async function callGroqOCR(
  imageBuffer: Buffer,
  apiKey: string,
  pageNumber: number,
  tableHint?: string
): Promise<TableExtractionResult | null> {
  try {
    const base64Image = imageBuffer.toString('base64');
    
    const systemPrompt = `You are an expert OCR system specialized in extracting clinical trial Visit Schedule tables.

RULES:
- Extract ONLY the main Visit Schedule / Schedule of Assessments table
- Must contain visit keywords like: V1, V2, Visit 1, Day 0, Screening, Randomisation
- IGNORE unrelated tables (demographics, summaries, keys)
- Do NOT hallucinate. Missing cells = ""
- Output ONLY strict JSON:
    {
      "table_present": true/false,
      "headers": [...],
      "rows": [...],
      "note": ""
    }`;

    const userPrompt = `Extract the Visit Schedule / Assessment Matrix table from this PDF page ${pageNumber}.
${tableHint ? `\n${tableHint}\n` : ''}
Return strict JSON only.`;

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.2-90b-vision-preview',
        messages: [
          {
            role: 'system',
            content: systemPrompt,
          },
          {
            role: 'user',
            content: [
              { type: 'text', text: userPrompt },
              {
                type: 'image_url',
                image_url: {
                  url: `data:image/png;base64,${base64Image}`,
                },
              },
            ],
          },
        ],
        temperature: 0.0,
        max_tokens: 2000,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Groq API error (page ${pageNumber}):`, errorText);
      return null;
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content?.trim();
    
    if (!content) {
      console.log(`No content returned for page ${pageNumber}`);
      return null;
    }

    // Strip markdown code fences if present
    let jsonText = content;
    if (jsonText.startsWith('```')) {
      jsonText = jsonText.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim();
    }

    const parsed = JSON.parse(jsonText);
    
    if (!parsed.table_present) {
      console.log(`No table detected on page ${pageNumber}`);
      return null;
    }

    return {
      headers: parsed.headers || [],
      rows: parsed.rows || [],
      metadata: {
        pageNumber,
        confidence: 0.9,
      },
    };
  } catch (error) {
    console.error(`Error calling Groq OCR for page ${pageNumber}:`, error);
    return null;
  }
}

export async function extractTablesFromPDF(
  buffer: Buffer,
  apiKey: string,
  maxPages: number = 10,
  tableHint?: string
): Promise<TableExtractionResult[]> {
  console.log('Converting PDF to images...');
  const images = await convertPDFToImages(buffer, maxPages);
  console.log(`Converted PDF to ${images.length} images`);

  const tables: TableExtractionResult[] = [];

  for (let i = 0; i < images.length; i++) {
    console.log(`Processing page ${i + 1}/${images.length}...`);
    const result = await callGroqOCR(images[i], apiKey, i + 1, tableHint);
    
    if (result && result.headers.length > 0) {
      tables.push(result);
      console.log(`Extracted table from page ${i + 1}: ${result.headers.length} columns, ${result.rows.length} rows`);
    }
  }

  return tables;
}

export function stitchTables(tables: TableExtractionResult[]): { headers: string[]; rows: string[][] } {
  if (tables.length === 0) {
    return { headers: [], rows: [] };
  }

  // Use first table's headers
  const headers = tables[0].headers;
  const allRows: string[][] = [];

  for (const table of tables) {
    // Normalize row lengths to match headers
    for (const row of table.rows) {
      const normalizedRow = [...row];
      while (normalizedRow.length < headers.length) {
        normalizedRow.push('');
      }
      if (normalizedRow.length > headers.length) {
        normalizedRow.length = headers.length;
      }
      allRows.push(normalizedRow);
    }
  }

  console.log(`Stitched ${tables.length} tables into ${allRows.length} rows with ${headers.length} columns`);
  return { headers, rows: allRows };
}

export function normalizeTable(data: { headers: string[]; rows: string[][] }): { headers: string[]; rows: string[][] } {
  // Clean headers
  const cleanHeaders = data.headers.map(h => 
    String(h).trim().replace(/\s+/g, ' ')
  );

  // Clean rows
  const cleanRows = data.rows.map(row =>
    row.map(cell => String(cell).trim())
  );

  return { headers: cleanHeaders, rows: cleanRows };
}
