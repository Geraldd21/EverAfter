import { Ban, Flag } from "lucide-react";
import "./Home.css";
import "./Profile.css";
import "./Social.css";
import "./Safety.css";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { supabase } from "../supabaseClient";
import Avatar from "../components/Avatar";
import TopBar from "../components/TopBar";
import PostCard from "../components/PostCard";
import { POST_SELECT, fetchLikedPostIds } from "../lib/posts";
import FollowButton from "../components/FollowButton";
import MessageButton from "../components/MessageButton";
import ReportButton from "../components/ReportButton";
import { BLOCK_CONFIRM, blockUser, unblockUser } from "../lib/safety";

const AVATAR_BUCKET = "avatars";
const MAX_AVATAR_SIZE = 2 * 1024 * 1024; // 2MB (matches the bucket limit)
const EXT_BY_TYPE = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

// "https://.../storage/v1/object/public/avatars/<path>" -> "<path>"
function avatarPathFromUrl(url) {
  if (!url) return null;
  const marker = `/${AVATAR_BUCKET}/`;
  const i = url.indexOf(marker);
  return i === -1 ? null : url.slice(i + marker.length);
}

function Profile() {
  const { userId } = useParams(); // undefined on /profile (= my own profile)

  const [me, setMe] = useState(null);
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [counts, setCounts] = useState({ followers: 0, following: 0 });
  const [isFollowing, setIsFollowing] = useState(false);
  const [likedIds, setLikedIds] = useState(new Set());
  const [isBlocked, setIsBlocked] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const isOwn = !!me && !!profile && me.id === profile.id;

  // Load the profile + that user's posts
  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setNotFound(false);
      setEditing(false);

      const { data: { user } } = await supabase.auth.getUser();
      if (cancelled) return;
      setMe(user);

      const targetId = userId || user?.id;
      if (!targetId) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      const { data: profileRow, error: profileError } = await supabase
        .from("profiles")
        .select("id, display_name, avatar_url, bio, account_type")
        .eq("id", targetId)
        .maybeSingle();

      if (cancelled) return;

      if (profileError || !profileRow) {
        if (profileError) console.error(profileError.message);
        setNotFound(true);
        setLoading(false);
        return;
      }

      const { data: postRows, error: postsError } = await supabase
        .from("posts")
        .select(POST_SELECT)
        .eq("user_id", targetId)
        .order("created_at", { ascending: false });

      if (cancelled) return;
      if (postsError) console.error(postsError.message);

      // follower / following counts, and whether I already follow this person
      const [followersRes, followingRes] = await Promise.all([
        supabase
          .from("follows")
          .select("*", { count: "exact", head: true })
          .eq("following_id", targetId),
        supabase
          .from("follows")
          .select("*", { count: "exact", head: true })
          .eq("follower_id", targetId),
      ]);

      let amFollowing = false;
      if (user && user.id !== targetId) {
        const { data: followRow } = await supabase
          .from("follows")
          .select("follower_id")
          .eq("follower_id", user.id)
          .eq("following_id", targetId)
          .maybeSingle();
        amFollowing = !!followRow;
      }

      let blocked = false;
      if (user && user.id !== targetId) {
        const { data: blockRow } = await supabase
          .from("blocks")
          .select("blocked_id")
          .eq("blocker_id", user.id)
          .eq("blocked_id", targetId)
          .maybeSingle();
        blocked = !!blockRow;
      }

      if (cancelled) return;

      setIsBlocked(blocked);
      setCounts({
        followers: followersRes.count || 0,
        following: followingRes.count || 0,
      });
      setIsFollowing(amFollowing);
      const liked = await fetchLikedPostIds(
        user?.id,
        (postRows || []).map((post) => post.id)
      );
      if (cancelled) return;

      setLikedIds(liked);
      setProfile(profileRow);
      setPosts(postRows || []);
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [userId, reloadKey]);

  // Local preview of the chosen avatar (revoked when replaced/unmounted)
  useEffect(() => {
    if (!avatarFile) {
      setAvatarPreview("");
      return;
    }
    const url = URL.createObjectURL(avatarFile);
    setAvatarPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [avatarFile]);

  async function handleBlock() {
    if (!window.confirm(BLOCK_CONFIRM)) return;

    const { error } = await blockUser(me.id, profile.id);
    if (error) {
      alert(error.message);
      return;
    }
    setReloadKey((k) => k + 1);
  }

  async function handleUnblock() {
    const { error } = await unblockUser(me.id, profile.id);
    if (error) {
      alert(error.message);
      return;
    }
    setReloadKey((k) => k + 1);
  }

  function startEditing() {
    setName(profile.display_name || "");
    setBio(profile.bio || "");
    setAvatarFile(null);
    setMessage("");
    setEditing(true);
  }

  function cancelEditing() {
    setEditing(false);
    setAvatarFile(null);
    setMessage("");
  }

  function handleAvatarChange(e) {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;

    if (!EXT_BY_TYPE[file.type]) {
      setMessage("Please choose a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > MAX_AVATAR_SIZE) {
      setMessage("Profile picture must not exceed 2MB.");
      return;
    }

    setMessage("");
    setAvatarFile(file);
  }

  async function handleSave(e) {
    e.preventDefault();

    const cleanName = name.trim();
    if (!cleanName) {
      setMessage("Please enter your name.");
      return;
    }

    setSaving(true);
    setMessage("");

    let newAvatarUrl = profile.avatar_url;
    let uploadedPath = null;

    // 1. Upload the new picture (unique file name, so no stale cache)
    if (avatarFile) {
      uploadedPath = `${me.id}/${Date.now()}.${EXT_BY_TYPE[avatarFile.type]}`;

      const { error: uploadError } = await supabase.storage
        .from(AVATAR_BUCKET)
        .upload(uploadedPath, avatarFile);

      if (uploadError) {
        setMessage(uploadError.message);
        setSaving(false);
        return;
      }

      newAvatarUrl = supabase.storage
        .from(AVATAR_BUCKET)
        .getPublicUrl(uploadedPath).data.publicUrl;
    }

    // 2. Save the profile row
    const { data: updated, error: updateError } = await supabase
      .from("profiles")
      .update({
        display_name: cleanName,
        bio: bio.trim() || null,
        avatar_url: newAvatarUrl,
      })
      .eq("id", me.id)
      .select("id, display_name, avatar_url, bio, account_type")
      .single();

    if (updateError) {
      // Don't leave the new upload orphaned
      if (uploadedPath) {
        await supabase.storage.from(AVATAR_BUCKET).remove([uploadedPath]);
      }
      setMessage(updateError.message);
      setSaving(false);
      return;
    }

    // 3. Remove the previous picture (best effort)
    if (uploadedPath) {
      const oldPath = avatarPathFromUrl(profile.avatar_url);
      if (oldPath) {
        await supabase.storage.from(AVATAR_BUCKET).remove([oldPath]);
      }
    }

    setProfile(updated);
    setEditing(false);
    setAvatarFile(null);
    setSaving(false);
  }

  return (
    <div className="home-container">
      <TopBar />

      <main className="profile-main">
        {loading ? (
          <p>Loading profile...</p>
        ) : notFound ? (
          <div className="profile-empty">Profile not found.</div>
        ) : (
          <>
            <section className="profile-card">
              {editing ? (
                <form className="profile-form" onSubmit={handleSave}>
                  <div className="profile-avatar-edit">
                    <Avatar
                      name={name}
                      url={avatarPreview || profile.avatar_url}
                      size={88}
                    />
                    <label className="profile-edit-btn" style={{ margin: 0, cursor: "pointer" }}>
                      Change photo
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        hidden
                        onChange={handleAvatarChange}
                      />
                    </label>
                  </div>

                  <label>
                    Name
                    <input
                      type="text"
                      value={name}
                      maxLength={60}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </label>

                  <label>
                    Bio
                    <textarea
                      value={bio}
                      maxLength={300}
                      placeholder="Tell people about your wedding story or your business..."
                      onChange={(e) => setBio(e.target.value)}
                    />
                    <span className="hint">{bio.length}/300</span>
                  </label>

                  <div>
                    <button
                      type="submit"
                      className="profile-save-btn"
                      disabled={saving}
                    >
                      {saving ? "Saving..." : "Save changes"}
                    </button>
                    <button
                      type="button"
                      className="profile-cancel-btn"
                      onClick={cancelEditing}
                      disabled={saving}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="profile-top">
                  <Avatar
                    name={profile.display_name}
                    url={profile.avatar_url}
                    size={88}
                  />
                  <div className="profile-info">
                    <h2>{profile.display_name || "EverAfter User"}</h2>
                    <p className="profile-type">
                      {profile.account_type === "supplier"
                        ? "Wedding Supplier"
                        : "Couple"}
                    </p>
                    <p className={`profile-bio ${profile.bio ? "" : "empty"}`}>
                      {profile.bio ||
                        (isOwn ? "Add a bio to tell people about yourself." : "No bio yet.")}
                    </p>
                    <p className="profile-stats">
                      <strong>{counts.followers}</strong> followers ·{" "}
                      <strong>{counts.following}</strong> following
                    </p>
                    {!isOwn && me && (
                      isBlocked ? (
                        <div className="profile-actions">
                          <span className="settings-sub" style={{ margin: 0, alignSelf: "center" }}>
                            You blocked this user.
                          </span>
                          <button className="modal-btn secondary" onClick={handleUnblock}>
                            Unblock
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="profile-actions">
                            <FollowButton
                              targetId={profile.id}
                              isFollowing={isFollowing}
                              onChange={(now) => {
                                setIsFollowing(now);
                                setCounts((c) => ({
                                  ...c,
                                  followers: c.followers + (now ? 1 : -1),
                                }));
                              }}
                            />
                            <MessageButton userId={profile.id} />
                          </div>

                          <div className="safety-row">
                            <ReportButton
                              targetType="profile"
                              targetId={profile.id}
                              reportedUserId={profile.id}
                              label={<><Flag size={14} /> Report user</>}
                            />
                            <button className="report-link" onClick={handleBlock}>
                              <Ban size={14} /> Block
                            </button>
                          </div>
                        </>
                      )
                    )}
                    {isOwn && (
                      <button className="profile-edit-btn" onClick={startEditing}>
                        Edit profile
                      </button>
                    )}
                  </div>
                </div>
              )}

              {message && <p className="profile-message">{message}</p>}
            </section>

            <h3 className="profile-section-title">
              {isOwn ? "Your posts" : `Posts by ${profile.display_name || "this user"}`}
            </h3>

            {posts.length === 0 ? (
              <div className="profile-empty">No posts yet.</div>
            ) : (
              posts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  meId={me?.id}
                  initiallyLiked={likedIds.has(post.id)}
                  onDeleted={(id) =>
                    setPosts((list) => list.filter((p) => p.id !== id))
                  }
                />
              ))
            )}
          </>
        )}
      </main>
    </div>
  );
}

export default Profile;
