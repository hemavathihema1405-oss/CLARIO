import mongoose from "mongoose";
import app from "./app.js";
import { env } from "./config/env.js";
import { connectDB } from "./config/db.js";
import { seedDefaults } from "./seed.js";

async function start() {
  await connectDB();
  await seedDefaults();

  const server = app.listen(env.port, () => {
    console.log(`Clario API running on http://localhost:${env.port}  (${env.nodeEnv})`);
  });

  const shutdown = (signal) => {
    console.log(`${signal} received, shutting down...`);
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
  };
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

process.on("unhandledRejection", (reason) => {
  console.error("Unhandled rejection:", reason);
});

start().catch((error) => {
  console.error("Failed to start server:", error.message);
  process.exit(1);
});
