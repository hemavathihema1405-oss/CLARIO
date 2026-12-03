import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Headset,
  Search,
  MessageSquare,
  User,
  Mail,
  Calendar,
  Trash2,
  Eye,
  CheckCircle,
  Clock,
  AlertCircle,
} from "lucide-react";
import "../styles/SupportManagement.css";
import { support as supportApi } from "../api/client";

function SupportManagement() {
  const [messages, setMessages] = useState([]);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedMessage, setSelectedMessage] = useState(null);

  useEffect(() => {
    supportApi
      .list()
      .then(setMessages)
      .catch((err) => alert(err.message));
  }, []);

  const updateStatus = async (id, newStatus) => {
    try {
      const updated = await supportApi.updateStatus(id, newStatus);

      setMessages((previous) =>
        previous.map((item) => (item.id === id ? updated : item))
      );

      if (selectedMessage?.id === id) {
        setSelectedMessage(updated);
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const deleteMessage = async (id) => {
    if (!window.confirm("Are you sure you want to delete this message?")) {
      return;
    }

    try {
      await supportApi.remove(id);
      setMessages((previous) => previous.filter((item) => item.id !== id));

      if (selectedMessage?.id === id) {
        setSelectedMessage(null);
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const filteredMessages = messages.filter((item) => {
    const searchText =
      `${item.id} ${item.customerName} ${item.userEmail} ${item.subject} ${item.category}`
        .toLowerCase();

    const matchesSearch = searchText.includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === "All" || item.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const totalMessages = messages.length;
  const submittedCount = messages.filter(
    (item) => item.status === "Submitted"
  ).length;
  const progressCount = messages.filter(
    (item) => item.status === "In Progress"
  ).length;
  const resolvedCount = messages.filter(
    (item) => item.status === "Resolved"
  ).length;

  return (
    <div className="support-admin-page">
      <header className="support-admin-header">
        <Link to="/admin" className="support-back-link">
          <ArrowLeft size={19} />
          Back to Dashboard
        </Link>

        <div className="support-admin-title">
          <div className="support-admin-icon">
            <Headset size={25} />
          </div>
          <div>
            <h1>Customer Support Management</h1>
            <p>Review and manage customer support messages.</p>
          </div>
        </div>
      </header>

      <main className="support-admin-content">
        <section className="support-admin-stats">
          <div className="support-admin-stat">
            <MessageSquare size={23} />
            <h2>{totalMessages}</h2>
            <p>Total Messages</p>
          </div>

          <div className="support-admin-stat">
            <AlertCircle size={23} />
            <h2>{submittedCount}</h2>
            <p>Submitted</p>
          </div>

          <div className="support-admin-stat">
            <Clock size={23} />
            <h2>{progressCount}</h2>
            <p>In Progress</p>
          </div>

          <div className="support-admin-stat">
            <CheckCircle size={23} />
            <h2>{resolvedCount}</h2>
            <p>Resolved</p>
          </div>
        </section>

        <section className="support-admin-card">
          <div className="support-admin-card-heading">
            <div>
              <h2>Customer Support Messages</h2>
              <p>View messages and update their status.</p>
            </div>

            <div className="support-admin-search">
              <Search size={18} />
              <input
                type="text"
                placeholder="Search messages..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="support-admin-filters">
            {["All", "Submitted", "In Progress", "Resolved"].map(
              (status) => (
                <button
                  key={status}
                  className={statusFilter === status ? "active" : ""}
                  onClick={() => setStatusFilter(status)}
                >
                  {status}
                </button>
              )
            )}
          </div>

          <div className="support-admin-table-wrapper">
            <table className="support-admin-table">
              <thead>
                <tr>
                  <th>MESSAGE ID</th>
                  <th>CUSTOMER</th>
                  <th>SUBJECT</th>
                  <th>CATEGORY</th>
                  <th>DATE</th>
                  <th>STATUS</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>

              <tbody>
                {filteredMessages.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.id}</strong>
                    </td>
                    <td>
                      <div>{item.customerName}</div>
                      <small>{item.userEmail}</small>
                    </td>
                    <td>{item.subject}</td>
                    <td>{item.category}</td>
                    <td>{item.date}</td>
                    <td>
                      <select
                        className={`support-status-select ${item.status
                          .toLowerCase()
                          .replace(" ", "-")}`}
                        value={item.status}
                        onChange={(e) =>
                          updateStatus(item.id, e.target.value)
                        }
                      >
                        <option value="Submitted">Submitted</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Resolved">Resolved</option>
                      </select>
                    </td>
                    <td>
                      <div className="support-action-buttons">
                        <button
                          title="View message"
                          onClick={() => setSelectedMessage(item)}
                        >
                          <Eye size={17} />
                        </button>

                        <button
                          title="Delete message"
                          className="support-delete-button"
                          onClick={() => deleteMessage(item.id)}
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {filteredMessages.length === 0 && (
                  <tr>
                    <td colSpan="7" className="support-no-data">
                      <MessageSquare size={35} />
                      <p>No support messages found.</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {selectedMessage && (
          <section className="support-message-details">
            <div className="support-details-heading">
              <div>
                <h2>Message Details</h2>
                <p>{selectedMessage.id}</p>
              </div>

              <button onClick={() => setSelectedMessage(null)}>
                Close
              </button>
            </div>

            <div className="support-details-info">
              <p>
                <User size={18} />
                <strong>Customer:</strong> {selectedMessage.customerName}
              </p>

              <p>
                <Mail size={18} />
                <strong>Email:</strong> {selectedMessage.userEmail}
              </p>

              <p>
                <Calendar size={18} />
                <strong>Date:</strong> {selectedMessage.date}
              </p>

              <p>
                <strong>Category:</strong> {selectedMessage.category}
              </p>

              <p>
                <strong>Subject:</strong> {selectedMessage.subject}
              </p>

              <div className="support-full-message">
                <strong>Customer Message</strong>
                <p>{selectedMessage.message}</p>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default SupportManagement;