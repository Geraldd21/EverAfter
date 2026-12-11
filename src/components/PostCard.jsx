import { Heart, MessageCircle, Trash2 } from "lucide-react";
import "../pages/Posts.css";
import { useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../supabaseClient";
import Avatar from "./Avatar";
import PostMedia from "./PostMedia";
import CommentSection from "./CommentSection";
import ReportButton from "./ReportButton";
import { countOf } from "../lib/posts";

function PostCard({ post, meId, initiallyLiked, onDeleted }) {
  const isOwner = post.user_id === meId;

  const [liked, setLiked] = useState(initiallyLiked);
  const [likeCount, setLikeCount] = useState(countOf(post.likes));
  const [likeBusy, setLikeBusy] = useState(false);

  const [commentCount, setCommentCount] = useState(countOf(post.comments));
  const [showComments, setShowComments] = useState(false);

  const [deleting, setDeleting] = useState(false);

  async function toggleLike() {
    if (likeBusy) return;
    setLikeBusy(true);

    // Update the screen first, undo if the database refuses
    const next = !liked;
    setLiked(next);
    setLikeCount((n) => n + (next ? 1 : -1));

    const { error } = next
      ? await supabase.from("likes").insert([{ post_id: post.id, user_id: meId }])
      : await supabase.from("likes").delete().eq("post_id", post.id).eq("user_id", meId);

    // 23505 = already liked (double click): fine, nothing to undo
    if (error && !(next && error.code === "23505")) {
      setLiked(!next);
      setLikeCount((n) => n + (next ? -1 : 1));
      alert(error.message);
    }

    setLikeBusy(false);
  }

  async function handleDelete() {
    if (!window.confirm("Delete this post? This cannot be undone.")) return;

    setDeleting(true);

    const { data, error } = await supabase
      .from("posts")
      .delete()
      .eq("id", post.id)
      .select("id");

    if (error) {
      alert(error.message);
      setDeleting(false);
      return;
    }
    if (!data || data.length === 0) {
      alert("You don't have permission to delete this post.");
      setDeleting(false);
      return;
    }

    // Remove the attached photo/video too (best effort)
    if (post.media_url) {
      const { error: removeError } = await supabase.storage
        .from("post-media")
        .remove([post.media_url]);
      if (removeError) console.error("Could not delete media:", removeError.message);
    }

    onDeleted(post.id);
  }

  return (
    <div className="post-card" style={{ textAlign: "left" }}>
      <div className="post-top">
        <Link
          to={`/profile/${post.user_id}`}
          className="post-header"
          style={{ textDecoration: "none", color: "inherit" }}
        >
          <Avatar name={post.profiles?.display_name} url={post.profiles?.avatar_url} />

          <div>
            <h4>{post.profiles?.display_name || "EverAfter User"}</h4>
            <p>
              {post.profiles?.account_type === "supplier" ? "Wedding Supplier" : "Couple"}
              {" · "}
              {new Date(post.created_at).toLocaleDateString([], {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </p>
          </div>
        </Link>

        {isOwner && (
          <button className="post-delete" onClick={handleDelete} disabled={deleting}>
            {deleting ? "Deleting..." : <><Trash2 size={14} /> Delete</>}
          </button>
        )}

        {!isOwner && meId && (
          <ReportButton
            targetType="post"
            targetId={post.id}
            reportedUserId={post.user_id}
          />
        )}
      </div>

      {post.caption && <p className="post-caption">{post.caption}</p>}

      {post.media_url && (
        <PostMedia filePath={post.media_url} mediaType={post.media_type} />
      )}

      <div className="post-engage">
        <button
          className={`engage-btn ${liked ? "liked" : ""}`}
          onClick={toggleLike}
          disabled={likeBusy}
        >
          <Heart size={16} fill={liked ? "currentColor" : "none"} /> {likeCount > 0 ? likeCount : ""} {likeCount === 1 ? "Like" : "Likes"}
        </button>

        <button
          className={`engage-btn ${showComments ? "open" : ""}`}
          onClick={() => setShowComments((v) => !v)}
        >
          <MessageCircle size={16} /> {commentCount > 0 ? commentCount : ""} {commentCount === 1 ? "Comment" : "Comments"}
        </button>
      </div>

      {showComments && (
        <CommentSection
          postId={post.id}
          meId={meId}
          postOwnerId={post.user_id}
          onCountChange={(delta) => setCommentCount((n) => Math.max(0, n + delta))}
        />
      )}
    </div>
  );
}

export default PostCard;
