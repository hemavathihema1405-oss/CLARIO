import { Router } from "express";
import { z } from "zod";
import { Complaint, COMPLAINT_STATUSES } from "../models/Complaint.js";
import { protect, restrictTo } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { createWithCode } from "../utils/codes.js";
import { notifyAdmins, notifyCustomer } from "../utils/notify.js";
import { buildListFilter, findForUser } from "../utils/listQuery.js";
import { getPaging } from "../utils/serialize.js";

const router = Router();
router.use(protect);

const codeParam = z.object({ id: z.string().regex(/^CMP\d{7}$/, "Invalid complaint id.") });

const createSchema = z.object({
  category: z.string().trim().min(1, "Please complete all required fields.").max(60),
  subject: z.string().trim().min(1, "Please complete all required fields.").max(150),
  description: z.string().trim().min(1, "Please complete all required fields.").max(3000),
  priority: z.enum(["Low", "Medium", "High"]).default("Medium"),
});

const statusSchema = z.object({ status: z.enum(COMPLAINT_STATUSES) });

// POST /api/complaints
router.post(
  "/",
  restrictTo("customer"),
  validate({ body: createSchema }),
  asyncHandler(async (req, res) => {
    const complaint = await createWithCode(Complaint, "CMP", {
      ...req.body,
      user: req.user._id,
      userEmail: req.user.email,
      customerName: req.user.name,
    });

    await notifyAdmins({
      title: "New Complaint",
      message: `${req.user.name} submitted a complaint: ${complaint.subject}.`,
      type: "complaint",
      relatedId: complaint.code,
    });

    res.status(201).json({ success: true, complaint });
  })
);

// GET /api/complaints?status=&priority=&search=
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const filter = buildListFilter(req, {
      searchFields: ["code", "subject", "category", "customerName", "userEmail"],
      filterFields: ["status", "priority", "category"],
    });
    const { limit, skip } = getPaging(req.query);

    const [complaints, total] = await Promise.all([
      Complaint.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Complaint.countDocuments(filter),
    ]);

    res.set("X-Total-Count", String(total));
    res.json({ success: true, total, complaints });
  })
);

// GET /api/complaints/:id
router.get(
  "/:id",
  validate({ params: codeParam }),
  asyncHandler(async (req, res) => {
    const complaint = await findForUser(Complaint, req.params.id, req);
    res.json({ success: true, complaint });
  })
);

// PATCH /api/complaints/:id/status   (admin)  { status }
router.patch(
  "/:id/status",
  restrictTo("admin"),
  validate({ params: codeParam, body: statusSchema }),
  asyncHandler(async (req, res) => {
    const complaint = await findForUser(Complaint, req.params.id, req);

    if (complaint.status !== req.body.status) {
      complaint.status = req.body.status;
      await complaint.save();

      await notifyCustomer(
        { _id: complaint.user, email: complaint.userEmail },
        {
          title: "Complaint Status Updated",
          message: `Your complaint ${complaint.code} status has been changed to ${complaint.status}.`,
          type: "admin-update",
          relatedId: complaint.code,
        }
      );
    }

    res.json({ success: true, complaint });
  })
);

// DELETE /api/complaints/:id   (the customer who filed it, or an admin)
router.delete(
  "/:id",
  validate({ params: codeParam }),
  asyncHandler(async (req, res) => {
    const complaint = await findForUser(Complaint, req.params.id, req);
    await complaint.deleteOne();
    res.json({ success: true, message: "Complaint deleted." });
  })
);

export default router;
