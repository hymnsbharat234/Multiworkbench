import fs from "node:fs/promises";
import path from "node:path";
import pdf from "pdf-parse";
import { parse } from "csv-parse/sync";
import { createWorker } from "tesseract.js";

export interface ProcessingResult {
  text: string;
  pageCount?: number;
  metadata: {
    format: string;
    characterCount: number;
  };
}

const MAX_EXTRACTED_CHARACTERS = 2_000_000;

export async function processDocument(
  filePath: string,
  mimeType: string,
): Promise<ProcessingResult> {
  const extension = path.extname(filePath).toLowerCase();

  let text = "";
  let pageCount: number | undefined;

  if (extension === ".pdf" || mimeType === "application/pdf") {
    const buffer = await fs.readFile(filePath);

    const pdfData = await pdf(buffer);

    text = pdfData.text;
    pageCount = pdfData.numpages;
  } else if (extension === ".txt") {
    text = await fs.readFile(filePath, "utf-8");
  } else if (extension === ".csv") {
    const csvContent = await fs.readFile(filePath, "utf-8");

    const records = parse(csvContent, {
      skip_empty_lines: true,
      relax_quotes: true,
    }) as string[][];

    text = records.map((row) => row.join(" | ")).join("\n");
  } else if ([".png", ".jpg", ".jpeg"].includes(extension)) {
    const worker = await createWorker("eng");

    try {
      const result = await worker.recognize(filePath);

      text = result.data.text;
    } finally {
      await worker.terminate();
    }
  } else {
    throw new Error(`Unsupported document format: ${extension}`);
  }

  text = text.trim();

  if (text.length > MAX_EXTRACTED_CHARACTERS) {
    throw new Error("Extracted document content exceeds the allowed limit.");
  }

  return {
    text,
    pageCount,
    metadata: {
      format: extension.replace(".", ""),
      characterCount: text.length,
    },
  };
}
