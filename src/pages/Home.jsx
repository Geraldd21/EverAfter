import "./Home.css";
import { Link } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";
import { useEffect, useState } from "react";



function Home() {
    const navigate = useNavigate();

        async function handleLogout() {
        const { error } = await supabase.auth.signOut();

        if (error) {
            alert(error.message);
            return;
        }

        navigate("/login");
        }
            const [caption, setCaption] = useState("");
            const [posting, setPosting] = useState(false);

            const [posts, setPosts] = useState([]);
            const [loadingPosts, setLoadingPosts] = useState(true);

            const [selectedFile, setSelectedFile] = useState(null);

            const [showMediaComposer, setShowMediaComposer] = useState(false);
            const [mediaCaption, setMediaCaption] = useState("");

            useEffect(() => {
            fetchPosts();
            }, []);

            async function fetchPosts() {
            const { data, error } = await supabase
                .from("posts")
                .select(`
                *,
                profiles (
                    display_name,
                    avatar_url,
                    account_type
                )
                `)
                .order("created_at", { ascending: false });

            if (error) {
                console.error("Error loading posts:", error.message);
            } else {
                setPosts(data);
            }

            setLoadingPosts(false);
            }


                
                async function handleCreatePost() {
                if (!caption.trim() && !selectedFile) {
                    alert("Please write a caption or select a photo.");
                    return;
                }

                setPosting(true);

                const { data: { user } } = await supabase.auth.getUser();

                if (!user) {
                    alert("Please log in first.");
                    setPosting(false);
                    return;
                }

                let mediaUrl = null;
                let mediaType = null;

                // Upload selected photo
                if (selectedFile) {
                    const fileName = selectedFile.name.replace(
                    /[^a-zA-Z0-9.-]/g,
                    "_"
                    );

                    const filePath = `${user.id}/${Date.now()}-${fileName}`;

                    const { error: uploadError } = await supabase.storage
                    .from("post-media")
                    .upload(filePath, selectedFile);

                    if (uploadError) {
                    alert(uploadError.message);
                    setPosting(false);
                    return;
                    }

                    mediaUrl = filePath;
                    mediaType = "image";
                }

                // Save post information in database
                const { error } = await supabase
                    .from("posts")
                    .insert([
                    {
                        user_id: user.id,
                        caption: caption.trim(),
                        media_url: mediaUrl,
                        media_type: mediaType,
                    },
                    ]);

                if (error) {
                    alert(error.message);
                } else {
                    setCaption("");
                    setSelectedFile(null);
                    await fetchPosts();
                    alert("Post published successfully! ❤️");
                }

                setPosting(false);
                }

                async function handlePublishMediaPost() {
                    if (!selectedFile) {
                        alert("Please select a photo or video.");
                        return;
                    }

                    if (selectedFile.size > 50 * 1024 * 1024) {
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

                    const fileName = selectedFile.name.replace(
                        /[^a-zA-Z0-9.-]/g,
                        "_"
                    );

                    const filePath = `${user.id}/${Date.now()}-${fileName}`;

                    const { error: uploadError } = await supabase.storage
                        .from("post-media")
                        .upload(filePath, selectedFile);

                    if (uploadError) {
                        alert(uploadError.message);
                        setPosting(false);
                        return;
                    }

                    const mediaType = selectedFile.type.startsWith("video/")
                        ? "video"
                        : "image";

                    const { error } = await supabase
                        .from("posts")
                        .insert([{
                        user_id: user.id,
                        caption: mediaCaption.trim(),
                        media_url: filePath,
                        media_type: mediaType,
                        }]);

                    if (error) {
                        alert(error.message);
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
        <h2 className="logo">EverAfter<span>.</span></h2>

        <input
          type="text"
          placeholder="Search weddings, people, suppliers..."
          className="search-bar"
        />

        <div className="nav-profile">
          <span>🔔</span>
          <span>💬</span>
          <span><button onClick={handleLogout}>Logout</button>
      </span>
          <div className="profile-avatar">G</div>
        </div>
      </header>

      {/* Main Content */}
      <main className="main-layout">

        {/* Left Sidebar */}
        <aside className="sidebar">
          <h3>Menu</h3>

          <div className="menu-item active">🏠 News Feed</div>
          <div className="menu-item">🎬 Videos</div>
          <div className="menu-item">💐 Contacts</div>
          <div className="menu-item">💬 Messages</div>
          <div className="menu-item">👤 My Profile</div>

          <hr />

          <h3>Explore</h3>
          <div className="menu-item">📸 Wedding Inspiration</div>
          <div className="menu-item">💍 Wedding Ideas</div>
        </aside>

        {/* News Feed */}
        <section className="feed">

          <div className="welcome">
            <h2>Welcome to EverAfter ❤️</h2>
            <p>Every love story deserves to be shared.</p>
          </div>

          {/* Create Post */}
          <div className="create-post">
            <div className="create-post-top">
              <div className="profile-avatar">G</div>
              <input
                    type="text"
                    placeholder="Share your wedding moments..."
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    />
            </div>

            <hr />

            <div className="post-actions">
              <label className="media-button">
                        📷 Photo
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
                        🎥 Video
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
                    <p>No posts yet. Be the first to share a wedding moment! ❤️</p>
                </div>
                ) : (
                posts.map((post) => (
                    <div className="post-card" key={post.id}>
                    <div className="post-header">
                        <div className="profile-avatar">
                        {post.profiles?.display_name?.charAt(0) || "U"}
                        </div>

                        <div>
                        <h4>{post.profiles?.display_name || "EverAfter User"}</h4>
                        <p>
                            {post.profiles?.account_type === "supplier"
                            ? "Wedding Supplier"
                            : "Couple"}
                        </p>
                        </div>
                    </div>

                    <p className="post-caption">{post.caption}</p>
                    
                    {post.media_url && (
                    <PostMedia
                        filePath={post.media_url}
                        mediaType={post.media_type}
                    />
                    )}

                    </div>
                    
                ))
                )}

        </section>

        {/* Right Sidebar */}
        <aside className="right-sidebar">
          <h3>Featured Suppliers</h3>

          <div className="supplier-card">
            <div className="supplier-icon">📸</div>
            <div>
              <h4>Wedding Photography</h4>
              <p>Capture your special moments.</p>
            </div>
          </div>

          <div className="supplier-card">
            <div className="supplier-icon">💐</div>
            <div>
              <h4>Wedding Styling</h4>
              <p>Make your dream wedding happen.</p>
            </div>
          </div>

          <div className="supplier-card">
            <div className="supplier-icon">🎂</div>
            <div>
              <h4>Wedding Catering</h4>
              <p>Find services for your celebration.</p>
            </div>
          </div>

          <button className="explore-button">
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
                    ✕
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


        function PostMedia({ filePath, mediaType }) {
            const [mediaUrl, setMediaUrl] = useState("");

            useEffect(() => {
                async function loadMedia() {
                const { data, error } = await supabase.storage
                    .from("post-media")
                    .createSignedUrl(filePath, 3600);

                if (error) {
                    console.error("Media loading error:", error.message);
                    return;
                }

                setMediaUrl(data.signedUrl);
                }

                loadMedia();
            }, [filePath]);

            if (!mediaUrl) return <p>Loading media...</p>;

            return (
                <div className="post-image">
                {mediaType === "video" ? (
                    <video controls width="100%">
                    <source src={mediaUrl} type="video/mp4" />
                    Your browser does not support video playback.
                    </video>
                ) : (
                    <img src={mediaUrl} alt="Wedding post" />
                )}
                </div>
            );
            }



export default Home;
