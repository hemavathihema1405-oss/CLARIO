import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import mongoose from "mongoose";
import { env } from "./config/env.js";
import { apiLimiter } from "./middleware/rateLimit.js";
import { errorHandler, notFound } from "./middleware/error.js";
import { ApiError } from "./utils/ApiError.js";

import authRoutes from "./routes/auth.js";
import userRoutes from "./routes/users.js";
import serviceRoutes from "./routes/services.js";
import requestRoutes from "./routes/requests.js";
import complaintRoutes from "./routes/complaints.js";
import feedbackRoutes from "./routes/feedback.js";
import supportRoutes from "./routes/support.js";
import notificationRoutes from "./routes/notifications.js";
import dashboardRoutes from "./routes/dashboard.js";

const app = express();

if (env.trustProxy) app.set("trust proxy", env.trustProxy);
app.disable("x-powered-by");

app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      // allow tools without an Origin header (curl, Postman) and the configured React app(s)
      if (!origin || env.clientUrls.includes(origin)) return callback(null, true);
      callback(new ApiError(403, "This origin is not allowed by CORS."));
    },
    exposedHeaders: ["X-Total-Count", "Content-Disposition"],
  })
);
app.use(express.json({ limit: "100kb" }));
if (!env.isProd) app.use(morgan("dev"));

app.get("/api/health", (_req, res) => {
  res.json({
    success: true,
    status: "ok",
    database: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
    time: new Date().toISOString(),
  });
});

app.use("/api", apiLimiter);

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/services", serviceRoutes);
app.use("/api/requests", requestRoutes);
app.use("/api/complaints", complaintRoutes);
app.use("/api/feedback", feedbackRoutes);
app.use("/api/support", supportRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/dashboard", dashboardRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
