import app from "./app.js";

import { env } from "./config/env.js";

import { connectDatabase, disconnectDatabase } from "./config/database.js";

import mongoose from "mongoose";

async function startServer(): Promise<void> {
  try {
    // Connect MongoDB first
    await connectDatabase();

    // Start Express server
    const server = app.listen(env.PORT, () => {
      console.log("-----------------------------------");
      console.log("Document Intelligence API started");
      console.log("-----------------------------------");

      console.log(`Server: http://localhost:${env.PORT}`);

      console.log(`Health: http://localhost:${env.PORT}/api/health`);

      console.log(`Environment: ${env.NODE_ENV}`);

      console.log("-----------------------------------");
    });

    // Graceful shutdown
    const shutdown = async (signal: string) => {
      console.log(`${signal} received. Shutting down...`);

      server.close(async () => {
        try {
          await disconnectDatabase();
          process.exit(0);
        } catch (error) {
          console.error("Shutdown error:", error);
          process.exit(1);
        }
      });
    };

    process.once("SIGINT", () => {
      void shutdown("SIGINT");
    });

    process.once("SIGTERM", () => {
      void shutdown("SIGTERM");
    });

    mongoose.connection.on("error", (error) => {
      console.error("MongoDB connection error:", error);
    });
  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
}

void startServer();
