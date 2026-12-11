import { Heart } from "lucide-react";

import { useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../supabaseClient";
import "./Register.css";
import "./Safety.css";

function Register() {
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [accountType, setAccountType] = useState("couple");
  const [agreed, setAgreed] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleRegister(e) {
    e.preventDefault();

    if (password !== confirmPassword) {
      setMessage("Passwords do not match!");
      return;
    }

    if (!agreed) {
      setMessage("Please accept the Terms of Service and Privacy Policy.");
      return;
    }

    setLoading(true);
    setMessage("");

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          display_name: displayName,
          account_type: accountType,
        },
      },
    });

    if (error) {
      setMessage(error.message);
    } else {
      setMessage(
        "Registration successful! Please check your email for confirmation."
      );
    }

    setLoading(false);
  }

  return (
    <div className="register-page">

      <nav className="register-navbar">
        <div className="register-logo">
          E<Heart size={19} fill="currentColor" style={{ color: "#df809a" }} />erAfter<span>.</span>
        </div>
      </nav>

      <main className="register-main">
        <div className="register-card">

          <section className="register-welcome">
            <div className="register-heart">
              <h1>Join E<Heart size={23} fill="currentColor" style={{ color: "#df809a" }} />rAfter</h1>
            </div>
            <p>
              Every love story deserves a place to shine.
              Connect, share memories, and discover
              trusted wedding suppliers.
            </p>
          </section>

          <section className="register-form-section">
            <h2>Create Account</h2>
            <p className="register-subtitle">
              Start your journey with EverAfter.
            </p>

            <form className="register-form" onSubmit={handleRegister}>

              <label>
                Full Name
                <input
                  type="text"
                  placeholder="Enter your full name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  required
                />
              </label>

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
                  placeholder="Create a password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={6}
                  required
                />
              </label>

              <label>
                Confirm Password
                <input
                  type="password"
                  placeholder="Confirm your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </label>

              <label>
                Account Type
                <select
                  value={accountType}
                  onChange={(e) => setAccountType(e.target.value)}
                >
                  <option value="couple">Couple</option>
                  <option value="supplier">Wedding Supplier</option>
                </select>
              </label>

              <div className="terms-check">
                <input
                  type="checkbox"
                  id="agree-terms"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                />
                <span>
                  I am 18 or older and agree to the{" "}
                  <Link to="/terms" target="_blank">Terms of Service</Link> and{" "}
                  <Link to="/privacy" target="_blank">Privacy Policy</Link>.
                </span>
              </div>

              <button
                type="submit"
                className="register-button"
                disabled={loading}
              >
                {loading ? "Creating Account..." : "Create Account"}
              </button>

            </form>

            <p className="register-login">
              Already have an account?{" "}
              <Link to="/login">Login</Link>
            </p>

            {message && (
              <p className="register-message">{message}</p>
            )}

          </section>
        </div>
      </main>
    </div>
  );
}

export default Register;
