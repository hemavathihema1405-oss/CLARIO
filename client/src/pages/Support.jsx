import { useState } from "react";
import {
  Headset,
  MessageCircle,
  Send,
  HelpCircle,
  FileText,
  User,
  Trash2,
  ChevronDown,
  ChevronUp,
  Mail,
  Clock,
  CheckCircle,
  ArrowLeft
} from "lucide-react";

import "../styles/Support.css";
import { useEffect } from "react";
import { Link } from "react-router-dom";
import { support as supportApi } from "../api/client";


function Support() {
  const currentUser = JSON.parse(
    localStorage.getItem("clarioCurrentUser") || "null"
  );

  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("General Support");
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState("");

  const [openFAQ, setOpenFAQ] = useState(null);

   
  const [supportMessages, setSupportMessages] = useState([]);

const loadMessages = async () => {
  try {
    setSupportMessages(await supportApi.list());
  } catch (err) {
    console.error(err);
  }
};

useEffect(() => {
  loadMessages();
}, []);

const faqs = [
    {
      question: "How can I create a service request?",
      answer:
        "Login to your customer dashboard and select My Requests. Click New Service Request, enter the required details and submit your request.",
    },
    {
      question: "How can I track my service request?",
      answer:
        "Visit the My Requests or Service History section. You can view your request details and its current status.",
    },
    {
      question: "What do the request statuses mean?",
      answer:
        "Pending means your request is waiting for attention. In Progress means the request is being handled. Completed means the service has been finished.",
    },
    {
      question: "How can I submit a complaint?",
      answer:
        "Open the Complaints section from your dashboard, enter the complaint details and submit the form.",
    },
    {
      question: "How can I update my profile?",
      answer:
        "Open My Profile from your dashboard. You can update your personal information such as your name and phone number.",
    },
    {
      question: "How can I contact customer support?",
      answer:
        "Use the Contact Support form on this page. Enter your subject, category and message to save your support request.",
    },
  ];

  // SUBMIT SUPPORT MESSAGE
const handleSubmit = async (e) => {
  e.preventDefault();

  if (!subject.trim() || !message.trim()) {
    alert("Please fill in all required fields.");
    return;
  }

  try {
    await supportApi.create({
      subject: subject.trim(),
      category,
      message: message.trim(),
    });

    await loadMessages();

    setSubject("");
    setCategory("General Support");
    setMessage("");
    setSuccess("Your support message has been submitted successfully!");
    setTimeout(() => setSuccess(""), 4000);
  } catch (err) {
    alert(err.message);
  }
};

// DELETE SUPPORT MESSAGE
const deleteMessage = async (id) => {
  try {
    await supportApi.remove(id);
    setSupportMessages((previous) =>
      previous.filter((item) => item.id !== id)
    );
  } catch (err) {
    alert(err.message);
  }
};

  const toggleFAQ = (index) => {
    setOpenFAQ(openFAQ === index ? null : index);
  };

  return (
    <div className="support-page">

      {/* HEADER */}

      <header className="support-header">

        <div className="support-brand">
          <Headset size={28} />
          <h2>Clario</h2>
        </div>
        <Link to="/dashboard" className="support-back-btn">
    <ArrowLeft size={16} />
    Back to Dashboard
  </Link>

        <div className="support-header-user">
          <div className="support-avatar">
            {(currentUser?.name || "C").charAt(0).toUpperCase()}
          </div>

          <div>
            <strong>{currentUser?.name || "Customer"}</strong>
            <small>Customer</small>
          </div>
        </div>

      </header>

      {/* HERO */}

      <section className="support-hero">

        <div>
          <span className="support-label">CUSTOMER CARE</span>

          <h1>How can we help you?</h1>

          <p>
            Find answers to common questions or send us a support
            message. We're here to help you.
          </p>

        </div>

        <div className="support-hero-icon">
          <Headset size={95} />
        </div>

      </section>

      {/* HELP TOPICS */}

      <section className="support-topics">

        <div className="support-topic-card">
          <FileText size={27} />
          <h3>Service Requests</h3>
          <p>Learn how to create and track your service requests.</p>
        </div>

        <div className="support-topic-card">
          <MessageCircle size={27} />
          <h3>Complaints</h3>
          <p>Get help with submitting and tracking complaints.</p>
        </div>

        <div className="support-topic-card">
          <User size={27} />
          <h3>Account Help</h3>
          <p>Find help with your customer profile and account.</p>
        </div>

      </section>

      {/* FAQ */}

      <section className="support-section">

        <div className="support-section-heading">
          <HelpCircle size={24} />

          <div>
            <h2>Frequently Asked Questions</h2>
            <p>Find quick answers to common questions.</p>
          </div>
        </div>

        <div className="support-faq-list">

          {faqs.map((faq, index) => (

            <div className="support-faq-item" key={index}>

              <button
                className="support-faq-question"
                onClick={() => toggleFAQ(index)}
              >
                <span>{faq.question}</span>

                {openFAQ === index ? (
                  <ChevronUp size={20} />
                ) : (
                  <ChevronDown size={20} />
                )}

              </button>

              {openFAQ === index && (
                <div className="support-faq-answer">
                  {faq.answer}
                </div>
              )}

            </div>

          ))}

        </div>

      </section>

      {/* CONTACT SUPPORT */}

      <section className="support-contact-section">

        <div className="support-form-container">

          <div className="support-section-heading">
            <Mail size={24} />

            <div>
              <h2>Contact Support</h2>
              <p>Send us your question or concern.</p>
            </div>
          </div>

          {success && (
            <div className="support-success">
              <CheckCircle size={19} />
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit}>

            <div className="support-form-group">
              <label>Customer Name</label>

              <input
                type="text"
                value={currentUser?.name || ""}
                readOnly
              />
            </div>

            <div className="support-form-group">
              <label>Email Address</label>

              <input
                type="email"
                value={currentUser?.email || ""}
                readOnly
              />
            </div>

            <div className="support-form-group">
              <label>Support Category</label>

              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option>General Support</option>
                <option>Service Request</option>
                <option>Complaint</option>
                <option>Account Issue</option>
                <option>Technical Issue</option>
                <option>Other</option>
              </select>
            </div>

            <div className="support-form-group">
              <label>Subject</label>

              <input
                type="text"
                placeholder="Enter your subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
              />
            </div>

            <div className="support-form-group">
              <label>Your Message</label>

              <textarea
                rows="5"
                placeholder="Describe your issue here..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="support-submit-btn">
              <Send size={17} />
              Submit Message
            </button>

          </form>

        </div>

        <div className="support-contact-info">

          <Headset size={42} />

          <h2>We're here to help!</h2>

          <p>
            Share your questions or concerns through our support
            form. Your submitted messages will be available in
            your support history.
          </p>

          <div className="support-info-item">
            <Clock size={19} />
            <span>Support messages are saved in your account.</span>
          </div>

          <div className="support-info-item">
            <CheckCircle size={19} />
            <span>Track your submitted messages below.</span>
          </div>

        </div>

      </section>

      {/* SUPPORT HISTORY */}

      <section className="support-history-section">

        <div className="support-section-heading">

          <MessageCircle size={24} />

          <div>
            <h2>My Support Messages</h2>
            <p>View your previously submitted messages.</p>
          </div>

        </div>

        {supportMessages.length > 0 ? (

          <div className="support-history-list">

            {supportMessages.map((item) => (

              <div className="support-history-card" key={item.id}>

                <div className="support-history-top">

                  <div>
                    <span className="support-message-id">
                      {item.id}
                    </span>

                    <h3>{item.subject}</h3>
                  </div>

                  <button
                    className="support-delete-btn"
                    onClick={() => deleteMessage(item.id)}
                    title="Delete message"
                  >
                    <Trash2 size={17} />
                  </button>

                </div>

                <p>{item.message}</p>

                <div className="support-history-details">

                  <span>{item.category}</span>

                  <span className="support-submitted-status">
                    {item.status}
                  </span>

                  <small>{item.date}</small>

                </div>

              </div>

            ))}

          </div>

        ) : (

          <div className="support-empty">
            <MessageCircle size={40} />
            <h3>No support messages yet</h3>
            <p>Your submitted support messages will appear here.</p>
          </div>

        )}

      </section>

      {/* FOOTER */}

      <footer className="support-footer">
        © 2026 Clario Client Service Management Portal.
        All rights reserved.
      </footer>

    </div>
  );
}

export default Support;