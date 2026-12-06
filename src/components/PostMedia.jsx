import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";

// Loads a signed URL for a file in the private "post-media" bucket
function PostMedia({ filePath, mediaType }) {
  const [mediaUrl, setMediaUrl] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadMedia() {
      const { data, error } = await supabase.storage
        .from("post-media")
        .createSignedUrl(filePath, 3600);

      if (error) {
        console.error("Media loading error:", error.message);
        return;
      }

      if (!cancelled) setMediaUrl(data.signedUrl);
    }

    loadMedia();
    return () => {
      cancelled = true;
    };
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

export default PostMedia;
