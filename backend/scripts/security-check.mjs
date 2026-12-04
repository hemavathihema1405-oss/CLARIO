/* =====================================================================
   CLARIO - AUTHENTICATION & AUTHORIZATION CHECK
   Runs real requests against your running backend and reports PASS / FAIL.

   1. Start the backend:        npm run dev
   2. In another terminal:      npm run security-check

   It creates two temporary customers, tests them against each other and
   against the admin account from your .env, then deletes them again.
   Login/register are rate limited (20 per 15 minutes), so run it once
   and wait before running it again.
   ===================================================================== */
import "dotenv/config";
import crypto from "node:crypto";

const API = process.env.API_URL || `http://localhost:${process.env.PORT || 5000}/api`;
const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

let passed = 0;
let failed = 0;
const failures = [];

function check(name, condition, detail = "") {
  if (condition) {
    passed += 1;
    console.log(`  PASS  ${name}`);
  } else {
    failed += 1;
    failures.push(name);
    console.log(`  FAIL  ${name}${detail ? "  ->  " + detail : ""}`);
  }
}

async function call(method, path, { token, body, raw } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body && !raw) headers["Content-Type"] = "application/json";

  const response = await fetch(API + path, {
    method,
    headers,
    body: body ? (raw ? body : JSON.stringify(body)) : undefined,
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    /* no body */
  }
  return { status: response.status, data };
}

const section = (title) => console.log(`\n${title}`);
const random = () => crypto.randomBytes(4).toString("hex");
const futureDate = (days) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
const pastDate = (days) => new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);

function fakeToken(payload) {
  const enc = (obj) => Buffer.from(JSON.stringify(obj)).toString("base64url");
  return `${enc({ alg: "none", typ: "JWT" })}.${enc(payload)}.`;
}

async function main() {
  console.log(`Testing ${API}\n`);

  const health = await call("GET", "/health").catch(() => null);
  if (!health || health.status !== 200) {
    console.log("Cannot reach the backend. Start it first with: npm run dev");
    process.exit(1);
  }
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.log("ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env");
    process.exit(1);
  }

  const password = "TestPass123";
  const emailA = `check-a-${random()}@example.com`;
  const emailB = `check-b-${random()}@example.com`;
  const emailC = `check-c-${random()}@example.com`;

  // ------------------------------------------------------------------
  section("1. Registration and login");
  const regA = await call("POST", "/auth/register", {
    body: { name: "Check A", email: emailA, phone: "9876543210", password },
  });
  if (regA.status === 429) {
    console.log("Rate limited. Wait 15 minutes and run again.");
    process.exit(1);
  }
  check("Customer A can register", regA.status === 201, `status ${regA.status}`);

  const regB = await call("POST", "/auth/register", {
    body: { name: "Check B", email: emailB, phone: "9876543211", password },
  });
  check("Customer B can register", regB.status === 201, `status ${regB.status}`);

  const duplicate = await call("POST", "/auth/register", {
    body: { name: "Check A", email: emailA, password },
  });
  check("Duplicate email is rejected", duplicate.status === 409, `status ${duplicate.status}`);

  const escalate = await call("POST", "/auth/register", {
    body: { name: "Sneaky", email: emailC, password, role: "admin" },
  });
  check(
    "Registering with role=admin still creates a CUSTOMER",
    escalate.status === 201 && escalate.data?.user?.role === "customer",
    `role was ${escalate.data?.user?.role}`
  );

  const loginA = await call("POST", "/auth/login", { body: { email: emailA, password } });
  const loginB = await call("POST", "/auth/login", { body: { email: emailB, password } });
  const tokenA = loginA.data?.token;
  const tokenB = loginB.data?.token;
  check("Customer login returns a token and role=customer", Boolean(tokenA) && loginA.data?.user?.role === "customer");

  const loginAdmin = await call("POST", "/auth/login", {
    body: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
  });
  const tokenAdmin = loginAdmin.data?.token;
  check(
    "Admin logs in on the SAME login (no role chosen) and gets role=admin",
    Boolean(tokenAdmin) && loginAdmin.data?.user?.role === "admin",
    `status ${loginAdmin.status}`
  );
  if (!tokenAdmin) {
    console.log("\nAdmin login failed, so the remaining tests cannot run. Check ADMIN_EMAIL / ADMIN_PASSWORD.");
    process.exit(1);
  }

  const wrongPassword = await call("POST", "/auth/login", { body: { email: emailA, password: "WrongPass999" } });
  const unknownEmail = await call("POST", "/auth/login", { body: { email: `nobody-${random()}@example.com`, password } });
  check("Wrong password is rejected (401)", wrongPassword.status === 401);
  check(
    "Wrong password and unknown email give the SAME message",
    wrongPassword.data?.message === unknownEmail.data?.message
  );

  const injection = await call("POST", "/auth/login", { body: { email: { $ne: "" }, password: { $ne: "" } } });
  check("Login query-injection attempt is rejected (400)", injection.status === 400, `status ${injection.status}`);

  const roleMismatch = await call("POST", "/auth/login", { body: { email: emailA, password, role: "admin" } });
  check("Customer cannot log in claiming the admin role", roleMismatch.status === 401);

  const hash = (loginA.data?.user && JSON.stringify(loginA.data.user)) || "";
  check("Password / hash is never returned in the user object", !/password/i.test(hash));

  // ------------------------------------------------------------------
  section("2. Authentication: protected endpoints need a valid login");
  const protectedPaths = [
    "/auth/me", "/requests", "/complaints", "/feedback", "/support",
    "/notifications", "/dashboard/customer", "/dashboard/admin", "/users",
  ];
  for (const path of protectedPaths) {
    const result = await call("GET", path);
    check(`GET ${path} without a token -> 401`, result.status === 401, `status ${result.status}`);
  }

  const garbage = await call("GET", "/auth/me", { token: "not.a.token" });
  check("Garbage token -> 401", garbage.status === 401);

  const unsigned = await call("GET", "/auth/me", {
    token: fakeToken({ sub: loginAdmin.data.user.id, role: "admin", iat: Math.floor(Date.now() / 1000) }),
  });
  check("Unsigned ('alg: none') admin token -> 401", unsigned.status === 401, `status ${unsigned.status}`);

  const parts = tokenA.split(".");
  const forgedPayload = Buffer.from(
    JSON.stringify({ ...JSON.parse(Buffer.from(parts[1], "base64url").toString()), role: "admin" })
  ).toString("base64url");
  const tampered = await call("GET", "/dashboard/admin", { token: `${parts[0]}.${forgedPayload}.${parts[2]}` });
  check("Token with a tampered role -> 401", tampered.status === 401, `status ${tampered.status}`);

  // ------------------------------------------------------------------
  section("3. Authorization: a customer cannot use admin features");
  const adminPaths = [
    ["GET", "/users"], ["GET", "/dashboard/admin"],
    ["POST", "/services", { name: "Hack", description: "x", category: "x", price: 1 }],
  ];
  for (const [method, path, body] of adminPaths) {
    const result = await call(method, path, { token: tokenA, body });
    check(`Customer ${method} ${path} -> 403`, result.status === 403, `status ${result.status}`);
  }

  const mePath = await call("GET", "/auth/me", { token: tokenA });
  const customerId = mePath.data?.user?.id;
  const deleteUser = await call("DELETE", `/users/${customerId}`, { token: tokenA });
  check("Customer cannot delete accounts (403)", deleteUser.status === 403);

  const services = await call("GET", "/services", { token: tokenA });
  const serviceName = services.data?.services?.[0]?.name;
  const servicePrice = services.data?.services?.[0]?.price ?? 0;
  check("Customers can read the active services list", Boolean(serviceName));

  // ------------------------------------------------------------------
  section("4. Authorization: customers cannot see each other's data");
  const created = await call("POST", "/requests", {
    token: tokenA,
    body: {
      service: serviceName,
      subject: "Security check",
      description: "Created by security-check",
      priority: "Low",
      budget: servicePrice + 1000,
      preferredCompletionDate: futureDate(30),
    },
  });
  const requestId = created.data?.request?.id;
  check("Customer A can create a request", created.status === 201 && Boolean(requestId), `status ${created.status}`);

  const complaint = await call("POST", "/complaints", {
    token: tokenA,
    body: { category: "Service Quality", subject: "Security check", description: "Created by security-check", priority: "Low" },
  });
  const complaintId = complaint.data?.complaint?.id;
  check("Customer A can create a complaint", complaint.status === 201 && Boolean(complaintId));

  const bList = await call("GET", "/requests", { token: tokenB });
  check("Customer B's request list does NOT contain A's request",
    bList.status === 200 && !bList.data.requests.some((r) => r.id === requestId));

  const bOpen = await call("GET", `/requests/${requestId}`, { token: tokenB });
  check("Customer B cannot open A's request by id (404)", bOpen.status === 404, `status ${bOpen.status}`);

  const bAttachment = await call("GET", `/requests/${requestId}/attachment`, { token: tokenB });
  check("Customer B cannot download A's attachment", [403, 404].includes(bAttachment.status));

  const bStatus = await call("PATCH", `/requests/${requestId}/status`, { token: tokenB, body: { status: "Completed" } });
  check("Customer B cannot change A's request status (403)", bStatus.status === 403);

  const aStatus = await call("PATCH", `/requests/${requestId}/status`, { token: tokenA, body: { status: "Completed" } });
  check("Customer A cannot change their OWN status either (403)", aStatus.status === 403);

  const bDeleteComplaint = await call("DELETE", `/complaints/${complaintId}`, { token: tokenB });
  check("Customer B cannot delete A's complaint (404)", bDeleteComplaint.status === 404, `status ${bDeleteComplaint.status}`);

  const filterTrick = await call("GET", "/requests?status[$ne]=zzz&userEmail[$ne]=zzz", { token: tokenB });
  check("Query-operator tricks do not expose other customers' data",
    filterTrick.status === 200 && !filterTrick.data.requests.some((r) => r.id === requestId));

  const feedbackEarly = await call("POST", "/feedback", {
    token: tokenA, body: { requestId, rating: 5, comments: "too early" },
  });
  check("Feedback is refused for a request that is not Completed (400)", feedbackEarly.status === 400, `status ${feedbackEarly.status}`);

  // ------------------------------------------------------------------
  section("5. Admin can manage everything, and customers are notified");
  const adminList = await call("GET", "/requests", { token: tokenAdmin });
  check("Admin sees all customers' requests",
    adminList.status === 200 && adminList.data.requests.some((r) => r.id === requestId));

  const skipApproval = await call("PATCH", `/requests/${requestId}/status`, { token: tokenAdmin, body: { status: "Completed" } });
  check("Admin cannot skip approval: Pending -> Completed is refused (409)", skipApproval.status === 409, `status ${skipApproval.status}`);

  const approveFirst = await call("PATCH", `/requests/${requestId}/status`, { token: tokenAdmin, body: { status: "Accepted" } });
  check("Admin can approve a pending request", approveFirst.status === 200 && approveFirst.data?.request?.status === "Accepted", `status ${approveFirst.status}`);

  const adminStatus = await call("PATCH", `/requests/${requestId}/status`, { token: tokenAdmin, body: { status: "Completed" } });
  check("Admin can then complete it", adminStatus.status === 200 && adminStatus.data?.request?.status === "Completed", `status ${adminStatus.status}`);

  const aNotifications = await call("GET", "/notifications", { token: tokenA });
  const statusNote = aNotifications.data?.notifications?.find((n) => n.title === "Service Request Updated");
  check("Customer A was notified of the status change", Boolean(statusNote));

  const bNotifications = await call("GET", "/notifications", { token: tokenB });
  check("Customer B did NOT receive A's notifications",
    bNotifications.status === 200 && bNotifications.data.notifications.length === 0);

  if (statusNote) {
    const bRead = await call("PATCH", `/notifications/${statusNote.id}/read`, { token: tokenB });
    check("Customer B cannot mark A's notification as read (404)", bRead.status === 404, `status ${bRead.status}`);
  }

  const adminNotifications = await call("GET", "/notifications", { token: tokenAdmin });
  check("Admin sees the 'New Service Request' notification",
    adminNotifications.data?.notifications?.some((n) => n.title === "New Service Request" && n.relatedId === requestId));

  const feedbackOk = await call("POST", "/feedback", {
    token: tokenA, body: { requestId, rating: 5, comments: "Great service" },
  });
  check("Feedback is accepted once the request is Completed", feedbackOk.status === 201, `status ${feedbackOk.status}`);

  const feedbackTwice = await call("POST", "/feedback", {
    token: tokenA, body: { requestId, rating: 4, comments: "Again" },
  });
  check("A second feedback for the same request is refused (409)", feedbackTwice.status === 409, `status ${feedbackTwice.status}`);

  // ------------------------------------------------------------------
  section("6. Password change signs old tokens out");
  await new Promise((resolve) => setTimeout(resolve, 1100)); // tokens are timestamped in whole seconds
  const change = await call("PUT", "/users/me/password", {
    token: tokenA, body: { currentPassword: password, newPassword: "NewTestPass456" },
  });
  check("Customer can change their password", change.status === 200, `status ${change.status}`);

  await new Promise((resolve) => setTimeout(resolve, 1100));
  const oldToken = await call("GET", "/auth/me", { token: tokenA });
  check("The OLD token stops working after a password change (401)", oldToken.status === 401, `status ${oldToken.status}`);

  const newToken = await call("GET", "/auth/me", { token: change.data?.token });
  check("The NEW token returned by the change works", newToken.status === 200, `status ${newToken.status}`);

  const oldPasswordLogin = await call("POST", "/auth/login", { body: { email: emailA, password } });
  check("The old password no longer logs in", oldPasswordLogin.status === 401);

  // ------------------------------------------------------------------
  section("7. Public service pages: open to visitors, but only for active services");
  const publicList = await call("GET", "/services");
  const publicServices = publicList.data?.services || [];
  check("GET /services works without a token (200)", publicList.status === 200 && publicServices.length > 0, `status ${publicList.status}`);
  check("Public list contains only active services", publicServices.every((s) => s.active === true));
  check(
    "Public service data hides internal fields (timestamps)",
    publicServices.every((s) => !("createdAt" in s) && !("updatedAt" in s))
  );
  check("Every public service has a page address (slug)", publicServices.every((s) => Boolean(s.slug)));

  const firstSlug = publicServices[0]?.slug;
  const detail = await call("GET", `/services/slug/${firstSlug}`);
  check("GET /services/slug/:slug works without a token (200)", detail.status === 200 && detail.data?.service?.slug === firstSlug, `status ${detail.status}`);

  const missing = await call("GET", `/services/slug/no-such-service-${random()}`);
  check("Unknown service page -> 404", missing.status === 404, `status ${missing.status}`);

  const badSlug = await call("GET", "/services/slug/..%2F..%2Fetc%2Fpasswd");
  check("Malformed service address is rejected (400/404)", [400, 404].includes(badSlug.status), `status ${badSlug.status}`);

  const hidden = await call("POST", "/services", {
    token: tokenAdmin,
    body: {
      name: `Check Service ${random()}`,
      description: "Temporary service created by security-check",
      category: "Test",
      price: 1000,
      objective: "Check objective",
      duration: "1-2 Days",
      icon: "wrench",
      active: false,
    },
  });
  const hiddenService = hidden.data?.service;
  check(
    "Admin can create a service with the new fields",
    hidden.status === 201 && hiddenService?.objective === "Check objective" && hiddenService?.duration === "1-2 Days" && Boolean(hiddenService?.slug),
    `status ${hidden.status}`
  );

  if (hiddenService) {
    const hiddenPage = await call("GET", `/services/slug/${hiddenService.slug}`);
    check("An INACTIVE service page is not public (404)", hiddenPage.status === 404, `status ${hiddenPage.status}`);

    const hiddenList = await call("GET", "/services");
    check("An inactive service is missing from the public list", !hiddenList.data?.services?.some((s) => s.id === hiddenService.id));

    const hiddenRequest = await call("POST", "/requests", {
      token: tokenB,
      body: {
        service: hiddenService.name,
        subject: "Inactive service",
        description: "Trying to request an inactive service",
        budget: 5000,
        preferredCompletionDate: futureDate(10),
      },
    });
    check("A request for an inactive service is refused (400)", hiddenRequest.status === 400, `status ${hiddenRequest.status}`);

    const customerEdit = await call("PUT", `/services/${hiddenService.id}`, {
      token: tokenB,
      body: { name: "Changed", description: "x", category: "x", price: 1 },
    });
    check("Customer cannot edit a service (403)", customerEdit.status === 403, `status ${customerEdit.status}`);

    await call("DELETE", `/services/${hiddenService.id}`, { token: tokenAdmin });
  }

  // ------------------------------------------------------------------
  section("8. Request form rules and duplicate-submit protection");
  const chosen = publicServices[0];
  const goodBody = (extra = {}) => ({
    service: chosen.name,
    subject: `Form check ${random()}`,
    description: "A project description that is long enough",
    priority: "Medium",
    budget: chosen.price + 500,
    preferredCompletionDate: futureDate(20),
    ...extra,
  });

  const noAuthPost = await call("POST", "/requests", { body: goodBody() });
  check("POST /requests without a token -> 401", noAuthPost.status === 401, `status ${noAuthPost.status}`);

  const adminPost = await call("POST", "/requests", { token: tokenAdmin, body: goodBody() });
  check("Admin cannot submit a customer request (403)", adminPost.status === 403, `status ${adminPost.status}`);

  const noBudget = await call("POST", "/requests", { token: tokenB, body: goodBody({ budget: "" }) });
  check("Missing budget is rejected (400)", noBudget.status === 400, `status ${noBudget.status}`);

  const lowBudget = await call("POST", "/requests", { token: tokenB, body: goodBody({ budget: Math.max(chosen.price - 1, 0) }) });
  check("Budget below the starting price is rejected (400)", chosen.price === 0 || lowBudget.status === 400, `status ${lowBudget.status}`);

  const negBudget = await call("POST", "/requests", { token: tokenB, body: goodBody({ budget: -5 }) });
  check("Negative budget is rejected (400)", negBudget.status === 400, `status ${negBudget.status}`);

  const objectBudget = await call("POST", "/requests", { token: tokenB, body: goodBody({ budget: { $gt: 0 } }) });
  check("Budget sent as a query-operator object is rejected (400)", objectBudget.status === 400, `status ${objectBudget.status}`);

  const noDate = await call("POST", "/requests", { token: tokenB, body: goodBody({ preferredCompletionDate: "" }) });
  check("Missing completion date is rejected (400)", noDate.status === 400, `status ${noDate.status}`);

  const oldDate = await call("POST", "/requests", { token: tokenB, body: goodBody({ preferredCompletionDate: pastDate(10) }) });
  check("Completion date in the past is rejected (400)", oldDate.status === 400, `status ${oldDate.status}`);

  const fakeDate = await call("POST", "/requests", { token: tokenB, body: goodBody({ preferredCompletionDate: "2026-02-31" }) });
  check("Impossible date (31 February) is rejected (400)", fakeDate.status === 400, `status ${fakeDate.status}`);

  const shortText = await call("POST", "/requests", { token: tokenB, body: goodBody({ description: "short" }) });
  check("Too-short description is rejected (400)", shortText.status === 400, `status ${shortText.status}`);

  const hugeText = await call("POST", "/requests", { token: tokenB, body: goodBody({ additionalRequirements: "x".repeat(2001) }) });
  check("Over-long additional requirements are rejected (400)", hugeText.status === 400, `status ${hugeText.status}`);

  const badKey = await call("POST", "/requests", { token: tokenB, body: goodBody({ submissionKey: "short" }) });
  check("Malformed submission id is rejected (400)", badKey.status === 400, `status ${badKey.status}`);

  const key = `check-${crypto.randomUUID()}`;
  const subject = `Duplicate check ${random()}`;
  const first = await call("POST", "/requests", { token: tokenB, body: goodBody({ subject, submissionKey: key }) });
  check("A valid request with all new fields is created (201)", first.status === 201 && first.data?.request?.budget === chosen.price + 500, `status ${first.status}`);
  check("The new request starts as Pending with 0% progress", first.data?.request?.status === "Pending" && first.data?.request?.progress === 0);
  check("The submission key is never sent back to the browser", !JSON.stringify(first.data || {}).includes(key));

  const again = await call("POST", "/requests", { token: tokenB, body: goodBody({ subject, submissionKey: key }) });
  check(
    "Sending the SAME form twice returns the first request (no duplicate)",
    again.status === 200 && again.data?.request?.id === first.data?.request?.id,
    `status ${again.status}`
  );

  const raceKey = `check-${crypto.randomUUID()}`;
  const raceSubject = `Race check ${random()}`;
  const [raceOne, raceTwo] = await Promise.all([
    call("POST", "/requests", { token: tokenB, body: goodBody({ subject: raceSubject, submissionKey: raceKey }) }),
    call("POST", "/requests", { token: tokenB, body: goodBody({ subject: raceSubject, submissionKey: raceKey }) }),
  ]);
  const raceIds = new Set([raceOne.data?.request?.id, raceTwo.data?.request?.id]);
  check(
    "Two identical submits at the same moment produce ONE request",
    raceIds.size === 1 && !raceIds.has(undefined),
    `statuses ${raceOne.status}/${raceTwo.status}`
  );

  const sameTitle = await call("POST", "/requests", {
    token: tokenB,
    body: goodBody({ subject, submissionKey: `check-${crypto.randomUUID()}` }),
  });
  check("Same open request title for the same service is refused (409)", sameTitle.status === 409, `status ${sameTitle.status}`);

  const bAll = await call("GET", "/requests", { token: tokenB });
  const copies = (bAll.data?.requests || []).filter((r) => r.subject === subject || r.subject === raceSubject);
  check("Exactly two requests were stored for the duplicate tests", copies.length === 2, `found ${copies.length}`);

  if (change.data?.token) {
    const otherCustomer = await call("POST", "/requests", {
      token: change.data.token,
      body: goodBody({ subject: `Key scope check ${random()}`, submissionKey: key }),
    });
    check(
      "The same submission key used by ANOTHER customer makes their own request (keys are per customer)",
      otherCustomer.status === 201 && otherCustomer.data?.request?.id !== first.data?.request?.id,
      `status ${otherCustomer.status}`
    );
  }

  // ------------------------------------------------------------------
  section("9. Customer dashboard sections (pending / approved / ongoing / completed / history)");
  const keys = ["pending", "approved", "ongoing", "completed", "history"];

  const adminOnCustomer = await call("GET", "/dashboard/customer", { token: tokenAdmin });
  check("Admin cannot use the customer dashboard (403)", adminOnCustomer.status === 403, `status ${adminOnCustomer.status}`);

  let board = await call("GET", "/dashboard/customer", { token: tokenB });
  check("Customer dashboard returns all five sections", board.status === 200 && keys.every((k) => Array.isArray(board.data?.groups?.[k])), `status ${board.status}`);

  const everyItem = (groups) => keys.flatMap((k) => groups?.[k] || []);
  check("Dashboard contains ONLY this customer's requests", everyItem(board.data?.groups).every((r) => r.userEmail === emailB));
  check("Another customer's request never appears on the dashboard", !everyItem(board.data?.groups).some((r) => r.id === requestId));
  check("A new request shows under Pending", board.data?.groups?.pending?.some((r) => r.id === first.data?.request?.id));

  const sectionOf = (groups, id, key) => groups?.[key]?.find((r) => r.id === id);
  const targetId = first.data?.request?.id;

  await call("PATCH", `/requests/${targetId}/status`, { token: tokenAdmin, body: { status: "Accepted" } });
  board = await call("GET", "/dashboard/customer", { token: tokenB });
  check("After approval the request moves to Approved", Boolean(sectionOf(board.data?.groups, targetId, "approved")) && !sectionOf(board.data?.groups, targetId, "pending"));

  await call("PATCH", `/requests/${targetId}/progress`, { token: tokenAdmin, body: { progress: 40 } });
  board = await call("GET", "/dashboard/customer", { token: tokenB });
  check("After a progress update it moves to Ongoing with its percentage", sectionOf(board.data?.groups, targetId, "ongoing")?.progress === 40);

  await call("PATCH", `/requests/${targetId}/status`, { token: tokenAdmin, body: { status: "Completed" } });
  board = await call("GET", "/dashboard/customer", { token: tokenB });
  check(
    "When completed it shows in Completed and History at 100%",
    sectionOf(board.data?.groups, targetId, "completed")?.progress === 100 && Boolean(sectionOf(board.data?.groups, targetId, "history"))
  );

  const total = board.data?.stats?.totalRequests;
  const counted = ["pendingRequests", "approvedRequests", "ongoingRequests", "completedRequests", "rejectedRequests"].reduce((sum, k) => sum + (board.data?.stats?.[k] || 0), 0);
  check("Section counts add up to the total", total === counted, `total ${total}, counted ${counted}`);

  // ------------------------------------------------------------------
  section("10. Admin rules: status moves, rejection reason, progress, service edits");
  const makeRequest = async (label, serviceName = chosen.name, price = chosen.price) =>
    call("POST", "/requests", {
      token: tokenB,
      body: goodBody({ service: serviceName, budget: price + 500, subject: `${label} ${random()}` }),
    });

  const flow = await makeRequest("Admin flow");
  const flowId = flow.data?.request?.id;
  check("Setup: customer creates a request for the admin tests", flow.status === 201 && Boolean(flowId), `status ${flow.status}`);
  const status = (id, body, token = tokenAdmin) => call("PATCH", `/requests/${id}/status`, { token, body });
  const progress = (id, value, token = tokenAdmin) => call("PATCH", `/requests/${id}/progress`, { token, body: { progress: value } });

  check("Pending -> In Progress is refused (409)", (await status(flowId, { status: "In Progress" })).status === 409);
  check("Progress cannot be set before approval (400)", (await progress(flowId, 20)).status === 400);
  check("Rejecting without a reason is refused (400)", (await status(flowId, { status: "Rejected" })).status === 400);
  check("Rejecting with a blank reason is refused (400)", (await status(flowId, { status: "Rejected", adminNote: "  " })).status === 400);
  check("A customer cannot update progress (403)", (await progress(flowId, 50, tokenB)).status === 403);

  const approved = await status(flowId, { status: "Accepted", adminNote: "We start Monday" });
  check("Approving with a note works and keeps the note", approved.status === 200 && approved.data?.request?.adminNote === "We start Monday");

  for (const bad of [101, -1, "abc", 12.5]) {
    const result = await progress(flowId, bad);
    check(`Invalid progress value ${JSON.stringify(bad)} is refused (400)`, result.status === 400, `status ${result.status}`);
  }

  const half = await progress(flowId, 50);
  check("Progress 50% moves the request to In Progress", half.status === 200 && half.data?.request?.status === "In Progress" && half.data?.request?.progress === 50);

  const done = await progress(flowId, 100);
  check("Progress 100% completes the request", done.status === 200 && done.data?.request?.status === "Completed" && done.data?.request?.progress === 100);

  check("A completed request cannot be reopened (409)", (await status(flowId, { status: "Accepted" })).status === 409);
  check("A completed request cannot take more progress (400)", (await progress(flowId, 10)).status === 400);

  const doomed = await makeRequest("Reject flow");
  const doomedId = doomed.data?.request?.id;
  const rejected = await status(doomedId, { status: "Rejected", adminNote: "Outside our current scope" });
  check(
    "Rejecting with a reason works (progress 0, reason saved)",
    rejected.status === 200 && rejected.data?.request?.status === "Rejected" && rejected.data?.request?.adminNote === "Outside our current scope",
    `status ${rejected.status}`
  );
  check("A rejected request cannot be approved later (409)", (await status(doomedId, { status: "Accepted" })).status === 409);
  const rejectedBoard = await call("GET", "/dashboard/customer", { token: tokenB });
  check(
    "The customer sees the rejection and its reason under History",
    rejectedBoard.data?.groups?.history?.some((r) => r.id === doomedId && r.adminNote === "Outside our current scope")
  );

  // ---- service editing with the new fields
  const editable = await call("POST", "/services", {
    token: tokenAdmin,
    body: { name: `Edit Check ${random()}`, description: "Temporary service", category: "Test", price: 1000, objective: "Old objective", duration: "1 Day", icon: "cloud" },
  });
  const editableService = editable.data?.service;
  check("Setup: admin creates a temporary service", editable.status === 201 && Boolean(editableService?.id), `status ${editable.status}`);

  if (editableService) {
    const put = (body) => call("PUT", `/services/${editableService.id}`, { token: tokenAdmin, body: { name: editableService.name, description: "Temporary service", category: "Test", price: 1000, ...body } });

    check("Unknown icon is refused (400)", (await put({ icon: "<script>" })).status === 400);
    check("Over-long objective is refused (400)", (await put({ objective: "x".repeat(301) })).status === 400);
    check("Over-long duration is refused (400)", (await put({ duration: "x".repeat(41) })).status === 400);
    check("Negative price is refused (400)", (await put({ price: -1 })).status === 400);

    const edited = await put({ objective: "New objective", duration: "2-3 Days", icon: "shield" });
    check(
      "Admin can edit objective, duration and icon",
      edited.status === 200 && edited.data?.service?.objective === "New objective" && edited.data?.service?.duration === "2-3 Days" && edited.data?.service?.icon === "shield",
      `status ${edited.status}`
    );
    check("Editing keeps the page address (slug) unchanged", edited.data?.service?.slug === editableService.slug);

    const onService = await makeRequest("Rename flow", editableService.name, 1000);
    const onServiceId = onService.data?.request?.id;
    const renamed = await put({ name: `${editableService.name} Renamed` });
    check("Admin can rename a service", renamed.status === 200, `status ${renamed.status}`);

    const afterRename = await call("GET", `/requests/${onServiceId}`, { token: tokenB });
    check("Open requests follow the renamed service", afterRename.data?.request?.service === renamed.data?.service?.name);

    const blockedDelete = await call("DELETE", `/services/${editableService.id}`, { token: tokenAdmin });
    check("A service with an open request cannot be deleted (409)", blockedDelete.status === 409, `status ${blockedDelete.status}`);

    await status(onServiceId, { status: "Rejected", adminNote: "Test finished" });
    const freeDelete = await call("DELETE", `/services/${editableService.id}`, { token: tokenAdmin });
    check("Once its requests are closed the service can be deleted", freeDelete.status === 200, `status ${freeDelete.status}`);
  }

  // ------------------------------------------------------------------
  section("11. Forgot / reset password");
  const forgot = (mail) => call("POST", "/auth/forgot-password", { body: { email: mail } });
  const resetCall = (token, body) => call("POST", `/auth/reset-password/${token}`, { body });
  const NEW_PASSWORD = "NewPass456";

  const forgotUnknown = await forgot(`nobody-${random()}@example.com`);
  check(
    "Forgot password for an unknown email gives the standard answer (200)",
    forgotUnknown.status === 200 && forgotUnknown.data?.message?.startsWith("If an account exists"),
    `status ${forgotUnknown.status}`
  );

  const forgotKnown = await forgot(emailB);
  check(
    "A registered email gets the SAME answer (nobody can find out who has an account)",
    forgotKnown.status === 200 && forgotKnown.data?.message === forgotUnknown.data?.message,
    `status ${forgotKnown.status}`
  );

  check("Invalid email format is rejected (400)", (await forgot("not-an-email")).status === 400);

  const forgotAdmin = await forgot(ADMIN_EMAIL);
  check(
    "The admin email gets the standard answer and no reset token (admins are excluded)",
    forgotAdmin.status === 200 && forgotAdmin.data?.message === forgotUnknown.data?.message && !forgotAdmin.data?.devResetToken
  );

  const madeUp = "a".repeat(64);
  check("A made-up reset link is refused (400)", (await call("GET", `/auth/reset-password/${madeUp}`)).status === 400);
  check("A malformed reset link is refused (400)", (await call("GET", "/auth/reset-password/not-a-token")).status === 400);
  check(
    "Resetting with a made-up token is refused (400)",
    (await resetCall(madeUp, { password: NEW_PASSWORD, confirmPassword: NEW_PASSWORD })).status === 400
  );

  const resetToken = forgotKnown.data?.devResetToken;
  if (!resetToken) {
    console.log("  SKIP  Full reset flow. Start the backend with EXPOSE_RESET_TOKEN=true in .env to test it.");
  } else {
    check("A fresh reset link is accepted (200)", (await call("GET", `/auth/reset-password/${resetToken}`)).status === 200);

    const askedAgain = await forgot(emailB);
    check(
      "Asking again within a minute does not replace the first link",
      !askedAgain.data?.devResetToken && (await call("GET", `/auth/reset-password/${resetToken}`)).status === 200
    );

    check("Too-short new password is refused (400)", (await resetCall(resetToken, { password: "abc", confirmPassword: "abc" })).status === 400);
    check(
      "Mismatched passwords are refused (400)",
      (await resetCall(resetToken, { password: NEW_PASSWORD, confirmPassword: "Different789" })).status === 400
    );

    const resetDone = await resetCall(resetToken, { password: NEW_PASSWORD, confirmPassword: NEW_PASSWORD });
    check("A valid reset changes the password (200)", resetDone.status === 200, `status ${resetDone.status}`);

    check("The same link cannot be used twice (400)", (await resetCall(resetToken, { password: "Another789", confirmPassword: "Another789" })).status === 400);
    check("The used link is no longer valid (400)", (await call("GET", `/auth/reset-password/${resetToken}`)).status === 400);

    const oldLogin = await call("POST", "/auth/login", { body: { email: emailB, password } });
    check("The OLD password no longer works (401)", oldLogin.status === 401, `status ${oldLogin.status}`);

    const newLogin = await call("POST", "/auth/login", { body: { email: emailB, password: NEW_PASSWORD } });
    check("The NEW password works (200)", newLogin.status === 200 && Boolean(newLogin.data?.token), `status ${newLogin.status}`);

    const oldSession = await call("GET", "/auth/me", { token: tokenB });
    check("A login from before the reset is signed out (401)", oldSession.status === 401, `status ${oldSession.status}`);

    const notes = await call("GET", "/notifications", { token: newLogin.data?.token });
    check(
      "The customer is told their password was changed",
      JSON.stringify(notes.data || {}).includes("Password Changed")
    );
  }

  // ------------------------------------------------------------------
  section("12. Clean up the test accounts");
  for (const email of [emailA, emailB, emailC]) {
    const list = await call("GET", `/users?search=${encodeURIComponent(email)}`, { token: tokenAdmin });
    const user = list.data?.customers?.find((c) => c.email === email);
    if (user) await call("DELETE", `/users/${user.id}`, { token: tokenAdmin });
  }
  console.log("  Test accounts deleted.");

  // ------------------------------------------------------------------
  console.log(`\nResult: ${passed} passed, ${failed} failed`);
  if (failed) {
    console.log("\nFailed checks:");
    failures.forEach((name) => console.log(`  - ${name}`));
    process.exit(1);
  }
  console.log("All authentication and authorization checks passed.");
}

main().catch((error) => {
  console.error("Check could not finish:", error.message);
  process.exit(1);
});
