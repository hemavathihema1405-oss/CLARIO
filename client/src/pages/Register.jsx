import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  Zap,
  User,
  Mail,
  Lock,
  Phone,
  Eye,
  EyeOff,
  ArrowRight
} from "lucide-react";

import "../styles/Auth.css";
import { auth, saveSession } from "../api/client";
import { safeRedirect, withRedirect } from "../utils/redirect";

function Register() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = safeRedirect(searchParams.get("redirect"));

  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: ""
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };
  const handleRegister = async (e) => {
  e.preventDefault();
  setMessage("");

  if (formData.password.length < 6) {
    setMessage("Password must contain at least 6 characters.");
    return;
  }

  if (formData.password !== formData.confirmPassword) {
    setMessage("Passwords do not match.");
    return;
  }

  setLoading(true);

  try {
    const data = await auth.register({
      name: formData.name.trim(),
      email: formData.email.trim(),
      phone: formData.phone.trim(),
      password: formData.password,
      confirmPassword: formData.confirmPassword,
    });

    if (redirect && data?.token) {
      // came from "Request This Service": sign them in and take them back to the form
      saveSession(data.token, data.user);
      navigate(redirect, { replace: true });
    } else {
      alert("Registration successful! Please log in.");
      navigate(withRedirect("/login", redirect));
    }
  } catch (err) {
    setMessage(err.message);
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

          <span className="auth-tag">JOIN OUR PLATFORM</span>

          <h1>
            Start Your
            <span> Service Journey.</span>
          </h1>

          <p>
            Create your Clario account and enjoy a simple,
            organized and transparent service experience.
          </p>

          <div className="auth-feature">
            <User size={21} />
            <span>Personalized customer dashboard</span>
          </div>

          <div className="auth-feature">
            <Mail size={21} />
            <span>Service updates and notifications</span>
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
            <h2>Create Account</h2>
            <p>Fill in your details to get started.</p>
          </div>


          <form onSubmit={handleRegister}>

            <div className="input-group">
              <label>Full Name</label>

              <div className="input-wrapper">
                <User size={18} />

                <input
                  type="text"
                  name="name"
                  placeholder="Enter your full name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>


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
              <label>Phone Number</label>

              <div className="input-wrapper">
                <Phone size={18} />

                <input
                  type="tel"
                  name="phone"
                  placeholder="Enter your phone number"
                  value={formData.phone}
                  onChange={handleChange}
                  pattern="[0-9]{10}"
                  title="Enter a valid 10-digit phone number"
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
                  placeholder="Minimum 6 characters"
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


            <div className="input-group">
              <label>Confirm Password</label>

              <div className="input-wrapper">
                <Lock size={18} />

                <input
                  type="password"
                  name="confirmPassword"
                  placeholder="Confirm your password"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>


            {message && <p className="auth-error">{message}</p>}


            <button type="submit" className="auth-submit" disabled={loading}>
              Create Account <ArrowRight size={18} />
            </button>

          </form>


          <p className="auth-switch">
            Already have an account?
            <Link to={withRedirect("/login", redirect)}> Sign In</Link>
          </p>

        </div>

      </div>

    </div>
  );
}

export default Register;