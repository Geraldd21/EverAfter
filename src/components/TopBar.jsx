import "../pages/Home.css";
import "../pages/Social.css";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";
import { useUnreadMessages } from "../lib/useUnreadMessages";
import { Heart, Sun, Moon, Menu, X } from "lucide-react";
import NotificationBell from "./NotificationBell";
import { useTheme } from "../context/ThemeContext";

const linkStyle = { color: "#c75d7d", textDecoration: "none", fontSize: 14 };

function TopBar() {
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const unreadCount = useUnreadMessages();
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();
    if (error) {
      alert(error.message);
      return;
    }
    navigate("/login");
  }

  return (
    <header className="navbar">
      <h2 className="logo">
        <Link to="/home" style={{ color: "inherit", textDecoration: "none" }}>
          E<Heart size={17} fill="currentColor" style={{ color: "#df809a" }} />erAfter<span>.</span>
        </Link>
      </h2>

      <div className="nav-profile">
        <nav className={`nav-links ${menuOpen ? "open" : ""}`} onClick={closeMenu}>
          <Link to="/home" style={linkStyle}>Feed</Link>
          <Link to="/suppliers" style={linkStyle}>Suppliers</Link>
          <Link to="/inquiries" style={linkStyle}>Quotes</Link>
          <Link to="/contacts" style={linkStyle}>Contacts</Link>
          <Link to="/messages" style={linkStyle}>
            Messages
            {unreadCount > 0 && <span className="unread-badge">{unreadCount}</span>}
          </Link>
          <Link to="/profile" style={linkStyle}>My Profile</Link>
          <Link to="/settings" style={linkStyle}>Settings</Link>
          <button className="logout-mobile" onClick={handleLogout}>Logout</button>
        </nav>
        <button
          onClick={toggleTheme}
          className="theme-toggle"
          title="Switch Theme"
          aria-label="Switch theme"
        >
          {theme === "light" ? <Moon size={20} /> : <Sun size={20} />}
        </button>
        <NotificationBell />
        <button className="logout-desktop" onClick={handleLogout}>Logout</button>
        <button
          type="button"
          className="nav-toggle"
          onClick={() => setMenuOpen((o) => !o)}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
    </header>
  );
}

export default TopBar;
