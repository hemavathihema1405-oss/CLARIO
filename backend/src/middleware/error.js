import multer from "multer";
import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";

export const notFound = (req, _res, next) =>
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  let status = err.status || 500;
  let message = err.message || "Something went wrong.";
  let details = err.details;

  if (err instanceof multer.MulterError) {
    status = 400;
    message =
      err.code === "LIMIT_FILE_SIZE" ? "File size must be less than 5 MB." : "File upload failed.";
  } else if (err.name === "ValidationError") {
    status = 400;
    message = Object.values(err.errors)[0]?.message || "Invalid input.";
  } else if (err.name === "CastError") {
    status = 400;
    message = "Invalid id.";
  } else if (err.code === 11000) {
    status = 409;
    message = "This record already exists.";
  } else if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    status = 401;
    message = "Your session has expired. Please log in again.";
  } else if (err.type === "entity.parse.failed") {
    status = 400;
    message = "Invalid JSON body.";
  }

  if (status >= 500) {
    console.error(err);
    if (env.isProd) message = "Something went wrong. Please try again later.";
  }

  res.status(status).json({ success: false, message, ...(details ? { details } : {}) });
}
