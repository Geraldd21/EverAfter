// Round avatar: shows the uploaded picture, or the user's first initial.
function Avatar({ name, url, size = 40 }) {
  const initial = (name?.trim()?.charAt(0) || "U").toUpperCase();

  return (
    <div
      className="profile-avatar"
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.4),
        overflow: "hidden",
        flexShrink: 0,
      }}
    >
      {url ? (
        <img
          src={url}
          alt={name || "Profile picture"}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      ) : (
        initial
      )}
    </div>
  );
}

export default Avatar;
