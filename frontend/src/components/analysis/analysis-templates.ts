export interface AnalysisTemplate {
  id: string;
  title: string;
  description: string;
  instruction: string;
}

export const analysisTemplates: AnalysisTemplate[] = [
  {
    id: "general",
    title: "General Comparison",
    description: "Compare documents and identify important differences.",
    instruction:
      "Analyse all selected documents independently and collectively. Summarize their key information, identify similarities, inconsistencies, missing information and important findings. Provide exact source evidence for every factual finding.",
  },
  {
    id: "financial",
    title: "Financial Analysis",
    description: "Compare revenue, expenses and financial figures.",
    instruction:
      "Compare all financial information across the selected documents. Identify revenue, expenses, liabilities, assets, financial years, totals and conflicting figures. Highlight missing financial information and cite the exact source document for every finding.",
  },
  {
    id: "identity",
    title: "Identity Verification",
    description: "Compare names, addresses and registration details.",
    instruction:
      "Compare names, company names, addresses, registration numbers, licence numbers and identification details across all selected documents. Identify exact matches, differences, missing information and possible inconsistencies. Support each finding with exact document evidence.",
  },
  {
    id: "dates",
    title: "Dates and Obligations",
    description: "Extract deadlines, dates and contractual obligations.",
    instruction:
      "Extract important dates, deadlines, payment obligations, renewal dates, contract periods and responsibilities from all selected documents. Compare conflicting dates and identify missing obligations. Cite the source document for every finding.",
  },
  {
    id: "missing",
    title: "Missing Information",
    description: "Identify missing or incomplete information.",
    instruction:
      "Review all selected documents and identify missing, incomplete or inconsistent information. Compare the documents against each other and list important information that appears in one document but is missing from another. Clearly distinguish confirmed missing information from information that could not be determined.",
  },
];
