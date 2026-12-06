import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";

import { env } from "./config/env.js";

import documentRoutes from "./routes/document.routes.js";
import analysisRoutes from "./routes/analysis.routes.js";
import settingsRoutes from "./routes/settings.routes.js";
import documentExtractionRoutes from "./routes/document-extraction.routes.js";

import {
  notFoundMiddleware,
  errorMiddleware,
} from "./middleware/error.middleware.js";

const app = express();

// Security headers
app.use(helmet());

// CORS configuration
app.use(
  cors({
    origin: env.CLIENT_ORIGIN,
    methods: ["GET", "POST", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  }),
);

// Request logging
if (env.NODE_ENV !== "test") {
  app.use(morgan("dev"));
}

// Request body parsing
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

// Health check
app.get("/api/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Document Intelligence API is running",
    timestamp: new Date().toISOString(),
    environment: env.NODE_ENV,
  });
});

// API routes
app.use("/api/documents", documentRoutes);
app.use("/api/analyses", analysisRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/document-extractions", documentExtractionRoutes);

// Handle unknown routes
app.use(notFoundMiddleware);

// Centralized error handling
app.use(errorMiddleware);

export default app;
