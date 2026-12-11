import { PartyPopper } from "lucide-react";
import "../pages/Safety.css";
import "../pages/Quotes.css";
import { useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { supabase } from "../supabaseClient";

const today = () => new Date().toISOString().slice(0, 10);

// "Request a quote" form for one listing
function QuoteDialog({ listing, onClose }) {
  const [form, setForm] = useState({
    wedding_date: "",
    location: "",
    guest_count: "",
    budget_note: "",
    message: "",
  });
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  function setField(name) {
    return (e) => setForm((f) => ({ ...f, [name]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();

    const message = form.message.trim();
    if (!message) {
      setError("Please tell the supplier what you're looking for.");
      return;
    }

    setSending(true);
    setError("");

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setError("Please log in first.");
      setSending(false);
      return;
    }

    const { error: insertError } = await supabase.from("inquiries").insert([
      {
        requester_id: user.id,
        supplier_id: listing.supplier_id,
        listing_id: listing.id,
        listing_title: listing.title,
        wedding_date: form.wedding_date || null,
        location: form.location.trim() || null,
        guest_count: form.guest_count ? parseInt(form.guest_count, 10) : null,
        budget_note: form.budget_note.trim() || null,
        message,
      },
    ]);

    if (insertError) {
      if (insertError.code === "23505") {
        setError(
          "You already have an open request for this listing. Wait for the supplier to reply."
        );
      } else if (insertError.code === "42501") {
        setError("You can't send a request to this supplier.");
      } else {
        setError(insertError.message);
      }
    } else {
      setDone(true);
    }

    setSending(false);
  }

  return createPortal(
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        {done ? (
          <>
            <h3>
              Request sent <PartyPopper size={22} style={{ verticalAlign: "-3px" }} />
            </h3>
            <p className="modal-sub">
              {listing.title} will see your request in their Messages and Quote
              Requests. You can follow up in the chat.
            </p>
            <div className="modal-actions">
              <Link to="/inquiries" className="modal-btn secondary" style={{ textDecoration: "none" }}>
                View my requests
              </Link>
              <button className="modal-btn primary" onClick={onClose}>
                Close
              </button>
            </div>
          </>
        ) : (
          <form className="quote-form" onSubmit={handleSubmit}>
            <div>
              <h3>Request a quote</h3>
              <p className="modal-sub">
                From <strong>{listing.title}</strong>. Share a few details so
                they can send you an accurate price.
              </p>
            </div>

            <div className="quote-row">
              <label>
                Wedding date
                <input
                  type="date"
                  min={today()}
                  value={form.wedding_date}
                  onChange={setField("wedding_date")}
                />
              </label>

              <label>
                Guests
                <input
                  type="number"
                  min="1"
                  max="5000"
                  placeholder="e.g. 150"
                  value={form.guest_count}
                  onChange={setField("guest_count")}
                />
              </label>
            </div>

            <label>
              Wedding location
              <input
                type="text"
                maxLength={100}
                placeholder="e.g. Sagay City, Negros Occidental"
                value={form.location}
                onChange={setField("location")}
              />
            </label>

            <label>
              Budget
              <input
                type="text"
                maxLength={60}
                placeholder="e.g. ₱30,000 – ₱50,000"
                value={form.budget_note}
                onChange={setField("budget_note")}
              />
            </label>

            <label>
              Message
              <textarea
                maxLength={1000}
                placeholder="Tell them about your wedding and what you need..."
                value={form.message}
                onChange={setField("message")}
                required
              />
            </label>

            {error && <p className="modal-error">{error}</p>}

            <div className="modal-actions">
              <button type="button" className="modal-btn secondary" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="modal-btn primary" disabled={sending}>
                {sending ? "Sending..." : "Send request"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body
  );
}

export default QuoteDialog;
