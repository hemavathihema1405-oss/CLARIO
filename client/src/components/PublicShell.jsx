import PublicHeader from "./PublicHeader";
import CustomerLayout from "./CustomerLayout";
import { getToken } from "../api/client";
import "../styles/PublicServices.css";

// Shown only to decide the layout. The server still checks every real request.
function loggedInCustomer() {
  try {
    return Boolean(getToken()) && JSON.parse(localStorage.getItem("clarioCurrentUser"))?.role === "customer";
  } catch {
    return false;
  }
}

// Wraps the public service pages (intro, explore, details):
// - a logged-in customer sees them inside the customer sidebar, like every other client page
// - a visitor (or admin) sees the normal public header and footer
export default function PublicShell({ children }) {
  if (loggedInCustomer()) {
    return (
      <CustomerLayout showBadge={false}>
        <div className="pub-page pub-in-portal">{children}</div>
      </CustomerLayout>
    );
  }

  return (
    <div className="pub-page">
      <PublicHeader />
      {children}
      <footer className="pub-footer">© 2026 Clario. All rights reserved.</footer>
    </div>
  );
}
