import { Router } from "express";
import { User } from "../models/User.js";
import { Service } from "../models/Service.js";
import { Request, REQUEST_STATUSES } from "../models/Request.js";
import { Complaint, COMPLAINT_STATUSES } from "../models/Complaint.js";
import { Feedback } from "../models/Feedback.js";
import { SupportMessage, SUPPORT_STATUSES } from "../models/SupportMessage.js";
import { Notification } from "../models/Notification.js";
import { protect, restrictTo } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();
router.use(protect);

// Turns [{_id:"Pending",count:3}] into { Pending: 3, Accepted: 0, ... } so every status is present
const toCounts = (rows, keys) =>
  Object.fromEntries(keys.map((key) => [key, rows.find((row) => row._id === key)?.count || 0]));

const countBy = (Model, field, match = {}) =>
  Model.aggregate([{ $match: match }, { $group: { _id: `$${field}`, count: { $sum: 1 } } }]);

// GET /api/dashboard/customer  -> numbers + recent items for the customer dashboard
router.get(
  "/customer",
  restrictTo("customer"),
  asyncHandler(async (req, res) => {
    const mine = { user: req.user._id };

    const [requestRows, complaintRows, unread, allRequests, recentNotifications] =
      await Promise.all([
        countBy(Request, "status", mine),
        countBy(Complaint, "status", mine),
        Notification.countDocuments({ audience: "customer", ...mine, read: false }),
        Request.find(mine).sort({ createdAt: -1 }).limit(200),
        Notification.find({ audience: "customer", ...mine }).sort({ createdAt: -1 }).limit(4),
      ]);

    const requests = toCounts(requestRows, REQUEST_STATUSES);
    const complaints = toCounts(complaintRows, COMPLAINT_STATUSES);

    // The customer's own requests, split into the dashboard sections.
    // "Accepted" is the stored name; customers see it as "Approved".
    const withStatus = (status) => allRequests.filter((item) => item.status === status);
    const groups = {
      pending: withStatus("Pending"),
      approved: withStatus("Accepted"),
      ongoing: withStatus("In Progress"),
      completed: withStatus("Completed"),
      // everything that is finished, newest change first
      history: allRequests
        .filter((item) => ["Completed", "Rejected"].includes(item.status))
        .sort((a, b) => b.updatedAt - a.updatedAt),
    };

    res.json({
      success: true,
      stats: {
        totalRequests: Object.values(requests).reduce((a, b) => a + b, 0),
        pendingRequests: requests.Pending,
        approvedRequests: requests.Accepted,
        ongoingRequests: requests["In Progress"],
        completedRequests: requests.Completed,
        rejectedRequests: requests.Rejected,
        openComplaints: complaints.Open + complaints["In Progress"],
        unreadNotifications: unread,
      },
      requestsByStatus: requests,
      groups,
      recentRequests: allRequests.slice(0, 5),
      recentNotifications,
    });
  })
);

// GET /api/dashboard/admin  -> everything the admin dashboard and reports pages show
router.get(
  "/admin",
  restrictTo("admin"),
  asyncHandler(async (_req, res) => {
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5, 1);
    sixMonthsAgo.setHours(0, 0, 0, 0);

    const [
      customers,
      services,
      requestRows,
      complaintRows,
      supportRows,
      priorityRows,
      serviceRows,
      monthlyRows,
      ratingRows,
      averageRow,
      feedbackTotal,
      unreadAdmin,
      recentRequests,
      recentComplaints,
    ] = await Promise.all([
      User.countDocuments({ role: "customer" }),
      Service.countDocuments({ active: true }),
      countBy(Request, "status"),
      countBy(Complaint, "status"),
      countBy(SupportMessage, "status"),
      countBy(Request, "priority"),
      Request.aggregate([
        { $group: { _id: "$service", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),
      Request.aggregate([
        { $match: { createdAt: { $gte: sixMonthsAgo } } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      countBy(Feedback, "rating"),
      Feedback.aggregate([{ $group: { _id: null, average: { $avg: "$rating" } } }]),
      Feedback.countDocuments(),
      Notification.countDocuments({ audience: "admin", read: false }),
      Request.find().sort({ createdAt: -1 }).limit(5),
      Complaint.find().sort({ createdAt: -1 }).limit(5),
    ]);

    const requestsByStatus = toCounts(requestRows, REQUEST_STATUSES);
    const complaintsByStatus = toCounts(complaintRows, COMPLAINT_STATUSES);
    const supportByStatus = toCounts(supportRows, SUPPORT_STATUSES);
    const ratingCounts = Object.fromEntries(
      [1, 2, 3, 4, 5].map((star) => [star, ratingRows.find((row) => row._id === star)?.count || 0])
    );

    const sum = (obj) => Object.values(obj).reduce((a, b) => a + b, 0);

    res.json({
      success: true,
      totals: {
        customers,
        activeServices: services,
        requests: sum(requestsByStatus),
        complaints: sum(complaintsByStatus),
        supportMessages: sum(supportByStatus),
        feedback: feedbackTotal,
        unreadNotifications: unreadAdmin,
      },
      requestsByStatus,
      complaintsByStatus,
      supportByStatus,
      requestsByPriority: toCounts(priorityRows, ["Low", "Medium", "High"]),
      requestsByService: serviceRows.map((row) => ({ service: row._id, count: row.count })),
      monthlyRequests: monthlyRows.map((row) => ({ month: row._id, count: row.count })),
      feedback: {
        averageRating: averageRow[0] ? Number(averageRow[0].average.toFixed(1)) : 0,
        distribution: ratingCounts,
      },
      recentRequests,
      recentComplaints,
    });
  })
);

export default router;
