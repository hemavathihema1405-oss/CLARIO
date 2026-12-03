import { useState } from "react";
import { Link } from "react-router-dom";
import { Hourglass, CheckCircle, Loader, BadgeCheck, History, Star } from "lucide-react";
import "../styles/RequestSections.css";

// The five customer sections. "history" holds everything that is finished (completed or rejected).
const TABS = [
  { key: "pending", label: "Pending", icon: Hourglass, empty: "No requests are waiting for review." },
  { key: "approved", label: "Approved", icon: CheckCircle, empty: "No approved requests are waiting to start." },
  { key: "ongoing", label: "Ongoing", icon: Loader, empty: "Nothing is in progress right now." },
  { key: "completed", label: "Completed", icon: BadgeCheck, empty: "No completed requests yet." },
  { key: "history", label: "History", icon: History, empty: "Completed and rejected requests will appear here." },
];

// "Accepted" is the stored status; customers read it as "Approved"
export const statusLabel = (status) => (status === "Accepted" ? "Approved" : status);

const formatDate = (value) => (value ? new Date(value).toLocaleDateString("en-IN") : "");

function ProgressBar({ value }) {
  const percent = Math.min(100, Math.max(0, Number(value) || 0));
  return (
    <div className="rs-progress" title={`${percent}% complete`}>
      <div
        className="rs-progress-track"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-label="Request progress"
      >
        <div className="rs-progress-fill" style={{ width: `${percent}%` }} />
      </div>
      <span>{percent}%</span>
    </div>
  );
}

function RequestCard({ request }) {
  const showProgress = ["Accepted", "In Progress", "Completed"].includes(request.status);

  return (
    <article className="rs-card">
      <div className="rs-card-top">
        <div>
          <span className="rs-id">{request.id}</span>
          <h4>{request.subject}</h4>
          <p className="rs-service">{request.service}</p>
        </div>
        <span className={`rs-badge ${request.status.toLowerCase().replace(" ", "-")}`}>
          {statusLabel(request.status)}
        </span>
      </div>

      {showProgress && <ProgressBar value={request.progress} />}

      <dl className="rs-meta">
        <div>
          <dt>Submitted</dt>
          <dd>{request.date}</dd>
        </div>
        {request.preferredCompletionDate && (
          <div>
            <dt>Needed by</dt>
            <dd>{formatDate(request.preferredCompletionDate)}</dd>
          </div>
        )}
        {request.budget !== undefined && request.budget !== null && (
          <div>
            <dt>Budget</dt>
            <dd>₹{Number(request.budget).toLocaleString("en-IN")}</dd>
          </div>
        )}
      </dl>

      {request.adminNote && (
        <p className={`rs-note ${request.status === "Rejected" ? "rejected" : ""}`}>
          <strong>{request.status === "Rejected" ? "Reason: " : "Note from our team: "}</strong>
          {request.adminNote}
        </p>
      )}

      {request.status === "Completed" && (
        <Link to="/feedback" className="rs-feedback">
          <Star size={15} /> Give feedback
        </Link>
      )}
    </article>
  );
}

// groups = { pending, approved, ongoing, completed, history } from GET /api/dashboard/customer
export default function RequestSections({ groups = {} }) {
  const [active, setActive] = useState("pending");
  const current = TABS.find((tab) => tab.key === active);
  const items = groups[active] || [];

  return (
    <div className="rs-wrap">
      <div className="rs-tabs" role="tablist">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={active === key}
            className={`rs-tab ${active === key ? "active" : ""}`}
            onClick={() => setActive(key)}
          >
            <Icon size={16} />
            {label}
            <span className="rs-count">{(groups[key] || []).length}</span>
          </button>
        ))}
      </div>

      {items.length > 0 ? (
        <div className="rs-list">
          {items.map((request) => (
            <RequestCard key={request.id} request={request} />
          ))}
        </div>
      ) : (
        <p className="rs-empty">
          {current.empty} <Link to="/explore-services">Explore services</Link>
        </p>
      )}
    </div>
  );
}
