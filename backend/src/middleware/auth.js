import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { User } from "../models/User.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const signToken = (user) =>
  jwt.sign({ sub: String(user._id), role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });

async function userFromRequest(req) {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) return null;

  const token = header.slice(7);
  const payload = jwt.verify(token, env.jwtSecret); // throws if invalid or expired
  const user = await User.findById(payload.sub);

  // A password change signs the user out everywhere: older tokens stop working
  if (user?.passwordChangedAt) {
    const changedAt = Math.floor(user.passwordChangedAt.getTime() / 1000);
    if (payload.iat < changedAt) return null;
  }
  return user;
}

// Requires a valid login token
export const protect = asyncHandler(async (req, _res, next) => {
  const user = await userFromRequest(req);
  if (!user) throw new ApiError(401, "Please log in to continue.");
  req.user = user;
  next();
});

// Adds req.user when a valid token is sent, but allows anonymous visitors too
export const optionalAuth = asyncHandler(async (req, _res, next) => {
  try {
    req.user = (await userFromRequest(req)) || undefined;
  } catch {
    req.user = undefined;
  }
  next();
});

export const restrictTo =
  (...roles) =>
  (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new ApiError(403, "You do not have permission to do this."));
    }
    next();
  };

export const isAdmin = (user) => user?.role === "admin";
