import rateLimit from "express-rate-limit";

const handler = (message) => (_req, res) =>
  res.status(429).json({ success: false, message });

// General protection for the whole API
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 600,
  standardHeaders: true,
  legacyHeaders: false,
  handler: handler("Too many requests. Please slow down."),
});

// Stricter limit for login and registration (blocks password guessing)
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  handler: handler("Too many attempts. Please try again in 15 minutes."),
});

// Stops a script (or a stuck button) from flooding the system with requests
export const createRequestLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  handler: handler("You are submitting requests too quickly. Please wait a few minutes."),
});
export const passwordResetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  handler: handler("Too many password reset attempts. Please try again in 15 minutes."),
});