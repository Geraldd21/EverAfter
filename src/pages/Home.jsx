import "./Home.css";
import "./Social.css";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";
import { useEffect, useRef, useState } from "react";
import Avatar from "../components/Avatar";
import PostCard from "../components/PostCard";
import { POST_SELECT, fetchLikedPostIds } from "../lib/posts";
import { useUnreadMessages } from "../lib/useUnreadMessages";
import CategoryIcon from "../components/CategoryIcon";
import NotificationBell from "../components/NotificationBell";
import {
  Building2,
  Camera,
  Clapperboard,
  Heart,
  House,
  Image as ImageIcon,
  LogOut,
  Menu,
  MessageCircle,
  User,
  Users,
  Video,
  X,
} from "lucide-react";

const BUCKET = "post-media";
const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

/**
 * Uploads an optional file, then inserts the post row.
 * If the insert fails after the upload succeeded, the uploaded file is
 * removed so it does not stay orphaned in storage.
 * Returns { error } (error is a message string or null).
 */
async function createPostWithMedia({ userId, caption, file }) {
  let filePath = null;
  let mediaType = null;

  if (file) {
    const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
    filePath = `${userId}/${Date.now()}-${safeName}`;
    mediaType = file.type.startsWith("video/") ? "video" : "image";

    const { error: uploadError } = await supabase.storage
      .from(BUCKET)
      .upload(filePath, file);

    if (uploadError) return { error: uploadError.message };
  }

  const { error: insertError } = await supabase.from("posts").insert([
    {
      user_id: userId,
      caption: caption.trim(),
      media_url: filePath,
      media_type: mediaType,
    },
  ]);

  if (insertError) {
    // Roll back the upload so we don't leave an orphaned file behind
    if (filePath) {
      const { error: removeError } = await supabase.storage
        .from(BUCKET)
        .remove([filePath]);
      if (removeError) {
        console.error("Could not clean up uploaded file:", removeError.message);
      }
    }
    return { error: insertError.message };
  }

  return { error: null };
}

function Home() {
  const navigate = useNavigate();
  const unreadCount = useUnreadMessages();

  const [menuOpen, setMenuOpen] = useState(false);
  const [caption, setCaption] = useState("");
  const [posting, setPosting] = useState(false);

  const [posts, setPosts] = useState([]);
  const [loadingPosts, setLoadingPosts] = useState(true);

  const [selectedFile, setSelectedFile] = useState(null);

  const [showMediaComposer, setShowMediaComposer] = useState(false);
  const [mediaCaption, setMediaCaption] = useState("");

  // Logged-in user's own name + picture (for the navbar / composer avatar)
  const [myName, setMyName] = useState("");
  const [myAvatarUrl, setMyAvatarUrl] = useState(null);

  // Latest supplier listings for the right sidebar
  const [featured, setFeatured] = useState([]);

  // "all" = everyone's posts, "following" = you + people you follow
  const [feedMode, setFeedMode] = useState("all");
  const [meId, setMeId] = useState(null);
  const [likedIds, setLikedIds] = useState(new Set());
  const latestFeedRequest = useRef(0);

  useEffect(() => {
    loadMyProfile();
    loadFeatured();
  }, []);

  useEffect(() => {
    fetchPosts();
  }, [feedMode]);

  async function loadMyProfile() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: profile } = await supabase
      .from("profiles")
      .select("display_name, avatar_url")
      .eq("id", user.id)
      .maybeSingle();

    setMyName(
      profile?.display_name?.trim() ||
        user.user_metadata?.display_name?.trim() ||
        user.email ||
        ""
    );
    setMyAvatarUrl(profile?.avatar_url || null);
  }

  async function loadFeatured() {
    const { data, error } = await supabase
      .from("listings")
      .select("id, title, category, location")
      .order("created_at", { ascending: false })
      .limit(3);

    if (error) {
      console.error("Error loading suppliers:", error.message);
      return;
    }
    setFeatured(data);
  }

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      alert(error.message);
      return;
    }

    navigate("/login");
  }

  async function fetchPosts() {
    const requestId = ++latestFeedRequest.current;
    setLoadingPosts(true);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setLoadingPosts(false);
      return;
    }

    let query = supabase
      .from("posts")
      .select(POST_SELECT)
      .order("created_at", { ascending: false });

    if (feedMode === "following") {
      const { data: follows, error: followsError } = await supabase
        .from("follows")
        .select("following_id")
        .eq("follower_id", user.id);

      if (followsError) {
        console.error("Error loading follows:", followsError.message);
      }

      const ids = [user.id, ...(follows || []).map((f) => f.following_id)];
      query = query.in("user_id", ids);
    }

    const { data, error } = await query;

    // Ignore answers to older requests (e.g. user flipped the tab quickly)
    if (requestId !== latestFeedRequest.current) return;

    if (error) {
      console.error("Error loading posts:", error.message);
      setLoadingPosts(false);
      return;
    }

    const liked = await fetchLikedPostIds(user.id, data.map((post) => post.id));
    if (requestId !== latestFeedRequest.current) return;

    setMeId(user.id);
    setLikedIds(liked);
    setPosts(data);
    setLoadingPosts(false);
  }

  // "Create Post" button on the inline composer (caption and/or selected file)
  async function handleCreatePost() {
    if (!caption.trim() && !selectedFile) {
      alert("Please write a caption or select a photo.");
      return;
    }

    if (selectedFile && selectedFile.size > MAX_FILE_SIZE) {
      alert("File must not exceed 50MB.");
      return;
    }

    setPosting(true);

    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      alert("Please log in first.");
      setPosting(false);
      return;
    }

    const { error } = await createPostWithMedia({
      userId: user.id,
      caption,
      file: selectedFile,
    });

    if (error) {
      alert(error);
    } else {
      setCaption("");
      setSelectedFile(null);
      await fetchPosts();
      alert("Post published successfully! ❤️");
    }

    setPosting(false);
  }

  // "Create Post" button inside the media modal
  async function handlePublishMediaPost() {
    if (!selectedFile) {
      alert("Please select a photo or video.");
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      alert("File must not exceed 50MB.");
      return;
    }

    setPosting(true);

    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      alert("Please log in first.");
      setPosting(false);
      return;
    }

    const { error } = await createPostWithMedia({
      userId: user.id,
      caption: mediaCaption,
      file: selectedFile,
    });

    if (error) {
      alert(error);
    } else {
      setSelectedFile(null);
      setMediaCaption("");
      setShowMediaComposer(false);
      await fetchPosts();
      alert("Media post published successfully! ❤️");
    }

    setPosting(false);
  }

  return (
    <div className="home-container">

      {/* Top Navigation */}
      <header className="navbar">
        <h2 className="logo">E<Heart size={17} fill="currentColor" style={{ color: "#df809a" }} />erAfter<span>.</span></h2>

        <input
          type="text"
          placeholder="Search weddings, people, suppliers..."
          className="search-bar"
        />

        <div className="nav-profile">
          <NotificationBell />
          <button
            type="button"
            className="icon-btn"
            onClick={() => navigate("/messages")}
            title="Messages"
            aria-label={`Messages${unreadCount ? `, ${unreadCount} unread` : ""}`}
          >
            <MessageCircle size={20} />
            {unreadCount > 0 && (
              <span className="icon-badge">{unreadCount > 99 ? "99+" : unreadCount}</span>
            )}
          </button>
          <span className="logout-desktop"><button onClick={handleLogout}>Logout</button></span>
          <div
            onClick={() => navigate("/profile")}
            style={{ cursor: "pointer" }}
            title="My Profile"
          >
            <Avatar name={myName} url={myAvatarUrl} />
          </div>
          <button
            type="button"
            className="nav-toggle"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Open menu"
            aria-expanded={menuOpen}
          >
            <Menu size={22} />
          </button>
        </div>
      </header>

      {menuOpen && <div className="sidebar-backdrop" onClick={() => setMenuOpen(false)} />}

      {/* Main Content */}
      <main className="main-layout">

        {/* Left Sidebar */}
        <aside className={`sidebar ${menuOpen ? "open" : ""}`} onClick={() => setMenuOpen(false)}>
          <h3>Menu</h3>

          <div className="menu-item active" onClick={() => navigate("/home")}><House size={18} /> News Feed</div>
          <div className="menu-item" onClick={() => navigate("/suppliers")}><Building2 size={18} /> Suppliers</div>
          <div className="menu-item" onClick={() => navigate("/videos")}><Clapperboard size={18} /> Videos</div>
          <div className="menu-item" onClick={() => navigate("/contacts")}><Users size={18} /> Contacts</div>
          <div className="menu-item" onClick={() => navigate("/messages")}>
            <MessageCircle size={18} /> Messages
            {unreadCount > 0 && <span className="unread-badge">{unreadCount}</span>}
          </div>
          <div className="menu-item" onClick={() => navigate("/profile")}><User size={18} /> My Profile</div>

          <hr />

          <h3>Explore</h3>
          <div className="menu-item" onClick={() => navigate("/inspiration")}><Camera size={18} /> Wedding Inspiration</div>

          <hr className="mobile-only" />
          <div className="menu-item mobile-only" onClick={handleLogout}><LogOut size={18} /> Logout</div>
        </aside>

        {/* News Feed */}
        <section className="feed">

          <div className="welcome">
            <h2>
              Welcome to E<Heart size={16} fill="currentColor" style={{ color: "#df809a" }} />erAfter{" "}
            </h2>
            <p>Every love story deserves to be shared.</p>
          </div>

          <div className="feed-tabs">
            <button
              className={`chip ${feedMode === "all" ? "active" : ""}`}
              onClick={() => setFeedMode("all")}
            >
              All posts
            </button>
            <button
              className={`chip ${feedMode === "following" ? "active" : ""}`}
              onClick={() => setFeedMode("following")}
            >
              Following
            </button>
          </div>

          {/* Create Post */}
          <div className="create-post">
            <div className="create-post-top">
              <Avatar name={myName} url={myAvatarUrl} />
              <input
                    type="text"
                    placeholder="Share your wedding moments..."
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !posting) handleCreatePost();
                    }}
                    />
            </div>

            <hr />

            <div className="post-actions">
              <label className="media-button">
                        <ImageIcon size={18} /> Photo
                        <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            hidden
                            onChange={(e) => {
                            const file = e.target.files[0];

                            if (file) {
                                setSelectedFile(file);
                                setMediaCaption("");
                                setShowMediaComposer(true);
                            }

                            e.target.value = "";
                            }}
                        />
                        </label>

               <label className="media-button">
                        <Video size={18} /> Video
                        <input
                            type="file"
                            accept="video/mp4"
                            hidden
                            onChange={(e) => {
                            const file = e.target.files[0];

                            if (file) {
                                setSelectedFile(file);
                                setMediaCaption("");
                                setShowMediaComposer(true);
                            }

                            e.target.value = "";
                            }}
                        />
                        </label>

              <button
                    className="post-button"
                    onClick={handleCreatePost}
                    disabled={posting}
                    >
                    {posting ? "Posting..." : "Create Post"}
                    </button>
            </div>
          </div>

          {selectedFile && (<p> Selected photo: {selectedFile.name}
                        <button onClick={() => setSelectedFile(null)}>
                        Remove
                        </button>
                    </p>
                    )}

                {/* Real Posts from Supabase */}
                {loadingPosts ? (
                <p>Loading posts...</p>
                ) : posts.length === 0 ? (
                <div className="post-card">
                    <p>
                      {feedMode === "following"
                        ? "Nothing here yet. Follow people from the Contacts page to see their posts."
                        : "No posts yet. Be the first to share a wedding moment! ❤️"}
                    </p>
                </div>
                ) : (
                posts.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    meId={meId}
                    initiallyLiked={likedIds.has(post.id)}
                    onDeleted={(id) =>
                      setPosts((list) => list.filter((p) => p.id !== id))
                    }
                  />
                ))
                )}

        </section>

        {/* Right Sidebar */}
        <aside className="right-sidebar">
          <h3>Featured Suppliers</h3>

          {featured.length === 0 ? (
            <p style={{ fontSize: 13, color: "#999", marginBottom: 18 }}>
              No suppliers yet.
            </p>
          ) : (
            featured.map((l) => (
              <Link
                to={`/suppliers/${l.id}`}
                className="supplier-card"
                key={l.id}
                style={{ textDecoration: "none", color: "inherit" }}
              >
                <div className="supplier-icon"><CategoryIcon name={l.category} size={22} /></div>
                <div>
                  <h4>{l.title}</h4>
                  <p>{l.location || l.category}</p>
                </div>
              </Link>
            ))
          )}

          <button className="explore-button" onClick={() => navigate("/suppliers")}>
            Explore Suppliers
          </button>
        </aside>

      </main>
                {showMediaComposer && (
            <div className="media-modal-overlay">
                <div className="media-modal">

                <div className="media-modal-header">
                    <h2>Create Post</h2>

                    <button
                    onClick={() => {
                        setShowMediaComposer(false);
                        setSelectedFile(null);
                        setMediaCaption("");
                    }}
                    >
                    <X size={16} />
                    </button>
                </div>

                <textarea
                    placeholder="Write a caption..."
                    value={mediaCaption}
                    onChange={(e) => setMediaCaption(e.target.value)}
                />

                {selectedFile && (
                    <div className="media-preview">
                    {selectedFile.type.startsWith("image/") ? (
                        <img
                        src={URL.createObjectURL(selectedFile)}
                        alt="Preview"
                        />
                    ) : (
                        <video controls>
                        <source
                            src={URL.createObjectURL(selectedFile)}
                            type={selectedFile.type}
                        />
                        </video>
                    )}
                    </div>
                )}

                <button
                    className="post-button"
                    onClick={handlePublishMediaPost}
                >
                    Create Post
                </button>

                </div>
            </div>
            )}
    </div>

  );
  
}


export default Home;
