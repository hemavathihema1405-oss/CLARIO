import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Headset,
  LayoutDashboard,
  FileText,
  Wrench,
  MessageSquare,
  Star,
  Bell,
  History,
  User,
  LogOut,
} from "lucide-react";
import { auth, notifications as notificationsApi } from "../api/client";
import "../styles/Dashboard.css";

// One menu for every customer page. To add a page later, add one line here.
const MENU = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/requests", label: "My Requests", icon: FileText },
  { to: "/explore-services", label: "Service Catalogue", icon: Wrench, also: ["/services"] },
  { to: "/complaints", label: "Complaints", icon: MessageSquare },
  { to: "/feedback", label: "Feedback", icon: Star },
  { to: "/notifications", label: "Notifications", icon: Bell, badge: true },
  { to: "/service-history", label: "Service History", icon: History },
  { to: "/profile", label: "My Profile", icon: User },
  { to: "/support", label: "Customer Support", icon: Headset },
];

// Sidebar + page area. Wrap any customer page in <CustomerLayout> to give it the sidebar.
// the item is highlighted on its own page, on pages inside it, and on related pages (item.also)
const isActive = (item, path) =>
  [item.to, ...(item.also || [])].some((base) => path === base || path.startsWith(base + "/"));

// showBadge={false} skips the unread-count request (used on pages visitors can also open)
export default function CustomerLayout({ children, showBadge = true }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [unread, setUnread] = useState(0);

  // unread badge: refreshed on every page change and every 30 seconds
  useEffect(() => {
    if (!showBadge) return undefined;
    let cancelled = false;

    const load = () =>
      notificationsApi
        .unreadCount()
        .then((count) => !cancelled && setUnread(count))
        .catch(() => {});

    load();
    const timer = setInterval(load, 30000);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [location.pathname, showBadge]);

  const handleLogout = () => {
    auth.logout();
    navigate("/login");
  };

  return (
    <div className="dashboard-layout">

      <aside className="dashboard-sidebar customer-sidebar">

        <Link to="/" className="dashboard-brand" style={{ textDecoration: "none" }}>
          <Headset size={26} />
          <h2>Clario</h2>
        </Link>

        <p className="dashboard-menu-title">MENU</p>

        {MENU.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={isActive(item, location.pathname) ? "active" : ""}
            >
              <Icon size={19} />
              {item.label}

              {item.badge && unread > 0 && (
                <span className="dashboard-notification-count">{unread}</span>
              )}
            </Link>
          );
        })}

        <button className="dashboard-logout" onClick={handleLogout}>
          <LogOut size={19} />
          Logout
        </button>

      </aside>

      <main className="dashboard-main">{children}</main>

    </div>
  );
}
