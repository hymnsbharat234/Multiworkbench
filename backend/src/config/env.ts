import dotenv from "dotenv";
import { z } from "zod";
import path from "node:path";

dotenv.config({
  path: path.resolve(process.cwd(), ".env"),
});

const envSchema = z.object({
  PORT: z.coerce.number().default(4000),

  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),

  CLIENT_ORIGIN: z.string().default("http://localhost:3000"),

  MONGODB_URI: z.string().min(1),

  UPLOAD_DIR: z.string().default("./uploads"),

  MAX_FILE_MB: z.coerce.number().positive().default(15),

  MAX_FILES: z.coerce.number().int().positive().max(10).default(10),

  AI_PROVIDER: z.enum(["mock", "openai"]).default("mock"),

  OPENAI_API_KEY: z.string().optional(),

  OPENAI_MODEL: z.string().default("gpt-4o-mini"),
});

export const env = envSchema.parse(process.env);

if (env.AI_PROVIDER === "openai" && !env.OPENAI_API_KEY) {
  throw new Error("OPENAI_API_KEY is required when AI_PROVIDER=openai");
}

console.log(`Environment loaded: ${env.NODE_ENV}`);
