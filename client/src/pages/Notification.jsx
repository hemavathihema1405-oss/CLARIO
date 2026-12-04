import { useState, useEffect } from "react";

import {
  Bell,
  CheckCircle,
  Clock,
  Trash2,
  LayoutDashboard,
  FileText,
  MessageSquare,
  Star,
  LogOut,
  CheckCheck,
  Inbox,
  Users,
  Wrench,
  BarChart3,
  Headset,
} from "lucide-react";
import "../styles/Notification.css";
import { Link, useNavigate } from "react-router-dom";
import CustomerLayout from "../components/CustomerLayout";
import AdminLayout from "../components/AdminLayout";

import { notifications as notificationsApi, auth } from "../api/client";

function Notifications() {
  const navigate = useNavigate();

  const currentUser = (() => {
    try {
      return JSON.parse(
        localStorage.getItem("clarioCurrentUser") || "null"
      );
    } catch {
      return null;
    }
  })();

  const isAdmin = currentUser?.role?.toLowerCase() === "admin";

  const [notifications, setNotifications] = useState([]);

  const loadNotifications = async () => {
    try {
      const data = await notificationsApi.list();
      setNotifications(data.notifications);
    } catch (err) {
      console.error("Could not load notifications:", err.message);
    }
  };

  useEffect(() => {
    loadNotifications();

    // check for new notifications every 20 seconds
    const timer = setInterval(loadNotifications, 20000);
    return () => clearInterval(timer);
  }, []);

  const unreadCount = notifications.filter((item) => !item.read).length;

  const markAsRead = async (id) => {
    try {
      await notificationsApi.markRead(id);
      setNotifications((previous) =>
        previous.map((item) =>
          item.id === id ? { ...item, read: true } : item
        )
      );
    } catch (err) {
      alert(err.message);
    }
  };

  const markAllAsRead = async () => {
    try {
      await notificationsApi.markAllRead();
      setNotifications((previous) =>
        previous.map((item) => ({ ...item, read: true }))
      );
    } catch (err) {
      alert(err.message);
    }
  };

  const deleteNotification = async (id) => {
    try {
      await notificationsApi.remove(id);
      setNotifications((previous) =>
        previous.filter((item) => item.id !== id)
      );
    } catch (err) {
      alert(err.message);
    }
  };

  const handleLogout = () => {
    auth.logout();
    navigate("/login");
  };

  const getNotificationIcon = (item) => {
    if (item.type === "request") {
      return <FileText size={21} />;
    }

    if (item.type === "complaint") {
      return <MessageSquare size={21} />;
    }

    if (item.type === "support") {
      return <Inbox size={21} />;
    }

    if (item.type === "feedback") {
      return <Star size={21} />;
    }

    return <Bell size={21} />;
  };

  // admins get the admin sidebar, customers the customer sidebar
  const Shell = isAdmin ? AdminLayout : CustomerLayout;

  return (
     <div className="notification-page">
    <Shell>

        <header className="notification-header">

          <div>
            <h1>Notifications</h1>

            <p>
              {isAdmin
                ? "Stay updated about customer activities and service operations."
                : "Stay updated about your service activities."}
            </p>
          </div>

          <div className="notification-user">

            <div className="notification-avatar">
              {currentUser?.name?.charAt(0)?.toUpperCase() ||
                (isAdmin ? "A" : "C")}
            </div>

            <span>
              {currentUser?.name || (isAdmin ? "Admin" : "Customer")}
            </span>

          </div>

        </header>

        {/* SUMMARY */}

        <section className="notification-summary">

          <div>
            <Bell size={24} />

            <div>
              <h2>{notifications.length}</h2>
              <p>Total Notifications</p>
            </div>
          </div>

          <div>
            <Clock size={24} />

            <div>
              <h2>{unreadCount}</h2>
              <p>Unread Notifications</p>
            </div>
          </div>

          <div>
            <CheckCircle size={24} />

            <div>
              <h2>
                {notifications.length - unreadCount}
              </h2>

              <p>Read Notifications</p>
            </div>
          </div>

        </section>

        {/* NOTIFICATION LIST */}

        <section className="notification-card">

          <div className="notification-card-header">

            <div>
              <h2>Recent Updates</h2>

              <p>
                {isAdmin
                  ? "Latest customer activities and updates"
                  : "Your latest service notifications"}
              </p>
            </div>

            <button
              onClick={markAllAsRead}
              disabled={unreadCount === 0}
            >
              <CheckCheck size={17} />
              Mark All as Read
            </button>

          </div>

          {notifications.length > 0 ? (

            <div className="notification-list">

              {notifications.map((item) => (

                <div
                  key={item.id}
                  className={`notification-item ${
      item.read ? "read" : "unread"
    } type-${item.type || "update"
                  }`}
                >

                  <div className="notification-icon">
                    {getNotificationIcon(item)}
                  </div>

                  <div className="notification-content">

                    <h3>{item.title}</h3>

                    <p>{item.message}</p>

                    <span>
                      {item.date || "Recently"}
                    </span>

                    {!item.read && (
                      <small className="notification-new-label">
                        New
                      </small>
                    )}

                  </div>

                  <div className="notification-actions">

                    {!item.read && (
                      <button
                        onClick={() => markAsRead(item.id)}
                      >
                        Mark Read
                      </button>
                    )}

                    <button
                      className="delete-notification"
                      onClick={() => deleteNotification(item.id)}
                      title="Delete notification"
                    >
                      <Trash2 size={17} />
                    </button>

                  </div>

                </div>

              ))}

            </div>

          ) : (

            <div className="notification-empty">

              <Bell size={45} />

              <h3>No notifications yet</h3>

              <p>
                {isAdmin
                  ? "New customer requests, complaints, feedback and support messages will appear here."
                  : "You will see updates about your service requests, complaints and support activities here."}
              </p>

            </div>

          )}

        </section>

      </Shell>
      </div>
  );
}

export default Notifications;