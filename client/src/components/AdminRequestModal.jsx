import { useState } from "react";
import { X, Download, Check, XCircle, CheckCircle, Gauge } from "lucide-react";
import { requests as requestsApi } from "../api/client";
import "../styles/AdminRequestModal.css";

const label = (status) => (status === "Accepted" ? "Approved" : status);
const rupees = (value) => `₹${Number(value).toLocaleString("en-IN")}`;

// Everything an admin needs to review one request and move it forward.
// The server decides which moves are allowed; this panel only offers the sensible ones.
export default function AdminRequestModal({ request, onClose, onChanged }) {
  const [note, setNote] = useState(request.adminNote || "");
  const [progress, setProgress] = useState(request.progress || 0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  const run = async (action, successText) => {
    if (busy) return;
    setBusy(true);
    setError("");
    setDone("");
    try {
      const updated = await action();
      onChanged(updated);
      setProgress(updated.progress || 0);
      setNote(updated.adminNote || "");
      setDone(successText);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const approve = () =>
    run(() => requestsApi.updateStatus(request.id, "Accepted", note.trim()), "Request approved. The customer was notified.");

  const reject = () => {
    if (note.trim().length < 3) {
      setError("Please give the customer a reason for rejecting this request.");
      return;
    }
    run(() => requestsApi.updateStatus(request.id, "Rejected", note.trim()), "Request rejected. The customer was notified.");
  };

  const saveProgress = () =>
    run(
      () => requestsApi.updateProgress(request.id, Number(progress)),
      Number(progress) === 100 ? "Progress set to 100%, so the request is now completed." : "Progress updated."
    );

  const complete = () =>
    run(() => requestsApi.updateStatus(request.id, "Completed"), "Request marked as completed.");

  const isPending = request.status === "Pending";
  const isWorking = request.status === "Accepted" || request.status === "In Progress";
  const isClosed = request.status === "Completed" || request.status === "Rejected";

  return (
    <div className="arm-overlay" role="dialog" aria-modal="true" aria-label={`Request ${request.id}`}>
      <div className="arm-modal">
        <header className="arm-header">
          <div>
            <span className="arm-id">{request.id}</span>
            <h2>{request.subject}</h2>
          </div>
          <span className={`arm-badge ${request.status.toLowerCase().replace(" ", "-")}`}>{label(request.status)}</span>
          <button type="button" className="arm-close" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </header>

        <div className="arm-body">
          <dl className="arm-grid">
            <div><dt>Customer</dt><dd>{request.customerName}<small>{request.userEmail}</small></dd></div>
            <div><dt>Service</dt><dd>{request.service}</dd></div>
            <div><dt>Priority</dt><dd>{request.priority}</dd></div>
            <div><dt>Submitted</dt><dd>{request.date}</dd></div>
            <div><dt>Budget</dt><dd>{request.budget != null ? rupees(request.budget) : "Not given"}</dd></div>
            <div>
              <dt>Needed by</dt>
              <dd>{request.preferredCompletionDate ? new Date(request.preferredCompletionDate).toLocaleDateString("en-IN") : "Not given"}</dd>
            </div>
          </dl>

          <h3>Description</h3>
          <p className="arm-text">{request.description}</p>

          {request.additionalRequirements && (
            <>
              <h3>Additional requirements</h3>
              <p className="arm-text">{request.additionalRequirements}</p>
            </>
          )}

          {request.hasAttachment && (
            <button
              type="button"
              className="arm-btn arm-btn-outline"
              onClick={() => requestsApi.downloadAttachment(request.id, request.fileName || "attachment").catch((e) => setError(e.message))}
            >
              <Download size={16} /> {request.fileName || "Download attachment"}
            </button>
          )}

          <hr />

          {isPending && (
            <section>
              <h3>Review this request</h3>
              <label htmlFor="arm-note">Note for the customer (required when rejecting)</label>
              <textarea
                id="arm-note"
                rows="3"
                maxLength={500}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="For example: we will start next Monday, or the reason this cannot be done"
              />
              <div className="arm-actions">
                <button type="button" className="arm-btn arm-btn-solid" onClick={approve} disabled={busy}>
                  <Check size={16} /> Approve
                </button>
                <button type="button" className="arm-btn arm-btn-danger" onClick={reject} disabled={busy}>
                  <XCircle size={16} /> Reject
                </button>
              </div>
            </section>
          )}

          {isWorking && (
            <section>
              <h3>Progress</h3>
              <div className="arm-progress">
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={progress}
                  onChange={(e) => setProgress(e.target.value)}
                  aria-label="Progress percentage"
                />
                <strong>{progress}%</strong>
              </div>
              <p className="arm-hint">The first update above 0% starts the work. Setting 100% completes the request.</p>
              <div className="arm-actions">
                <button type="button" className="arm-btn arm-btn-solid" onClick={saveProgress} disabled={busy}>
                  <Gauge size={16} /> Update progress
                </button>
                <button type="button" className="arm-btn arm-btn-outline" onClick={complete} disabled={busy}>
                  <CheckCircle size={16} /> Mark complete
                </button>
              </div>
            </section>
          )}

          {isClosed && (
            <section>
              <p className="arm-hint">
                This request is {label(request.status).toLowerCase()} and can no longer be changed.
              </p>
              {request.adminNote && (
                <p className="arm-text">
                  <strong>{request.status === "Rejected" ? "Reason given: " : "Note: "}</strong>
                  {request.adminNote}
                </p>
              )}
            </section>
          )}

          {error && <p className="arm-error" role="alert">{error}</p>}
          {done && <p className="arm-done" role="status">{done}</p>}
        </div>
      </div>
    </div>
  );
}
