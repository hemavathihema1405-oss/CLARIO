import mongoose from "mongoose";
import { makeTransform } from "../utils/serialize.js";

const feedbackSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    userEmail: { type: String, required: true, lowercase: true },
    customerName: { type: String, required: true },
    requestId: { type: String, required: true }, // e.g. CLR1234567
    service: { type: String, default: "" },
    subject: { type: String, default: "" },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comments: { type: String, required: true, trim: true, maxlength: 2000 },
  },
  { timestamps: true, toJSON: { transform: makeTransform() } }
);

// One feedback per customer per request
feedbackSchema.index({ user: 1, requestId: 1 }, { unique: true });
feedbackSchema.index({ createdAt: -1 });

export const Feedback = mongoose.model("Feedback", feedbackSchema);
