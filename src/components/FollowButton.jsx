import "../pages/Social.css";
import { useState } from "react";
import { supabase } from "../supabaseClient";

// The parent owns the "is following" state; this button changes it in the
// database and reports the new value through onChange(true | false).
function FollowButton({ targetId, isFollowing, onChange }) {
  const [busy, setBusy] = useState(false);

  async function handleClick(e) {
    e.preventDefault();
    e.stopPropagation();
    if (busy) return;

    setBusy(true);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setBusy(false);
      return;
    }

    if (isFollowing) {
      const { error } = await supabase
        .from("follows")
        .delete()
        .eq("follower_id", user.id)
        .eq("following_id", targetId);

      if (error) alert(error.message);
      else onChange(false);
    } else {
      const { error } = await supabase
        .from("follows")
        .insert([{ follower_id: user.id, following_id: targetId }]);

      // 23505 = already following (e.g. double click): treat as success
      if (error && error.code !== "23505") {
        alert(error.code === "42501" ? "You can't follow this user." : error.message);
      }
      else onChange(true);
    }

    setBusy(false);
  }

  return (
    <button
      className={`follow-btn ${isFollowing ? "following" : ""}`}
      onClick={handleClick}
      disabled={busy}
    >
      {isFollowing ? "Following" : "Follow"}
    </button>
  );
}

export default FollowButton;
