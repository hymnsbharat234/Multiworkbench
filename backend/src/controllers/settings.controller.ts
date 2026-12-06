import type { Request, Response } from "express";
import mongoose from "mongoose";

export function getSettingsController(_req: Request, res: Response) {
  const provider = process.env.AI_PROVIDER === "openai" ? "openai" : "mock";

  res.status(200).json({
    success: true,
    data: {
      ai: {
        provider,
        model:
          provider === "openai"
            ? process.env.OPENAI_MODEL || "gpt-4o-mini"
            : "Rule-based Mock AI",
        configured: provider === "mock" || Boolean(process.env.OPENAI_API_KEY),
      },
      documents: {
        maxFileSizeMb: Number(process.env.MAX_FILE_MB || 15),
        maxFilesPerUpload: Number(process.env.MAX_FILES || 10),
        supportedFormats: ["PDF", "TXT", "CSV", "PNG", "JPG", "JPEG"],
      },
      database: {
        connected: mongoose.connection.readyState === 1,
      },
      environment: process.env.NODE_ENV || "development",
    },
  });
}
