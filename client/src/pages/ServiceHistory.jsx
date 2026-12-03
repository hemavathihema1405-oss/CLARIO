import { useState } from "react";
import {
  LayoutDashboard,
  FileText,
  MessageSquare,
  Star,
  Bell,
  History,
  LogOut,
  Search,
  CheckCircle,
  Clock,
  AlertCircle,
} from "lucide-react";

import { Link, useNavigate } from "react-router-dom";
import "../styles/ServiceHistory.css";
import { useEffect} from "react";
import { requests as requestsApi, auth } from "../api/client";

function ServiceHistory() {

  const navigate = useNavigate();

  const [searchTerm, setSearchTerm] = useState("");
  const [history, setHistory] = useState([]);

  useEffect(() => {
    requestsApi
      .list()
      .then(setHistory)
      .catch(() => setHistory([]));
  }, []);

  const completedCount = history.filter(
    (item) => item.status === "Completed"
  ).length;

  const pendingCount = history.filter(
    (item) => item.status === "Pending"
  ).length;

  const inProgressCount = history.filter(
    (item) => item.status === "In Progress"
  ).length;

  const filteredHistory = history.filter((item) =>
    `${item.id} ${item.service} ${item.subject} ${item.status}`
      .toLowerCase()
      .includes(searchTerm.toLowerCase())
  );

  const handleLogout = () => {
    auth.logout();
    navigate("/login");
  };

  const getStatusIcon = (status) => {
    if (status === "Completed") {
      return <CheckCircle size={15} />;
    }

    if (status === "In Progress") {
      return <Clock size={15} />;
    }

    return <AlertCircle size={15} />;
  };
  return (
    <div className="history-layout">

      {/* SIDEBAR */}

      <aside className="history-sidebar">

        <div className="history-brand">
          <History size={25} />
          <h2>Clario</h2>
        </div>

        <p className="history-menu-title">MENU</p>

        <Link to="/dashboard">
          <LayoutDashboard size={19} />
          Dashboard
        </Link>

        <Link to="/requests">
          <FileText size={19} />
          My Requests
        </Link>

        <Link to="/complaints">
          <MessageSquare size={19} />
          Complaints
        </Link>

        <Link to="/feedback">
          <Star size={19} />
          Feedback
        </Link>

        <Link to="/notifications">
          <Bell size={19} />
          Notifications
        </Link>

        <Link to="/service-history" className="active">
          <History size={19} />
          Service History
        </Link>

        <button
          className="history-logout"
          onClick={handleLogout}
        >
          <LogOut size={19} />
          Logout
        </button>

      </aside>

      {/* MAIN CONTENT */}

      <main className="history-main">

        <header className="history-header">

          <div>
            <h1>Service History</h1>
            <p>View and track all your previous service requests.</p>
          </div>

          <div className="history-user">
            <div className="history-avatar">
              {currentUser?.name?.charAt(0) || "C"}
            </div>

            <span>{currentUser?.name || "Customer"}</span>
          </div>

        </header>

        {/* SUMMARY CARDS */}

        <section className="history-summary">

          <div className="history-summary-card">
            <FileText size={25} />
            <div>
              <h2>{history.length}</h2>
              <p>Total Requests</p>
            </div>
          </div>

          <div className="history-summary-card">
            <CheckCircle size={25} />
            <div>
              <h2>{completedCount}</h2>
              <p>Completed Services</p>
            </div>
          </div>

          <div className="history-summary-card">
            <Clock size={25} />
            <div>
              <h2>{inProgressCount}</h2>
              <p>In Progress</p>
            </div>
          </div>

          <div className="history-summary-card">
            <AlertCircle size={25} />
            <div>
              <h2>{pendingCount}</h2>
              <p>Pending Requests</p>
            </div>
          </div>

        </section>

        {/* HISTORY TABLE */}

        <section className="history-table-card">

          <div className="history-table-header">

            <div>
              <h2>Previous Service Requests</h2>
              <p>Complete record of your service activities.</p>
            </div>

            <div className="history-search">
              <Search size={18} />

              <input
                type="text"
                placeholder="Search requests..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

          </div>

          <div className="history-table-wrapper">

            <table>

              <thead>
                <tr>
                  <th>Request ID</th>
                  <th>Service</th>
                  <th>Subject</th>
                  <th>Date</th>
                  <th>Priority</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>

                {filteredHistory.length > 0 ? (

                  filteredHistory.map((item) => (

                    <tr key={item.id}>

                      <td>{item.id}</td>

                      <td>{item.service}</td>

                      <td>{item.subject}</td>

                      <td>{item.date}</td>

                      <td>
                        <span className={`history-priority ${item.priority?.toLowerCase()}`}>
                          {item.priority}
                        </span>
                      </td>

                      <td>
                        <span className={`history-status ${item.status?.toLowerCase().replace(" ", "-")}`}>
                          {getStatusIcon(item.status)}
                          {item.status}
                        </span>
                      </td>

                    </tr>

                  ))

                ) : (

                  <tr>
                    <td colSpan="6" className="history-empty">
                      No service history found.
                    </td>
                  </tr>

                )}

              </tbody>

            </table>

          </div>

        </section>

      </main>

    </div>
  );
}

export default ServiceHistory;