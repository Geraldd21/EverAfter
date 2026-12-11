import { Heart } from "lucide-react";

import { useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../supabaseClient";
import "./Login.css";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setMessage(error.message);
    } else {
      window.location.href = "/home";
    }

    setLoading(false);
  }

  async function handleForgotPassword() {
  if (!email) {
    setMessage("Please enter your email address first.");
    return;
  }

  setMessage("Sending password reset email...");

  const { error } = await supabase.auth.resetPasswordForEmail(
    email,
    {
      redirectTo: `${window.location.origin}/reset-password`,
    }
  );

  if (error) {
    setMessage(error.message);
  } else {
    setMessage("Password reset link sent! Please check your email.");
  }
}

  return (
    <div className="login-page">

      <nav className="login-navbar">
        <div className="login-logo">
          E<Heart size={19} fill="currentColor" style={{ color: "#df809a" }} />erAfter<span>.</span>
        </div>
      </nav>

      <main className="login-main">
        <div className="login-card">

          <section className="login-welcome">
            <div className="login-heart">
              <h1>Welcome to E<Heart size={23} fill="currentColor" style={{ color: "#df809a" }} />erAfter</h1>
            </div>
            <p>
              Every love story deserves to be shared.
              Connect with couples and wedding suppliers
              and make beautiful memories together.
            </p>
          </section>

          <section className="login-form-section">
            <h2>Welcome Back!</h2>
            <p className="login-subtitle">
              Log in to continue your wedding journey.
            </p>

            <form className="login-form" onSubmit={handleLogin}>
              <label>
                Email Address
                <input
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </label>

              <label>
                Password
                <input
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </label>
              
              <button
                type="button"
                onClick={handleForgotPassword}
                style={{
                  background: "none",
                  border: "none",
                  color: "#d85f83",
                  cursor: "pointer",
                  textAlign: "right",
                  padding: 0,
                }}
              >
                Forgot Password?
              </button>

              <button
                type="submit"
                className="login-button"
                disabled={loading}
              >
                {loading ? "Logging in..." : "Login"}
              </button>
            </form>

            <p className="login-register">
              Don't have an account?{" "}
              <Link to="/register">Create Account</Link>
            </p>

            {message && (
              <p className="login-message">{message}</p>
            )}
          </section>

        </div>
      </main>

    </div>
  );
}

export default Login;
