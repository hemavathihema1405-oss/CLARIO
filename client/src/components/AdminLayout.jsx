import { Link, NavLink } from "react-router-dom";
import {
  Headset,
  LayoutDashboard,
  FileText,
  Users,
  UserCog,
  BarChart3,
  Wrench,
  MessageSquare,
  Star,
  Bell,
  LogOut,
} from "lucide-react";
import { auth } from "../api/client";
import "../styles/AdminDashboard.css";

// One menu for every admin page. To add a page later, add one line here.
const MENU = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/requests", label: "Manage Requests", icon: FileText },
  { to: "/admin/registered-customers", label: "Customers", icon: Users },
  { to: "/admin/reports", label: "Reports & Analytics", icon: BarChart3 },
  { to: "/admin/customers", label: "Manage Customers", icon: UserCog },
  { to: "/admin/services", label: "Manage Services", icon: Wrench },
  { to: "/admin/complaints", label: "Complaints", icon: MessageSquare },
  { to: "/admin/feedback", label: "Feedback", icon: Star },
  { to: "/admin/support", label: "Customer Support", icon: Headset },
  { to: "/admin/notifications", label: "Notifications", icon: Bell },
];

// Sidebar + page area. Wrap any admin page in <AdminLayout> to give it the sidebar.
export default function AdminLayout({ children }) {
  const handleLogout = () => {
    auth.logout();
    window.location.href = "/login";
  };

  return (
    <div className="admin-layout">

      <aside className="admin-sidebar">

        <Link to="/" className="admin-logo">
          <div className="admin-logo-icon">
            <Headset size={23} />
          </div>
          <span>Clario</span>
        </Link>

        <p className="admin-menu-title">ADMIN MENU</p>

        <nav className="admin-nav">
          {MENU.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `admin-nav-link${isActive ? " active" : ""}`}
            >
              <Icon size={19} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="admin-sidebar-bottom">

          <div className="admin-help-card">
            <Headset size={23} />
            <h4>Clario Support</h4>
            <p>Manage your customer service efficiently.</p>
          </div>

          <button className="admin-logout" onClick={handleLogout}>
            <LogOut size={19} />
            Logout
          </button>

        </div>

      </aside>

      <main className="admin-main">{children}</main>

    </div>
  );
}
