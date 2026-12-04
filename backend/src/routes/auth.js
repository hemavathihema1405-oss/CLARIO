import crypto from "node:crypto";
import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { User } from "../models/User.js";
import { protect, signToken } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { authLimiter, passwordResetLimiter } from "../middleware/rateLimit.js";
import { env } from "../config/env.js";
import { sendPasswordResetEmail } from "../utils/mailer.js";
import { notifyCustomer } from "../utils/notify.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();

const email = z.string().trim().toLowerCase().email("Enter a valid email address.").max(120);

const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Name must contain at least 2 characters.").max(80),
    email,
    phone: z
      .string()
      .trim()
      .regex(/^[0-9+\-\s()]{7,20}$/, "Enter a valid phone number.")
      .optional()
      .or(z.literal("")),
    password: z
      .string()
      .min(6, "Password must contain at least 6 characters.")
      .max(72, "Password is too long."),
    confirmPassword: z.string().optional(),
  })
  .refine((data) => data.confirmPassword === undefined || data.confirmPassword === data.password, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

const loginSchema = z.object({
  email,
  password: z.string().min(1, "Password is required.").max(72),
  role: z.enum(["customer", "admin"]).optional(),
});

const forgotSchema = z.object({ email });

const resetSchema = z
  .object({
    password: z
      .string()
      .min(6, "Password must contain at least 6 characters.")
      .max(72, "Password is too long."),
    confirmPassword: z.string().optional(),
  })
  .refine((data) => data.confirmPassword === undefined || data.confirmPassword === data.password, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

// Used so a missing account takes as long to reject as a wrong password (prevents email probing)
const DUMMY_HASH = bcrypt.hashSync("clario-dummy-password", 10);

// POST /api/auth/register  (customers only; admins are created by the seed script)
router.post(
  "/register",
  authLimiter,
  validate({ body: registerSchema }),
  asyncHandler(async (req, res) => {
    const { name, email: userEmail, phone, password } = req.body;

    if (await User.exists({ email: userEmail })) {
      throw new ApiError(409, "This email is already registered.");
    }

    const user = await User.create({
      name,
      email: userEmail,
      phone: phone || "",
      password: await bcrypt.hash(password, 12),
      role: "customer",
    });

    res.status(201).json({ success: true, token: signToken(user), user });
  })
);

// POST /api/auth/login  { email, password, role? }
router.post(
  "/login",
  authLimiter,
  validate({ body: loginSchema }),
  asyncHandler(async (req, res) => {
    const { email: userEmail, password, role } = req.body;

    const user = await User.findOne({ email: userEmail }).select("+password");
    const passwordOk = await bcrypt.compare(password, user?.password || DUMMY_HASH);

    // Same message for every failure so attackers learn nothing
    if (!user || !passwordOk || (role && user.role !== role)) {
      throw new ApiError(401, "Invalid email or password. Please try again.");
    }

    res.json({ success: true, token: signToken(user), user });
  })
);

/* ---------------- FORGOT / RESET PASSWORD ----------------
   - The reset link holds a random token; only its SHA-256 hash is stored.
   - The link works once and expires (RESET_TOKEN_MINUTES, default 30).
   - "Forgot" answers the same way for every email, so nobody can find out who has an account.
   - Only customer accounts can use this. Admin passwords are changed by the admin themselves.
*/

const FORGOT_MESSAGE = "If an account exists for that email, a reset link has been sent.";
const invalidLink = () => new ApiError(400, "This reset link is invalid or has expired. Please request a new one.");
const looksLikeToken = (value) => /^[a-f0-9]{64}$/.test(value || "");
const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

// POST /api/auth/forgot-password  { email }
router.post(
  "/forgot-password",
  passwordResetLimiter,
  validate({ body: forgotSchema }),
  asyncHandler(async (req, res) => {
    const response = { success: true, message: FORGOT_MESSAGE };

    const user = await User.findOne({ email: req.body.email }).select("+resetTokenExpires");

    if (user && user.role === "customer") {
      const minutes = env.resetTokenMinutes;

      // one new link per minute per account (stops email flooding)
      const issuedAt = user.resetTokenExpires ? user.resetTokenExpires.getTime() - minutes * 60000 : 0;
      const askedJustNow = Date.now() - issuedAt < 60 * 1000;

      if (!askedJustNow) {
        const token = crypto.randomBytes(32).toString("hex");

        await User.updateOne(
          { _id: user._id },
          { $set: { resetTokenHash: hashToken(token), resetTokenExpires: new Date(Date.now() + minutes * 60000) } }
        );

        const link = `${env.clientUrls[0].replace(/\/$/, "")}/reset-password/${token}`;

        // not awaited: the reply is just as fast whether the account exists or not
        sendPasswordResetEmail({ to: user.email, name: user.name, link, minutes }).catch((error) =>
          console.error("Reset email failed:", error.message)
        );

        // Only for the security-check script. Needs EXPOSE_RESET_TOKEN=true and never works in production.
        if (env.exposeResetToken) response.devResetToken = token;
      }
    }

    res.json(response);
  })
);

// GET /api/auth/reset-password/:token  -> is this link still usable?
router.get(
  "/reset-password/:token",
  passwordResetLimiter,
  asyncHandler(async (req, res) => {
    const { token } = req.params;
    const usable =
      looksLikeToken(token) &&
      (await User.exists({ resetTokenHash: hashToken(token), resetTokenExpires: { $gt: new Date() }, role: "customer" }));
    if (!usable) throw invalidLink();
    res.json({ success: true });
  })
);

// POST /api/auth/reset-password/:token  { password, confirmPassword }
router.post(
  "/reset-password/:token",
  passwordResetLimiter,
  validate({ body: resetSchema }),
  asyncHandler(async (req, res) => {
    const { token } = req.params;
    if (!looksLikeToken(token)) throw invalidLink();

    const usable = { resetTokenHash: hashToken(token), resetTokenExpires: { $gt: new Date() }, role: "customer" };
    if (!(await User.exists(usable))) throw invalidLink();

    const passwordHash = await bcrypt.hash(req.body.password, 12);

    // One atomic step: set the password AND remove the token, so the link can never work twice
    const user = await User.findOneAndUpdate(
      usable,
      {
        $set: { password: passwordHash, passwordChangedAt: new Date() }, // old logins stop working
        $unset: { resetTokenHash: 1, resetTokenExpires: 1 },
      },
      { new: true }
    );
    if (!user) throw invalidLink(); // someone used the link a moment earlier

    await notifyCustomer(user, {
      title: "Password Changed",
      message: "Your password was reset. If this was not you, please contact support straight away.",
    });

    res.json({ success: true, message: "Your password has been reset. You can now log in." });
  })
);

// GET /api/auth/me  -> current logged-in user
router.get("/me", protect, (req, res) => {
  res.json({ success: true, user: req.user });
});

export default router;
