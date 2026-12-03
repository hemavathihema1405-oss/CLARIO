import mongoose from "mongoose";
import { makeTransform } from "../utils/serialize.js";

export const COMPLAINT_STATUSES = ["Open", "In Progress", "Resolved"];

const complaintSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    userEmail: { type: String, required: true, lowercase: true },
    customerName: { type: String, required: true },
    category: { type: String, required: true, trim: true, maxlength: 60 },
    subject: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, required: true, trim: true, maxlength: 3000 },
    priority: { type: String, enum: ["Low", "Medium", "High"], default: "Medium" },
    status: { type: String, enum: COMPLAINT_STATUSES, default: "Open", index: true },
  },
  { timestamps: true, toJSON: { transform: makeTransform() } }
);

complaintSchema.index({ createdAt: -1 });

export const Complaint = mongoose.model("Complaint", complaintSchema);
