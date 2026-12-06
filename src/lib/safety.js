import { supabase } from "../supabaseClient";

// Must match the check constraint in 07_safety.sql
export const REPORT_REASONS = [
  { value: "spam", label: "Spam" },
  { value: "scam", label: "Scam or fraud" },
  { value: "harassment", label: "Harassment or bullying" },
  { value: "inappropriate", label: "Inappropriate or offensive content" },
  { value: "fake", label: "Fake account or listing" },
  { value: "other", label: "Something else" },
];

export function blockUser(blockerId, blockedId) {
  return supabase
    .from("blocks")
    .insert([{ blocker_id: blockerId, blocked_id: blockedId }]);
}

export function unblockUser(blockerId, blockedId) {
  return supabase
    .from("blocks")
    .delete()
    .eq("blocker_id", blockerId)
    .eq("blocked_id", blockedId);
}

export const BLOCK_CONFIRM =
  "Block this user?\n\nYou won't see each other's posts or comments, and you can't message or follow each other. " +
  "You can unblock them anytime in Settings.";
