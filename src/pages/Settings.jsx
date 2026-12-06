import "./Home.css";
import "./Safety.css";
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";
import TopBar from "../components/TopBar";
import Avatar from "../components/Avatar";
import { useMyProfile } from "../lib/useMyProfile";
import { unblockUser } from "../lib/safety";

const BUCKETS = ["post-media", "avatars", "listing-photos"];

// Remove every file in <bucket>/<userId>/ (best effort)
async function removeUserFiles(bucket, userId) {
  const { data, error } = await supabase.storage
    .from(bucket)
    .list(userId, { limit: 1000 });

  if (error) {
    console.error(`Could not list ${bucket}:`, error.message);
    return;
  }

  if (data && data.length > 0) {
    const paths = data.map((file) => `${userId}/${file.name}`);
    const { error: removeError } = await supabase.storage.from(bucket).remove(paths);
    if (removeError) console.error(`Could not clean ${bucket}:`, removeError.message);
  }
}

function Settings() {
  const navigate = useNavigate();
  const { me } = useMyProfile();

  const [blocked, setBlocked] = useState([]);
  const [loadingBlocked, setLoadingBlocked] = useState(true);

  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState("");

  const loadBlocked = useCallback(async () => {
    if (!me) return;

    const { data, error } = await supabase
      .from("blocks")
      .select("created_at, profile:profiles!blocks_blocked_id_fkey (id, display_name, avatar_url)")
      .eq("blocker_id", me.id)
      .order("created_at", { ascending: false });

    if (error) console.error(error.message);
    setBlocked((data || []).map((r) => r.profile).filter(Boolean));
    setLoadingBlocked(false);
  }, [me]);

  useEffect(() => {
    loadBlocked();
  }, [loadBlocked]);

  async function handleUnblock(userId) {
    const { error } = await unblockUser(me.id, userId);
    if (error) {
      alert(error.message);
      return;
    }
    setBlocked((list) => list.filter((p) => p.id !== userId));
  }

  async function handleDeleteAccount() {
    if (confirmText !== "DELETE" || deleting) return;

    if (!window.confirm("This permanently deletes your account and everything you posted. Continue?")) {
      return;
    }

    setDeleting(true);
    setMessage("");

    // 1. uploaded files (storage is not removed by the database cascade)
    for (const bucket of BUCKETS) {
      await removeUserFiles(bucket, me.id);
    }

    // 2. the account itself (cascades to all your rows)
    const { error } = await supabase.rpc("delete_my_account");

    if (error) {
      setMessage(error.message);
      setDeleting(false);
      return;
    }

    await supabase.auth.signOut();
    navigate("/register");
  }

  return (
    <div className="home-container">
      <TopBar />

      <main className="settings-main">
        <h2 style={{ textAlign: "left" }}>Settings</h2>

        <section className="settings-card">
          <h3>Blocked users</h3>
          <p className="settings-sub">
            Blocked users can't see your posts, message you, or follow you.
          </p>

          {loadingBlocked ? (
            <p>Loading...</p>
          ) : blocked.length === 0 ? (
            <p className="settings-sub">You haven't blocked anyone.</p>
          ) : (
            blocked.map((p) => (
              <div className="blocked-row" key={p.id}>
                <Avatar name={p.display_name} url={p.avatar_url} size={36} />
                <span>{p.display_name || "EverAfter User"}</span>
                <button className="modal-btn secondary" onClick={() => handleUnblock(p.id)}>
                  Unblock
                </button>
              </div>
            ))
          )}
        </section>

        <section className="settings-card">
          <h3>Legal</h3>
          <p className="legal-links">
            <Link to="/terms">Terms of Service</Link>
            <Link to="/privacy">Privacy Policy</Link>
          </p>
        </section>

        <section className="settings-card danger">
          <h3>Delete account</h3>
          <p className="settings-sub">
            This permanently removes your profile, posts, comments, messages,
            listings and uploaded files. It cannot be undone. Type{" "}
            <strong>DELETE</strong> to confirm.
          </p>

          <input
            className="danger-input"
            type="text"
            value={confirmText}
            placeholder="DELETE"
            onChange={(e) => setConfirmText(e.target.value)}
          />
          <button
            className="danger-btn"
            disabled={confirmText !== "DELETE" || deleting}
            onClick={handleDeleteAccount}
          >
            {deleting ? "Deleting..." : "Delete my account"}
          </button>

          {message && <p className="settings-msg">{message}</p>}
        </section>
      </main>
    </div>
  );
}

export default Settings;
