/* =========================================================
   CLARIO API CLIENT
   One place for every call to the backend.
   Set the server address in .env:  VITE_API_URL=http://localhost:5000/api
   ========================================================= */

const API_URL = import.meta.env?.VITE_API_URL || "http://localhost:5000/api";

const TOKEN_KEY = "clarioToken";
const USER_KEY = "clarioCurrentUser"; // same key App.jsx already uses for route protection

export const getToken = () => localStorage.getItem(TOKEN_KEY);

export const saveSession = (token, user) => {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
};

export const clearSession = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
};

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

async function request(path, { method = "GET", body, form = false, params } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body && !form) headers["Content-Type"] = "application/json";

  let url = `${API_URL}${path}`;
  if (params) {
    const query = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== "" && v !== "All")
    ).toString();
    if (query) url += `?${query}`;
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body ? (form ? body : JSON.stringify(body)) : undefined,
    });
  } catch {
    throw new ApiError("Cannot reach the server. Please try again.", 0);
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    /* empty body */
  }

  if (!response.ok) {
    // Token expired or account removed: drop the session so the user logs in again
    if (response.status === 401 && token) {
      clearSession();
      // expired or invalid login: go back to the login page
      if (!window.location.pathname.startsWith("/login")) {
        window.location.assign("/login");
      }
    }
    throw new ApiError(data?.message || "Something went wrong.", response.status, data?.details);
  }
  return data;
}

/* ---------------- AUTH ---------------- */
export const auth = {
  async login({ email, password, role }) {
    const data = await request("/auth/login", { method: "POST", body: { email, password, role } });
    saveSession(data.token, data.user);
    return data.user;

  },
  forgotPassword: (email) =>
  request("/auth/forgot-password", { method: "POST", body: { email } }),
checkResetToken: (token) =>
  request(`/auth/reset-password/${encodeURIComponent(token)}`),
resetPassword: (token, password, confirmPassword) =>
  request(`/auth/reset-password/${encodeURIComponent(token)}`, {
    method: "POST",
    body: { password, confirmPassword },
  }),
  async register({ name, email, phone, password, confirmPassword }) {
    return request("/auth/register", {
      method: "POST",
      body: { name, email, phone, password, confirmPassword },
    });
  },
  me: () => request("/auth/me").then((d) => d.user),
  logout() {
    clearSession();
  },
};

/* ---------------- PROFILE + CUSTOMERS ---------------- */
export const users = {
  updateProfile: ({ name, phone }) =>
    request("/users/me", { method: "PUT", body: { name, phone } }).then((d) => {
      const token = getToken();
      if (token) saveSession(token, d.user);
      return d.user;
    }),
  changePassword: ({ currentPassword, newPassword }) =>
    request("/users/me/password", {
      method: "PUT",
      body: { currentPassword, newPassword },
    }).then((data) => {
      // the old token stops working after a password change, so keep the fresh one
      if (data.token) saveSession(data.token, data.user);
      return data;
    }),
  // admin
  list: (search) => request("/users", { params: { search } }).then((d) => d.customers),
  get: (id) => request(`/users/${id}`),
  remove: (id) => request(`/users/${id}`, { method: "DELETE" }),
};

/* ---------------- SERVICES ---------------- */
export const services = {
  list: () => request("/services").then((d) => d.services),
  // public details page, e.g. bySlug("web-development") - works without logging in
  bySlug: (slug) => request(`/services/slug/${slug}`).then((d) => d.service),
  create: (service) => request("/services", { method: "POST", body: service }).then((d) => d.service),
  update: (id, service) =>
    request(`/services/${id}`, { method: "PUT", body: service }).then((d) => d.service),
  toggle: (id) => request(`/services/${id}/toggle`, { method: "PATCH" }).then((d) => d.service),
  remove: (id) => request(`/services/${id}`, { method: "DELETE" }),
};

/* ---------------- SERVICE REQUESTS ---------------- */
export const requests = {
  list: (filters) => request("/requests", { params: filters }).then((d) => d.requests),
  get: (id) => request(`/requests/${id}`).then((d) => d.request),
  // `file` is an optional File object from <input type="file">
  create({
    service,
    subject,
    description,
    priority,
    budget,
    preferredCompletionDate,
    additionalRequirements,
    submissionKey,
    file,
  }) {
    const form = new FormData();
    form.append("service", service);
    form.append("subject", subject);
    form.append("description", description);
    if (priority) form.append("priority", priority);
    if (budget !== undefined && budget !== "") form.append("budget", budget);
    if (preferredCompletionDate) form.append("preferredCompletionDate", preferredCompletionDate);
    if (additionalRequirements) form.append("additionalRequirements", additionalRequirements);
    if (submissionKey) form.append("submissionKey", submissionKey);
    if (file) form.append("file", file);
    return request("/requests", { method: "POST", body: form, form: true }).then((d) => d.request);
  },
  async downloadAttachment(id, fileName = "attachment") {
    const response = await fetch(`${API_URL}/requests/${id}/attachment`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    if (!response.ok) throw new ApiError("Could not download the file.", response.status);
    const link = document.createElement("a");
    link.href = URL.createObjectURL(await response.blob());
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(link.href);
  },
  // admin
  updateStatus: (id, status, adminNote) =>
    request(`/requests/${id}/status`, {
      method: "PATCH",
      body: adminNote ? { status, adminNote } : { status },
    }).then((d) => d.request),
  updateProgress: (id, progress) =>
    request(`/requests/${id}/progress`, { method: "PATCH", body: { progress } }).then(
      (d) => d.request
    ),
  remove: (id) => request(`/requests/${id}`, { method: "DELETE" }),
};

/* ---------------- COMPLAINTS ---------------- */
export const complaints = {
  list: (filters) => request("/complaints", { params: filters }).then((d) => d.complaints),
  create: (data) => request("/complaints", { method: "POST", body: data }).then((d) => d.complaint),
  remove: (id) => request(`/complaints/${id}`, { method: "DELETE" }),
  // admin
  updateStatus: (id, status) =>
    request(`/complaints/${id}/status`, { method: "PATCH", body: { status } }).then(
      (d) => d.complaint
    ),
};

/* ---------------- FEEDBACK ---------------- */
export const feedback = {
  list: (filters) => request("/feedback", { params: filters }),
  eligibleRequests: () => request("/feedback/eligible-requests").then((d) => d.requests),
  create: ({ requestId, rating, comments }) =>
    request("/feedback", { method: "POST", body: { requestId, rating, comments } }).then(
      (d) => d.feedback
    ),
  remove: (id) => request(`/feedback/${id}`, { method: "DELETE" }),
};

/* ---------------- SUPPORT MESSAGES ---------------- */
export const support = {
  list: (filters) => request("/support", { params: filters }).then((d) => d.messages),
  create: ({ subject, category, message }) =>
    request("/support", { method: "POST", body: { subject, category, message } }).then(
      (d) => d.supportMessage
    ),
  remove: (id) => request(`/support/${id}`, { method: "DELETE" }),
  // admin
  updateStatus: (id, status) =>
    request(`/support/${id}/status`, { method: "PATCH", body: { status } }).then(
      (d) => d.supportMessage
    ),
};

/* ---------------- NOTIFICATIONS (customer and admin) ---------------- */
export const notifications = {
  list: () => request("/notifications"),
  unreadCount: () => request("/notifications/unread-count").then((d) => d.unread),
  markRead: (id) => request(`/notifications/${id}/read`, { method: "PATCH" }),
  markAllRead: () => request("/notifications/read-all", { method: "PATCH" }),
  remove: (id) => request(`/notifications/${id}`, { method: "DELETE" }),
  clear: () => request("/notifications", { method: "DELETE" }),
};

/* ---------------- DASHBOARDS + REPORTS ---------------- */
export const dashboard = {
  customer: () => request("/dashboard/customer"),
  admin: () => request("/dashboard/admin"),
};

export default { auth, users, services, requests, complaints, feedback, support, notifications, dashboard };
