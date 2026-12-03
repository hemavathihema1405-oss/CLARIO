import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  Headset,
  LayoutDashboard,
  FileText,
  MessageSquare,
  Star,
  LogOut,
  Search,
  Send,
  Trash2,
  Award,
} from "lucide-react";

import "../styles/Feedback.css";
import { useEffect } from "react";
import { feedback as feedbackApi, auth } from "../api/client";
function Feedback() {
  const currentUser = JSON.parse(
    localStorage.getItem("clarioCurrentUser") || "null"
  );

  const userName = currentUser?.name || "Customer";

  const [availableRequests, setAvailableRequests] = useState([]);
  const [feedbackList, setFeedbackList] = useState([]);

  const [formData, setFormData] = useState({
    requestId: "",
    rating: 0,
    comments: "",
  });

  const [hoverRating, setHoverRating] = useState(0);
  const [message, setMessage] = useState("");

  const loadData = async () => {
    try {
      const [eligible, mine] = await Promise.all([
        feedbackApi.eligibleRequests(),
        feedbackApi.list(),
      ]);

      setAvailableRequests(eligible);
      setFeedbackList(mine.feedback);
    } catch (err) {
      setMessage(err.message);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // HANDLE INPUT
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  // SUBMIT FEEDBACK
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.requestId) {
      setMessage("Please select a completed service request.");
      return;
    }

    if (formData.rating === 0) {
      setMessage("Please select a star rating.");
      return;
    }

    if (!formData.comments.trim()) {
      setMessage("Please enter your feedback.");
      return;
    }

    try {
      await feedbackApi.create({
        requestId: formData.requestId,
        rating: formData.rating,
        comments: formData.comments.trim(),
      });

      await loadData();

      setFormData({ requestId: "", rating: 0, comments: "" });
      setMessage("Thank you! Your feedback has been submitted successfully.");
    } catch (err) {
      setMessage(err.message);
    }
  };

  // DELETE FEEDBACK
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this feedback?")) {
      return;
    }

    try {
      await feedbackApi.remove(id);
      await loadData();
    } catch (err) {
      setMessage(err.message);
    }
  };

  // LOGOUT
  const handleLogout = () => {
    auth.logout();
    window.location.href = "/login";
  };

  const averageRating =
    feedbackList.length > 0
      ? (
          feedbackList.reduce((total, item) => total + item.rating, 0) /
          feedbackList.length
        ).toFixed(1)
      : "0.0";
  return (
    <div className="feedback-layout">

      {/* SIDEBAR */}
      <aside className="feedback-sidebar">

        <Link to="/" className="feedback-logo">
          <div className="feedback-logo-icon">
            <Headset size={23} />
          </div>
          <span>Clario</span>
        </Link>

        <p className="feedback-menu-title">CUSTOMER MENU</p>

        <nav className="feedback-nav">

          <Link to="/dashboard" className="feedback-nav-link">
            <LayoutDashboard size={19} />
            Dashboard
          </Link>

          <Link to="/requests" className="feedback-nav-link">
            <FileText size={19} />
            My Requests
          </Link>

          <Link to="/complaints" className="feedback-nav-link">
            <MessageSquare size={19} />
            Complaints
          </Link>

          <Link to="/feedback" className="feedback-nav-link active">
            <Star size={19} />
            Feedback
          </Link>

        </nav>

        <div className="feedback-sidebar-bottom">

          <div className="feedback-help-card">
            <Award size={24} />
            <h4>Your Opinion Matters</h4>
            <p>Your feedback helps us improve our services.</p>
          </div>

          <button
            className="feedback-logout"
            onClick={handleLogout}
          >
            <LogOut size={19} />
            Logout
          </button>

        </div>

      </aside>

      {/* MAIN CONTENT */}
      <main className="feedback-main">

        {/* HEADER */}
        <header className="feedback-header">

          <div>
            <h2>Customer Feedback</h2>
            <p>Share your experience with Clario services.</p>
          </div>

          <div className="feedback-user">
            <div className="feedback-avatar">
              {userName.charAt(0).toUpperCase()}
            </div>

            <div>
              <strong>{userName}</strong>
              <small>Customer</small>
            </div>
          </div>

        </header>

        {/* BANNER */}
        <section className="feedback-banner">

          <div>
            <span>YOUR EXPERIENCE MATTERS</span>
            <h1>We value your feedback! ⭐</h1>

            <p>
              Tell us about your experience. Your suggestions help us
              deliver better customer service.
            </p>
          </div>

          <Star size={55} />

        </section>

        {/* STATISTICS */}
        <section className="feedback-stats">

          <div className="feedback-stat-card">
            <div className="feedback-stat-icon purple">
              <MessageSquare size={22} />
            </div>

            <h2>{feedbackList.length}</h2>
            <p>Feedback Submitted</p>
          </div>

          <div className="feedback-stat-card">
            <div className="feedback-stat-icon orange">
              <Star size={22} />
            </div>

            <h2>{averageRating} / 5</h2>
            <p>Your Average Rating</p>
          </div>

          <div className="feedback-stat-card">
            <div className="feedback-stat-icon green">
              <CheckCircleIcon />
            </div>

            <h2>{availableRequests.length}</h2>
            <p>Requests Awaiting Feedback</p>
          </div>

        </section>

        {/* FEEDBACK FORM */}
        <section className="feedback-form-card">

          <div className="feedback-section-heading">
            <h3>
              <Star size={20} />
              Give Your Feedback
            </h3>

            <p>Rate your completed service experience.</p>
          </div>

          {message && (
            <div className="feedback-message">
              {message}
            </div>
          )}

          <form onSubmit={handleSubmit}>

            <div className="feedback-field">

              <label>Select Completed Service *</label>

              <select
                name="requestId"
                value={formData.requestId}
                onChange={handleChange}
              >
                <option value="">Choose a service request</option>

                {availableRequests.map((request) => (
                  <option key={request.id} value={request.id}>
                    {request.id} - {request.service} ({request.subject})
                  </option>
                ))}

              </select>

              {availableRequests.length === 0 && (
                <small className="feedback-hint">
                  No completed requests are currently available for feedback.
                </small>
              )}

            </div>

            <div className="feedback-rating-area">

              <label>Rate Your Experience *</label>

              <div className="feedback-stars">

                {[1, 2, 3, 4, 5].map((star) => (

                  <button
                    key={star}
                    type="button"
                    className={
                      star <= (hoverRating || formData.rating)
                        ? "feedback-star active"
                        : "feedback-star"
                    }
                    onClick={() =>
                      setFormData({
                        ...formData,
                        rating: star,
                      })
                    }
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    aria-label={`Rate ${star} stars`}
                  >
                    <Star size={32} fill="currentColor" />
                  </button>

                ))}

              </div>

              <p>
                {formData.rating === 0
                  ? "Select your rating"
                  : `${formData.rating} out of 5 stars`}
              </p>

            </div>

            <div className="feedback-field">

              <label>Your Comments *</label>

              <textarea
                name="comments"
                rows="5"
                placeholder="Tell us about your service experience..."
                value={formData.comments}
                onChange={handleChange}
                maxLength={1000}
              />

              <small className="feedback-hint">
                Maximum 1000 characters.
              </small>

            </div>

            <button type="submit" className="feedback-submit">
              <Send size={17} />
              Submit Feedback
            </button>

          </form>

        </section>

        {/* FEEDBACK HISTORY */}
        <section className="feedback-history-card">

          <div className="feedback-section-heading">
            <h3>My Feedback History</h3>
            <p>Previously submitted ratings and comments.</p>
          </div>

          {feedbackList.length > 0 ? (

            <div className="feedback-history-list">

              {feedbackList.map((item) => (

                <div className="feedback-history-item" key={item.id}>

                  <div className="feedback-history-top">

                    <div>
                      <h4>{item.service}</h4>
                      <small>
                        {item.requestId} · {item.date}
                      </small>
                    </div>

                    <button
                      className="feedback-delete"
                      onClick={() => handleDelete(item.id)}
                      title="Delete feedback"
                    >
                      <Trash2 size={17} />
                    </button>

                  </div>

                  <div className="feedback-history-stars">

                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        size={16}
                        fill={star <= item.rating ? "currentColor" : "none"}
                      />
                    ))}

                    <strong>{item.rating}/5</strong>

                  </div>

                  <p>{item.comments}</p>

                </div>

              ))}

            </div>

          ) : (

            <div className="feedback-empty">
              <Star size={38} />
              <h4>No feedback submitted yet.</h4>
              <p>Your submitted feedback will appear here.</p>
            </div>

          )}

        </section>

        <footer className="feedback-footer">
          © 2026 Clario. All rights reserved.
        </footer>

      </main>

    </div>
  );
}

function CheckCircleIcon() {
  return <Award size={22} />;
}

export default Feedback;