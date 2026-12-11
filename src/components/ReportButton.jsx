import { Flag } from "lucide-react";
import "../pages/Safety.css";
import { useState } from "react";
import { createPortal } from "react-dom";
import { supabase } from "../supabaseClient";
import { REPORT_REASONS } from "../lib/safety";

// A small "Report" link that opens a dialog and files a row in `reports`.
// targetType: "post" | "comment" | "listing" | "profile"
function ReportButton({
  targetType,
  targetId,
  reportedUserId,
  label = <><Flag size={14} /> Report</>,
  className = "report-link",
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  function openDialog() {
    setReason("");
    setDetails("");
    setDone(false);
    setError("");
    setOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!reason || sending) return;

    setSending(true);
    setError("");

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setError("Please log in first.");
      setSending(false);
      return;
    }

    const { error: insertError } = await supabase.from("reports").insert([
      {
        reporter_id: user.id,
        target_type: targetType,
        target_id: targetId,
        reported_user_id: reportedUserId || null,
        reason,
        details: details.trim() || null,
      },
    ]);

    if (insertError) {
      // 23505 = you already reported this exact item
      setError(
        insertError.code === "23505"
          ? "You've already reported this. Our team will review it."
          : insertError.message
      );
    } else {
      setDone(true);
    }

    setSending(false);
  }

  return (
    <>
      <button className={className} onClick={openDialog}>
        {label}
      </button>

      {open &&
        createPortal(
          <div className="modal-overlay" onClick={() => setOpen(false)}>
            <div className="modal-card" onClick={(e) => e.stopPropagation()}>
              {done ? (
                <>
                  <h3>Thank you</h3>
                  <p className="modal-sub">
                    Your report was sent. We review every report and will take
                    action if it breaks our rules.
                  </p>
                  <div className="modal-actions">
                    <button className="modal-btn primary" onClick={() => setOpen(false)}>
                      Close
                    </button>
                  </div>
                </>
              ) : (
                <form onSubmit={handleSubmit}>
                  <h3>Report this {targetType}</h3>
                  <p className="modal-sub">
                    Why are you reporting it? The person won't be told who
                    reported them.
                  </p>

                  <div className="reason-list">
                    {REPORT_REASONS.map((r) => (
                      <label
                        key={r.value}
                        className={`reason-option ${reason === r.value ? "selected" : ""}`}
                      >
                        <input
                          type="radio"
                          name="report-reason"
                          value={r.value}
                          checked={reason === r.value}
                          onChange={() => setReason(r.value)}
                        />
                        {r.label}
                      </label>
                    ))}
                  </div>

                  <textarea
                    placeholder="Add details (optional)"
                    maxLength={500}
                    value={details}
                    onChange={(e) => setDetails(e.target.value)}
                  />

                  {error && <p className="modal-error">{error}</p>}

                  <div className="modal-actions">
                    <button
                      type="button"
                      className="modal-btn secondary"
                      onClick={() => setOpen(false)}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="modal-btn primary"
                      disabled={!reason || sending}
                    >
                      {sending ? "Sending..." : "Send report"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

export default ReportButton;
