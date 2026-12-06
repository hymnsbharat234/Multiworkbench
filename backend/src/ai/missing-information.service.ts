import type { Finding } from "../types/analysis.types.js";
import type { ContextDocument } from "../services/context-batching.service.js";

interface RequiredField {
  field: string;
  label: string;
  aliases: string[];
  severity: "low" | "medium" | "high";
}

interface DocumentProfile {
  name: string;
  patterns: RegExp[];
  requiredFields: RequiredField[];
}

const APPLICATION_FIELDS: RequiredField[] = [
  {
    field: "applicant_name",
    label: "Applicant name",
    aliases: [
      "applicant name",
      "applicant",
      "borrower name",
      "proprietor name",
    ],
    severity: "high",
  },
  {
    field: "business_address",
    label: "Business address",
    aliases: ["business address", "office address", "business location"],
    severity: "medium",
  },
  {
    field: "phone_number",
    label: "Contact number",
    aliases: ["phone number", "mobile number", "contact number", "telephone"],
    severity: "medium",
  },
  {
    field: "email",
    label: "Email address",
    aliases: ["email address", "email", "e-mail"],
    severity: "low",
  },
];

const FINANCIAL_FIELDS: RequiredField[] = [
  {
    field: "annual_revenue",
    label: "Revenue or turnover",
    aliases: ["revenue", "turnover", "gross receipts", "sales"],
    severity: "high",
  },
  {
    field: "net_profit",
    label: "Net profit",
    aliases: ["net profit", "profit after tax", "net income", "pat"],
    severity: "medium",
  },
  {
    field: "reporting_period",
    label: "Financial reporting period",
    aliases: [
      "financial year",
      "reporting period",
      "year ended",
      "period ended",
    ],
    severity: "medium",
  },
];

const LICENCE_FIELDS: RequiredField[] = [
  {
    field: "licence_number",
    label: "Licence or registration number",
    aliases: [
      "licence number",
      "license number",
      "licence no",
      "license no",
      "registration number",
    ],
    severity: "high",
  },
  {
    field: "issue_date",
    label: "Issue date",
    aliases: ["issue date", "date of issue", "issued on"],
    severity: "medium",
  },
  {
    field: "expiry_date",
    label: "Expiry or validity date",
    aliases: ["expiry date", "expiration date", "valid until", "valid up to"],
    severity: "high",
  },
];

const BUSINESS_FIELDS: RequiredField[] = [
  {
    field: "company_name",
    label: "Company or business name",
    aliases: ["company name", "business name", "firm name", "entity name"],
    severity: "high",
  },
  {
    field: "registered_address",
    label: "Registered address",
    aliases: [
      "registered address",
      "registered office",
      "registered office address",
    ],
    severity: "medium",
  },
];

const PROFILES: DocumentProfile[] = [
  {
    name: "application",
    patterns: [/application/i, /applicant/i, /loan[-_ ]?form/i, /kyc/i],
    requiredFields: APPLICATION_FIELDS,
  },
  {
    name: "financial",
    patterns: [
      /financial/i,
      /balance[-_ ]?sheet/i,
      /profit[-_ ]?loss/i,
      /income[-_ ]?statement/i,
      /bank[-_ ]?statement/i,
      /\bitr\b/i,
    ],
    requiredFields: FINANCIAL_FIELDS,
  },
  {
    name: "licence",
    patterns: [/licen[cs]e/i, /permit/i, /certificate/i, /registration/i],
    requiredFields: LICENCE_FIELDS,
  },
  {
    name: "business",
    patterns: [/company/i, /business/i, /incorporation/i, /udyam/i],
    requiredFields: BUSINESS_FIELDS,
  },
];

function getDocumentText(document: ContextDocument): string {
  return document.chunks
    .map((chunk) => chunk.text)
    .join("\n")
    .toLowerCase();
}

function detectProfile(
  filename: string,
  text: string,
): DocumentProfile | undefined {
  // Prefer filename hints because document content may contain references
  // to other document types.
  const filenameProfile = PROFILES.find((profile) =>
    profile.patterns.some((pattern) => pattern.test(filename)),
  );

  if (filenameProfile) return filenameProfile;

  // Use conservative content hints only when the filename is inconclusive.
  if (
    /\b(balance sheet|profit and loss|income statement|financial year)\b/i.test(
      text,
    )
  ) {
    return PROFILES.find((profile) => profile.name === "financial");
  }

  if (
    /\b(licence number|license number|valid until|date of issue)\b/i.test(text)
  ) {
    return PROFILES.find((profile) => profile.name === "licence");
  }

  if (/\b(application form|applicant name|loan application)\b/i.test(text)) {
    return PROFILES.find((profile) => profile.name === "application");
  }

  return undefined;
}

function containsAnyAlias(text: string, aliases: string[]): boolean {
  return aliases.some((alias) => {
    const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const pattern = new RegExp(`\\b${escaped}\\b`, "i");
    return pattern.test(text);
  });
}

/**
 * Generates cautious missing-information findings.
 *
 * These findings indicate that a field label was not found in the
 * supplied document text. They do not prove that the information
 * is absent from the original physical document.
 */
export function detectMissingInformation(
  documents: ContextDocument[],
): Finding[] {
  const findings: Finding[] = [];

  for (const document of documents) {
    const text = getDocumentText(document);
    const profile = detectProfile(document.filename, text);

    if (!profile) continue;

    for (const requiredField of profile.requiredFields) {
      if (containsAnyAlias(text, requiredField.aliases)) continue;

      findings.push({
        category: "missing_information",
        title: `Missing ${requiredField.label}`,
        detail:
          `The ${requiredField.label.toLowerCase()} field was not identified ` +
          `in the extracted text of "${document.filename}". ` +
          `This may indicate missing information or an extraction limitation. ` +
          `Please review the original document.`,
        severity: requiredField.severity,
        evidenceType: "ai_interpretation",
        sources: [],
      });
    }
  }

  return findings;
}
