import "./Home.css";
import "./Social.css";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../supabaseClient";
import TopBar from "../components/TopBar";
import Avatar from "../components/Avatar";
import FollowButton from "../components/FollowButton";
import { useMyProfile } from "../lib/useMyProfile";

const FIELDS = "id, display_name, avatar_url, account_type, bio";

const TABS = [
  { key: "following", label: "Following" },
  { key: "followers", label: "Followers" },
  { key: "discover", label: "Discover people" },
];

const EMPTY_TEXT = {
  following: "You're not following anyone yet. Try the Discover tab to find couples and suppliers.",
  followers: "No followers yet. Share your story on the feed and they'll come!",
  discover: "No one found.",
};

function Contacts() {
  const { me } = useMyProfile();

  const [tab, setTab] = useState("following");
  const [people, setPeople] = useState([]);
  const [followingIds, setFollowingIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  // Who I follow (decides the Follow / Following label on every row)
  useEffect(() => {
    if (!me) return;
    let cancelled = false;

    supabase
      .from("follows")
      .select("following_id")
      .eq("follower_id", me.id)
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) console.error(error.message);
        setFollowingIds(new Set((data || []).map((r) => r.following_id)));
      });

    return () => {
      cancelled = true;
    };
  }, [me]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  // The list for the active tab
  useEffect(() => {
    if (!me) return;
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");

      let rows = [];
      let queryError = null;

      if (tab === "following") {
        const { data, error } = await supabase
          .from("follows")
          .select(`profile:profiles!follows_following_id_fkey (${FIELDS})`)
          .eq("follower_id", me.id)
          .order("created_at", { ascending: false });
        queryError = error;
        rows = (data || []).map((r) => r.profile).filter(Boolean);
      } else if (tab === "followers") {
        const { data, error } = await supabase
          .from("follows")
          .select(`profile:profiles!follows_follower_id_fkey (${FIELDS})`)
          .eq("following_id", me.id)
          .order("created_at", { ascending: false });
        queryError = error;
        rows = (data || []).map((r) => r.profile).filter(Boolean);
      } else {
        let query = supabase
          .from("profiles")
          .select(FIELDS)
          .neq("id", me.id)
          .order("created_at", { ascending: false })
          .limit(30);

        // don't suggest people I've blocked
        const { data: blockedRows } = await supabase
          .from("blocks")
          .select("blocked_id")
          .eq("blocker_id", me.id);
        const blockedIds = (blockedRows || []).map((r) => r.blocked_id);
        if (blockedIds.length > 0) {
          query = query.not("id", "in", `(${blockedIds.join(",")})`);
        }

        const term = debouncedSearch.replace(/[%,()*\\]/g, " ").trim();
        if (term) query = query.ilike("display_name", `%${term}%`);

        const { data, error } = await query;
        queryError = error;
        rows = data || [];
      }

      if (cancelled) return;

      if (queryError) {
        console.error(queryError.message);
        setError(queryError.message);
        setPeople([]);
      } else {
        setPeople(rows);
      }
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [tab, me, debouncedSearch]);

  function handleFollowChange(personId, nowFollowing) {
    setFollowingIds((prev) => {
      const next = new Set(prev);
      if (nowFollowing) next.add(personId);
      else next.delete(personId);
      return next;
    });

    // Unfollowing from the "Following" tab removes the row right away
    if (tab === "following" && !nowFollowing) {
      setPeople((list) => list.filter((p) => p.id !== personId));
    }
  }

  return (
    <div className="home-container">
      <TopBar />

      <main className="contacts-main">
        <h2>Contacts</h2>
        <p className="contacts-sub">
          Follow couples and suppliers to see their posts in your Following feed.
        </p>

        <div className="contacts-tabs">
          {TABS.map((t) => (
            <button
              key={t.key}
              className={`chip ${tab === t.key ? "active" : ""}`}
              onClick={() => setTab(t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "discover" && (
          <input
            className="contacts-search"
            type="text"
            placeholder="Search people by name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        )}

        {loading ? (
          <p>Loading...</p>
        ) : error ? (
          <div className="contacts-empty">Could not load contacts: {error}</div>
        ) : people.length === 0 ? (
          <div className="contacts-empty">{EMPTY_TEXT[tab]}</div>
        ) : (
          <div className="contacts-list">
            {people.map((p) => (
              <div className="person-row" key={p.id}>
                <Link to={`/profile/${p.id}`} className="person-link">
                  <Avatar name={p.display_name} url={p.avatar_url} size={48} />
                  <div className="person-text">
                    <h4>{p.display_name || "EverAfter User"}</h4>
                    <span className="person-type">
                      {p.account_type === "supplier" ? "Wedding Supplier" : "Couple"}
                    </span>
                    {p.bio && <p className="person-bio">{p.bio}</p>}
                  </div>
                </Link>

                <FollowButton
                  targetId={p.id}
                  isFollowing={followingIds.has(p.id)}
                  onChange={(now) => handleFollowChange(p.id, now)}
                />
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default Contacts;
