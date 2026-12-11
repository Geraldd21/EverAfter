import { Heart } from "lucide-react";
import "./Home.css";
import "./Suppliers.css";
import "./Quotes.css";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../supabaseClient";
import TopBar from "../components/TopBar";
import ListingCard from "../components/ListingCard";
import { useSavedListings } from "../lib/useSavedListings";
import { useMyProfile } from "../lib/useMyProfile";
import { LISTING_CATEGORIES } from "../lib/listings";
import CategoryIcon from "../components/CategoryIcon";

function Suppliers() {
  const { profile } = useMyProfile();
  const isSupplier = profile?.account_type === "supplier";
  const { savedIds, toggleSaved } = useSavedListings();

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [category, setCategory] = useState("All");

  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Wait until the user stops typing before querying
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");

      let query = supabase
        .from("listings")
        .select("*, profiles!supplier_id (display_name, avatar_url)")
        .order("created_at", { ascending: false });

      if (category !== "All") {
        query = query.eq("category", category);
      }

      // strip characters that would break the PostgREST filter syntax
      const q = debouncedSearch.replace(/[%,()*\\]/g, " ").trim();
      if (q) {
        query = query.or(
          `title.ilike.%${q}%,description.ilike.%${q}%,location.ilike.%${q}%,category.ilike.%${q}%`
        );
      }

      const { data, error } = await query;
      if (cancelled) return;

      if (error) {
        console.error(error.message);
        setError(error.message);
        setListings([]);
      } else {
        setListings(data ?? []);
      }
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [debouncedSearch, category]);

  return (
    <div className="home-container">
      <TopBar />

      <main className="suppliers-main">
        <div className="suppliers-head">
          <div>
            <h2>Wedding Suppliers</h2>
            <p>Find the right people to bring your wedding to life.</p>
          </div>

          <div className="head-actions">
            <Link to="/shortlist" className="btn-grey"><Heart size={16} /> My shortlist</Link>
            {isSupplier && (
              <Link to="/suppliers/new" className="btn-pink">
                + Create listing
              </Link>
            )}
          </div>
        </div>

        <div className="suppliers-filters">
          <input
            className="suppliers-search"
            type="text"
            placeholder="Search by name, service, or location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <div className="category-chips">
            {["All", ...LISTING_CATEGORIES.map((c) => c.name)].map((name) => (
              <button
                key={name}
                className={`chip ${category === name ? "active" : ""}`}
                onClick={() => setCategory(name)}
              >
                {name === "All" ? "All" : (
                  <>
                    <CategoryIcon name={name} size={14} /> {name}
                  </>
                )}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <p>Loading suppliers...</p>
        ) : error ? (
          <div className="suppliers-empty">Could not load listings: {error}</div>
        ) : listings.length === 0 ? (
          <div className="suppliers-empty">
            No suppliers found.
            {isSupplier && " Be the first to create a listing!"}
          </div>
        ) : (
          <div className="listing-grid">
            {listings.map((l) => (
              <ListingCard
                key={l.id}
                listing={l}
                saved={savedIds.has(l.id)}
                onToggleSaved={() => toggleSaved(l.id)}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default Suppliers;