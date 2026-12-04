import "dotenv/config";

const required = (name) => {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
};

const nodeEnv = process.env.NODE_ENV || "development";
const jwtSecret = required("JWT_SECRET");

if (nodeEnv === "production" && jwtSecret.length < 32) {
  throw new Error("JWT_SECRET must be at least 32 characters in production.");
}

export const env = {
  nodeEnv,
  isProd: nodeEnv === "production",
  port: Number(process.env.PORT) || 5000,
  mongoUri: required("MONGO_URI"),
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  clientUrls: (process.env.CLIENT_URL || "http://localhost:5173")
    .split(",")
    .map((url) => url.trim())
    .filter(Boolean),
  adminName: process.env.ADMIN_NAME || "Clario Admin",
  adminEmail: (process.env.ADMIN_EMAIL || "").toLowerCase(),
  adminPassword: process.env.ADMIN_PASSWORD || "",
  seedDemoCustomer: process.env.SEED_DEMO_CUSTOMER === "true",
  uploadDir: process.env.UPLOAD_DIR || "uploads",
  // Set TRUST_PROXY=1 only when running behind a reverse proxy (Nginx, Render, Railway...)
  trustProxy: process.env.TRUST_PROXY ? Number(process.env.TRUST_PROXY) : false,
  smtp: {
  host: process.env.SMTP_HOST || "",
  port: Number(process.env.SMTP_PORT) || 587,
  user: process.env.SMTP_USER || "",
  pass: process.env.SMTP_PASS || "",
  from: process.env.MAIL_FROM || process.env.SMTP_USER || "Clario <no-reply@clario.local>",
},
resetTokenMinutes: Number(process.env.RESET_TOKEN_MINUTES) || 30,
// only for the security-check script, never works in production
exposeResetToken: process.env.EXPOSE_RESET_TOKEN === "true" && nodeEnv !== "production",
};
