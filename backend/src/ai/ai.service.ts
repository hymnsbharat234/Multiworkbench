import OpenAI from "openai";
import { z } from "zod";

import { env } from "../config/env.js";
import type { AnalysisResult } from "../types/analysis.types.js";

import { ANALYSIS_SYSTEM_PROMPT, buildAnalysisPrompt } from "./prompts.js";

import { runMockAnalysis, type AnalysisDocument } from "./mock-ai.service.js";

import { validateFindingEvidence } from "./evidence-validation.service.js";

// --------------------------------------------------
// Evidence Schema
// --------------------------------------------------

const evidenceSchema = z.object({
  documentId: z.string().regex(/^[0-9a-fA-F]{24}$/),
  filename: z.string().min(1),
  quote: z.string().min(1).max(1500),
  pageNumber: z.number().int().positive().optional(),
  startOffset: z.number().int().nonnegative().optional(),
  endOffset: z.number().int().nonnegative().optional(),
});

// --------------------------------------------------
// Finding Schema
// --------------------------------------------------

const findingSchema = z.object({
  category: z.enum([
    "comparison",
    "discrepancy",
    "missing_information",
    "fact",
    "summary",
  ]),
  title: z.string().min(1).max(250),
  detail: z.string().min(1).max(5000),
  severity: z.enum(["low", "medium", "high"]),
  evidenceType: z
    .enum(["extracted_fact", "ai_interpretation"])
    .default("ai_interpretation"),
  sources: z.array(evidenceSchema).max(30),
});

// --------------------------------------------------
// AI Response Schema
// --------------------------------------------------

const aiResponseSchema = z.object({
  summary: z.string().min(1).max(10000),
  findings: z.array(findingSchema).max(200),
});

type AIResponse = z.infer<typeof aiResponseSchema>;

// --------------------------------------------------
// OpenAI Client
// --------------------------------------------------

const openai =
  env.AI_PROVIDER === "openai"
    ? new OpenAI({
        apiKey: env.OPENAI_API_KEY,
      })
    : null;

// --------------------------------------------------
// Parse and Validate AI JSON
// --------------------------------------------------

function parseAIResponse(content: string): AIResponse {
  let parsed: unknown;

  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error("AI returned invalid JSON");
  }

  const result = aiResponseSchema.safeParse(parsed);

  if (!result.success) {
    throw new Error(`AI response validation failed: ${result.error.message}`);
  }

  return result.data;
}

// --------------------------------------------------
// OpenAI Analysis
// --------------------------------------------------

async function runOpenAIAnalysis(
  instruction: string,
  documents: AnalysisDocument[],
): Promise<AnalysisResult> {
  if (!openai) {
    throw new Error("OpenAI client is not configured");
  }

  const prompt = buildAnalysisPrompt(instruction, documents);

  const completion = await openai.chat.completions.create({
    model: env.OPENAI_MODEL,
    temperature: 0.1,
    response_format: {
      type: "json_object",
    },
    messages: [
      {
        role: "system",
        content: ANALYSIS_SYSTEM_PROMPT,
      },
      {
        role: "user",
        content: prompt,
      },
    ],
  });

  const content = completion.choices[0]?.message?.content;

  if (!content) {
    throw new Error("AI returned an empty response");
  }

  // Validate the AI response structure.
  const parsed = parseAIResponse(content);

  // Verify every source quote against the original document chunks.
  const validatedFindings = validateFindingEvidence(parsed.findings, documents);

  return {
    instruction,
    summary: parsed.summary,
    findings: validatedFindings,
    generatedAt: new Date(),
    mode: "openai",
  };
}

// --------------------------------------------------
// Mock AI Analysis
// --------------------------------------------------

async function runValidatedMockAnalysis(
  instruction: string,
  documents: AnalysisDocument[],
): Promise<AnalysisResult> {
  const result = runMockAnalysis({
    instruction,
    documents,
  });

  // Apply the same evidence validation used by OpenAI.
  const validatedFindings = validateFindingEvidence(result.findings, documents);

  return {
    ...result,
    findings: validatedFindings,
  };
}

// --------------------------------------------------
// Main Analysis Function
// --------------------------------------------------

export async function analyzeDocuments(
  instruction: string,
  documents: AnalysisDocument[],
): Promise<AnalysisResult> {
  if (!instruction.trim()) {
    throw new Error("Analysis instruction is required");
  }

  if (documents.length === 0) {
    throw new Error("At least one processed document is required");
  }

  if (env.AI_PROVIDER === "mock") {
    return runValidatedMockAnalysis(instruction, documents);
  }

  return runOpenAIAnalysis(instruction, documents);
}
