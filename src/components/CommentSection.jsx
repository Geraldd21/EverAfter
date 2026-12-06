import "../pages/Posts.css";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../supabaseClient";
import Avatar from "./Avatar";
import ReportButton from "./ReportButton";

const SELECT = "*, profiles (display_name, avatar_url)";

function CommentSection({ postId, meId, postOwnerId, onCountChange }) {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const { data, error } = await supabase
        .from("comments")
        .select(SELECT)
        .eq("post_id", postId)
        .order("created_at", { ascending: true })
        .limit(100);

      if (cancelled) return;

      if (error) setError(error.message);
      else setComments(data);
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [postId]);

  async function handleSubmit(e) {
    e.preventDefault();

    const body = draft.trim();
    if (!body || sending) return;

    setSending(true);
    setError("");

    const { data, error } = await supabase
      .from("comments")
      .insert([{ post_id: postId, user_id: meId, body }])
      .select(SELECT)
      .single();

    if (error) {
      setError(error.message);
    } else {
      setComments((list) => [...list, data]);
      setDraft("");
      onCountChange(1);
    }

    setSending(false);
  }

  async function handleDelete(comment) {
    if (!window.confirm("Delete this comment?")) return;

    // .select() lets us see whether a row was really deleted
    const { data, error } = await supabase
      .from("comments")
      .delete()
      .eq("id", comment.id)
      .select("id");

    if (error) {
      alert(error.message);
      return;
    }
    if (!data || data.length === 0) {
      alert("You don't have permission to delete this comment.");
      return;
    }

    setComments((list) => list.filter((c) => c.id !== comment.id));
    onCountChange(-1);
  }

  return (
    <div className="comments">
      {loading ? (
        <p className="comments-note">Loading comments...</p>
      ) : comments.length === 0 ? (
        <p className="comments-note">No comments yet. Be the first!</p>
      ) : (
        comments.map((c) => (
          <div className="comment-row" key={c.id}>
            <Avatar name={c.profiles?.display_name} url={c.profiles?.avatar_url} size={30} />

            <div className="comment-bubble">
              <div className="comment-meta">
                <Link to={`/profile/${c.user_id}`}>
                  {c.profiles?.display_name || "EverAfter User"}
                </Link>
                <span style={{ display: "flex", gap: 10 }}>
                  {c.user_id !== meId && (
                    <ReportButton
                      targetType="comment"
                      targetId={c.id}
                      reportedUserId={c.user_id}
                      label="Report"
                      className="comment-delete"
                    />
                  )}
                  {(c.user_id === meId || postOwnerId === meId) && (
                    <button className="comment-delete" onClick={() => handleDelete(c)}>
                      Delete
                    </button>
                  )}
                </span>
              </div>
              <p className="comment-text">{c.body}</p>
            </div>
          </div>
        ))
      )}

      {error && <p className="comments-note" style={{ color: "#c0392b" }}>{error}</p>}

      <form className="comment-form" onSubmit={handleSubmit}>
        <input
          type="text"
          value={draft}
          maxLength={500}
          placeholder="Write a comment..."
          onChange={(e) => setDraft(e.target.value)}
        />
        <button type="submit" disabled={sending || !draft.trim()}>
          Post
        </button>
      </form>
    </div>
  );
}

export default CommentSection;
