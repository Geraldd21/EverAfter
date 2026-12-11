import { Heart } from "lucide-react";

import { useState } from "react";
import { supabase } from "../supabaseClient";
import "./Login.css";
function ResetPassword() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleResetPassword(e) {
    e.preventDefault();

    if (password !== confirmPassword) {
      setMessage("Passwords do not match!");
      return;
    }

    setLoading(true);
    setMessage("");

    const { error } = await supabase.auth.updateUser({
      password: password,
    });

    if (error) {
      setMessage(error.message);
    } else {
      setMessage("Password updated successfully! You can now log in.");
    }

    setLoading(false);
  }

  return (
    <div className="login-page">
      <nav className="login-navbar">
        <div className="login-logo">
          EverAfter<span>.</span>
        </div>
      </nav>

      <main className="login-main">
        <div className="login-card">

          <section className="login-welcome">
            <div className="login-heart" style={{ color: "#df809a" }}>
              <Heart size={56} fill="currentColor" />
            </div>
            <h1>New Beginnings</h1>
            <p>
              A fresh start to continue your beautiful
              journey with EverAfter.
            </p>
          </section>

          <section className="login-form-section">
            <h2>Reset Password</h2>
            <p className="login-subtitle">
              Create a new password for your account.
            </p>

            <form className="login-form" onSubmit={handleResetPassword}>
              <label>
                New Password
                <input
                  type="password"
                  placeholder="Enter new password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={6}
                  required
                />
              </label>

              <label>
                Confirm New Password
                <input
                  type="password"
                  placeholder="Confirm new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </label>

              <button
                type="submit"
                className="login-button"
                disabled={loading}
              >
                {loading ? "Updating..." : "Update Password"}
              </button>
            </form>

            {message && (
              <p className="login-message">{message}</p>
            )}
          </section>

        </div>
      </main>
    </div>
  );
}

export default ResetPassword;
