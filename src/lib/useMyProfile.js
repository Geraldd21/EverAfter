import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";

// Returns the logged-in auth user and their profile row.
export function useMyProfile() {
  const [state, setState] = useState({ me: null, profile: null, loading: true });

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        if (!cancelled) setState({ me: null, profile: null, loading: false });
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("id, display_name, avatar_url, account_type")
        .eq("id", user.id)
        .maybeSingle();

      if (!cancelled) setState({ me: user, profile, loading: false });
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
