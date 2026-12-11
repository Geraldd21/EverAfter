import { MessageCircle } from "lucide-react";
import "../pages/Social.css";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";

// Opens (or creates) the chat with another user, then goes to it.
function MessageButton({ userId, className = "msg-btn", label = <><MessageCircle size={16} /> Message</> }) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  async function handleClick() {
    if (busy) return;
    setBusy(true);

    const { data, error } = await supabase.rpc("get_or_create_conversation", {
      other_user: userId,
    });

    setBusy(false);

    if (error) {
      alert(error.message);
      return;
    }

    navigate(`/messages/${data}`);
  }

  return (
    <button className={className} onClick={handleClick} disabled={busy}>
      {busy ? "Opening..." : label}
    </button>
  );
}

export default MessageButton;
