import { Router } from "express";
import { z } from "zod";
import { Notification } from "../models/Notification.js";
import { protect, isAdmin } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getPaging } from "../utils/serialize.js";

const router = Router();
router.use(protect);

const codeParam = z.object({ id: z.string().regex(/^NTF\d{7}$/, "Invalid notification id.") });

// Admins see the shared admin feed, customers only see their own notifications
const scope = (req) =>
  isAdmin(req.user) ? { audience: "admin" } : { audience: "customer", user: req.user._id };

// GET /api/notifications?unread=true
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const filter = scope(req);
    if (req.query.unread === "true") filter.read = false;

    const { limit, skip } = getPaging(req.query, 100);
    const [notifications, total, unread] = await Promise.all([
      Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Notification.countDocuments(filter),
      Notification.countDocuments({ ...scope(req), read: false }),
    ]);

    res.json({ success: true, total, unread, notifications });
  })
);

// GET /api/notifications/unread-count  -> for the bell badge
router.get(
  "/unread-count",
  asyncHandler(async (req, res) => {
    const unread = await Notification.countDocuments({ ...scope(req), read: false });
    res.json({ success: true, unread });
  })
);

// PATCH /api/notifications/read-all
router.patch(
  "/read-all",
  asyncHandler(async (req, res) => {
    await Notification.updateMany({ ...scope(req), read: false }, { read: true });
    res.json({ success: true, message: "All notifications marked as read." });
  })
);

// PATCH /api/notifications/:id/read
router.patch(
  "/:id/read",
  validate({ params: codeParam }),
  asyncHandler(async (req, res) => {
    const notification = await Notification.findOneAndUpdate(
      { ...scope(req), code: req.params.id },
      { read: true },
      { new: true }
    );
    if (!notification) throw new ApiError(404, "Notification not found.");
    res.json({ success: true, notification });
  })
);

// DELETE /api/notifications   -> clear all
router.delete(
  "/",
  asyncHandler(async (req, res) => {
    await Notification.deleteMany(scope(req));
    res.json({ success: true, message: "All notifications cleared." });
  })
);

// DELETE /api/notifications/:id
router.delete(
  "/:id",
  validate({ params: codeParam }),
  asyncHandler(async (req, res) => {
    const result = await Notification.deleteOne({ ...scope(req), code: req.params.id });
    if (!result.deletedCount) throw new ApiError(404, "Notification not found.");
    res.json({ success: true, message: "Notification deleted." });
  })
);

export default router;
