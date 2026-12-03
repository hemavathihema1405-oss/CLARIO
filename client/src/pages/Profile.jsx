import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  FileText,
  MessageSquare,
  Star,
  Bell,
  History,
  User,
  LogOut,
  Mail,
  Phone,
  Save,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import { Link, useNavigate } from "react-router-dom";
import "../styles/Profile.css";
import { users as usersApi, auth, dashboard as dashboardApi } from "../api/client";
import RequestSections from "../components/RequestSections";

function Profile() {
  const navigate = useNavigate();

  const [currentUser, setCurrentUser] = useState(() =>
    JSON.parse(localStorage.getItem("clarioCurrentUser") || "null")
  );

  const [formData, setFormData] = useState({
    name: currentUser?.name || "",
    email: currentUser?.email || "",
    phone: currentUser?.phone || "",
  });

  const [message, setMessage] = useState("");
  const [groups, setGroups] = useState({ pending: [], approved: [], ongoing: [], completed: [], history: [] });

  // THIS CUSTOMER'S REQUESTS, GROUPED BY STAGE
  useEffect(() => {
    dashboardApi
      .customer()
      .then((data) => setGroups(data.groups))
      .catch(() => {});
  }, []);

  // LOAD THE LATEST PROFILE FROM THE DATABASE
  useEffect(() => {
    auth
      .me()
      .then((user) => {
        setCurrentUser(user);
        setFormData({
          name: user.name || "",
          email: user.email || "",
          phone: user.phone || "",
        });
      })
      .catch(() => {});
  }, []);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });

    setMessage("");
  };

  // SAVE PROFILE TO THE DATABASE
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.name.trim() || !formData.phone.trim()) {
      setMessage("Please fill in all required fields.");
      return;
    }

    try {
      const updatedUser = await usersApi.updateProfile({
        name: formData.name.trim(),
        phone: formData.phone.trim(),
      });

      setCurrentUser(updatedUser);
      setMessage("Profile updated successfully!");
    } catch (err) {
      setMessage(err.message);
    }
  };

  const handleLogout = () => {
    auth.logout();
    navigate("/login");
  };

  return (
    <div className="profile-layout">

      {/* SIDEBAR */}

      <aside className="profile-sidebar">

        <div className="profile-brand">
          <UserRound size={25} />
          <h2>Clario</h2>
        </div>

        <p className="profile-menu-title">MENU</p>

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

        <Link to="/service-history">
          <History size={19} />
          Service History
        </Link>

        <Link to="/profile" className="active">
          <User size={19} />
          My Profile
        </Link>

        <button
          className="profile-logout"
          onClick={handleLogout}
        >
          <LogOut size={19} />
          Logout
        </button>

      </aside>

      {/* MAIN CONTENT */}

      <main className="profile-main">

        <header className="profile-header">
          <div>
            <h1>My Profile</h1>
            <p>Manage your personal information and account details.</p>
          </div>

          <div className="profile-header-user">
            <div className="profile-avatar">
              {currentUser?.name?.charAt(0) || "C"}
            </div>

            <span>{currentUser?.name || "Customer"}</span>
          </div>
        </header>

        {/* PROFILE OVERVIEW */}

        <section className="profile-overview">

          <div className="profile-large-avatar">
            {currentUser?.name?.charAt(0) || "C"}
          </div>

          <div>
            <h2>{currentUser?.name || "Customer"}</h2>
            <p>{currentUser?.email || "No email available"}</p>

            <span className="profile-role-badge">
              <ShieldCheck size={14} />
              {currentUser?.role || "Customer"}
            </span>
          </div>

        </section>

        {/* PROFILE FORM */}

        <section className="profile-form-card">
          <div className="form-heading">
            <h2>My Service Requests</h2>
            <p>Where each of your requests stands, with its progress.</p>
          </div>
          <RequestSections groups={groups} />
        </section>

        <section className="profile-form-card">

          <div className="profile-form-heading">
            <h2>Personal Information</h2>
            <p>Update your account information below.</p>
          </div>

          {message && (
            <div className="profile-message">
              {message}
            </div>
          )}

          <form onSubmit={handleSubmit}>

            <div className="profile-form-grid">

              <div className="profile-input-group">

                <label>Full Name *</label>

                <div className="profile-input-wrapper">
                  <User size={18} />

                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Enter your full name"
                    required
                  />
                </div>

              </div>

              <div className="profile-input-group">

                <label>Email Address</label>

                <div className="profile-input-wrapper">
                  <Mail size={18} />

                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    readOnly
                  />
                </div>

                <small>Email address cannot be changed here.</small>

              </div>

              <div className="profile-input-group">

                <label>Phone Number *</label>

                <div className="profile-input-wrapper">
                  <Phone size={18} />

                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="Enter your phone number"
                    required
                  />
                </div>

              </div>

              <div className="profile-input-group">

                <label>Account Role</label>

                <div className="profile-input-wrapper">
                  <ShieldCheck size={18} />

                  <input
                    type="text"
                    value={currentUser?.role || "Customer"}
                    readOnly
                  />
                </div>

              </div>

            </div>

            <div className="profile-form-actions">

              <button type="submit">
                <Save size={18} />
                Save Changes
              </button>

            </div>

          </form>

        </section>

        {/* ACCOUNT INFORMATION */}

        <section className="profile-account-card">

          <h2>Account Information</h2>

          <div className="profile-account-row">
            <span>Account Type</span>
            <strong>Customer Account</strong>
          </div>

          <div className="profile-account-row">
            <span>Registered Email</span>
            <strong>{currentUser?.email || "Not available"}</strong>
          </div>

          <div className="profile-account-row">
            <span>Account Status</span>
            <strong className="profile-active-status">
              Active
            </strong>
          </div>

        </section>

      </main>

    </div>
  );
}

export default Profile;