import type { Finding } from "../types/analysis.types.js";

export type CanonicalField =
  | "company_name"
  | "applicant_name"
  | "business_address"
  | "registered_address"
  | "annual_revenue"
  | "net_profit"
  | "loan_amount"
  | "registration_number"
  | "licence_number"
  | "phone_number"
  | "email"
  | "issue_date"
  | "expiry_date"
  | "other";

export interface StructuredFact {
  field: CanonicalField;
  originalTitle: string;
  value: string;
  normalizedValue: string;
  documentId: string;
  filename: string;
  source: Finding["sources"][number];
}

const FIELD_ALIASES: Record<Exclude<CanonicalField, "other">, string[]> = {
  company_name: [
    "company name",
    "business name",
    "firm name",
    "entity name",
    "organization name",
  ],
  applicant_name: [
    "applicant name",
    "applicant",
    "borrower name",
    "customer name",
    "proprietor name",
    "owner name",
  ],
  business_address: [
    "business address",
    "office address",
    "business location",
    "operating address",
  ],
  registered_address: [
    "registered address",
    "registered office",
    "registered office address",
  ],
  annual_revenue: [
    "annual revenue",
    "total revenue",
    "annual turnover",
    "turnover",
    "gross receipts",
  ],
  net_profit: ["net profit", "profit after tax", "pat", "net income"],
  loan_amount: [
    "loan amount",
    "sanctioned amount",
    "sanction amount",
    "credit limit",
    "loan sanctioned",
  ],
  registration_number: [
    "registration number",
    "registration no",
    "company registration number",
    "cin",
  ],
  licence_number: [
    "licence number",
    "license number",
    "licence no",
    "license no",
  ],
  phone_number: [
    "phone number",
    "mobile number",
    "contact number",
    "telephone",
  ],
  email: ["email", "email address", "e-mail"],
  issue_date: ["issue date", "date of issue", "issued on", "date issued"],
  expiry_date: [
    "expiry date",
    "expiration date",
    "valid until",
    "valid up to",
    "validity date",
  ],
};

function normalizeLabel(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function resolveCanonicalField(title: string): CanonicalField {
  const normalizedTitle = normalizeLabel(title);

  for (const [field, aliases] of Object.entries(FIELD_ALIASES)) {
    if (
      aliases.some((alias) => {
        const normalizedAlias = normalizeLabel(alias);

        return (
          normalizedTitle === normalizedAlias ||
          normalizedTitle.startsWith(`${normalizedAlias} `) ||
          normalizedTitle.endsWith(` ${normalizedAlias}`)
        );
      })
    ) {
      return field as CanonicalField;
    }
  }

  return "other";
}

function extractCandidateValue(finding: Finding, sourceQuote: string): string {
  const detail = finding.detail.trim();

  // Prefer the AI/mock extractor's structured detail.
  if (detail) {
    const label = normalizeLabel(finding.title);
    const normalizedDetail = normalizeLabel(detail);

    if (
      normalizedDetail.startsWith(`${label} `) ||
      normalizedDetail.startsWith(`${label}:`)
    ) {
      const separatorIndex = detail.indexOf(":");

      if (separatorIndex >= 0) {
        return detail.slice(separatorIndex + 1).trim();
      }
    }

    return detail;
  }

  // Fallback: use the original evidence quote.
  const colonIndex = sourceQuote.indexOf(":");

  if (colonIndex >= 0) {
    return sourceQuote.slice(colonIndex + 1).trim();
  }

  return sourceQuote.trim();
}

function normalizeGeneralValue(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N}]/gu, "")
    .trim();
}

function normalizeFinancialValue(value: string): string {
  const normalized = value.toLowerCase().replace(/,/g, "").trim();

  const amountMatch = normalized.match(
    /(?:₹|rs\.?|inr)?\s*(-?\d+(?:\.\d+)?)\s*(crore|cr|lakh|lac|lakhs|lacs|million|mn|thousand|k)?/i,
  );

  if (!amountMatch) return normalizeGeneralValue(value);

  const amount = Number(amountMatch[1]);
  const unit = amountMatch[2]?.toLowerCase();

  if (!Number.isFinite(amount)) return normalizeGeneralValue(value);

  const multiplier =
    unit === "crore" || unit === "cr"
      ? 10_000_000
      : unit === "lakh" || unit === "lac" || unit === "lakhs" || unit === "lacs"
        ? 100_000
        : unit === "million" || unit === "mn"
          ? 1_000_000
          : unit === "thousand" || unit === "k"
            ? 1_000
            : 1;

  return String(Math.round(amount * multiplier * 100) / 100);
}

function normalizeDateValue(value: string): string {
  const candidate = value.trim();

  // Avoid interpreting ambiguous dates such as 04/05/2026.
  const isoMatch = candidate.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);

  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2].padStart(2, "0")}-${isoMatch[3].padStart(2, "0")}`;
  }

  const textualMatch = candidate.match(
    /^(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[,]?\s+(\d{4})$/i,
  );

  if (textualMatch) {
    const months: Record<string, string> = {
      jan: "01",
      feb: "02",
      mar: "03",
      apr: "04",
      may: "05",
      jun: "06",
      jul: "07",
      aug: "08",
      sep: "09",
      oct: "10",
      nov: "11",
      dec: "12",
    };

    return `${textualMatch[3]}-${months[textualMatch[2].toLowerCase()]}-${textualMatch[1].padStart(2, "0")}`;
  }

  return normalizeGeneralValue(candidate);
}

export function normalizeFactValue(
  field: CanonicalField,
  value: string,
): string {
  if (
    field === "annual_revenue" ||
    field === "net_profit" ||
    field === "loan_amount"
  ) {
    return normalizeFinancialValue(value);
  }

  if (field === "issue_date" || field === "expiry_date") {
    return normalizeDateValue(value);
  }

  return normalizeGeneralValue(value);
}

export function extractStructuredFacts(findings: Finding[]): StructuredFact[] {
  const facts: StructuredFact[] = [];

  for (const finding of findings) {
    if (finding.category !== "fact") continue;

    const field = resolveCanonicalField(finding.title);

    if (field === "other") continue;

    for (const source of finding.sources) {
      const value = extractCandidateValue(finding, source.quote);

      if (!value) continue;

      facts.push({
        field,
        originalTitle: finding.title,
        value,
        normalizedValue: normalizeFactValue(field, value),
        documentId: source.documentId,
        filename: source.filename,
        source,
      });
    }
  }

  return facts;
}
