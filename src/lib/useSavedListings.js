import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "../supabaseClient";

// The logged-in user's shortlist. toggleSaved(listingId) updates the screen
// right away and undoes the change if the database refuses. Returns true on success.
export function useSavedListings() {
  const [savedIds, setSavedIds] = useState(new Set());
  const savedRef = useRef(savedIds);
  const userIdRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || cancelled) return;
      userIdRef.current = user.id;

      const { data, error } = await supabase
        .from("saved_listings")
        .select("listing_id")
        .eq("user_id", user.id);

      if (cancelled) return;

      if (error) {
        console.error("Error loading shortlist:", error.message);
        return;
      }

      const ids = new Set(data.map((r) => r.listing_id));
      savedRef.current = ids;
      setSavedIds(ids);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const toggleSaved = useCallback(async (listingId) => {
    const userId = userIdRef.current;
    if (!userId) return false;

    const wasSaved = savedRef.current.has(listingId);

    const apply = (saved) => {
      const next = new Set(savedRef.current);
      if (saved) next.add(listingId);
      else next.delete(listingId);
      savedRef.current = next;
      setSavedIds(next);
    };

    apply(!wasSaved); // optimistic

    const { error } = wasSaved
      ? await supabase
          .from("saved_listings")
          .delete()
          .eq("user_id", userId)
          .eq("listing_id", listingId)
      : await supabase
          .from("saved_listings")
          .insert([{ user_id: userId, listing_id: listingId }]);

    // 23505 = already saved (double click): fine
    if (error && !(error.code === "23505" && !wasSaved)) {
      apply(wasSaved); // undo
      alert(error.message);
      return false;
    }

    return true;
  }, []);

  return { savedIds, toggleSaved };
}
