import "./Gallery.css";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { X } from "lucide-react";
import { supabase } from "../supabaseClient";
import TopBar from "../components/TopBar";
import Avatar from "../components/Avatar";

const PAGE = 24;
const BUCKET = "post-media";

// One page of photo posts (newest first), each with a signed image URL
async function fetchPhotoPage(from) {
  const { data, error } = await supabase
    .from("posts")
    .select("id, user_id, caption, media_url, created_at, profiles!user_id (display_name, avatar_url)")
    .eq("media_type", "image")
    .order("created_at", { ascending: false })
    .range(from, from + PAGE - 1);

  if (error) return { error: error.message };

  // The bucket is private, so every photo needs a signed URL (one batch call)
  const paths = data.map((p) => p.media_url).filter(Boolean);
  const urlByPath = {};
  if (paths.length > 0) {
    const { data: signed, error: signError } = await supabase.storage
      .from(BUCKET)
      .createSignedUrls(paths, 3600);

    if (signError) console.error("Signed URL error:", signError.message);
    (signed || []).forEach((s) => {
      if (s.signedUrl) urlByPath[s.path] = s.signedUrl;
    });
  }

  const photos = data
    .map((p) => ({ ...p, url: urlByPath[p.media_url] }))
    .filter((p) => p.url);

  return { photos, hasMore: data.length === PAGE };
}

function Inspiration() {
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [rawCount, setRawCount] = useState(0);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    let cancelled = false;

    fetchPhotoPage(0).then((result) => {
      if (cancelled) return;
      if (result.error) {
        setError(result.error);
      } else {
        setPhotos(result.photos);
        setRawCount(PAGE);
        setHasMore(result.hasMore);
      }
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  // Close the viewer with Escape
  useEffect(() => {
    if (!selected) return;
    const onKey = (e) => {
      if (e.key === "Escape") setSelected(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [selected]);

  async function loadMore() {
    if (loadingMore) return;
    setLoadingMore(true);

    const result = await fetchPhotoPage(rawCount);
    if (result.error) {
      setError(result.error);
    } else {
      setPhotos((list) => [...list, ...result.photos]);
      setRawCount((n) => n + PAGE);
      setHasMore(result.hasMore);
    }
    setLoadingMore(false);
  }

  return (
    <>
      <TopBar />

      <div className="media-page media-page-wide">
        <div className="media-title">
          <h1>Wedding Inspiration</h1>
          <p>Photos shared by couples and suppliers. Tap a photo to see it bigger.</p>
        </div>

        {error && <p className="media-error">{error}</p>}

        {loading ? (
          <p className="media-empty">Loading photos...</p>
        ) : photos.length === 0 ? (
          <p className="media-empty">No photos yet. Share one from the News Feed!</p>
        ) : (
          <>
            <div className="gallery-grid">
              {photos.map((p) => (
                <button
                  type="button"
                  key={p.id}
                  className="gallery-tile"
                  onClick={() => setSelected(p)}
                  aria-label={p.caption ? `Open photo: ${p.caption}` : "Open photo"}
                >
                  <img src={p.url} alt={p.caption || "Wedding photo"} loading="lazy" />
                </button>
              ))}
            </div>

            {hasMore && (
              <div className="load-more">
                <button type="button" onClick={loadMore} disabled={loadingMore}>
                  {loadingMore ? "Loading..." : "Load more"}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {selected && (
        <div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelected(null)}
        >
          <div className="lightbox-card" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="lightbox-close"
              onClick={() => setSelected(null)}
              aria-label="Close"
            >
              <X size={20} />
            </button>

            <img className="lightbox-img" src={selected.url} alt={selected.caption || "Wedding photo"} />

            <div className="lightbox-info">
              <Link to={`/profile/${selected.user_id}`} className="lightbox-author">
                <Avatar
                  name={selected.profiles?.display_name}
                  url={selected.profiles?.avatar_url}
                  size={32}
                />
                <strong>{selected.profiles?.display_name || "Someone"}</strong>
              </Link>
              {selected.caption && <p>{selected.caption}</p>}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default Inspiration;
