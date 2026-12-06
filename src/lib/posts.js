import { supabase } from "../supabaseClient";

// One query returns each post with its author and its like/comment counts
export const POST_SELECT = `
  *,
  profiles!user_id (display_name, avatar_url, account_type),
  likes (count),
  comments (count)
`;

// "likes (count)" comes back as [{ count: 3 }]
export function countOf(relation) {
  return relation?.[0]?.count ?? 0;
}

// Which of these posts has this user already liked?
export async function fetchLikedPostIds(userId, postIds) {
  if (!userId || postIds.length === 0) return new Set();

  const { data, error } = await supabase
    .from("likes")
    .select("post_id")
    .eq("user_id", userId)
    .in("post_id", postIds);

  if (error) {
    console.error("Error loading likes:", error.message);
    return new Set();
  }

  return new Set(data.map((row) => row.post_id));
}