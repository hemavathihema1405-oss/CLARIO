import React, { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";

import {
  LayoutDashboard,
  FileText,
  PlusCircle,
  Search,
  Upload,
  Clock,
  CheckCircle,
  AlertCircle,
  ArrowLeft,
  X,
  Headset,
} from "lucide-react";

import { services as servicesApi, requests as requestsApi } from "../api/client";
import "../styles/Requests.css";

// Created when the form opens and sent with the request. If the same form is sent twice
// (double click, slow network), the server returns the first request instead of making a second one.
const newSubmissionKey = () =>
  globalThis.crypto?.randomUUID?.() ||
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;

const EMPTY_FORM = {
  service: "",
  subject: "",
  description: "",
  priority: "Medium",
  budget: "",
  preferredCompletionDate: "",
  additionalRequirements: "",
  fileName: "",
};

// today as YYYY-MM-DD in the visitor's own time zone
const today = () => new Date().toLocaleDateString("en-CA");

const rupees = (value) => `₹${Number(value).toLocaleString("en-IN")}`;

// Same rules as the server (the server checks again, so nothing is trusted from the browser)
function validate(data, service) {
  const errors = {};

  if (!service) errors.service = "Please select an available service.";

  const subject = data.subject.trim();
  if (subject.length < 3) errors.subject = "Enter a project title (at least 3 characters).";
  else if (subject.length > 150) errors.subject = "The project title is too long (maximum 150 characters).";

  const description = data.description.trim();
  if (description.length < 10) errors.description = "Describe your project (at least 10 characters).";
  else if (description.length > 3000) errors.description = "The description is too long (maximum 3000 characters).";

  if (data.budget === "") errors.budget = "Enter your budget.";
  else if (!Number.isFinite(Number(data.budget)) || Number(data.budget) < 0) errors.budget = "Enter a valid budget.";
  else if (service && Number(data.budget) < service.price)
    errors.budget = `Budget should be at least the starting price of ${rupees(service.price)} for ${service.name}.`;

  if (!data.preferredCompletionDate) errors.preferredCompletionDate = "Choose a preferred completion date.";
  else if (data.preferredCompletionDate < today())
    errors.preferredCompletionDate = "The completion date cannot be in the past.";

  if (data.additionalRequirements.length > 2000)
    errors.additionalRequirements = "Additional requirements are too long (maximum 2000 characters).";

  return errors;
}

function Requests() {
  const location = useLocation();

  const [services, setServices] = useState([]);
  const [requests, setRequests] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(null); // the request that was just created

  const [formData, setFormData] = useState(EMPTY_FORM);

  const submitLock = useRef(false); // blocks a second click before React has re-rendered
  const submissionKey = useRef(newSubmissionKey());
  const listRef = useRef(null);

  const activeServices = services.filter((service) => service.active);
  const selectedService = activeServices.find((service) => service.name === formData.service);

  const requestedService =
    new URLSearchParams(location.search).get("service") || "";

  // LOAD THIS CUSTOMER'S REQUESTS FROM THE DATABASE
  const loadRequests = async () => {
    try {
      setRequests(await requestsApi.list());
    } catch (err) {
      setMessage(err.message);
    }
  };

  useEffect(() => {
    servicesApi
      .list()
      .then(setServices)
      .catch(() => setServices([]));

    loadRequests();
  }, []);

  // OPEN THE FORM WITH A SERVICE PRE-SELECTED (from the service pages, by page address or name)
  useEffect(() => {
    if (!requestedService || services.length === 0) return;

    const wanted = requestedService.toLowerCase();
    const matchingService = activeServices.find(
      (service) => service.slug === wanted || service.name.toLowerCase() === wanted
    );

    if (matchingService) {
      setFormData((previous) => ({ ...previous, service: matchingService.name }));
      setShowForm(true);
      setSubmitted(null);
      setMessage("");
    } else {
      setMessage("That service is not available right now. Please choose another one.");
    }
  }, [location.search, services]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: undefined })); // clear this field's error as they fix it
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];

    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setMessage("File size must be less than 5 MB.");
      e.target.value = "";
      return;
    }

    setSelectedFile(file);
    setFormData((previous) => ({ ...previous, fileName: file.name }));
    setMessage("");
  };

  const closeForm = () => {
    setShowForm(false);
    setErrors({});
  };

  // SUBMIT THE REQUEST TO THE BACKEND
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitLock.current) return; // already sending

    setMessage("");
    const found = validate(formData, selectedService);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setMessage("Please correct the highlighted fields.");
      return;
    }

    submitLock.current = true;
    setSubmitting(true);

    try {
      const created = await requestsApi.create({
        service: formData.service,
        subject: formData.subject.trim(),
        description: formData.description.trim(),
        priority: formData.priority,
        budget: formData.budget,
        preferredCompletionDate: formData.preferredCompletionDate,
        additionalRequirements: formData.additionalRequirements.trim(),
        submissionKey: submissionKey.current,
        file: selectedFile,
      });

      await loadRequests();

      setSubmitted(created);
      setFormData(EMPTY_FORM);
      setSelectedFile(null);
      setErrors({});
      setShowForm(false);
      submissionKey.current = newSubmissionKey(); // the next request is a new submission
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      // the key is kept, so pressing Submit again after a network failure cannot create a duplicate
      setMessage(err.message);
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  };

  const filteredRequests = requests.filter((request) =>
    `${request.id} ${request.service} ${request.subject} ${request.status}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const getStatusIcon = (status) => {
    if (status === "Completed") {
      return <CheckCircle size={16} />;
    }

    if (status === "In Progress") {
      return <Clock size={16} />;
    }

    if (status === "Rejected") {
      return <AlertCircle size={16} />;
    }

    return <Clock size={16} />;
  };

  return (
    <div className="requests-page">
      <header className="requests-header">
        <Link to="/dashboard" className="requests-logo">
          <div className="requests-logo-icon">
            <Headset size={22} />
          </div>
          Clario
        </Link>

        <nav>
          <Link to="/dashboard">
            <LayoutDashboard size={17} />
            Dashboard
          </Link>

          <Link to="/requests" className="active">
            <FileText size={17} />
            My Requests
          </Link>
        </nav>

        <Link to="/dashboard" className="back-dashboard">
          <ArrowLeft size={17} />
          Dashboard
        </Link>
      </header>

      <main className="requests-container">
        <div className="requests-title">
          <div>
            <span className="requests-label">
              CUSTOMER PORTAL
            </span>

            <h1>My Service Requests</h1>

            <p>
              Submit and track all your service requests in one place.
            </p>
          </div>

          <button
            className="create-request-btn"
            onClick={() => {
              setShowForm(!showForm);
              setSubmitted(null);
              setErrors({});
              setMessage("");
            }}
          >
            {showForm ? <X size={18} /> : <PlusCircle size={18} />}

            {showForm ? "Close Form" : "New Request"}
          </button>
        </div>

        {message && (
          <div className="request-message request-message-error" role="alert">
            {message}
          </div>
        )}

        {submitted && (
          <section className="request-success" role="status">
            <CheckCircle size={34} />
            <div>
              <h2>Request submitted successfully</h2>
              <p>
                Your request <strong>{submitted.id}</strong> for{" "}
                <strong>{submitted.service}</strong> has been received. Its status is{" "}
                <strong>Pending</strong>, and we will notify you as soon as it is reviewed.
              </p>
              <div className="request-success-actions">
                <button
                  type="button"
                  className="submit-request-btn"
                  onClick={() => {
                    setSubmitted(null);
                    setShowForm(true);
                  }}
                >
                  <PlusCircle size={17} />
                  Submit another request
                </button>
                <button
                  type="button"
                  className="cancel-request-btn"
                  onClick={() => listRef.current?.scrollIntoView({ behavior: "smooth" })}
                >
                  View my requests
                </button>
              </div>
            </div>
          </section>
        )}

        {showForm && (
          <section className="request-form-card">
            <div className="form-heading">
              <h2>Submit New Service Request</h2>

              <p>
                Enter the details of your service requirement. Fields marked * are required.
              </p>
            </div>

            <form onSubmit={handleSubmit} noValidate>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="req-service">Service *</label>

                  <select
                    id="req-service"
                    name="service"
                    value={formData.service}
                    onChange={handleChange}
                    aria-invalid={Boolean(errors.service)}
                  >
                    <option value="">Select a service</option>

                    {activeServices.map((service) => (
                      <option key={service.id} value={service.name}>
                        {service.name}
                      </option>
                    ))}
                  </select>
                  {errors.service && <span className="field-error">{errors.service}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="req-priority">Priority *</label>

                  <select
                    id="req-priority"
                    name="priority"
                    value={formData.priority}
                    onChange={handleChange}
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>

                <div className="form-group full-width">
                  <label htmlFor="req-subject">Project Title *</label>

                  <input
                    id="req-subject"
                    type="text"
                    name="subject"
                    placeholder="e.g. Website for my bakery"
                    maxLength={150}
                    value={formData.subject}
                    onChange={handleChange}
                    aria-invalid={Boolean(errors.subject)}
                  />
                  {errors.subject && <span className="field-error">{errors.subject}</span>}
                </div>

                <div className="form-group full-width">
                  <label htmlFor="req-description">Project Description *</label>

                  <textarea
                    id="req-description"
                    name="description"
                    placeholder="Explain your service requirement in detail..."
                    value={formData.description}
                    onChange={handleChange}
                    rows="5"
                    maxLength={3000}
                    aria-invalid={Boolean(errors.description)}
                  />
                  {errors.description && <span className="field-error">{errors.description}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="req-budget">Your Budget (₹) *</label>

                  <input
                    id="req-budget"
                    type="number"
                    name="budget"
                    min="0"
                    step="1"
                    inputMode="numeric"
                    placeholder={selectedService ? `At least ${selectedService.price}` : "Enter your budget"}
                    value={formData.budget}
                    onChange={handleChange}
                    aria-invalid={Boolean(errors.budget)}
                  />
                  {selectedService && !errors.budget && (
                    <span className="field-hint">
                      Starting price for {selectedService.name}: {rupees(selectedService.price)}
                    </span>
                  )}
                  {errors.budget && <span className="field-error">{errors.budget}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="req-date">Preferred Completion Date *</label>

                  <input
                    id="req-date"
                    type="date"
                    name="preferredCompletionDate"
                    min={today()}
                    value={formData.preferredCompletionDate}
                    onChange={handleChange}
                    aria-invalid={Boolean(errors.preferredCompletionDate)}
                  />
                  {selectedService?.duration && !errors.preferredCompletionDate && (
                    <span className="field-hint">Typical duration: {selectedService.duration}</span>
                  )}
                  {errors.preferredCompletionDate && (
                    <span className="field-error">{errors.preferredCompletionDate}</span>
                  )}
                </div>

                <div className="form-group full-width">
                  <label htmlFor="req-extra">Additional Requirements (Optional)</label>

                  <textarea
                    id="req-extra"
                    name="additionalRequirements"
                    placeholder="Anything else we should know: references, preferred tools, deadlines..."
                    value={formData.additionalRequirements}
                    onChange={handleChange}
                    rows="3"
                    maxLength={2000}
                    aria-invalid={Boolean(errors.additionalRequirements)}
                  />
                  {errors.additionalRequirements && (
                    <span className="field-error">{errors.additionalRequirements}</span>
                  )}
                </div>

                <div className="form-group full-width">
                  <label>Attach File (Optional)</label>

                  <label className="file-upload">
                    <Upload size={22} />

                    <span>
                      {formData.fileName
                        ? formData.fileName
                        : "Click to upload a file (Maximum 5 MB)"}
                    </span>

                    <input
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                      onChange={handleFileChange}
                    />
                  </label>
                </div>
              </div>

              <div className="form-actions">
                <button
                  type="button"
                  className="cancel-request-btn"
                  onClick={closeForm}
                  disabled={submitting}
                >
                  Cancel
                </button>

                <button type="submit" className="submit-request-btn" disabled={submitting}>
                  <PlusCircle size={17} />
                  {submitting ? "Submitting..." : "Submit Request"}
                </button>
              </div>
            </form>
          </section>
        )}

        <section className="request-summary">
          <div className="request-summary-card">
            <div className="summary-icon purple">
              <FileText size={22} />
            </div>

            <div>
              <h2>{requests.length}</h2>
              <p>Total Requests</p>
            </div>
          </div>

          <div className="request-summary-card">
            <div className="summary-icon orange">
              <Clock size={22} />
            </div>

            <div>
              <h2>
                {requests.filter(
                  (r) => r.status === "Pending"
                ).length}
              </h2>

              <p>Pending</p>
            </div>
          </div>

          <div className="request-summary-card">
            <div className="summary-icon blue">
              <Clock size={22} />
            </div>

            <div>
              <h2>
                {requests.filter(
                  (r) => r.status === "In Progress"
                ).length}
              </h2>

              <p>In Progress</p>
            </div>
          </div>

          <div className="request-summary-card">
            <div className="summary-icon green">
              <CheckCircle size={22} />
            </div>

            <div>
              <h2>
                {requests.filter(
                  (r) => r.status === "Completed"
                ).length}
              </h2>

              <p>Completed</p>
            </div>
          </div>
        </section>

        <section className="request-list-card" ref={listRef}>
          <div className="request-list-heading">
            <div>
              <h2>All Requests</h2>

              <p>
                View and monitor your submitted requests.
              </p>
            </div>

            <div className="request-search">
              <Search size={17} />

              <input
                type="text"
                placeholder="Search requests..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="request-table-wrapper">
            <table className="request-table">
              <thead>
                <tr>
                  <th>REQUEST ID</th>
                  <th>SERVICE</th>
                  <th>SUBJECT</th>
                  <th>DATE</th>
                  <th>PRIORITY</th>
                  <th>STATUS</th>
                </tr>
              </thead>

              <tbody>
                {filteredRequests.map((request) => (
                  <tr key={request.id}>
                    <td>
                      <strong className="request-id">
                        {request.id}
                      </strong>
                    </td>

                    <td>{request.service}</td>

                    <td>{request.subject}</td>

                    <td>{request.date}</td>

                    <td>
                      <span
                        className={`priority-badge ${request.priority.toLowerCase()}`}
                      >
                        {request.priority}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`request-status-badge ${request.status
                          .toLowerCase()
                          .replace(" ", "-")}`}
                      >
                        {getStatusIcon(request.status)}
                        {request.status === "Accepted" ? "Approved" : request.status}
                      </span>
                    </td>
                  </tr>
                ))}

                {filteredRequests.length === 0 && (
                  <tr>
                    <td
                      colSpan="6"
                      className="empty-requests"
                    >
                      <FileText size={35} />

                      <h3>No requests found</h3>

                      <p>
                        Submit a new request to get started.
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <footer className="requests-footer">
          © 2026 Clario. All rights reserved.
        </footer>
      </main>
    </div>
  );
}

export default Requests;