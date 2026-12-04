import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Requests from "./pages/Requests";
import AdminDashboard from "./pages/AdminDashboard";
import Complaints from "./pages/Complaints";
import Feedback from "./pages/Feedback";
import Notification from "./pages/Notification";
import ServiceHistory from "./pages/ServiceHistory";
import Profile from "./pages/Profile";
import Support from "./pages/Support";
import SupportManagement from "./pages/SupportManagement";
import CustomerManagement from "./pages/CustomerManagement";
import ServiceManagement from "./pages/ServiceManagement";
import ServicesIntro from "./pages/ServicesIntro";
import ServiceCatalogue from "./pages/ServiceCatalogue";
import ServiceDetails from "./pages/ServiceDetails";
import AdminReports from "./pages/AdminReports";
import { auth, getToken, clearSession } from "./api/client";
import { safeRedirect, withRedirect } from "./utils/redirect";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";


// Automatically scroll to the top when navigating between pages
function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "instant",
    });
  }, [pathname]);

  return null;
}
// Where each role lands after login
const homeFor = (user) => (user.role === "admin" ? "/admin" : "/dashboard");

// Remembers the last server check so moving between pages does not
// call the server every time. It is tied to the login token.
let verified = { token: null, user: null };

// Asks the SERVER who is logged in. Access is decided by the server's answer
// (and its role), not by anything stored in the browser that a user could edit.
function useVerifiedUser() {
  const token = getToken();
  const cached = token && verified.token === token ? verified.user : null;

  const [state, setState] = useState({
    checking: Boolean(token) && !cached,
    user: cached
  });

  useEffect(() => {
    if (!token) {
      setState({ checking: false, user: null });
      return undefined;
    }

    if (cached) {
      setState({ checking: false, user: cached });
      return undefined;
    }

    let cancelled = false;

    auth
      .me()
      .then((user) => {
        verified = { token, user };
        localStorage.setItem("clarioCurrentUser", JSON.stringify(user));
        if (!cancelled) setState({ checking: false, user });
      })
      .catch((err) => {
        if (err.status === 401) clearSession();
        if (!cancelled) setState({ checking: false, user: null });
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  return state;
}

function CheckingSession() {
  return (
    <div style={{ padding: "60px 20px", textAlign: "center", color: "#64748b" }}>
      Checking your session...
    </div>
  );
}

// Pages only for a logged-in user with the right role
function ProtectedRoute({ children, allowedRole }) {
  const { checking, user } = useVerifiedUser();
  const location = useLocation();

  if (checking) return <CheckingSession />;

  if (!user) {
    // remember where the visitor was going, so login can bring them back
    return <Navigate to={withRedirect("/login", location.pathname + location.search)} replace />;
  }

  // Wrong role: send them to their OWN dashboard
  if (user.role !== allowedRole) {
    return <Navigate to={homeFor(user)} replace />;
  }

  return children;
}

// Login / Register: signed-in users are sent straight to their dashboard
function PublicRoute({ children }) {
  const { checking, user } = useVerifiedUser();
  const location = useLocation();

  if (checking) return <CheckingSession />;

  if (user) {
    // a customer who is already signed in goes straight to where they were heading
    const target = safeRedirect(new URLSearchParams(location.search).get("redirect"));
    return <Navigate to={user.role === "customer" && target ? target : homeFor(user)} replace />;
  }

  return children;
}

function App() {
  return (
    <BrowserRouter>
    <ScrollToTop/>
      <Routes>
        {/* PUBLIC PAGES */}

        <Route path="/" element={<Home />} />

        <Route
          path="/login"
          element={
            <PublicRoute>
              <Login />
            </PublicRoute>
          }
        />

        <Route
          path="/register"
          element={
            <PublicRoute>
              <Register />
            </PublicRoute>
          }
        />

        {/* PUBLIC SERVICE PAGES (no login needed) */}

        <Route path="/services" element={<ServicesIntro />} />
        <Route path="/explore-services" element={<ServiceCatalogue />} />
        <Route path="/services/:slug" element={<ServiceDetails />} />

        {/* CUSTOMER PAGES */}

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute allowedRole="customer">
              <Dashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/requests"
          element={
            <ProtectedRoute allowedRole="customer">
              <Requests />
            </ProtectedRoute>
          }
        />

        <Route
          path="/complaints"
          element={
            <ProtectedRoute allowedRole="customer">
              <Complaints />
            </ProtectedRoute>
          }
        />

        <Route
          path="/feedback"
          element={
            <ProtectedRoute allowedRole="customer">
              <Feedback />
            </ProtectedRoute>
          }
        />

        <Route
          path="/notification"
          element={
            <ProtectedRoute allowedRole="customer">
              <Notification />
            </ProtectedRoute>
          }
        />

        <Route
          path="/notifications"
          element={
            <ProtectedRoute allowedRole="customer">
              <Notification />
            </ProtectedRoute>
          }
        />

        <Route
          path="/service-history"
          element={
            <ProtectedRoute allowedRole="customer">
              <ServiceHistory />
            </ProtectedRoute>
          }
        />

        <Route
          path="/profile"
          element={
            <ProtectedRoute allowedRole="customer">
              <Profile />
            </ProtectedRoute>
          }
        />

        <Route
          path="/support"
          element={
            <ProtectedRoute allowedRole="customer">
              <Support />
            </ProtectedRoute>
          }
        />

        {/* ADMIN PAGES */}

        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRole="admin">
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/notifications"
          element={
            <ProtectedRoute allowedRole="admin">
              <Notification />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/support"
          element={
            <ProtectedRoute allowedRole="admin">
              <SupportManagement />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/customers"
          element={
            <ProtectedRoute allowedRole="admin">
              <CustomerManagement />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/services"
          element={
            <ProtectedRoute allowedRole="admin">
              <ServiceManagement />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/reports"
          element={
            <ProtectedRoute allowedRole="admin">
              <AdminReports />
            </ProtectedRoute>
          }
        />
        <Route path="/forgot-password" element={<PublicRoute><ForgotPassword /></PublicRoute>} />
<Route path="/reset-password/:token" element={<ResetPassword />} />
<Route
  path="/admin/requests"
  element={<ProtectedRoute allowedRole="admin"><AdminDashboard view="requests" /></ProtectedRoute>}
/>
<Route
  path="/admin/registered-customers"
  element={<ProtectedRoute allowedRole="admin"><AdminDashboard view="customers" /></ProtectedRoute>}
/>
<Route
  path="/admin/complaints"
  element={<ProtectedRoute allowedRole="admin"><AdminDashboard view="complaints" /></ProtectedRoute>}
/>
<Route
  path="/admin/feedback"
  element={<ProtectedRoute allowedRole="admin"><AdminDashboard view="feedback" /></ProtectedRoute>}
/>

        {/* UNKNOWN URL */}

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;