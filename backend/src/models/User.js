import mongoose from "mongoose";
import { makeTransform } from "../utils/serialize.js";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 120,
    },
    phone: { type: String, trim: true, maxlength: 20, default: "" },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ["customer", "admin"], default: "customer" },
    passwordChangedAt: { type: Date },
    resetTokenHash: { type: String, select: false },
resetTokenExpires: { type: Date, select: false },
  },
  { timestamps: true, toJSON: { transform: makeTransform() } }
);

export const User = mongoose.model("User", userSchema);
