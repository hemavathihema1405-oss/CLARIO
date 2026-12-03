import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  LayoutDashboard,
  Users,
  FileText,
  MessageSquare,
  Star,
  Bell,
  LogOut,
  Search,
  Clock,
  CheckCircle,
  TrendingUp,
  Headset,
  Menu,
  ArrowUpRight,
  BarChart3,
  Wrench,
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";

import "../styles/AdminDashboard.css";
import {
  requests as requestsApi,
  complaints as complaintsApi,
  feedback as feedbackApi,
  users as usersApi,
  notifications as notificationsApi,
  auth,
} from "../api/client";


function getAdminUser() {
  try {
    return JSON.parse(localStorage.getItem("clarioCurrentUser") || "null");
  } catch {
    return null;
  }
}
/* =====================================
   ADMIN DASHBOARD
===================================== */

import AdminRequestModal from "../components/AdminRequestModal";

function AdminDashboard() {
  const navigate = useNavigate();

  // ADMIN DETAILS
  const adminUser = getAdminUser();
  const adminName = adminUser?.name || "Administrator";

  // DATA FROM THE DATABASE
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [requests, setRequests] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [feedback, setFeedback] = useState([]);

  // SEARCH AND FILTER STATES
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");

  const [complaintSearch, setComplaintSearch] = useState("");
  const [complaintFilter, setComplaintFilter] = useState("All");

  const [feedbackSearch, setFeedbackSearch] = useState("");
  const [ratingFilter, setRatingFilter] = useState("All");

  const loadAll = async () => {
    try {
      const [
        requestList,
        customerList,
        complaintList,
        feedbackData,
        unread,
      ] = await Promise.all([
        requestsApi.list(),
        usersApi.list(),
        complaintsApi.list(),
        feedbackApi.list(),
        notificationsApi.unreadCount(),
      ]);

      setRequests(requestList);
      setCustomers(customerList);
      setComplaints(complaintList);
      setFeedback(feedbackData.feedback);
      setUnreadNotifications(unread);
    } catch (err) {
      alert(err.message);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  /* THE REQUEST BEING REVIEWED IN THE POP-UP */
  const [managed, setManaged] = useState(null);

  const requestChanged = (updated) => {
    setRequests((previous) => previous.map((request) => (request.id === updated.id ? updated : request)));
    setManaged(updated);
  };

  /* UPDATE SERVICE REQUEST STATUS */
  const updateStatus = async (id, newStatus) => {
    try {
      const updated = await requestsApi.updateStatus(id, newStatus);
      setRequests((previous) =>
        previous.map((request) => (request.id === id ? updated : request))
      );
    } catch (err) {
      alert(err.message);
    }
  };

  /* UPDATE COMPLAINT STATUS */
  const updateComplaintStatus = async (id, newStatus) => {
    try {
      const updated = await complaintsApi.updateStatus(id, newStatus);
      setComplaints((previous) =>
        previous.map((complaint) =>
          complaint.id === id ? updated : complaint
        )
      );
    } catch (err) {
      alert(err.message);
    }
  };

  /* LOGOUT */
  const handleLogout = () => {
    auth.logout();
    window.location.href = "/login";
  };

  /* =====================================
     SERVICE REQUEST STATISTICS
  ===================================== */

  const totalRequests = requests.length;

  const pendingRequests = requests.filter(
    (r) => r.status === "Pending"
  ).length;

  const acceptedRequests = requests.filter(
    (r) => r.status === "Accepted"
  ).length;

  const inProgressRequests = requests.filter(
    (r) => r.status === "In Progress"
  ).length;

  const completedRequests = requests.filter(
    (r) => r.status === "Completed"
  ).length;

  const rejectedRequests = requests.filter(
    (r) => r.status === "Rejected"
  ).length;


  /* =====================================
     COMPLAINT STATISTICS
  ===================================== */

  const totalComplaints = complaints.length;

  const openComplaints = complaints.filter(
    (c) => c.status === "Open"
  ).length;

  const progressComplaints = complaints.filter(
    (c) => c.status === "In Progress"
  ).length;

  const resolvedComplaints = complaints.filter(
    (c) => c.status === "Resolved"
  ).length;


  /* =====================================
     FILTER SERVICE REQUESTS
  ===================================== */

  const filteredRequests = requests.filter((request) => {

    const matchesSearch =
      `${request.id || ""} ${request.customerName || ""} ${request.service || ""} ${request.subject || ""}`
        .toLowerCase()
        .includes(search.toLowerCase());

    const matchesFilter =
      activeFilter === "All" ||
      (request.status || "Pending") === activeFilter;

    return matchesSearch && matchesFilter;
  });


  /* =====================================
     FILTER COMPLAINTS
  ===================================== */

  const filteredComplaints = complaints.filter((complaint) => {

    const matchesSearch =
      `${complaint.id || ""} ${complaint.customerName || ""} ${complaint.subject || ""} ${complaint.category || ""}`
        .toLowerCase()
        .includes(complaintSearch.toLowerCase());

    const matchesFilter =
      complaintFilter === "All" ||
      (complaint.status || "Open") === complaintFilter;

    return matchesSearch && matchesFilter;
  });


  /* =====================================
     FEEDBACK ANALYTICS
  ===================================== */

  const totalFeedback = feedback.length;

  const averageRating =
    totalFeedback > 0
      ? (
          feedback.reduce(
            (total, item) => total + Number(item.rating || 0),
            0
          ) / totalFeedback
        ).toFixed(1)
      : "0.0";

  const fiveStarCount = feedback.filter(
    (item) => Number(item.rating) === 5
  ).length;


  /* =====================================
     FILTER CUSTOMER FEEDBACK
  ===================================== */

  const filteredFeedback = feedback.filter((item) => {

    const matchesSearch =
      `${item.id || ""} ${item.customerName || ""} ${item.service || ""} ${item.comments || ""}`
        .toLowerCase()
        .includes(feedbackSearch.toLowerCase());

    const matchesRating =
      ratingFilter === "All" ||
      Number(item.rating) === Number(ratingFilter);

    return matchesSearch && matchesRating;
  });


  /* =====================================
     REQUEST STATUS CHART DATA
  ===================================== */

  const statusData = [
    { name: "Pending", value: pendingRequests },
    { name: "Approved", value: acceptedRequests },
    { name: "In Progress", value: inProgressRequests },
    { name: "Completed", value: completedRequests },
    { name: "Rejected", value: rejectedRequests },
  ];


  const chartColors = [
    "#f59e0b",
    "#3a506b",
    "#5bc0be",
    "#16a34a",
    "#dc2626",
  ];


  /* =====================================
     SERVICE CATEGORY CHART DATA
  ===================================== */

  const serviceCounts = requests.reduce((acc, request) => {

    const serviceName = request.service || "Other";

    acc[serviceName] = (acc[serviceName] || 0) + 1;

    return acc;

  }, {});


  const serviceData = Object.entries(serviceCounts).map(
    ([name, total]) => ({
      name,
      total,
    })
  );


  /* =====================================
     RETURN JSX
  ===================================== */

  return (

    <div className="admin-layout">

      {/* SIDEBAR */}

      <aside className="admin-sidebar">

        <Link to="/" className="admin-logo">

          <div className="admin-logo-icon">
            <Headset size={23} />
          </div>

          <span>Clario</span>

        </Link>


        <p className="admin-menu-title">
          ADMIN MENU
        </p>


        <nav className="admin-nav">

          <a href="#admin-overview" className="admin-nav-link active">
            <LayoutDashboard size={19} />
            Dashboard
          </a>

          <a href="#admin-requests" className="admin-nav-link">
            <FileText size={19} />
            Manage Requests
          </a>

          <a href="#admin-customers" className="admin-nav-link">
            <Users size={19} />
            Customers
          </a>

          <Link to="/admin/reports" className="admin-nav-link">
            <BarChart3 size={19} />
            Reports & Analytics
          </Link>

          <Link to="/admin/customers" className="admin-nav-link">
            <Users size={19} />
            Manage Customers
          </Link>

          <Link to="/admin/services" className="admin-nav-link">
            <Wrench size={19} />
            Manage Services
          </Link>

          <a href="#admin-complaints" className="admin-nav-link">
            <MessageSquare size={19} />
            Complaints
          </a>

          <a href="#admin-feedback" className="admin-nav-link">
            <Star size={19} />
            Feedback
          </a>

          <Link to="/admin/support" className="admin-nav-link">
            <Headset size={19} />
            Customer Support
          </Link>

        </nav>


        <div className="admin-sidebar-bottom">

          <div className="admin-help-card">

            <Headset size={23} />

            <h4>Clario Support</h4>

            <p>
              Manage your customer service efficiently.
            </p>

          </div>


          <button
            className="admin-logout"
            onClick={handleLogout}
          >
            <LogOut size={19} />
            Logout
          </button>

        </div>

      </aside>


      {/* MAIN CONTENT */}

      <main className="admin-main" id="admin-overview">


        {/* TOPBAR */}

        <header className="admin-topbar">

          <div className="admin-topbar-left">

            <button className="admin-mobile-menu">
              <Menu size={22} />
            </button>

            <div>
              <h2>Admin Dashboard</h2>

              <p>
                Monitor and manage your service operations.
              </p>
            </div>

          </div>


          <div className="admin-topbar-right">

            {/* WORKING NOTIFICATION BELL */}

            <button
              className="admin-notification"
              onClick={() => navigate("/admin/notifications")}
              title="Notifications"
            >

              <Bell size={21} />

              {unreadNotifications > 0 && (
                <span>
                  {unreadNotifications > 99
                    ? "99+"
                    : unreadNotifications}
                </span>
              )}

            </button>


            <div className="admin-profile-avatar">
              {adminName.charAt(0).toUpperCase()}
            </div>

            <div className="admin-profile-info">
              <strong>{adminName}</strong>
              <small>Administrator</small>
            </div>

          </div>

        </header>


        {/* WELCOME SECTION */}

        <section className="admin-welcome">

          <div>

            <span>ADMINISTRATION PANEL</span>

            <h1>
              Welcome back, {adminName}! 👋
            </h1>

            <p>
              Here's what's happening with your client service portal today.
            </p>

          </div>

          <div className="admin-welcome-icon">
            <LayoutDashboard size={48} />
          </div>

        </section>


        {/* STATISTICS */}

        <section className="admin-stats">

          <div className="admin-stat-card">

            <div className="admin-stat-top">

              <div className="admin-stat-icon purple">
                <FileText size={22} />
              </div>

              <ArrowUpRight size={18} />

            </div>

            <h2>{totalRequests}</h2>
            <p>Total Requests</p>
            <small>All submitted requests</small>

          </div>


          <div className="admin-stat-card">

            <div className="admin-stat-top">

              <div className="admin-stat-icon orange">
                <Clock size={22} />
              </div>

            </div>

            <h2>{pendingRequests}</h2>
            <p>Pending Requests</p>
            <small>Awaiting attention</small>

          </div>


          <div className="admin-stat-card">

            <div className="admin-stat-top">

              <div className="admin-stat-icon blue">
                <CheckCircle size={22} />
              </div>

            </div>

            <h2>{acceptedRequests}</h2>
            <p>Approved Requests</p>
            <small>Approved by administrator</small>

          </div>


          <div className="admin-stat-card">

            <div className="admin-stat-top">

              <div className="admin-stat-icon blue">
                <TrendingUp size={22} />
              </div>

            </div>

            <h2>{inProgressRequests}</h2>
            <p>In Progress</p>
            <small>Currently being handled</small>

          </div>


          <div className="admin-stat-card">

            <div className="admin-stat-top">

              <div className="admin-stat-icon green">
                <CheckCircle size={22} />
              </div>

            </div>

            <h2>{completedRequests}</h2>
            <p>Completed</p>
            <small>Successfully resolved</small>

          </div>


          <div className="admin-stat-card">

            <div className="admin-stat-top">

              <div className="admin-stat-icon red">
                <Users size={22} />
              </div>

            </div>

            <h2>{customers.length}</h2>
            <p>Total Customers</p>
            <small>Registered accounts</small>

          </div>

        </section>


        {/* ANALYTICS */}

        <section className="admin-charts" id="admin-analytics">


          {/* REQUEST STATUS CHART */}

          <div className="admin-chart-card">

            <div className="admin-section-heading">

              <div>
                <h3>Request Status Overview</h3>

                <p>
                  Distribution of customer requests.
                </p>
              </div>

            </div>


            {totalRequests > 0 ? (

              <ResponsiveContainer width="100%" height={260}>

                <PieChart>

                  <Pie
                    data={statusData.filter((item) => item.value > 0)}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    label
                  >

                    {statusData
                      .filter((item) => item.value > 0)
                      .map((entry) => (

                        <Cell
                          key={entry.name}
                          fill={
                            chartColors[
                              statusData.findIndex(
                                (item) => item.name === entry.name
                              )
                            ]
                          }
                        />

                      ))}

                  </Pie>

                  <Tooltip />

                </PieChart>

              </ResponsiveContainer>

            ) : (

              <div className="admin-empty-chart">
                <FileText size={35} />
                <p>No request data available yet.</p>
              </div>

            )}


            <div className="chart-legend">

              {statusData.map((item, index) => (

                <div key={item.name}>

                  <span
                    style={{
                      background: chartColors[index],
                    }}
                  ></span>

                  {item.name}: {item.value}

                </div>

              ))}

            </div>

          </div>


          {/* SERVICE CATEGORY CHART */}

          <div className="admin-chart-card">

            <div className="admin-section-heading">

              <div>
                <h3>Service Requests</h3>

                <p>
                  Requests by service category.
                </p>
              </div>

            </div>


            {serviceData.length > 0 ? (

              <ResponsiveContainer width="100%" height={300}>

                <BarChart data={serviceData}>

                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                  />

                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 10 }}
                    interval={0}
                  />

                  <YAxis allowDecimals={false} />

                  <Tooltip />

                  <Bar
                    dataKey="total"
                    fill="#3a506b"
                    radius={[6, 6, 0, 0]}
                  />

                </BarChart>

              </ResponsiveContainer>

            ) : (

              <div className="admin-empty-chart">
                <TrendingUp size={35} />
                <p>No service data available yet.</p>
              </div>

            )}

          </div>

        </section>


        {/* MANAGE SERVICE REQUESTS */}

        <section className="admin-table-card" id="admin-requests">

          <div className="admin-table-heading">

            <div>
              <h3>Manage Service Requests</h3>

              <p>
                Review customer requests and update their status.
              </p>
            </div>


            <div className="admin-search">

              <Search size={17} />

              <input
                type="text"
                placeholder="Search requests..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />

            </div>

          </div>


          {/* REQUEST FILTERS */}

          <div className="admin-filters">

            {[
              "All",
              "Pending",
              "Accepted",
              "In Progress",
              "Completed",
              "Rejected",
            ].map((filter) => (

              <button
                key={filter}
                className={
                  activeFilter === filter ? "selected" : ""
                }
                onClick={() => setActiveFilter(filter)}
              >
                {filter === "Accepted" ? "Approved" : filter}
              </button>

            ))}

          </div>


          {/* REQUEST TABLE */}

          <div className="admin-table-wrapper">

            <table className="admin-request-table">

              <thead>
                <tr>
                  <th>REQUEST ID</th>
                  <th>CUSTOMER</th>
                  <th>SERVICE</th>
                  <th>PRIORITY</th>
                  <th>DATE</th>
                  <th>STATUS</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>


              <tbody>

                {filteredRequests.map((request) => (

                  <tr key={request.id}>

                    <td>
                      <strong className="admin-request-id">
                        {request.id || "—"}
                      </strong>
                    </td>

                    <td>{request.customerName || "Customer"}</td>

                    <td>{request.service || "Not specified"}</td>

                    <td>
                      <span
                        className={`admin-priority ${(request.priority || "low").toLowerCase()}`}
                      >
                        {request.priority || "Low"}
                      </span>
                    </td>

                    <td>{request.date || "—"}</td>

                    <td>
                      <span
                        className={`admin-status ${(request.status || "pending")
                          .toLowerCase()
                          .replace(/\s+/g, "-")}`}
                      >
                        {request.status === "Accepted" ? "Approved" : request.status || "Pending"}
                        {(request.status === "Accepted" || request.status === "In Progress") &&
                          ` · ${request.progress || 0}%`}
                      </span>
                    </td>

                    <td>

                      <button
                        type="button"
                        className="status-select"
                        onClick={() => setManaged(request)}
                      >
                        {request.status === "Pending"
                          ? "Review"
                          : request.status === "Accepted" || request.status === "In Progress"
                          ? "Manage"
                          : "View"}
                      </button>

                    </td>

                  </tr>

                ))}


                {filteredRequests.length === 0 && (

                  <tr>
                    <td colSpan="7" className="admin-no-data">
                      <FileText size={35} />
                      <p>No service requests found.</p>
                    </td>
                  </tr>

                )}

              </tbody>

            </table>

          </div>

        </section>


        {managed && (
          <AdminRequestModal
            request={managed}
            onClose={() => setManaged(null)}
            onChanged={requestChanged}
          />
        )}

        {/* REGISTERED CUSTOMERS */}

        <section className="admin-table-card" id="admin-customers">

          <div className="admin-table-heading">

            <div>
              <h3>Registered Customers</h3>

              <p>
                View customers registered in Clario.
              </p>
            </div>

            <span className="customer-count">
              {customers.length} Customers
            </span>

          </div>


          <div className="admin-table-wrapper">

            <table className="admin-request-table">

              <thead>
                <tr>
                  <th>CUSTOMER NAME</th>
                  <th>EMAIL ADDRESS</th>
                  <th>PHONE NUMBER</th>
                  <th>ACCOUNT TYPE</th>
                </tr>
              </thead>


              <tbody>

                {customers.map((customer, index) => (

                  <tr key={customer.email || index}>

                    <td>
                      <div className="customer-name-cell">

                        <div className="customer-small-avatar">
                          {customer.name?.charAt(0).toUpperCase() || "C"}
                        </div>

                        <strong>{customer.name || "Customer"}</strong>

                      </div>
                    </td>

                    <td>{customer.email || "—"}</td>

                    <td>
                      {customer.phone || "Not provided"}
                    </td>

                    <td>
                      <span className="customer-role">
                        Customer
                      </span>
                    </td>

                  </tr>

                ))}


                {customers.length === 0 && (

                  <tr>
                    <td colSpan="4" className="admin-no-data">
                      <Users size={35} />
                      <p>No registered customers found.</p>
                    </td>
                  </tr>

                )}

              </tbody>

            </table>

          </div>

        </section>


        {/* MANAGE CUSTOMER COMPLAINTS */}

        <section className="admin-table-card" id="admin-complaints">

          <div className="admin-table-heading">

            <div>
              <h3>Manage Customer Complaints</h3>

              <p>
                Review complaints and update their status.
              </p>
            </div>


            <div className="admin-search">

              <Search size={17} />

              <input
                type="text"
                placeholder="Search complaints..."
                value={complaintSearch}
                onChange={(e) =>
                  setComplaintSearch(e.target.value)
                }
              />

            </div>

          </div>


          {/* COMPLAINT FILTERS */}

          <div className="admin-filters">

            {[
              "All",
              "Open",
              "In Progress",
              "Resolved",
            ].map((filter) => (

              <button
                key={filter}
                className={
                  complaintFilter === filter ? "selected" : ""
                }
                onClick={() => setComplaintFilter(filter)}
              >
                {filter}
              </button>

            ))}

          </div>


          {/* COMPLAINT TABLE */}

          <div className="admin-table-wrapper">

            <table className="admin-request-table">

              <thead>
                <tr>
                  <th>COMPLAINT ID</th>
                  <th>CUSTOMER</th>
                  <th>CATEGORY</th>
                  <th>SUBJECT</th>
                  <th>PRIORITY</th>
                  <th>DATE</th>
                  <th>STATUS</th>
                  <th>UPDATE STATUS</th>
                </tr>
              </thead>


              <tbody>

                {filteredComplaints.map((complaint) => (

                  <tr key={complaint.id}>

                    <td>
                      <strong className="admin-request-id">
                        {complaint.id || "—"}
                      </strong>
                    </td>

                    <td>{complaint.customerName || "Customer"}</td>

                    <td>{complaint.category || "General"}</td>

                    <td title={complaint.description}>
                      {complaint.subject || "—"}
                    </td>

                    <td>
                      <span
                        className={`admin-priority ${(complaint.priority || "low").toLowerCase()}`}
                      >
                        {complaint.priority || "Low"}
                      </span>
                    </td>

                    <td>{complaint.date || "—"}</td>

                    <td>
                      <span
                        className={`admin-complaint-status ${(complaint.status || "open")
                          .toLowerCase()
                          .replace(/\s+/g, "-")}`}
                      >
                        {complaint.status || "Open"}
                      </span>
                    </td>

                    <td>

                      <select
                        className="status-select"
                        value={complaint.status || "Open"}
                        onChange={(e) =>
                          updateComplaintStatus(
                            complaint.id,
                            e.target.value
                          )
                        }
                      >
                        <option value="Open">Open</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Resolved">Resolved</option>
                      </select>

                    </td>

                  </tr>

                ))}


                {filteredComplaints.length === 0 && (

                  <tr>
                    <td colSpan="8" className="admin-no-data">
                      <MessageSquare size={35} />
                      <p>No complaints found.</p>
                    </td>
                  </tr>

                )}

              </tbody>

            </table>

          </div>


          {/* COMPLAINT SUMMARY */}

          <div className="admin-complaint-summary">

            <div>
              <strong>{totalComplaints}</strong>
              <span>Total Complaints</span>
            </div>

            <div>
              <strong>{openComplaints}</strong>
              <span>Open</span>
            </div>

            <div>
              <strong>{progressComplaints}</strong>
              <span>In Progress</span>
            </div>

            <div>
              <strong>{resolvedComplaints}</strong>
              <span>Resolved</span>
            </div>

          </div>

        </section>


        {/* CUSTOMER FEEDBACK */}

        <section className="admin-table-card" id="admin-feedback">

          <div className="admin-table-heading">

            <div>
              <h3>Customer Feedback & Ratings</h3>

              <p>
                Review customer experiences and service ratings.
              </p>
            </div>


            <div className="admin-search">

              <Search size={17} />

              <input
                type="text"
                placeholder="Search feedback..."
                value={feedbackSearch}
                onChange={(e) => setFeedbackSearch(e.target.value)}
              />

            </div>

          </div>


          {/* FEEDBACK STATISTICS */}

          <div className="admin-feedback-stats">

            <div>
              <MessageSquare size={22} />
              <strong>{totalFeedback}</strong>
              <span>Total Feedback</span>
            </div>

            <div>
              <Star size={22} />
              <strong>{averageRating} / 5</strong>
              <span>Average Rating</span>
            </div>

            <div>
              <Star size={22} />
              <strong>{fiveStarCount}</strong>
              <span>Five-Star Reviews</span>
            </div>

          </div>


          {/* RATING FILTER */}

          <div className="admin-filters">

            {["All", "5", "4", "3", "2", "1"].map((rating) => (

              <button
                key={rating}
                className={
                  ratingFilter === rating ? "selected" : ""
                }
                onClick={() => setRatingFilter(rating)}
              >
                {rating === "All" ? "All Ratings" : `${rating} Stars`}
              </button>

            ))}

          </div>


          {/* FEEDBACK TABLE */}

          <div className="admin-table-wrapper">

            <table className="admin-request-table">

              <thead>
                <tr>
                  <th>FEEDBACK ID</th>
                  <th>CUSTOMER</th>
                  <th>SERVICE</th>
                  <th>REQUEST ID</th>
                  <th>RATING</th>
                  <th>COMMENTS</th>
                  <th>DATE</th>
                </tr>
              </thead>


              <tbody>

                {filteredFeedback.map((item) => (

                  <tr key={item.id}>

                    <td>
                      <strong className="admin-request-id">
                        {item.id || "—"}
                      </strong>
                    </td>

                    <td>{item.customerName || "Customer"}</td>

                    <td>{item.service || "—"}</td>

                    <td>{item.requestId || "—"}</td>

                    <td>
                      <div className="admin-rating-stars">

                        {[1, 2, 3, 4, 5].map((star) => (

                          <Star
                            key={star}
                            size={14}
                            fill={
                              star <= Number(item.rating)
                                ? "currentColor"
                                : "none"
                            }
                          />

                        ))}

                        <strong>{item.rating}/5</strong>

                      </div>
                    </td>

                    <td className="admin-feedback-comment">
                      {item.comments || "No comments"}
                    </td>

                    <td>{item.date || "—"}</td>

                  </tr>

                ))}


                {filteredFeedback.length === 0 && (

                  <tr>
                    <td colSpan="7" className="admin-no-data">
                      <Star size={35} />
                      <p>No customer feedback found.</p>
                    </td>
                  </tr>

                )}

              </tbody>

            </table>

          </div>

        </section>


        {/* FOOTER */}

        <footer className="admin-footer">

          © 2026 Clario. All rights reserved.

          <span>
            Admin Management Portal
          </span>

        </footer>


      </main>

    </div>

  );
}


export default AdminDashboard;