// Helpers for "log in, then come back to where you were".
// Only paths inside this site are accepted, so ?redirect=https://evil.com can never send anyone away.
export function safeRedirect(value) {
  if (typeof value !== "string") return null;
  if (!value.startsWith("/") || value.startsWith("//")) return null; // must be an in-site path
  if (value.includes("\\") || /[\u0000-\u001f]/.test(value)) return null;
  if (/^\/(login|register)(\/|\?|$)/.test(value)) return null; // avoid login loops
  return value;
}

export const withRedirect = (page, redirect) =>
  redirect ? `${page}?redirect=${encodeURIComponent(redirect)}` : page;
