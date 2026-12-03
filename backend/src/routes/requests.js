import fs from "node:fs";
import path from "node:path";
import { Router } from "express";
import { z } from "zod";
import { Request, REQUEST_STATUSES } from "../models/Request.js";
import { Service } from "../models/Service.js";
import { Feedback } from "../models/Feedback.js";
import { protect, restrictTo } from "../middleware/auth.js";
import { createRequestLimiter } from "../middleware/rateLimit.js";
import { upload, removeUpload, uploadRoot } from "../middleware/upload.js";
import { validate } from "../middleware/validate.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { createWithCode } from "../utils/codes.js";
import { parseDateOnly, earliestAllowedDate } from "../utils/dates.js";
import { notifyAdmins, notifyCustomer } from "../utils/notify.js";
import { buildListFilter, findForUser } from "../utils/listQuery.js";
import { escapeRegex, getPaging } from "../utils/serialize.js";

const router = Router();
router.use(protect);

const codeParam = z.object({ id: z.string().regex(/^CLR\d{7}$/, "Invalid request id.") });

// A blank form field arrives as "" - treat it as "not provided"
const blankToUndefined = (value) => (value === "" || value === null ? undefined : value);

const createSchema = z.object({
  service: z.string().trim().min(1, "Please select an available service.").max(80),
  subject: z.string().trim().min(3, "Please enter a project title (at least 3 characters).").max(150),
  description: z
    .string()
    .trim()
    .min(10, "Please describe your project (at least 10 characters).")
    .max(3000, "The description is too long (maximum 3000 characters)."),
  priority: z.enum(["Low", "Medium", "High"]).default("Medium"),

  // Project details: budget and completion date are required, extra requirements are optional
  budget: z.preprocess(
    blankToUndefined,
    z.coerce
      .number({
        required_error: "Please enter your budget.",
        invalid_type_error: "Please enter a valid budget.",
      })
      .min(0, "Budget cannot be negative.")
      .max(1000000000, "Please enter a realistic budget.")
  ),
  preferredCompletionDate: z.preprocess(
    blankToUndefined,
    z
      .string({
        required_error: "Please choose a preferred completion date.",
        invalid_type_error: "Please choose a valid completion date.",
      })
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Please choose a valid completion date.")
  ),
  additionalRequirements: z.preprocess(
    blankToUndefined,
    z.string().trim().max(2000, "Additional requirements are too long.").optional()
  ),

  // Created by the form when it opens; makes a repeated submit harmless
  submissionKey: z.preprocess(
    blankToUndefined,
    z
      .string()
      .regex(/^[A-Za-z0-9-]{16,64}$/, "Invalid submission id.")
      .optional()
  ),
});

const statusSchema = z.object({
  status: z.enum(REQUEST_STATUSES),
  adminNote: z.string().trim().max(500, "The note is too long.").optional(),
});

const progressSchema = z.object({
  progress: z.coerce
    .number({ invalid_type_error: "Progress must be a number." })
    .int("Progress must be a whole number.")
    .min(0, "Progress cannot be below 0%.")
    .max(100, "Progress cannot be above 100%."),
});

// "Accepted" is called "Approved" in everything the customer reads
const statusLabel = (status) => (status === "Accepted" ? "Approved" : status);

// The only moves an admin can make. Completed and Rejected are final.
const ALLOWED_NEXT = {
  Pending: ["Accepted", "Rejected"],
  Accepted: ["In Progress", "Completed", "Rejected"],
  "In Progress": ["Completed"],
  Completed: [],
  Rejected: [],
};

// POST /api/requests   (JSON or multipart/form-data with an optional "file")
router.post(
  "/",
  restrictTo("customer"),
  createRequestLimiter,
  upload.single("file"),
  asyncHandler(async (req, res) => {
    const discardFile = () => removeUpload(req.file?.filename);

    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) {
      discardFile();
      throw new ApiError(400, parsed.error.issues[0].message);
    }
    const data = parsed.data;

    // Same form sent twice (double click, slow network, retry): return the first request, create nothing new
    if (data.submissionKey) {
      const earlier = await Request.findOne({ user: req.user._id, submissionKey: data.submissionKey });
      if (earlier) {
        discardFile();
        return res.status(200).json({ success: true, request: earlier, alreadySubmitted: true });
      }
    }

    // completion date must be a real date, and not in the past
    const completionDate = parseDateOnly(data.preferredCompletionDate);
    if (!completionDate) {
      discardFile();
      throw new ApiError(400, "Please choose a valid completion date.");
    }
    if (completionDate < earliestAllowedDate()) {
      discardFile();
      throw new ApiError(400, "Preferred completion date cannot be in the past.");
    }

    const service = await Service.findOne({ name: data.service, active: true });
    if (!service) {
      discardFile();
      throw new ApiError(400, "Please select an available service.");
    }

    if (data.budget < service.price) {
      discardFile();
      throw new ApiError(
        400,
        `Budget should be at least the starting price of ₹${service.price.toLocaleString("en-IN")} for ${service.name}.`
      );
    }

    // Duplicate submission protection: same customer, same service, same title, still open
    const duplicate = await Request.exists({
      user: req.user._id,
      service: service.name,
      status: { $in: ["Pending", "Accepted", "In Progress"] },
      subject: new RegExp(`^${escapeRegex(data.subject)}$`, "i"),
    });
    if (duplicate) {
      discardFile();
      // the "duplicate" may be this very form, sent a moment ago: answer with that request instead
      if (data.submissionKey) {
        const earlier = await Request.findOne({ user: req.user._id, submissionKey: data.submissionKey });
        if (earlier) return res.status(200).json({ success: true, request: earlier, alreadySubmitted: true });
      }
      throw new ApiError(
        409,
        "You already have an open request with this title for this service."
      );
    }

    let request;
    try {
      request = await createWithCode(Request, "CLR", {
        user: req.user._id,
        userEmail: req.user.email,
        customerName: req.user.name,
        service: service.name,
        subject: data.subject,
        description: data.description,
        priority: data.priority,
        budget: data.budget,
        preferredCompletionDate: completionDate,
        additionalRequirements: data.additionalRequirements || "",
        submissionKey: data.submissionKey,
        fileName: req.file ? path.basename(req.file.originalname).slice(0, 150) : "",
        attachmentPath: req.file?.filename || "",
      });
    } catch (error) {
      discardFile();

      // Two identical submits arrived at the same moment: the second one gets the first one's request
      if (error.code === 11000 && error.keyPattern?.submissionKey) {
        const earlier = await Request.findOne({ user: req.user._id, submissionKey: data.submissionKey });
        if (earlier) return res.status(200).json({ success: true, request: earlier, alreadySubmitted: true });
      }
      throw error;
    }

    await notifyCustomer(req.user, {
      title: "Service Request Submitted",
      message: `Your service request ${request.code} for ${request.service} has been submitted successfully. Its current status is Pending.`,
      type: "request",
      relatedId: request.code,
    });
    await notifyAdmins({
      title: "New Service Request",
      message: `${req.user.name} submitted a service request: ${request.service}.`,
      type: "request",
      relatedId: request.code,
    });

    res.status(201).json({ success: true, request });
  })
);

// GET /api/requests?status=&priority=&search=&page=&limit=
// Customers get their own requests, admins get everyone's.
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const filter = buildListFilter(req, {
      searchFields: ["code", "service", "subject", "status", "customerName", "userEmail"],
      filterFields: ["status", "priority", "service"],
    });
    const { limit, skip } = getPaging(req.query);

    const [requests, total] = await Promise.all([
      Request.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Request.countDocuments(filter),
    ]);

    res.set("X-Total-Count", String(total));
    res.json({ success: true, total, requests });
  })
);

// GET /api/requests/:id
router.get(
  "/:id",
  validate({ params: codeParam }),
  asyncHandler(async (req, res) => {
    const request = await findForUser(Request, req.params.id, req);
    res.json({ success: true, request });
  })
);

// GET /api/requests/:id/attachment  -> download the uploaded file (owner or admin only)
router.get(
  "/:id/attachment",
  validate({ params: codeParam }),
  asyncHandler(async (req, res) => {
    const request = await findForUser(Request, req.params.id, req);
    if (!request.attachmentPath) throw new ApiError(404, "This request has no attachment.");

    const filePath = path.join(uploadRoot, path.basename(request.attachmentPath));
    if (!fs.existsSync(filePath)) throw new ApiError(404, "Attachment file not found.");

    res.download(filePath, request.fileName || "attachment");
  })
);

// PATCH /api/requests/:id/status   (admin)  { status, adminNote? }
// Pending -> Accepted (approved) or Rejected -> In Progress -> Completed
router.patch(
  "/:id/status",
  restrictTo("admin"),
  validate({ params: codeParam, body: statusSchema }),
  asyncHandler(async (req, res) => {
    const request = await findForUser(Request, req.params.id, req);
    const { status, adminNote } = req.body;

    const statusChanged = request.status !== status;
    const noteChanged = adminNote !== undefined && adminNote !== request.adminNote;

    if (statusChanged) {
      const allowed = ALLOWED_NEXT[request.status] || [];
      if (!allowed.includes(status)) {
        const options = allowed.length
          ? `Allowed next step: ${allowed.map(statusLabel).join(" or ")}.`
          : "This request is closed and cannot be changed.";
        throw new ApiError(
          409,
          `A ${statusLabel(request.status)} request cannot be changed to ${statusLabel(status)}. ${options}`
        );
      }

      // customers are told why, so a rejection always needs a reason
      if (status === "Rejected") {
        const reason = (adminNote ?? request.adminNote ?? "").trim();
        if (reason.length < 3) {
          throw new ApiError(400, "Please give a reason for rejecting this request.");
        }
      }

      request.status = status;
      if (status === "Completed") request.progress = 100;
      if (status === "Rejected") request.progress = 0;
    }
    if (noteChanged) request.adminNote = adminNote;

    if (statusChanged || noteChanged) await request.save();

    if (statusChanged) {
      const note = request.adminNote ? ` Note from our team: ${request.adminNote}` : "";

      await notifyCustomer(
        { _id: request.user, email: request.userEmail },
        {
          title: "Service Request Updated",
          message: `Your service request ${request.code} status has been changed to ${statusLabel(request.status)}.${note}`,
          type: "admin-update",
          relatedId: request.code,
        }
      );
    }

    res.json({ success: true, request });
  })
);

// PATCH /api/requests/:id/progress   (admin)  { progress: 0-100 }
// Only for approved or ongoing work. The first progress update starts the work.
router.patch(
  "/:id/progress",
  restrictTo("admin"),
  validate({ params: codeParam, body: progressSchema }),
  asyncHandler(async (req, res) => {
    const request = await findForUser(Request, req.params.id, req);

    if (!["Accepted", "In Progress"].includes(request.status)) {
      throw new ApiError(400, "Progress can only be updated for approved or ongoing requests.");
    }

    const { progress } = req.body;

    if (progress !== request.progress) {
      request.progress = progress;
      if (progress === 100) request.status = "Completed"; // finishing the work finishes the request
      else if (progress > 0 && request.status === "Accepted") request.status = "In Progress";
      await request.save();

      await notifyCustomer(
        { _id: request.user, email: request.userEmail },
        {
          title: "Service Progress Updated",
          message:
            request.status === "Completed"
              ? `Your service request ${request.code} has been completed.`
              : `Your service request ${request.code} is now ${progress}% complete.`,
          type: "admin-update",
          relatedId: request.code,
        }
      );
    }

    res.json({ success: true, request });
  })
);

// DELETE /api/requests/:id   (admin)
router.delete(
  "/:id",
  restrictTo("admin"),
  validate({ params: codeParam }),
  asyncHandler(async (req, res) => {
    const request = await findForUser(Request, req.params.id, req);
    removeUpload(request.attachmentPath);
    await Feedback.deleteMany({ requestId: request.code });
    await request.deleteOne();
    res.json({ success: true, message: "Service request deleted." });
  })
);

export default router;
