import "../pages/Suppliers.css";
import "../pages/Quotes.css";
import { Link } from "react-router-dom";
import Avatar from "./Avatar";
import SaveButton from "./SaveButton";
import { categoryEmoji, listingPhotoUrl } from "../lib/listings";

// One supplier listing in the browse / shortlist grids
function ListingCard({ listing: l, saved, onToggleSaved }) {
  const photo = listingPhotoUrl(l.cover_path);

  return (
    <div className="listing-card-wrap">
      <Link to={`/suppliers/${l.id}`} className="listing-card">
        {photo ? (
          <img className="listing-cover" src={photo} alt={l.title} />
        ) : (
          <div className="listing-cover">{categoryEmoji(l.category)}</div>
        )}

        <div className="listing-body">
          <span className="listing-badge">
            {categoryEmoji(l.category)} {l.category}
          </span>
          <h4>{l.title}</h4>
          {l.location && <p className="listing-meta">📍 {l.location}</p>}
          {l.price_note && <p className="listing-price">{l.price_note}</p>}

          <div className="listing-owner">
            <Avatar
              name={l.profiles?.display_name}
              url={l.profiles?.avatar_url}
              size={24}
            />
            <span>{l.profiles?.display_name || "Supplier"}</span>
          </div>
        </div>
      </Link>

      {onToggleSaved && (
        <SaveButton floating saved={saved} onToggle={onToggleSaved} />
      )}
    </div>
  );
}

export default ListingCard;
