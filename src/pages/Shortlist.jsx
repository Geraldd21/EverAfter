import { ArrowLeft, Heart } from "lucide-react";
import "./Home.css";
import "./Suppliers.css";
import "./Quotes.css";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../supabaseClient";
import TopBar from "../components/TopBar";
import ListingCard from "../components/ListingCard";
import { useMyProfile } from "../lib/useMyProfile";
import { useSavedListings } from "../lib/useSavedListings";

function Shortlist() {
  const { me } = useMyProfile();
  const { savedIds, toggleSaved } = useSavedListings();

  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!me) return;
    let cancelled = false;

    async function load() {
      const { data, error } = await supabase
        .from("saved_listings")
        .select("created_at, listing:listings (*, profiles!supplier_id (display_name, avatar_url))")
        .eq("user_id", me.id)
        .order("created_at", { ascending: false });

      if (cancelled) return;

      if (error) {
        console.error(error.message);
        setError(error.message);
      } else {
        setListings((data || []).map((r) => r.listing).filter(Boolean));
      }
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [me]);

  async function handleRemove(listingId) {
    const ok = await toggleSaved(listingId);
    if (ok) setListings((list) => list.filter((l) => l.id !== listingId));
  }

  return (
    <div className="home-container">
      <TopBar />

      <main className="suppliers-main">
        <div className="suppliers-head">
          <div>
            <h2>
              My Shortlist{" "}
              <Heart size={20} fill="currentColor" style={{ color: "#df809a", verticalAlign: "-3px" }} />
            </h2>
            <p>Suppliers you've saved. Only you can see this.</p>
          </div>
          <Link to="/suppliers" className="btn-grey"><ArrowLeft size={16} /> All suppliers</Link>
        </div>

        {loading ? (
          <p>Loading...</p>
        ) : error ? (
          <div className="suppliers-empty">Could not load your shortlist: {error}</div>
        ) : listings.length === 0 ? (
          <div className="suppliers-empty">
            Nothing saved yet. Tap the <Heart size={14} style={{ verticalAlign: "-2px" }} /> on a supplier to keep it here.{" "}
            <Link to="/suppliers" style={{ color: "#c75d7d" }}>Browse suppliers</Link>
          </div>
        ) : (
          <div className="listing-grid">
            {listings.map((l) => (
              <ListingCard
                key={l.id}
                listing={l}
                saved={savedIds.has(l.id)}
                onToggleSaved={() => handleRemove(l.id)}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default Shortlist;