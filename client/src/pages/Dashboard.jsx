import { useState } from "react";

import {
  LayoutDashboard,
  FileText,
  MessageSquare,
  Star,
  Bell,
  History,
  User,
  LogOut,
  Plus,
  Clock,
  CheckCircle,
  AlertCircle,
  ArrowUpRight,
  Headset,
  Wrench,
} from "lucide-react";

import { Link, useNavigate } from "react-router-dom";

import "../styles/Dashboard.css";
import { useEffect } from "react";
import { dashboard as dashboardApi, auth } from "../api/client";
import RequestSections from "../components/RequestSections";


function Dashboard() {
  
  const navigate = useNavigate();

  const currentUser = JSON.parse(
    localStorage.getItem("clarioCurrentUser") || "null"
  );

  const userName = currentUser?.name || "Customer";

  // ALL DASHBOARD DATA COMES FROM THE DATABASE
  const [data, setData] = useState({
    stats: {
      totalRequests: 0,
      pendingRequests: 0,
      completedRequests: 0,
      openComplaints: 0,
      unreadNotifications: 0,
    },
    groups: { pending: [], approved: [], ongoing: [], completed: [], history: [] },
    recentRequests: [],
    recentNotifications: [],
  });

  useEffect(() => {
    const load = () =>
      dashboardApi
        .customer()
        .then(setData)
        .catch((err) => console.error("Dashboard load failed:", err.message));

    load();

    // refresh every 30 seconds
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, []);

  const { stats, groups, recentRequests, recentNotifications } = data;

  const {
    totalRequests,
    pendingRequests,
    completedRequests,
    openComplaints,
    unreadNotifications,
  } = stats;

  // LOGOUT
  const handleLogout = () => {
    auth.logout();
    navigate("/login");
  };

  // STATUS STYLE
  const getStatusClass = (status) => {
    return status?.toLowerCase().replace(" ", "-") || "pending";
  };
    return (
    <div className="dashboard-layout">

      {/* SIDEBAR */}

      <aside className="dashboard-sidebar">

        <div className="dashboard-brand">
          <Headset size={26} />
          <h2>Clario</h2>
        </div>

        <p className="dashboard-menu-title">MENU</p>

        <Link to="/dashboard" className="active">
          <LayoutDashboard size={19} />
          Dashboard
        </Link>

        <Link to="/requests">
          <FileText size={19} />
          My Requests
        </Link>

        <Link to="/explore-services">
          <Wrench size={19} />
          Service Catalogue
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

          {unreadNotifications > 0 && (
            <span className="dashboard-notification-count">
              {unreadNotifications}
            </span>
          )}
        </Link>

        <Link to="/service-history">
          <History size={19} />
          Service History
        </Link>

        <Link to="/profile">
          <User size={19} />
          My Profile
        </Link>

        <Link to="/support">
          <Headset size={19} />
          Customer Support
        </Link>

        <button
          className="dashboard-logout"
          onClick={handleLogout}
        >
          <LogOut size={19} />
          Logout
        </button>

      </aside>


      {/* MAIN CONTENT */}

      <main className="dashboard-main">

        {/* HEADER */}

        <header className="dashboard-header">

          <div>
            <h1>Dashboard</h1>
            <p>Welcome back! Here's your service overview.</p>
          </div>

          <div className="dashboard-header-right">

            <Link
              to="/notifications"
              className="dashboard-bell"
              title="Notifications"
            >
              <Bell size={21} />

              {unreadNotifications > 0 && (
                <span>{unreadNotifications}</span>
              )}
            </Link>

            <div className="dashboard-user">

              <div className="dashboard-avatar">
                {userName.charAt(0).toUpperCase()}
              </div>

              <div>
                <strong>{userName}</strong>
                <small>Customer</small>
              </div>

            </div>

          </div>

        </header>


        {/* WELCOME SECTION */}

        <section className="dashboard-welcome">

          <div>
            <h2>Hello, {userName}! 👋</h2>

            <p>
              Manage your service requests and stay updated
              with your activities.
            </p>

            <Link to="/requests" className="welcome-button">
              <Plus size={18} />
              Create New Request
            </Link>
          </div>

          <div className="welcome-icon">
            <Headset size={75} />
          </div>

        </section>


        {/* STATISTICS */}

        <section className="dashboard-stats">

          <div className="dashboard-stat-card">
            <div className="stat-icon purple">
              <FileText size={23} />
            </div>

            <div>
              <h2>{totalRequests}</h2>
              <p>Total Requests</p>
            </div>
          </div>


          <div className="dashboard-stat-card">
            <div className="stat-icon orange">
              <Clock size={23} />
            </div>

            <div>
              <h2>{pendingRequests}</h2>
              <p>Pending Requests</p>
            </div>
          </div>


          <div className="dashboard-stat-card">
            <div className="stat-icon green">
              <CheckCircle size={23} />
            </div>

            <div>
              <h2>{completedRequests}</h2>
              <p>Completed Requests</p>
            </div>
          </div>


          <div className="dashboard-stat-card">
            <div className="stat-icon red">
              <AlertCircle size={23} />
            </div>

            <div>
              <h2>{openComplaints}</h2>
              <p>Open Complaints</p>
            </div>
          </div>

        </section>


        {/* MY REQUESTS: pending, approved, ongoing, completed, history */}

        <section className="dashboard-content-card">

          <div className="dashboard-section-header">

            <div>
              <h2>My Service Requests</h2>
              <p>Follow each request from review to completion.</p>
            </div>

            <Link to="/requests">
              New Request <ArrowUpRight size={16} />
            </Link>

          </div>

          <RequestSections groups={groups} />

        </section>


        {/* BOTTOM GRID */}

        <section className="dashboard-bottom-grid">


          {/* QUICK ACTIONS */}

          <div className="dashboard-content-card">

            <div className="dashboard-section-header">
              <div>
                <h2>Quick Actions</h2>
                <p>Access important services quickly.</p>
              </div>
            </div>


            <div className="dashboard-quick-actions">

              <Link to="/requests">
                <Plus size={20} />
                <span>New Service Request</span>
              </Link>

              <Link to="/complaints">
                <MessageSquare size={20} />
                <span>Submit Complaint</span>
              </Link>

              <Link to="/feedback">
                <Star size={20} />
                <span>Give Feedback</span>
              </Link>

              <Link to="/service-history">
                <History size={20} />
                <span>View Service History</span>
              </Link>

              <Link to="/support">
                <Headset size={20} />
                <span>Contact Customer Support</span>
              </Link>

            </div>

          </div>


          {/* RECENT NOTIFICATIONS */}

          <div className="dashboard-content-card">

            <div className="dashboard-section-header">

              <div>
                <h2>Recent Notifications</h2>
                <p>Your latest updates.</p>
              </div>

              <Link to="/notifications">
                View All <ArrowUpRight size={16} />
              </Link>

            </div>


            <div className="dashboard-notifications">

              {recentNotifications.length > 0 ? (

                recentNotifications.map((item) => (

                  <div
                    className="dashboard-notification-item"
                    key={item.id}
                  >

                    <div className="dashboard-notification-icon">
                      <Bell size={18} />
                    </div>

                    <div>
                      <strong>{item.title}</strong>
                      <p>{item.message}</p>
                      <small>{item.date}</small>
                    </div>

                  </div>

                ))

              ) : (

                <div className="dashboard-empty-notifications">
                  <Bell size={28} />
                  <p>No notifications yet.</p>
                </div>

              )}

            </div>

          </div>

        </section>


        {/* FOOTER */}

        <footer className="dashboard-footer">
          © 2026 Clario Client Service Management Portal.
          All rights reserved.
        </footer>

      </main>

    </div>
  );
}


export default Dashboard;