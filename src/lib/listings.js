import { supabase } from "../supabaseClient";

export const LISTING_BUCKET = "listing-photos";
export const MAX_LISTING_PHOTO_SIZE = 5 * 1024 * 1024; // 5MB

export const PHOTO_EXT_BY_TYPE = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

// Must match the check constraint in 03_listings.sql
export const LISTING_CATEGORIES = [
  { name: "Photography", emoji: "📸" },
  { name: "Videography", emoji: "🎥" },
  { name: "Venue", emoji: "🏛️" },
  { name: "Catering", emoji: "🍽️" },
  { name: "Florist & Styling", emoji: "💐" },
  { name: "Wedding Planner", emoji: "📋" },
  { name: "Hair & Makeup", emoji: "💄" },
  { name: "Music & Entertainment", emoji: "🎶" },
  { name: "Attire", emoji: "👗" },
  { name: "Cake & Desserts", emoji: "🎂" },
  { name: "Other", emoji: "✨" },
];

export function categoryEmoji(name) {
  return LISTING_CATEGORIES.find((c) => c.name === name)?.emoji || "✨";
}

export function listingPhotoUrl(path) {
  if (!path) return null;
  return supabase.storage.from(LISTING_BUCKET).getPublicUrl(path).data.publicUrl;
}

// Replace `user_id` with your actual foreign key column or constraint name on `listings`
export async function fetchListings() {
  const { data, error } = await supabase
    .from("listings")
    .select(`
      *,
      profiles!user_id(*)
    `);

  if (error) {
    throw error;
  }

  return data ?? [];
}