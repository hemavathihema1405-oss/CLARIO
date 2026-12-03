import { Router } from "express";
import { z } from "zod";
import { SupportMessage, SUPPORT_STATUSES } from "../models/SupportMessage.js";
import { protect, restrictTo } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { createWithCode } from "../utils/codes.js";
import { notifyAdmins, notifyCustomer } from "../utils/notify.js";
import { buildListFilter, findForUser } from "../utils/listQuery.js";
import { getPaging } from "../utils/serialize.js";

const router = Router();
router.use(protect);

const codeParam = z.object({ id: z.string().regex(/^SUP\d{7}$/, "Invalid message id.") });

const createSchema = z.object({
  subject: z.string().trim().min(1, "Please fill in all required fields.").max(150),
  category: z
    .enum([
      "General Support",
      "Service Request",
      "Complaint",
      "Account Issue",
      "Technical Issue",
      "Other",
    ])
    .default("General Support"),
  message: z.string().trim().min(1, "Please fill in all required fields.").max(3000),
});

const statusSchema = z.object({ status: z.enum(SUPPORT_STATUSES) });

// POST /api/support
router.post(
  "/",
  restrictTo("customer"),
  validate({ body: createSchema }),
  asyncHandler(async (req, res) => {
    const message = await createWithCode(SupportMessage, "SUP", {
      ...req.body,
      user: req.user._id,
      userEmail: req.user.email,
      customerName: req.user.name,
    });

    await notifyAdmins({
      title: "New Support Message",
      message: `${req.user.name} sent a support message: ${message.subject}.`,
      type: "support",
      relatedId: message.code,
    });

    res.status(201).json({ success: true, supportMessage: message });
  })
);

// GET /api/support?status=&search=
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const filter = buildListFilter(req, {
      searchFields: ["code", "subject", "category", "customerName", "userEmail"],
      filterFields: ["status", "category"],
    });
    const { limit, skip } = getPaging(req.query);

    const [messages, total] = await Promise.all([
      SupportMessage.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      SupportMessage.countDocuments(filter),
    ]);

    res.set("X-Total-Count", String(total));
    res.json({ success: true, total, messages });
  })
);

// PATCH /api/support/:id/status   (admin)  { status }
router.patch(
  "/:id/status",
  restrictTo("admin"),
  validate({ params: codeParam, body: statusSchema }),
  asyncHandler(async (req, res) => {
    const message = await findForUser(SupportMessage, req.params.id, req);

    if (message.status !== req.body.status) {
      message.status = req.body.status;
      await message.save();

      await notifyCustomer(
        { _id: message.user, email: message.userEmail },
        {
          title: "Support Message Updated",
          message: `Your support message "${message.subject}" is now ${message.status}.`,
          type: "admin-update",
          relatedId: message.code,
        }
      );
    }

    res.json({ success: true, supportMessage: message });
  })
);

// DELETE /api/support/:id   (the customer who sent it, or an admin)
router.delete(
  "/:id",
  validate({ params: codeParam }),
  asyncHandler(async (req, res) => {
    const message = await findForUser(SupportMessage, req.params.id, req);
    await message.deleteOne();
    res.json({ success: true, message: "Support message deleted." });
  })
);

export default router;
