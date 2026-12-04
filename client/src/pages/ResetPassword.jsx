import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Zap, Lock, Eye, EyeOff, ArrowRight, ShieldCheck, CheckCircle, AlertCircle } from "lucide-react";
import "../styles/Auth.css";
import { auth } from "../api/client";

function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();

  const [linkState, setLinkState] = useState("checking"); // checking | valid | invalid
  const [formData, setFormData] = useState({ password: "", confirmPassword: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  // is the link still usable? (shown before the person types anything)
  useEffect(() => {
    let cancelled = false;

    auth
      .checkResetToken(token)
      .then(() => !cancelled && setLinkState("valid"))
      .catch(() => !cancelled && setLinkState("invalid"));

    return () => {
      cancelled = true;
    };
  }, [token]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return; // already sending

    if (formData.password.length < 6) {
      setError("Password must contain at least 6 characters.");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setError("");
    setLoading(true);

    try {
      await auth.resetPassword(token, formData.password, formData.confirmPassword);
      setDone(true);
    } catch (err) {
      setError(err.message);
      if (err.status === 400 && /expired|invalid/i.test(err.message)) setLinkState("invalid");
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

          <span className="auth-tag">PASSWORD HELP</span>

          <h1>
            Choose a new password,
            <span> stay secure.</span>
          </h1>

          <p>
            Pick a password you have not used before. After the change, every other device is signed out.
          </p>

          <div className="auth-feature">
            <ShieldCheck size={21} />
            <span>Old sessions are signed out</span>
          </div>

          <div className="auth-feature">
            <Lock size={21} />
            <span>Reset link works only once</span>
          </div>

        </div>

        <p className="auth-copyright">
          © 2026 Clario. All rights reserved.
        </p>

      </div>


      <div className="auth-right">

        <div className="auth-form-container">

          <Link to="/login" className="back-home">
            ← Back to Login
          </Link>

          {linkState === "checking" && (
            <div className="auth-heading">
              <h2>Checking your link...</h2>
            </div>
          )}

          {linkState === "invalid" && !done && (
            <>
              <div className="auth-notice-icon auth-notice-warning">
                <AlertCircle size={28} />
              </div>

              <div className="auth-heading">
                <h2>Link expired</h2>
                <p>
                  This reset link is invalid or has expired. Reset links work once and last
                  a short time.
                </p>
              </div>

              <Link to="/forgot-password" className="auth-submit auth-submit-link">
                Request a new link <ArrowRight size={18} />
              </Link>
            </>
          )}

          {linkState === "valid" && !done && (
            <>
              <div className="auth-heading">
                <h2>New Password</h2>
                <p>Enter the new password for your account.</p>
              </div>

              <form onSubmit={handleSubmit} noValidate>

                <div className="input-group">

                  <label>New Password</label>

                  <div className="input-wrapper">
                    <Lock size={18} />

                    <input
                      type={showPassword ? "text" : "password"}
                      name="password"
                      placeholder="At least 6 characters"
                      value={formData.password}
                      onChange={handleChange}
                      autoFocus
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

                  <label>Confirm New Password</label>

                  <div className="input-wrapper">
                    <Lock size={18} />

                    <input
                      type={showPassword ? "text" : "password"}
                      name="confirmPassword"
                      placeholder="Enter the password again"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                    />
                  </div>

                </div>

                {error && <p className="auth-error">{error}</p>}

                <button type="submit" className="auth-submit" disabled={loading}>
                  {loading ? "Saving..." : "Reset Password"} <ArrowRight size={18} />
                </button>

              </form>
            </>
          )}

          {done && (
            <>
              <div className="auth-notice-icon">
                <CheckCircle size={28} />
              </div>

              <div className="auth-heading">
                <h2>Password updated</h2>
                <p>Your password has been reset. You can now log in with the new one.</p>
              </div>

              <button
                type="button"
                className="auth-submit"
                onClick={() => navigate("/login", { replace: true })}
              >
                Go to Login <ArrowRight size={18} />
              </button>
            </>
          )}

        </div>

      </div>

    </div>
  );
}

export default ResetPassword;
