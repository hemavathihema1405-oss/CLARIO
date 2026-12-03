import mongoose from "mongoose";
import { makeTransform } from "../utils/serialize.js";

const serviceSchema = new mongoose.Schema(
  {
    // page address, e.g. "web-development" (sparse so older records without one still load)
    slug: { type: String, unique: true, sparse: true, lowercase: true, trim: true },
    name: { type: String, required: true, unique: true, trim: true, maxlength: 80 },
    objective: { type: String, trim: true, maxlength: 300, default: "" },
    description: { type: String, required: true, trim: true, maxlength: 500 },
    category: { type: String, required: true, trim: true, maxlength: 50 },
    price: { type: Number, required: true, min: 0 }, // starting price
    duration: { type: String, trim: true, maxlength: 40, default: "" }, // e.g. "7–15 Days"
    icon: { type: String, trim: true, maxlength: 30, default: "" },
    active: { type: Boolean, default: true },
  },
  { timestamps: true, toJSON: { transform: makeTransform() } }
);

export const Service = mongoose.model("Service", serviceSchema);
