import { z } from "zod";

export const documentIdSchema = z.object({
  documentId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid document ID"),
});

export const documentListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(50).default(20),

  status: z
    .enum(["uploaded", "processing", "processed", "unreadable", "failed"])
    .optional(),
});

export type DocumentListQuery = z.infer<typeof documentListQuerySchema>;
