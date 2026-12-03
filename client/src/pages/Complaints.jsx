import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  LayoutDashboard,
  FileText,
  MessageSquare,
  PlusCircle,
  Search,
  AlertCircle,
  CheckCircle,
  Clock,
  LogOut,
  Headset,
  Trash2,
} from "lucide-react";

import "../styles/Complaints.css";
import { useEffect} from "react";
import { complaints as complaintsApi, auth } from "../api/client";

function Complaints() {

  const currentUser = JSON.parse(
    localStorage.getItem("clarioCurrentUser") || "null"
  );

  const userName = currentUser?.name || "Customer";

  const [complaints, setComplaints] = useState([]);

  const [formData, setFormData] = useState({
    category: "",
    subject: "",
    description: "",
    priority: "Medium",
  });

  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");

  const loadComplaints = async () => {
    try {
      setComplaints(await complaintsApi.list());
    } catch (err) {
      setMessage(err.message);
    }
  };

  useEffect(() => {
    loadComplaints();
  }, []);

  // HANDLE FORM INPUTS
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  // SUBMIT COMPLAINT
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      !formData.category ||
      !formData.subject.trim() ||
      !formData.description.trim()
    ) {
      setMessage("Please complete all required fields.");
      return;
    }

    try {
      await complaintsApi.create({
        category: formData.category,
        subject: formData.subject.trim(),
        description: formData.description.trim(),
        priority: formData.priority,
      });

      await loadComplaints();

      setFormData({
        category: "",
        subject: "",
        description: "",
        priority: "Medium",
      });

      setMessage("Your complaint has been submitted successfully!");
      setTimeout(() => setMessage(""), 4000);
    } catch (err) {
      setMessage(err.message);
    }
  };

  // DELETE CUSTOMER COMPLAINT
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this complaint?")) {
      return;
    }

    try {
      await complaintsApi.remove(id);
      setComplaints((previous) =>
        previous.filter((complaint) => complaint.id !== id)
      );
    } catch (err) {
      setMessage(err.message);
    }
  };

  // LOGOUT
  const handleLogout = () => {
    auth.logout();
    window.location.href = "/login";
  };

  // SEARCH
  const filteredComplaints = complaints.filter((complaint) =>
    `${complaint.id} ${complaint.subject} ${complaint.category}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const openCount = complaints.filter((c) => c.status === "Open").length;

  const progressCount = complaints.filter(
    (c) => c.status === "In Progress"
  ).length;

  const resolvedCount = complaints.filter(
    (c) => c.status === "Resolved"
  ).length;

  return (
    <div className="complaint-layout">

      {/* SIDEBAR */}
      <aside className="complaint-sidebar">

        <Link to="/" className="complaint-logo">
          <div className="complaint-logo-icon">
            <Headset size={23} />
          </div>
          <span>Clario</span>
        </Link>

        <p className="complaint-menu-title">CUSTOMER MENU</p>

        <nav className="complaint-nav">

          <Link to="/dashboard" className="complaint-nav-link">
            <LayoutDashboard size={19} />
            Dashboard
          </Link>

          <Link to="/requests" className="complaint-nav-link">
            <FileText size={19} />
            My Requests
          </Link>

          <Link
            to="/complaints"
            className="complaint-nav-link active"
          >
            <MessageSquare size={19} />
            Complaints
          </Link>

        </nav>

        <div className="complaint-sidebar-bottom">

          <div className="complaint-help-card">
            <Headset size={24} />
            <h4>Need Assistance?</h4>
            <p>Submit your concerns and track their progress.</p>
          </div>

          <button
            className="complaint-logout"
            onClick={handleLogout}
          >
            <LogOut size={19} />
            Logout
          </button>

        </div>

      </aside>

      {/* MAIN CONTENT */}
      <main className="complaint-main">

        {/* HEADER */}
        <header className="complaint-header">
          <div>
            <h2>Complaint Management</h2>
            <p>Submit and track your service complaints.</p>
          </div>

          <div className="complaint-user">
            <div className="complaint-avatar">
              {userName.charAt(0).toUpperCase()}
            </div>

            <div>
              <strong>{userName}</strong>
              <small>Customer</small>
            </div>
          </div>
        </header>

        {/* WELCOME BANNER */}
        <section className="complaint-banner">
          <div>
            <span>CUSTOMER SUPPORT CENTER</span>
            <h1>We're here to help you!</h1>
            <p>
              Share your concerns with us. Our support team will
              review your complaint and work towards a solution.
            </p>
          </div>

          <MessageSquare size={55} />
        </section>

        {/* STATISTICS */}
        <section className="complaint-stats">

          <div className="complaint-stat-card">
            <div className="complaint-stat-icon purple">
              <MessageSquare size={22} />
            </div>
            <h2>{complaints.length}</h2>
            <p>Total Complaints</p>
          </div>

          <div className="complaint-stat-card">
            <div className="complaint-stat-icon orange">
              <AlertCircle size={22} />
            </div>
            <h2>{openCount}</h2>
            <p>Open Complaints</p>
          </div>

          <div className="complaint-stat-card">
            <div className="complaint-stat-icon blue">
              <Clock size={22} />
            </div>
            <h2>{progressCount}</h2>
            <p>In Progress</p>
          </div>

          <div className="complaint-stat-card">
            <div className="complaint-stat-icon green">
              <CheckCircle size={22} />
            </div>
            <h2>{resolvedCount}</h2>
            <p>Resolved</p>
          </div>

        </section>

        {/* COMPLAINT FORM */}
        <section className="complaint-form-card">

          <div className="complaint-section-heading">
            <div>
              <h3>
                <PlusCircle size={20} />
                Submit a New Complaint
              </h3>
              <p>Provide the details of your issue below.</p>
            </div>
          </div>

          {message && (
            <div className="complaint-message">
              {message}
            </div>
          )}

          <form onSubmit={handleSubmit}>

            <div className="complaint-form-grid">

              <div className="complaint-field">
                <label>Complaint Category *</label>

                <select
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select Category</option>
                  <option value="Service Delay">Service Delay</option>
                  <option value="Technical Issue">Technical Issue</option>
                  <option value="Payment Issue">Payment Issue</option>
                  <option value="Staff Behaviour">Staff Behaviour</option>
                  <option value="Service Quality">Service Quality</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="complaint-field">
                <label>Priority *</label>

                <select
                  name="priority"
                  value={formData.priority}
                  onChange={handleChange}
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                </select>
              </div>

              <div className="complaint-field full-width">
                <label>Complaint Subject *</label>

                <input
                  type="text"
                  name="subject"
                  placeholder="Enter your complaint subject"
                  value={formData.subject}
                  onChange={handleChange}
                  maxLength={100}
                  required
                />
              </div>

              <div className="complaint-field full-width">
                <label>Complaint Description *</label>

                <textarea
                  name="description"
                  placeholder="Explain your issue in detail..."
                  value={formData.description}
                  onChange={handleChange}
                  rows="5"
                  maxLength={1000}
                  required
                ></textarea>
              </div>

            </div>

            <div className="complaint-form-footer">
              <p>* Required fields</p>

              <button type="submit">
                <PlusCircle size={17} />
                Submit Complaint
              </button>
            </div>

          </form>

        </section>

        {/* COMPLAINT HISTORY */}
        <section className="complaint-history-card">

          <div className="complaint-history-heading">

            <div>
              <h3>My Complaints</h3>
              <p>Track the status of your submitted complaints.</p>
            </div>

            <div className="complaint-search">
              <Search size={17} />

              <input
                type="text"
                placeholder="Search complaints..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

          </div>

          <div className="complaint-table-wrapper">

            <table className="complaint-table">

              <thead>
                <tr>
                  <th>COMPLAINT ID</th>
                  <th>CATEGORY</th>
                  <th>SUBJECT</th>
                  <th>DATE</th>
                  <th>PRIORITY</th>
                  <th>STATUS</th>
                  <th>ACTION</th>
                </tr>
              </thead>

              <tbody>

                {filteredComplaints.map((complaint) => (

                  <tr key={complaint.id}>

                    <td>
                      <strong className="complaint-id">
                        {complaint.id}
                      </strong>
                    </td>

                    <td>{complaint.category}</td>

                    <td>{complaint.subject}</td>

                    <td>{complaint.date}</td>

                    <td>
                      <span
                        className={`complaint-priority ${complaint.priority.toLowerCase()}`}
                      >
                        {complaint.priority}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`complaint-status ${complaint.status
                          .toLowerCase()
                          .replace(" ", "-")}`}
                      >
                        {complaint.status}
                      </span>
                    </td>

                    <td>
                      <button
                        className="complaint-delete"
                        onClick={() => handleDelete(complaint.id)}
                        title="Delete complaint"
                      >
                        <Trash2 size={17} />
                      </button>
                    </td>

                  </tr>

                ))}

                {filteredComplaints.length === 0 && (
                  <tr>
                    <td colSpan="7" className="complaint-empty">
                      <MessageSquare size={35} />
                      <p>No complaints found.</p>
                    </td>
                  </tr>
                )}

              </tbody>

            </table>

          </div>

        </section>

        <footer className="complaint-footer">
          © 2026 Clario. All rights reserved.
        </footer>

      </main>

    </div>
  );
}

export default Complaints;