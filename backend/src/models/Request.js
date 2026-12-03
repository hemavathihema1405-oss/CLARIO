import mongoose from "mongoose";
import { makeTransform } from "../utils/serialize.js";

export const REQUEST_STATUSES = ["Pending", "Accepted", "In Progress", "Completed", "Rejected"];
export const PRIORITIES = ["Low", "Medium", "High"];

const requestSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    userEmail: { type: String, required: true, lowercase: true },
    customerName: { type: String, required: true },
    service: { type: String, required: true, trim: true },
    subject: { type: String, required: true, trim: true, maxlength: 150 }, // the project title
    description: { type: String, required: true, trim: true, maxlength: 3000 },
    priority: { type: String, enum: PRIORITIES, default: "Medium" },
    // "Accepted" is shown to customers as "Approved"
    status: { type: String, enum: REQUEST_STATUSES, default: "Pending", index: true },

    budget: { type: Number, min: 0 },
    preferredCompletionDate: { type: Date },
    additionalRequirements: { type: String, trim: true, maxlength: 2000, default: "" },

    progress: { type: Number, min: 0, max: 100, default: 0 },
    adminNote: { type: String, trim: true, maxlength: 500, default: "" },

    // Random id created by the form when it opens. Sending the same id twice never makes two requests.
    submissionKey: { type: String, trim: true, maxlength: 64 },

    fileName: { type: String, default: "" },
    attachmentPath: { type: String, default: "" },
  },
  { timestamps: true, toJSON: { transform: makeTransform() } }
);

requestSchema.index({ createdAt: -1 });
// One request per submission key per customer (requests without a key are not affected)
requestSchema.index(
  { user: 1, submissionKey: 1 },
  { unique: true, partialFilterExpression: { submissionKey: { $type: "string" } } }
);

export const Request = mongoose.model("Request", requestSchema);
