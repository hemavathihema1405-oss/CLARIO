# Clario Backend (REST API)

Node.js + Express + MongoDB (Mongoose) + JWT. Built to match the Clario React frontend:
same ids (`CLR1234567`, `CMP…`, `FDB…`, `SUP…`, `NTF…`), same statuses, same field names.

## 1. Setup

```bash
cd backend
npm install
cp .env.example .env        # then edit .env (JWT_SECRET, MONGO_URI, ADMIN_PASSWORD)
npm run dev                 # http://localhost:5000
```

You need MongoDB: install it locally, or create a free cluster on MongoDB Atlas and paste its
connection string into `MONGO_URI`.

On first start the server creates the admin from `ADMIN_EMAIL` / `ADMIN_PASSWORD` and the four
default services. Check it works: open `http://localhost:5000/api/health`.

## 2. Roles

| Role | Can do |
|---|---|
| Visitor | Register, log in, view active services |
| Customer | Own requests, complaints, feedback, support messages, notifications, profile |
| Admin | Everything above for all customers, plus status updates, services, customers, reports |

## 3. Endpoints  (all under `/api`, JSON, `Authorization: Bearer <token>`)

**Auth**
- `POST /auth/register` `{name,email,phone,password}`
- `POST /auth/login` `{email,password,role}` → `{token,user}`
- `GET /auth/me`

**Profile / customers**
- `GET|PUT /users/me` `{name,phone}` · `PUT /users/me/password` `{currentPassword,newPassword}`
- Admin: `GET /users?search=` · `GET /users/:id` · `DELETE /users/:id` (also deletes their data)

**Services**
- `GET /services` (customers: active only, admin: all)
- Admin: `POST /services` · `PUT /services/:id` · `PATCH /services/:id/toggle` · `DELETE /services/:id`

**Service requests** (status: Pending, Accepted, In Progress, Completed, Rejected)
- `POST /requests` (JSON, or multipart with `file`, max 5 MB) · `GET /requests?status=&priority=&search=&page=&limit=`
- `GET /requests/:id` · `GET /requests/:id/attachment`
- Admin: `PATCH /requests/:id/status` `{status}` · `DELETE /requests/:id`

**Complaints** (status: Open, In Progress, Resolved)
- `POST /complaints` · `GET /complaints` · `GET /complaints/:id` · `DELETE /complaints/:id`
- Admin: `PATCH /complaints/:id/status`

**Feedback**
- `GET /feedback/eligible-requests` · `POST /feedback` `{requestId,rating,comments}` · `GET /feedback?rating=` · `DELETE /feedback/:id`
- Only for your own **Completed** requests, one review per request.

**Support messages** (status: Submitted, In Progress, Resolved)
- `POST /support` · `GET /support` · `DELETE /support/:id`
- Admin: `PATCH /support/:id/status`

**Notifications** (customers get their own, admins get the shared admin feed)
- `GET /notifications` · `GET /notifications/unread-count` · `PATCH /notifications/:id/read`
- `PATCH /notifications/read-all` · `DELETE /notifications/:id` · `DELETE /notifications`

**Dashboards / reports**
- `GET /dashboard/customer` · `GET /dashboard/admin` (totals, status counts, ratings, monthly requests, requests per service)

Notifications are created automatically: customer submits something → admins are notified;
admin changes a status → the customer is notified.

## 4. Connecting the frontend

`src/api/client.js` (included in the frontend zip) wraps every endpoint. Add to the frontend `.env`:
`VITE_API_URL=http://localhost:5000/api`

| Page | localStorage key replaced | Use |
|---|---|---|
| Login / Register | clarioUsers, clarioCurrentUser | `auth.login`, `auth.register` |
| Profile | clarioUsers | `users.updateProfile` |
| Requests, ServiceHistory | clarioRequests | `requests.list / create` |
| Complaints | clarioComplaints | `complaints.*` |
| Feedback | clarioFeedback | `feedback.*` |
| Support, SupportManagement | clarioSupportMessages | `support.*` |
| Notification | clarioNotifications, clarioAdminNotifications | `notifications.*` |
| ServiceCatalogue, ServiceManagement | clarioServices | `services.*` |
| CustomerManagement | clarioUsers | `users.list / remove` |
| Dashboard, AdminDashboard, AdminReports | all | `dashboard.customer / admin` |

Login example:
```js
import { auth } from "../api/client";
try {
  const user = await auth.login({ email, password, role });
  navigate(user.role === "admin" ? "/admin" : "/dashboard");
} catch (error) {
  setError(error.message);
}
```

## 5. Security built in
Passwords hashed with bcrypt · JWT auth · role checks on every route · customers can only read their own
records · input validation (zod) · rate limiting (stricter on login) · Helmet headers · CORS limited to
`CLIENT_URL` · file uploads limited by type and size, stored under random names, downloadable only by the
owner or an admin · generic login errors · no secrets in the repo.

## 6. Before going live
- Use a long random `JWT_SECRET` and a strong `ADMIN_PASSWORD`, `NODE_ENV=production`, HTTPS.
- Set `CLIENT_URL` to your real site, and `TRUST_PROXY=1` if behind a proxy.
- Keep `uploads/` on persistent storage (or move to S3/Cloudinary) and back up MongoDB.

## 7. Not included yet
Password reset by email, refresh tokens, real-time notifications (WebSocket), automated tests.
