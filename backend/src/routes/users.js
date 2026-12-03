import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { User } from "../models/User.js";
import { Request } from "../models/Request.js";
import { Complaint } from "../models/Complaint.js";
import { Feedback } from "../models/Feedback.js";
import { SupportMessage } from "../models/SupportMessage.js";
import { Notification } from "../models/Notification.js";
import { protect, restrictTo } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { removeUpload } from "../middleware/upload.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { escapeRegex, getPaging } from "../utils/serialize.js";
import { signToken } from "../middleware/auth.js";

const router = Router();
router.use(protect);

const idParam = z.object({ id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid id.") });

const profileSchema = z.object({
  name: z.string().trim().min(2, "Name must contain at least 2 characters.").max(80),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s()]{7,20}$/, "Enter a valid phone number."),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required.").max(72),
  newPassword: z.string().min(6, "Password must contain at least 6 characters.").max(72),
});

// ---------- Profile page ----------

// GET /api/users/me
router.get("/me", (req, res) => res.json({ success: true, user: req.user }));

// PUT /api/users/me  { name, phone }
router.put(
  "/me",
  validate({ body: profileSchema }),
  asyncHandler(async (req, res) => {
    const { name, phone } = req.body;
    req.user.name = name;
    req.user.phone = phone;
    await req.user.save();

    // Keep the name shown on older records in sync
    const filter = { user: req.user._id };
    await Promise.all(
      [Request, Complaint, Feedback, SupportMessage].map((Model) =>
        Model.updateMany(filter, { customerName: name })
      )
    );

    res.json({ success: true, user: req.user });
  })
);

// PUT /api/users/me/password  { currentPassword, newPassword }
router.put(
  "/me/password",
  validate({ body: passwordSchema }),
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id).select("+password");

    if (!(await bcrypt.compare(req.body.currentPassword, user.password))) {
      throw new ApiError(400, "Current password is incorrect.");
    }

    user.password = await bcrypt.hash(req.body.newPassword, 12);
user.passwordChangedAt = new Date();
await user.save();

res.json({
  success: true,
  message: "Password updated successfully.",
  token: signToken(user),
  user,
});

    
  })
);

// ---------- Customer Management page (admin only) ----------

// GET /api/users?search=
router.get(
  "/",
  restrictTo("admin"),
  asyncHandler(async (req, res) => {
    const filter = { role: "customer" };
    const search = String(req.query.search || "").trim().slice(0, 100);

    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");
      filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
    }

    const { limit, skip } = getPaging(req.query);
    const [customers, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      User.countDocuments(filter),
    ]);

    res.set("X-Total-Count", String(total));
    res.json({ success: true, total, customers });
  })
);

// GET /api/users/:id  -> customer details with activity counts
router.get(
  "/:id",
  restrictTo("admin"),
  validate({ params: idParam }),
  asyncHandler(async (req, res) => {
    const customer = await User.findOne({ _id: req.params.id, role: "customer" });
    if (!customer) throw new ApiError(404, "Customer not found.");

    const [requests, complaints, feedback, support] = await Promise.all([
      Request.countDocuments({ user: customer._id }),
      Complaint.countDocuments({ user: customer._id }),
      Feedback.countDocuments({ user: customer._id }),
      SupportMessage.countDocuments({ user: customer._id }),
    ]);

    res.json({
      success: true,
      customer,
      activity: { requests, complaints, feedback, supportMessages: support },
    });
  })
);

// DELETE /api/users/:id  -> deletes the customer and all their data
router.delete(
  "/:id",
  restrictTo("admin"),
  validate({ params: idParam }),
  asyncHandler(async (req, res) => {
    const customer = await User.findOne({ _id: req.params.id, role: "customer" });
    if (!customer) throw new ApiError(404, "Customer not found.");

    const requests = await Request.find({ user: customer._id });
    requests.forEach((item) => removeUpload(item.attachmentPath));

    const filter = { user: customer._id };
    await Promise.all([
      Request.deleteMany(filter),
      Complaint.deleteMany(filter),
      Feedback.deleteMany(filter),
      SupportMessage.deleteMany(filter),
      Notification.deleteMany(filter),
    ]);
    await customer.deleteOne();

    res.json({ success: true, message: "Customer account deleted." });
  })
);

export default router;
