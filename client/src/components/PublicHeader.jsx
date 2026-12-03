import { Link, NavLink } from "react-router-dom";
import { Zap } from "lucide-react";
import { getToken } from "../api/client";
import "../styles/PublicServices.css";

// Shown on pages anyone can open. Only changes the buttons; real access is checked by the server.
export default function PublicHeader() {
  let user = null;
  try {
    user = getToken() ? JSON.parse(localStorage.getItem("clarioCurrentUser")) : null;
  } catch {
    user = null;
  }

  return (
    <header className="pub-header">
      <Link to="/" className="pub-logo">
        <span className="pub-logo-icon">
          <Zap size={20} />
        </span>
        Clario
      </Link>

      <nav className="pub-nav">
        <NavLink to="/services" end>Services</NavLink>
        <NavLink to="/explore-services">Explore</NavLink>
      </nav>

      <div className="pub-actions">
        {user ? (
          <Link to={user.role === "admin" ? "/admin" : "/dashboard"} className="pub-btn pub-btn-solid">
            My Dashboard
          </Link>
        ) : (
          <>
            <Link to="/login" className="pub-btn pub-btn-ghost">Login</Link>
            <Link to="/register" className="pub-btn pub-btn-solid">Register</Link>
          </>
        )}
      </div>
    </header>
  );
}
