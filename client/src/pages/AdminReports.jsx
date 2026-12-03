import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  FileText,
  Users,
  MessageSquare,
  Star,
  Download,
  BarChart3,
} from "lucide-react";

import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from "recharts";

import "../styles/AdminReports.css";
import { useEffect } from "react";
import {
  requests as requestsApi,
  complaints as complaintsApi,
  feedback as feedbackApi,
  users as usersApi,
} from "../api/client";

function AdminReports() {
  const [requests, setRequests] = useState([]);
const [customers, setCustomers] = useState([]);
const [complaints, setComplaints] = useState([]);
const [feedback, setFeedback] = useState([]);

useEffect(() => {
  const load = (task, apply) =>
    task()
      .then(apply)
      .catch((err) => console.error("Report load failed:", err.message));

  load(() => requestsApi.list({ limit: 500 }), setRequests);
  load(() => usersApi.list(), setCustomers);
  load(() => complaintsApi.list({ limit: 500 }), setComplaints);
  load(
    () => feedbackApi.list({ limit: 500 }),
    (data) => setFeedback(data.feedback)
  );
}, []);
  const pending = requests.filter(
    (r) => r.status === "Pending"
  ).length;


  const inProgress = requests.filter(
    (r) => r.status === "In Progress"
  ).length;

  const completed = requests.filter(
    (r) => r.status === "Completed"
  ).length;

  const openComplaints = complaints.filter(
    (c) => !["Resolved", "Closed"].includes(c.status)
  ).length;

  const averageRating =
    feedback.length > 0
      ? (
          feedback.reduce(
            (total, item) => total + Number(item.rating || 0),
            0
          ) / feedback.length
        ).toFixed(1)
      : "0.0";

  // Request status chart
  const statusData = [
    { name: "Pending", value: pending },
    { name: "In Progress", value: inProgress },
    { name: "Completed", value: completed },
    {
      name: "Other",
      value: requests.length - pending - inProgress - completed,
    },
  ].filter((item) => item.value > 0);

  const chartColors = [
    "#f59e0b",
    "#3a506b",
    "#16a34a",
    "#94a3b8",
  ];

  // Service category analysis
  const serviceCounts = {};

  requests.forEach((request) => {
    const service = request.service || "Other";

    serviceCounts[service] =
      (serviceCounts[service] || 0) + 1;
  });

  const serviceData = Object.entries(serviceCounts).map(
    ([name, total]) => ({
      name,
      total,
    })
  );

  // Export CSV report
  const exportReport = () => {
    const rows = [
      ["CLARIO SERVICE MANAGEMENT REPORT"],
      ["Generated Date", new Date().toLocaleDateString("en-IN")],
      [],
      ["REPORT SUMMARY"],
      ["Total Requests", requests.length],
      ["Pending Requests", pending],
      ["In Progress Requests", inProgress],
      ["Completed Requests", completed],
      ["Total Customers", customers.length],
      ["Total Complaints", complaints.length],
      ["Open Complaints", openComplaints],
      ["Total Feedback", feedback.length],
      ["Average Rating", averageRating],
      [],
      ["SERVICE ANALYSIS"],
      ["Service Name", "Number of Requests"],
      ...serviceData.map((item) => [
        item.name,
        item.total,
      ]),
    ];

    const csvContent = rows
      .map((row) =>
        row
          .map((value) => {
            const safeValue = String(value ?? "").replace(/"/g, '""');
            return `"${safeValue}"`;
          })
          .join(",")
      )
      .join("\n");

    const blob = new Blob(
      ["\uFEFF" + csvContent],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = "Clario_Report.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  return (
    <div className="admin-reports-page">

      {/* HEADER */}
      <div className="reports-header">

        <div>
          <Link to="/admin" className="reports-back">
            <ArrowLeft size={17} />
            Back to Admin Dashboard
          </Link>

          <h1>Reports & Analytics</h1>

          <p>
            Monitor Clario's service performance and customer activity.
          </p>
        </div>

        <button
          className="reports-export-btn"
          onClick={exportReport}
        >
          <Download size={18} />
          Export Report
        </button>

      </div>

      {/* SUMMARY CARDS */}
      <div className="reports-stats-grid">

        <div className="reports-stat-card">
          <div className="reports-stat-icon purple">
            <FileText size={23} />
          </div>

          <div>
            <h3>{requests.length}</h3>
            <p>Total Requests</p>
          </div>
        </div>

        <div className="reports-stat-card">
          <div className="reports-stat-icon blue">
            <Users size={23} />
          </div>

          <div>
            <h3>{customers.length}</h3>
            <p>Total Customers</p>
          </div>
        </div>

        <div className="reports-stat-card">
          <div className="reports-stat-icon orange">
            <MessageSquare size={23} />
          </div>

          <div>
            <h3>{openComplaints}</h3>
            <p>Open Complaints</p>
          </div>
        </div>

        <div className="reports-stat-card">
          <div className="reports-stat-icon green">
            <Star size={23} />
          </div>

          <div>
            <h3>{averageRating} / 5</h3>
            <p>Average Rating</p>
          </div>
        </div>

      </div>

      {/* REQUEST STATUS */}
      <div className="reports-chart-grid">

        <section className="reports-chart-card">

          <h2>Request Status Analysis</h2>

          <p>Distribution of service requests by status.</p>

          {statusData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={statusData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={95}
                  label
                >
                  {statusData.map((entry, index) => (
                    <Cell
                      key={entry.name}
                      fill={chartColors[index % chartColors.length]}
                    />
                  ))}
                </Pie>

                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="reports-empty">
              No request data available.
            </div>
          )}

        </section>

        {/* SERVICE ANALYSIS */}
        <section className="reports-chart-card">

          <h2>Service Analysis</h2>

          <p>Number of requests received for each service.</p>

          {serviceData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={serviceData}>

                <CartesianGrid strokeDasharray="3 3" />

                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11 }}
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
            <div className="reports-empty">
              No service data available.
            </div>
          )}

        </section>

      </div>

      {/* REQUEST SUMMARY */}
      <section className="reports-table-card">

        <div className="reports-section-heading">
          <div>
            <h2>Request Summary</h2>
            <p>Current service request statistics.</p>
          </div>

          <BarChart3 size={25} />
        </div>

        <div className="reports-table-wrapper">

          <table className="reports-table">

            <thead>
              <tr>
                <th>REQUEST STATUS</th>
                <th>NUMBER OF REQUESTS</th>
                <th>PERCENTAGE</th>
              </tr>
            </thead>

            <tbody>

              {[
                ["Pending", pending],
                ["In Progress", inProgress],
                ["Completed", completed],
              ].map(([name, value]) => (

                <tr key={name}>
                  <td>{name}</td>

                  <td>{value}</td>

                  <td>
                    {requests.length > 0
                      ? ((value / requests.length) * 100).toFixed(1)
                      : "0.0"}
                    %
                  </td>
                </tr>

              ))}

            </tbody>

          </table>

        </div>

      </section>

      {/* ADDITIONAL REPORTS */}
      <div className="reports-bottom-grid">

        <div className="reports-info-card">
          <h3>Customer Overview</h3>

          <div className="reports-info-row">
            <span>Registered Customers</span>
            <strong>{customers.length}</strong>
          </div>

          <div className="reports-info-row">
            <span>Total Service Requests</span>
            <strong>{requests.length}</strong>
          </div>
        </div>

        <div className="reports-info-card">
          <h3>Customer Feedback</h3>

          <div className="reports-info-row">
            <span>Total Feedback</span>
            <strong>{feedback.length}</strong>
          </div>

          <div className="reports-info-row">
            <span>Average Rating</span>
            <strong>{averageRating} / 5</strong>
          </div>
        </div>

      </div>

      <footer className="reports-footer">
        © 2026 Clario. All rights reserved.
      </footer>

    </div>
  );
}

export default AdminReports;