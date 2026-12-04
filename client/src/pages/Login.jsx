import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  Zap,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  User,
  ShieldCheck
} from "lucide-react";
import "../styles/Auth.css";
import { auth } from "../api/client";
import { safeRedirect, withRedirect } from "../utils/redirect";

function Login() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = safeRedirect(searchParams.get("redirect"));

  const [showPassword, setShowPassword] = useState(false);

  const [formData, setFormData] = useState({
    email: "",
    password: ""
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  // ONE LOGIN FOR EVERYONE:
  // the server checks the credentials and tells us the account's role,
  // then admins go to the admin dashboard and customers to their dashboard.
  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const user = await auth.login({
        email: formData.email.trim(),
        password: formData.password
      });

      // customers return to where they were (for example the request form); admins go to their dashboard
      navigate(user.role === "admin" ? "/admin" : redirect || "/dashboard", {
        replace: true
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">

      <div className="auth-left">

        <Link to="/" className="auth-logo">
          <div className="auth-logo-icon">
            <Zap size={23} />
          </div>
          Clario
        </Link>

        <div className="auth-left-content">

          <span className="auth-tag">WELCOME TO CLARIO</span>

          <h1>
            Service Management,
            <span> Made Simple.</span>
          </h1>

          <p>
            Access your services, track requests and stay connected
            with our support team through one convenient platform.
          </p>

          <div className="auth-feature">
            <ShieldCheck size={21} />
            <span>Secure account access</span>
          </div>

          <div className="auth-feature">
            <User size={21} />
            <span>Personalized service experience</span>
          </div>

        </div>

        <p className="auth-copyright">
          © 2026 Clario. All rights reserved.
        </p>

      </div>


      <div className="auth-right">

        <div className="auth-form-container">

          <Link to="/" className="back-home">
            ← Back to Home
          </Link>

          <div className="auth-heading">
            <h2>Welcome Back!</h2>
            <p>
              {redirect
                ? "Please log in to continue with your service request."
                : "Enter your account details to continue."}
            </p>
          </div>


          <form onSubmit={handleLogin}>

            <div className="input-group">

              <label>Email Address</label>

              <div className="input-wrapper">
                <Mail size={18} />

                <input
                  type="email"
                  name="email"
                  placeholder="Enter your email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </div>

            </div>


            <div className="input-group">

              <label>Password</label>

              <div className="input-wrapper">
                <Lock size={18} />

                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>

              </div>

            </div>
            <div className="auth-link-row">
  <Link to="/forgot-password">Forgot password?</Link>
</div>



            {error && <p className="auth-error">{error}</p>}


            <button type="submit" className="auth-submit" disabled={loading}>
              Sign In <ArrowRight size={18} />
            </button>

          </form>


          <p className="auth-switch">
            Don't have an account?
            <Link to={withRedirect("/register", redirect)}> Create Account</Link>
          </p>

        </div>

      </div>

    </div>
  );
}

export default Login;