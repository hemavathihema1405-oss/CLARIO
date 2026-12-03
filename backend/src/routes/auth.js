import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { User } from "../models/User.js";
import { protect, signToken } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { authLimiter } from "../middleware/rateLimit.js";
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

// GET /api/auth/me  -> current logged-in user
router.get("/me", protect, (req, res) => {
  res.json({ success: true, user: req.user });
});

export default router;
