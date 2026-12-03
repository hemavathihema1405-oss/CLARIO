import { Notification } from "../models/Notification.js";
import { createWithCode } from "./codes.js";

// Notifications must never break the main action, so errors are only logged.
async function safeCreate(data) {
  try {
    await createWithCode(Notification, "NTF", data);
  } catch (error) {
    console.error("Notification failed:", error.message);
  }
}

export function notifyCustomer(user, { title, message, type = "admin-update", relatedId = "" }) {
  if (!user) return Promise.resolve();
  return safeCreate({
    audience: "customer",
    user: user._id,
    userEmail: user.email,
    title,
    message,
    type,
    relatedId,
  });
}

export function notifyAdmins({ title, message, type, relatedId = "" }) {
  return safeCreate({ audience: "admin", title, message, type, relatedId });
}
