import mongoose from "mongoose";
import { makeTransform } from "../utils/serialize.js";

export const SUPPORT_STATUSES = ["Submitted", "In Progress", "Resolved"];

const supportSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    userEmail: { type: String, required: true, lowercase: true },
    customerName: { type: String, required: true },
    subject: { type: String, required: true, trim: true, maxlength: 150 },
    category: { type: String, default: "General Support", trim: true, maxlength: 60 },
    message: { type: String, required: true, trim: true, maxlength: 3000 },
    status: { type: String, enum: SUPPORT_STATUSES, default: "Submitted", index: true },
  },
  { timestamps: true, toJSON: { transform: makeTransform({ withTime: true }) } }
);

supportSchema.index({ createdAt: -1 });

export const SupportMessage = mongoose.model("SupportMessage", supportSchema);
