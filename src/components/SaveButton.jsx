import { Heart } from "lucide-react";
import "../pages/Quotes.css";

// Heart button. The parent owns the saved state (see useSavedListings).
function SaveButton({ saved, onToggle, floating = false, labeled = false }) {
  const classes = ["save-btn"];
  if (saved) classes.push("saved");
  if (floating) classes.push("floating");
  if (labeled) classes.push("labeled");

  return (
    <button
      className={classes.join(" ")}
      onClick={onToggle}
      title={saved ? "Remove from shortlist" : "Save to shortlist"}
      aria-label={saved ? "Remove from shortlist" : "Save to shortlist"}
    >
      <Heart size={labeled ? 16 : 18} fill={saved ? "currentColor" : "none"} />
      {labeled && (saved ? "Saved" : "Save")}
    </button>
  );
}

export default SaveButton;
