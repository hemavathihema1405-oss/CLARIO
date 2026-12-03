import { Router } from "express";
import { z } from "zod";
import { Feedback } from "../models/Feedback.js";
import { Request } from "../models/Request.js";
import { protect, restrictTo } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { createWithCode } from "../utils/codes.js";
import { notifyAdmins } from "../utils/notify.js";
import { buildListFilter, findForUser } from "../utils/listQuery.js";
import { getPaging } from "../utils/serialize.js";

const router = Router();
router.use(protect);

const codeParam = z.object({ id: z.string().regex(/^FDB\d{7}$/, "Invalid feedback id.") });

const createSchema = z.object({
  requestId: z.string().regex(/^CLR\d{7}$/, "Please select a completed service request."),
  rating: z.coerce
    .number()
    .int()
    .min(1, "Please select a star rating.")
    .max(5, "Rating must be between 1 and 5."),
  comments: z.string().trim().min(1, "Please enter your feedback.").max(2000),
});

// GET /api/feedback/eligible-requests  -> completed requests the customer has not reviewed yet
router.get(
  "/eligible-requests",
  restrictTo("customer"),
  asyncHandler(async (req, res) => {
    const reviewed = await Feedback.distinct("requestId", { user: req.user._id });
    const requests = await Request.find({
      user: req.user._id,
      status: "Completed",
      code: { $nin: reviewed },
    }).sort({ createdAt: -1 });

    res.json({ success: true, requests });
  })
);

// POST /api/feedback   { requestId, rating, comments }
router.post(
  "/",
  restrictTo("customer"),
  validate({ body: createSchema }),
  asyncHandler(async (req, res) => {
    const { requestId, rating, comments } = req.body;

    const request = await Request.findOne({ code: requestId, user: req.user._id });
    if (!request) throw new ApiError(404, "Selected service request was not found.");
    if (request.status !== "Completed") {
      throw new ApiError(400, "Feedback can only be given for completed requests.");
    }

    let feedback;
    try {
      feedback = await createWithCode(Feedback, "FDB", {
        user: req.user._id,
        userEmail: req.user.email,
        customerName: req.user.name,
        requestId: request.code,
        service: request.service,
        subject: request.subject,
        rating,
        comments,
      });
    } catch (error) {
      if (error.code === 11000) {
        throw new ApiError(409, "You have already submitted feedback for this request.");
      }
      throw error;
    }

    await notifyAdmins({
      title: "New Customer Feedback",
      message: `${req.user.name} rated ${request.service} ${rating}/5.`,
      type: "feedback",
      relatedId: feedback.code,
    });

    res.status(201).json({ success: true, feedback });
  })
);

// GET /api/feedback?rating=&search=
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const filter = buildListFilter(req, {
      searchFields: ["code", "service", "subject", "comments", "customerName", "userEmail"],
      filterFields: [],
    });

    const rating = parseInt(req.query.rating, 10);
    if (rating >= 1 && rating <= 5) filter.rating = rating;

    const { limit, skip } = getPaging(req.query);
    const [feedback, total, stats] = await Promise.all([
      Feedback.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Feedback.countDocuments(filter),
      Feedback.aggregate([
        { $match: filter },
        { $group: { _id: null, average: { $avg: "$rating" } } },
      ]),
    ]);

    res.set("X-Total-Count", String(total));
    res.json({
      success: true,
      total,
      averageRating: stats[0] ? Number(stats[0].average.toFixed(1)) : 0,
      feedback,
    });
  })
);

// DELETE /api/feedback/:id   (the customer who wrote it, or an admin)
router.delete(
  "/:id",
  validate({ params: codeParam }),
  asyncHandler(async (req, res) => {
    const feedback = await findForUser(Feedback, req.params.id, req);
    await feedback.deleteOne();
    res.json({ success: true, message: "Feedback deleted." });
  })
);

export default router;
