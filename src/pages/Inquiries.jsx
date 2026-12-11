import { MessageCircle } from "lucide-react";
import "./Home.css";
import "./Social.css";
import "./Quotes.css";
import "./Safety.css";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../supabaseClient";
import TopBar from "../components/TopBar";
import Avatar from "../components/Avatar";
import MessageButton from "../components/MessageButton";
import { useMyProfile } from "../lib/useMyProfile";

const FIELDS = "id, display_name, avatar_url";

const STATUS_LABEL = {
  new: "New",
  replied: "Replied",
  booked: "Booked",
  declined: "Declined",
};

function formatDate(isoDate) {
  if (!isoDate) return "Not set";
  return new Date(`${isoDate}T00:00:00`).toLocaleDateString([], {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function Inquiries() {
  const { me, profile } = useMyProfile();
  const isSupplier = profile?.account_type === "supplier";

  const [tab, setTab] = useState("sent");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Suppliers mostly want to see what came in
  useEffect(() => {
    if (isSupplier) setTab("received");
  }, [isSupplier]);

  useEffect(() => {
    if (!me) return;
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");

      const { data, error } = await supabase
        .from("inquiries")
        .select(
          `*,
           requester:profiles!inquiries_requester_id_fkey (${FIELDS}),
           supplier:profiles!inquiries_supplier_id_fkey (${FIELDS})`
        )
        .eq(tab === "sent" ? "requester_id" : "supplier_id", me.id)
        .order("created_at", { ascending: false });

      if (cancelled) return;

      if (error) {
        console.error(error.message);
        setError(error.message);
        setItems([]);
      } else {
        setItems(data);
      }
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [me, tab]);

  async function handleStatusChange(inquiry, status) {
    const { data, error } = await supabase
      .from("inquiries")
      .update({ status })
      .eq("id", inquiry.id)
      .select("id");

    if (error) {
      alert(error.message);
      return;
    }
    if (!data || data.length === 0) {
      alert("You don't have permission to change this request.");
      return;
    }

    setItems((list) => list.map((i) => (i.id === inquiry.id ? { ...i, status } : i)));
  }

  async function handleWithdraw(inquiry) {
    if (!window.confirm("Withdraw this request?")) return;

    const { data, error } = await supabase
      .from("inquiries")
      .delete()
      .eq("id", inquiry.id)
      .select("id");

    if (error) {
      alert(error.message);
      return;
    }
    if (!data || data.length === 0) {
      alert("This request can no longer be withdrawn.");
      return;
    }

    setItems((list) => list.filter((i) => i.id !== inquiry.id));
  }

  return (
    <div className="home-container">
      <TopBar />

      <main className="inq-main">
        <h2>Quote Requests</h2>
        <p className="inq-sub">
          {tab === "sent"
            ? "Requests you've sent to suppliers."
            : "Requests couples have sent to your listings."}
        </p>

        <div className="inq-tabs">
          <button
            className={`chip ${tab === "sent" ? "active" : ""}`}
            onClick={() => setTab("sent")}
          >
            Sent
          </button>
          {isSupplier && (
            <button
              className={`chip ${tab === "received" ? "active" : ""}`}
              onClick={() => setTab("received")}
            >
              Received
            </button>
          )}
        </div>

        {loading ? (
          <p>Loading...</p>
        ) : error ? (
          <div className="inq-empty">Could not load requests: {error}</div>
        ) : items.length === 0 ? (
          <div className="inq-empty">
            {tab === "sent" ? (
              <>
                You haven't requested any quotes yet.{" "}
                <Link to="/suppliers" style={{ color: "#c75d7d" }}>Browse suppliers</Link>
              </>
            ) : (
              "No requests yet. They'll appear here when couples contact you."
            )}
          </div>
        ) : (
          <div className="inq-list">
            {items.map((i) => {
              const other = tab === "sent" ? i.supplier : i.requester;

              return (
                <div className="inq-card" key={i.id}>
                  <div className="inq-top">
                    <Link to={`/profile/${other?.id}`} className="inq-who">
                      <Avatar name={other?.display_name} url={other?.avatar_url} size={42} />
                      <div>
                        <h4>{other?.display_name || "EverAfter User"}</h4>
                        <p>
                          {new Date(i.created_at).toLocaleDateString([], {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </p>
                      </div>
                    </Link>

                    <span className={`status-badge status-${i.status}`}>
                      {STATUS_LABEL[i.status]}
                    </span>
                  </div>

                  <p className="inq-listing">
                    For:{" "}
                    {i.listing_id ? (
                      <Link to={`/suppliers/${i.listing_id}`}>{i.listing_title}</Link>
                    ) : (
                      <strong>{i.listing_title || "a listing"} (no longer available)</strong>
                    )}
                  </p>

                  <div className="inq-details">
                    <div><span>Wedding date</span>{formatDate(i.wedding_date)}</div>
                    <div><span>Location</span>{i.location || "Not set"}</div>
                    <div><span>Guests</span>{i.guest_count || "Not set"}</div>
                    <div><span>Budget</span>{i.budget_note || "Not set"}</div>
                  </div>

                  <p className="inq-message">{i.message}</p>

                  <div className="inq-actions">
                    {other?.id && <MessageButton userId={other.id} label={<><MessageCircle size={16} /> Open chat</>} />}

                    {tab === "received" && (
                      <select
                        value={i.status}
                        onChange={(e) => handleStatusChange(i, e.target.value)}
                      >
                        {Object.entries(STATUS_LABEL).map(([value, label]) => (
                          <option key={value} value={value}>
                            Mark as: {label}
                          </option>
                        ))}
                      </select>
                    )}

                    {tab === "sent" && i.status === "new" && (
                      <button className="report-link" onClick={() => handleWithdraw(i)}>
                        Withdraw request
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

export default Inquiries;
