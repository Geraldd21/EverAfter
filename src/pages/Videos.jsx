import "./Gallery.css";
import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import TopBar from "../components/TopBar";
import PostCard from "../components/PostCard";
import { POST_SELECT, fetchLikedPostIds } from "../lib/posts";

const PAGE = 8;

// One page of video posts (newest first) plus which of them I already liked
async function fetchVideoPage(userId, from) {
  const { data, error } = await supabase
    .from("posts")
    .select(POST_SELECT)
    .eq("media_type", "video")
    .order("created_at", { ascending: false })
    .range(from, from + PAGE - 1);

  if (error) return { error: error.message };

  const liked = await fetchLikedPostIds(userId, data.map((p) => p.id));
  return { posts: data, liked, hasMore: data.length === PAGE };
}

function Videos() {
  const [meId, setMeId] = useState(null);
  const [posts, setPosts] = useState([]);
  const [likedIds, setLikedIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function init() {
      const { data: { user } } = await supabase.auth.getUser();
      if (cancelled) return;
      if (!user) {
        setLoading(false);
        return;
      }

      const result = await fetchVideoPage(user.id, 0);
      if (cancelled) return;

      setMeId(user.id);
      if (result.error) {
        setError(result.error);
      } else {
        setPosts(result.posts);
        setLikedIds(result.liked);
        setHasMore(result.hasMore);
      }
      setLoading(false);
    }

    init();
    return () => {
      cancelled = true;
    };
  }, []);

  async function loadMore() {
    if (loadingMore || !meId) return;
    setLoadingMore(true);

    const result = await fetchVideoPage(meId, posts.length);
    if (result.error) {
      setError(result.error);
    } else {
      setPosts((list) => [...list, ...result.posts]);
      setLikedIds((set) => new Set([...set, ...result.liked]));
      setHasMore(result.hasMore);
    }
    setLoadingMore(false);
  }

  return (
    <>
      <TopBar />

      <div className="media-page">
        <div className="media-title">
          <h1>Videos</h1>
          <p>Wedding videos shared by the EverAfter community.</p>
        </div>

        {error && <p className="media-error">{error}</p>}

        {loading ? (
          <p className="media-empty">Loading videos...</p>
        ) : posts.length === 0 ? (
          <p className="media-empty">No videos yet. Share one from the News Feed!</p>
        ) : (
          <>
            {posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                meId={meId}
                initiallyLiked={likedIds.has(post.id)}
                onDeleted={(id) => setPosts((list) => list.filter((p) => p.id !== id))}
              />
            ))}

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
    </>
  );
}

export default Videos;
