import "../pages/Home.css";
import "../pages/Social.css";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";
import { useUnreadMessages } from "../lib/useUnreadMessages";

const linkStyle = { color: "#c75d7d", textDecoration: "none", fontSize: 14 };

function TopBar() {
  const navigate = useNavigate();
  const unreadCount = useUnreadMessages();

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
          EverAfter<span>.</span>
        </Link>
      </h2>

      <div className="nav-profile" style={{ flexWrap: "wrap", justifyContent: "flex-end", gap: 14 }}>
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
        <button onClick={handleLogout}>Logout</button>
      </div>
    </header>
  );
}

export default TopBar;
