import "./Notifications.css";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell } from "lucide-react";
import Avatar from "./Avatar";
import { timeAgo, useNotifications } from "../lib/useNotifications";

const REPLY_VERB = {
  replied: "replied to your request for",
  booked: "booked your request for",
  declined: "declined your request for",
};

function describe(n) {
  switch (n.type) {
    case "like":
      return "liked your post";
    case "comment":
      return `commented: "${(n.detail || "").slice(0, 60)}"`;
    case "follow":
      return "started following you";
    case "quote":
      return `requested a quote${n.detail ? ` for ${n.detail}` : ""}`;
    case "reply":
      return `${REPLY_VERB[n.status] || "updated your request for"} ${n.detail || "a listing"}`;
    default:
      return "sent you a notification";
  }
}

// Bell with a dropdown list of recent activity
function NotificationBell() {
  const navigate = useNavigate();
  const { items, seen, unreadCount, loading, refresh, markAllRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const [highlightAfter, setHighlightAfter] = useState(0);
  const wrapRef = useRef(null);

  // Close when clicking outside or pressing Escape
  useEffect(() => {
    if (!open) return;

    function onDown(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    }
    function onKey(e) {
      if (e.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function toggle() {
    if (open) {
      setOpen(false);
      return;
    }
    setHighlightAfter(seen); // items newer than this are shown as "new"
    setOpen(true);
    refresh();
    markAllRead();
  }

  function openItem(n) {
    setOpen(false);
    navigate(n.to);
  }

  return (
    <div className="notif-wrap" ref={wrapRef}>
      <button
        type="button"
        className="icon-btn"
        onClick={toggle}
        title="Notifications"
        aria-label={`Notifications${unreadCount ? `, ${unreadCount} new` : ""}`}
        aria-expanded={open}
      >
        <Bell size={20} />
        {unreadCount > 0 && (
          <span className="icon-badge">{unreadCount > 99 ? "99+" : unreadCount}</span>
        )}
      </button>

      {open && (
        <div className="notif-panel" role="dialog" aria-label="Notifications">
          <div className="notif-head">Notifications</div>

          {loading ? (
            <p className="notif-empty">Loading...</p>
          ) : items.length === 0 ? (
            <p className="notif-empty">You're all caught up.</p>
          ) : (
            <ul className="notif-list">
              {items.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    className={`notif-item ${n.time > highlightAfter ? "new" : ""}`}
                    onClick={() => openItem(n)}
                  >
                    <Avatar name={n.actor.name} url={n.actor.avatarUrl} size={36} />
                    <span className="notif-text">
                      <strong>{n.actor.name}</strong> {describe(n)}
                      <small>{timeAgo(n.time)}</small>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export default NotificationBell;
