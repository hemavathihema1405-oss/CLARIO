import mongoose from "mongoose";
import { makeTransform } from "../utils/serialize.js";

const notificationSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true },
    // "admin" notifications are shared by all admins, "customer" ones belong to one user
    audience: { type: String, enum: ["customer", "admin"], required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
    userEmail: { type: String, lowercase: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: { type: String, default: "admin-update" }, // request | complaint | support | feedback | admin-update
    relatedId: { type: String, default: "" },
    read: { type: Boolean, default: false },
  },
  { timestamps: true, toJSON: { transform: makeTransform({ withTime: true }) } }
);

notificationSchema.index({ createdAt: -1 });

export const Notification = mongoose.model("Notification", notificationSchema);
