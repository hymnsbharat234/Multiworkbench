import { z } from "zod";

export const createAnalysisSchema = z.object({
  instruction: z
    .string()
    .trim()
    .min(5, "Please provide a meaningful analysis instruction")
    .max(5000, "Instruction cannot exceed 5000 characters"),

  documentIds: z
    .array(z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid document ID"))
    .min(1, "Select at least one document")
    .max(10, "You can analyse a maximum of 10 documents")
    .refine(
      (ids) => new Set(ids).size === ids.length,
      "Duplicate document IDs are not allowed",
    ),
});

export const analysisIdSchema = z.object({
  analysisId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid analysis ID"),
});

export const analysisListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export type CreateAnalysisInput = z.infer<typeof createAnalysisSchema>;

export type AnalysisListQuery = z.infer<typeof analysisListQuerySchema>;
