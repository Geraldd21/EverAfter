import { ArrowLeft, ClipboardList, ExternalLink, Flag, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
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
import { LISTING_BUCKET, listingPhotoUrl } from "../lib/listings";
import CategoryIcon from "../components/CategoryIcon";
import { splitFacebookLine } from "../lib/facebook";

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
  const { text: descriptionText, url: fbUrl } = splitFacebookLine(listing?.description);

  return (
    <div className="home-container">
      <TopBar />

      <main className="suppliers-main" style={{ maxWidth: 780 }}>
        <p style={{ marginBottom: 16 }}>
          <Link
            to="/suppliers"
            style={{ color: "#c75d7d", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 6 }}
          >
            <ArrowLeft size={16} /> All suppliers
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
                <CategoryIcon name={listing.category} size={70} />
              </div>
            )}

            <div className="detail-body">
              <span className="listing-badge">
                <CategoryIcon name={listing.category} size={14} /> {listing.category}
              </span>

              <h2>{listing.title}</h2>

              {listing.location && <p className="listing-meta"><MapPin size={14} /> {listing.location}</p>}
              {listing.price_note && <p className="listing-price"> ₱ {listing.price_note}</p>}

              {descriptionText && (
                <p className="detail-description">{descriptionText}</p>
              )}

              {(listing.contact_email || listing.contact_phone || fbUrl) && (
                <div className="detail-contact">
                  <strong>Contact</strong>
                  <a
                    href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(listing.contact_email)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Mail size={14} /> {listing.contact_email}
                  </a>
                  {listing.contact_phone && (
                    <a href={`tel:${listing.contact_phone}`}><Phone size={14} /> {listing.contact_phone}</a>
                  )}
                  {fbUrl && (
                    <a href={fbUrl} target="_blank" rel="noopener noreferrer">
                      <ExternalLink size={14} /> Facebook Page
                    </a>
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
                    <ClipboardList size={16} /> Request a quote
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
                    label={<><MessageCircle size={16} /> Message supplier</>}
                  />
                  <ReportButton
                    targetType="listing"
                    targetId={listing.id}
                    reportedUserId={listing.supplier_id}
                    label={<><Flag size={14} /> Report listing</>}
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