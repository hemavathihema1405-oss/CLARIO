import { useState } from "react";
import { Link } from "react-router-dom";
import { Zap, Mail, ArrowRight, ShieldCheck, Lock, MailCheck } from "lucide-react";
import "../styles/Auth.css";
import { auth } from "../api/client";

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return; // already sending

    const value = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(value)) {
      setError("Enter a valid email address.");
      return;
    }

    setError("");
    setLoading(true);

    try {
      await auth.forgotPassword(value);
      setSentTo(value);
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

          <span className="auth-tag">PASSWORD HELP</span>

          <h1>
            Forgot your password?
            <span> We will help.</span>
          </h1>

          <p>
            Enter the email address of your account and we will send you a link to choose a new password.
          </p>

          <div className="auth-feature">
            <ShieldCheck size={21} />
            <span>Secure, single-use reset link</span>
          </div>

          <div className="auth-feature">
            <Lock size={21} />
            <span>Link expires automatically</span>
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

          {sentTo ? (
            <>
              <div className="auth-notice-icon">
                <MailCheck size={28} />
              </div>

              <div className="auth-heading">
                <h2>Check your email</h2>
                <p>
                  If an account exists for <strong>{sentTo}</strong>, we have sent a link to
                  reset the password. The link works once and expires soon.
                </p>
              </div>

              <p className="auth-success">
                Cannot find it? Look in your spam folder, or try again in a minute.
              </p>

              <button
                type="button"
                className="auth-submit"
                onClick={() => setSentTo("")}
              >
                Use a different email <ArrowRight size={18} />
              </button>

              <p className="auth-switch">
                Remembered it?
                <Link to="/login"> Sign In</Link>
              </p>
            </>
          ) : (
            <>
              <div className="auth-heading">
                <h2>Reset Password</h2>
                <p>Enter your email and we will send you a reset link.</p>
              </div>

              <form onSubmit={handleSubmit} noValidate>

                <div className="input-group">

                  <label>Email Address</label>

                  <div className="input-wrapper">
                    <Mail size={18} />

                    <input
                      type="email"
                      name="email"
                      placeholder="Enter your email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      autoFocus
                    />
                  </div>

                </div>

                {error && <p className="auth-error">{error}</p>}

                <button type="submit" className="auth-submit" disabled={loading}>
                  {loading ? "Sending..." : "Send Reset Link"} <ArrowRight size={18} />
                </button>

              </form>

              <p className="auth-switch">
                Remembered it?
                <Link to="/login"> Sign In</Link>
              </p>
            </>
          )}

        </div>

      </div>

    </div>
  );
}

export default ForgotPassword;
