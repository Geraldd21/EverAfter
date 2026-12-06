import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";

// Number of unread messages sent TO the logged-in user. Updates live.
export function useUnreadMessages() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let channel = null;
    let meId = null;

    async function refresh() {
      if (!meId) return;

      const { count: unread, error } = await supabase
        .from("messages")
        .select("id", { count: "exact", head: true })
        .is("read_at", null)
        .neq("sender_id", meId);

      if (!cancelled && !error) setCount(unread || 0);
    }

    async function init() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || cancelled) return;
      meId = user.id;

      await refresh();
      if (cancelled) return;

      channel = supabase
        .channel(`unread-${user.id}-${Math.random().toString(36).slice(2)}`)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "messages" },
          () => refresh()
        )
        .subscribe();
    }

    init();

    return () => {
      cancelled = true;
      if (channel) supabase.removeChannel(channel);
    };
  }, []);

  return count;
}
