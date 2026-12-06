import "./Home.css";
import "./Suppliers.css";
import "./Quotes.css";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { supabase } from "../supabaseClient";
import TopBar from "../components/TopBar";
import Avatar from "../components/Avatar";
import MessageButton from "../components/MessageButton";
import ReportButton from "../components/ReportButton";
import QuoteDialog from "../components/QuoteDialog";
import SaveButton from "../components/SaveButton";
import { useSavedListings } from "../lib/useSavedListings";
import { useMyProfile } from "../lib/useMyProfile";
import { LISTING_BUCKET, categoryEmoji, listingPhotoUrl } from "../lib/listings";

function ListingDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { me } = useMyProfile();
  const { savedIds, toggleSaved } = useSavedListings();
  const [quoteOpen, setQuoteOpen] = useState(false);

  const [listing, setListing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);

      const { data, error } = await supabase
        .from("listings")
        .select("*, profiles!supplier_id (display_name, avatar_url)")
        .eq("id", id)
        .maybeSingle();

      if (cancelled) return;
      if (error) console.error(error.message);

      setListing(data || null);
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const isOwner = !!me && !!listing && me.id === listing.supplier_id;

  async function handleDelete() {
    if (!window.confirm("Delete this listing? This cannot be undone.")) return;

    setDeleting(true);

    const { error } = await supabase.from("listings").delete().eq("id", listing.id);

    if (error) {
      alert(error.message);
      setDeleting(false);
      return;
    }

    // Remove the photo too (best effort)
    if (listing.cover_path) {
      await supabase.storage.from(LISTING_BUCKET).remove([listing.cover_path]);
    }

    navigate("/suppliers");
  }

  const photo = listing ? listingPhotoUrl(listing.cover_path) : null;

  return (
    <div className="home-container">
      <TopBar />

      <main className="suppliers-main" style={{ maxWidth: 780 }}>
        <p style={{ marginBottom: 16 }}>
          <Link to="/suppliers" style={{ color: "#c75d7d", textDecoration: "none" }}>
            ← All suppliers
          </Link>
        </p>

        {loading ? (
          <p>Loading listing...</p>
        ) : !listing ? (
          <div className="suppliers-empty">Listing not found.</div>
        ) : (
          <div className="detail-card">
            {photo ? (
              <img className="detail-cover" src={photo} alt={listing.title} />
            ) : (
              <div className="detail-cover-placeholder">
                {categoryEmoji(listing.category)}
              </div>
            )}

            <div className="detail-body">
              <span className="listing-badge">
                {categoryEmoji(listing.category)} {listing.category}
              </span>

              <h2>{listing.title}</h2>

              {listing.location && <p className="listing-meta">📍 {listing.location}</p>}
              {listing.price_note && <p className="listing-price">{listing.price_note}</p>}

              {listing.description && (
                <p className="detail-description">{listing.description}</p>
              )}

              {(listing.contact_email || listing.contact_phone) && (
                <div className="detail-contact">
                  <strong>Contact</strong>
                  {listing.contact_email && (
                    <a href={`mailto:${listing.contact_email}`}>✉️ {listing.contact_email}</a>
                  )}
                  {listing.contact_phone && (
                    <a href={`tel:${listing.contact_phone}`}>📞 {listing.contact_phone}</a>
                  )}
                </div>
              )}

              <Link
                to={`/profile/${listing.supplier_id}`}
                className="listing-owner"
                style={{ textDecoration: "none" }}
              >
                <Avatar
                  name={listing.profiles?.display_name}
                  url={listing.profiles?.avatar_url}
                  size={36}
                />
                <span>Listed by {listing.profiles?.display_name || "Supplier"}</span>
              </Link>

              {me && !isOwner && (
                <div className="detail-actions">
                  <button className="btn-pink" onClick={() => setQuoteOpen(true)}>
                    📋 Request a quote
                  </button>
                  <SaveButton
                    labeled
                    saved={savedIds.has(listing.id)}
                    onToggle={() => toggleSaved(listing.id)}
                  />
                  {quoteOpen && (
                    <QuoteDialog listing={listing} onClose={() => setQuoteOpen(false)} />
                  )}
                  <MessageButton
                    userId={listing.supplier_id}
                    className="btn-pink"
                    label="💬 Message supplier"
                  />
                  <ReportButton
                    targetType="listing"
                    targetId={listing.id}
                    reportedUserId={listing.supplier_id}
                    label="⚑ Report listing"
                  />
                </div>
              )}

              {isOwner && (
                <div className="detail-actions">
                  <Link to={`/suppliers/${listing.id}/edit`} className="btn-pink">
                    Edit listing
                  </Link>
                  <button className="btn-danger" onClick={handleDelete} disabled={deleting}>
                    {deleting ? "Deleting..." : "Delete listing"}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default ListingDetail;