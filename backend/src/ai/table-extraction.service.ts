import type { Finding } from "../types/analysis.types.js";
import type { ContextDocument } from "../services/context-batching.service.js";
import {
  resolveCanonicalField,
  type CanonicalField,
} from "./structured-facts.service.js";

interface ParsedRow {
  cells: string[];
  quote: string;
  startOffset: number;
  endOffset: number;
}

interface TableHeader {
  index: number;
  columns: string[];
  delimiter: string;
}

const FIELD_LABELS: Partial<Record<CanonicalField, string>> = {
  company_name: "Company Name",
  applicant_name: "Applicant Name",
  business_address: "Business Address",
  registered_address: "Registered Address",
  annual_revenue: "Annual Revenue",
  net_profit: "Net Profit",
  loan_amount: "Loan Amount",
  registration_number: "Registration Number",
  licence_number: "Licence Number",
  phone_number: "Phone Number",
  email: "Email Address",
  issue_date: "Issue Date",
  expiry_date: "Expiry Date",
};

const FINANCIAL_HEADERS = [
  "date",
  "transaction date",
  "description",
  "particulars",
  "narration",
  "debit",
  "credit",
  "withdrawal",
  "deposit",
  "balance",
  "amount",
  "revenue",
  "turnover",
  "expenses",
  "net profit",
  "gross profit",
  "income",
  "account",
  "invoice",
  "quantity",
  "rate",
  "total",
];

const FINANCIAL_ROW_LABELS = [
  "revenue",
  "annual revenue",
  "total revenue",
  "turnover",
  "annual turnover",
  "gross receipts",
  "sales",
  "net profit",
  "gross profit",
  "profit after tax",
  "total expenses",
  "operating expenses",
  "expenses",
  "loan amount",
  "sanctioned amount",
  "opening balance",
  "closing balance",
  "cash balance",
  "total assets",
  "total liabilities",
];

function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function isNumericValue(value: string): boolean {
  const cleaned = value
    .replace(/[₹$€£,\s]/g, "")
    .replace(/^(rs\.?|inr)/i, "")
    .replace(/%$/, "")
    .trim();

  return /^-?\d+(?:\.\d+)?$/.test(cleaned);
}

function splitDelimitedLine(line: string, delimiter: string): string[] {
  const cells: string[] = [];
  let current = "";
  let insideQuotes = false;

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];

    if (char === '"') {
      if (insideQuotes && line[index + 1] === '"') {
        current += '"';
        index += 1;
      } else {
        insideQuotes = !insideQuotes;
      }

      continue;
    }

    if (char === delimiter && !insideQuotes) {
      cells.push(current.trim());
      current = "";
      continue;
    }

    current += char;
  }

  cells.push(current.trim());

  return cells;
}

function detectDelimiter(line: string): string | null {
  const candidates = [",", "\t", "|", ";"];

  let bestDelimiter: string | null = null;
  let bestCount = 1;

  for (const delimiter of candidates) {
    const cells = splitDelimitedLine(line, delimiter);

    if (cells.length > bestCount) {
      bestCount = cells.length;
      bestDelimiter = delimiter;
    }
  }

  return bestDelimiter;
}

function parseRows(chunkText: string, chunkStartOffset: number): ParsedRow[] {
  const rows: ParsedRow[] = [];
  const lines = chunkText.split(/\r?\n/);

  let relativeOffset = 0;

  for (const line of lines) {
    const trimmed = line.trim();

    if (trimmed) {
      const delimiter = detectDelimiter(trimmed);

      if (delimiter) {
        const cells = splitDelimitedLine(trimmed, delimiter);

        if (cells.length >= 2) {
          const leadingWhitespace = line.indexOf(trimmed);
          const startOffset =
            chunkStartOffset + relativeOffset + leadingWhitespace;

          rows.push({
            cells,
            quote: trimmed,
            startOffset,
            endOffset: startOffset + trimmed.length,
          });
        }
      }
    }

    relativeOffset += line.length + 1;
  }

  return rows;
}

function isFinancialHeader(cells: string[]): boolean {
  const normalizedCells = cells.map(normalize);

  const matches = normalizedCells.filter((cell) =>
    FINANCIAL_HEADERS.some((header) => cell === normalize(header)),
  );

  return matches.length >= 2;
}

function findHeaders(rows: ParsedRow[]): TableHeader[] {
  const headers: TableHeader[] = [];

  rows.forEach((row, index) => {
    if (!isFinancialHeader(row.cells)) return;

    const delimiter = detectDelimiter(row.quote);

    if (!delimiter) return;

    headers.push({
      index,
      columns: row.cells.map(normalize),
      delimiter,
    });
  });

  return headers;
}

function findColumnIndex(columns: string[], aliases: string[]): number {
  return columns.findIndex((column) =>
    aliases.some((alias) => column === normalize(alias)),
  );
}

function createSource(
  document: ContextDocument,
  row: ParsedRow,
): Finding["sources"][number] {
  return {
    documentId: document.documentId,
    filename: document.filename,
    quote: row.quote,
    startOffset: row.startOffset,
    endOffset: row.endOffset,
  };
}

function createFinding(
  document: ContextDocument,
  row: ParsedRow,
  title: string,
  detail: string,
): Finding {
  return {
    category: "fact",
    title,
    detail,
    severity: "low",
    evidenceType: "extracted_fact",
    sources: [createSource(document, row)],
  };
}

function extractLabelledFinancialRows(
  document: ContextDocument,
  rows: ParsedRow[],
): Finding[] {
  const findings: Finding[] = [];

  for (const row of rows) {
    if (row.cells.length < 2) continue;

    const label = row.cells[0].trim();
    const value = row.cells.slice(1).filter(Boolean).join(" | ");

    if (!label || !value || !isNumericValue(value)) continue;

    const field = resolveCanonicalField(label);

    if (field === "other") continue;

    const title = FIELD_LABELS[field] ?? label;

    findings.push(createFinding(document, row, title, `${title}: ${value}`));
  }

  return findings;
}

function extractFinancialTableRows(
  document: ContextDocument,
  rows: ParsedRow[],
  headers: TableHeader[],
): Finding[] {
  const findings: Finding[] = [];

  for (const header of headers) {
    const dateIndex = findColumnIndex(header.columns, [
      "date",
      "transaction date",
    ]);

    const descriptionIndex = findColumnIndex(header.columns, [
      "description",
      "particulars",
      "narration",
      "details",
    ]);

    const debitIndex = findColumnIndex(header.columns, ["debit", "withdrawal"]);

    const creditIndex = findColumnIndex(header.columns, ["credit", "deposit"]);

    const amountIndex = findColumnIndex(header.columns, ["amount", "total"]);

    const balanceIndex = findColumnIndex(header.columns, [
      "balance",
      "closing balance",
    ]);

    const hasTransactionColumns =
      dateIndex >= 0 &&
      descriptionIndex >= 0 &&
      (debitIndex >= 0 || creditIndex >= 0 || amountIndex >= 0);

    for (
      let rowIndex = header.index + 1;
      rowIndex < rows.length;
      rowIndex += 1
    ) {
      const row = rows[rowIndex];

      if (isFinancialHeader(row.cells)) break;

      if (row.cells.length < header.columns.length) continue;

      const values = row.cells;

      const date = dateIndex >= 0 ? values[dateIndex] : "";
      const description = descriptionIndex >= 0 ? values[descriptionIndex] : "";

      const debit = debitIndex >= 0 ? values[debitIndex] : "";
      const credit = creditIndex >= 0 ? values[creditIndex] : "";
      const amount = amountIndex >= 0 ? values[amountIndex] : "";
      const balance = balanceIndex >= 0 ? values[balanceIndex] : "";

      const numericValues = [debit, credit, amount, balance].filter(
        (value) => value && isNumericValue(value),
      );

      if (
        hasTransactionColumns &&
        date &&
        description &&
        numericValues.length > 0
      ) {
        const detail = [
          `Date: ${date}`,
          `Description: ${description}`,
          debit ? `Debit: ${debit}` : "",
          credit ? `Credit: ${credit}` : "",
          amount ? `Amount: ${amount}` : "",
          balance ? `Balance: ${balance}` : "",
        ]
          .filter(Boolean)
          .join(" | ");

        findings.push(createFinding(document, row, "Bank Transaction", detail));
      }
    }
  }

  return findings;
}

/**
 * Extracts facts from delimited financial tables and CSV-like text.
 * Every finding retains an exact source row and its original offsets.
 */
export function extractTableFacts(documents: ContextDocument[]): Finding[] {
  const findings: Finding[] = [];
  const seen = new Set<string>();

  for (const document of documents) {
    for (const chunk of document.chunks) {
      const rows = parseRows(chunk.text, chunk.startOffset);

      if (rows.length === 0) continue;

      const headers = findHeaders(rows);

      const extracted = [
        ...extractLabelledFinancialRows(document, rows),
        ...extractFinancialTableRows(document, rows, headers),
      ];

      for (const finding of extracted) {
        const source = finding.sources[0];

        const key = [
          source.documentId,
          source.startOffset ?? "",
          finding.title,
          source.quote,
        ].join("::");

        if (seen.has(key)) continue;

        seen.add(key);
        findings.push(finding);
      }
    }
  }

  return findings;
}
