import { useCallback, useEffect, useState } from "react";
import { supabase } from "../supabaseClient";

// Notifications are built from tables the app already uses (likes, comments,
// follows, inquiries), so no new database table is needed. Which ones you
// have already seen is remembered in this browser (localStorage).

const POLL_MS = 60 * 1000;
const LIMIT = 15;
const PROFILE = "id, display_name, avatar_url";

const seenKey = (userId) => `everafter:notifications-seen:${userId}`;

function readSeen(userId) {
  try {
    const v = localStorage.getItem(seenKey(userId));
    return v === null ? null : Number(v) || 0;
  } catch {
    return null;
  }
}

function writeSeen(userId, time) {
  try {
    localStorage.setItem(seenKey(userId), String(time));
  } catch {
    /* private mode: ignore */
  }
}

// build(ordered) returns a query. If ordering fails (for example the table
// has no created_at column) we retry without it instead of breaking the bell.
async function load(label, build) {
  let { data, error } = await build(true);
  if (error) ({ data, error } = await build(false));
  if (error) {
    console.warn(`Notifications (${label}):`, error.message);
    return [];
  }
  return data || [];
}

function actorOf(profile) {
  return {
    id: profile?.id ?? null,
    name: profile?.display_name || "Someone",
    avatarUrl: profile?.avatar_url ?? null,
  };
}

function ordered(query, isOrdered) {
  return isOrdered
    ? query.order("created_at", { ascending: false }).limit(LIMIT)
    : query.limit(50);
}

async function fetchAll(meId) {
  const [comments, likes, follows, received, sent] = await Promise.all([
    load("comments", (o) =>
      ordered(
        supabase
          .from("comments")
          .select(`*, profiles (${PROFILE}), posts!inner (user_id)`)
          .eq("posts.user_id", meId)
          .neq("user_id", meId),
        o
      )
    ),
    load("likes", (o) =>
      ordered(
        supabase
          .from("likes")
          .select(`*, profiles (${PROFILE}), posts!inner (user_id)`)
          .eq("posts.user_id", meId)
          .neq("user_id", meId),
        o
      )
    ),
    load("follows", (o) =>
      ordered(
        supabase
          .from("follows")
          .select(`*, profiles!follower_id (${PROFILE})`)
          .eq("following_id", meId),
        o
      )
    ),
    load("received quotes", (o) =>
      ordered(
        supabase
          .from("inquiries")
          .select(`*, requester:profiles!inquiries_requester_id_fkey (${PROFILE})`)
          .eq("supplier_id", meId),
        o
      )
    ),
    load("quote replies", (o) =>
      ordered(
        supabase
          .from("inquiries")
          .select(`*, supplier:profiles!inquiries_supplier_id_fkey (${PROFILE})`)
          .eq("requester_id", meId)
          .neq("status", "new"),
        o
      )
    ),
  ]);

  const items = [
    ...comments.map((r) => ({
      id: `comment-${r.id ?? `${r.post_id}-${r.user_id}-${r.created_at}`}`,
      type: "comment",
      actor: actorOf(r.profiles),
      detail: r.body,
      at: r.created_at,
      to: "/home",
    })),
    ...likes.map((r) => ({
      id: `like-${r.post_id}-${r.user_id}`,
      type: "like",
      actor: actorOf(r.profiles),
      at: r.created_at,
      to: "/home",
    })),
    ...follows.map((r) => ({
      id: `follow-${r.follower_id}`,
      type: "follow",
      actor: actorOf(r.profiles),
      at: r.created_at,
      to: r.follower_id ? `/profile/${r.follower_id}` : "/contacts",
    })),
    ...received.map((r) => ({
      id: `quote-${r.id}`,
      type: "quote",
      actor: actorOf(r.requester),
      detail: r.listing_title,
      at: r.created_at,
      to: "/inquiries",
    })),
    ...sent.map((r) => ({
      id: `reply-${r.id}-${r.status}`,
      type: "reply",
      status: r.status,
      actor: actorOf(r.supplier),
      detail: r.listing_title,
      at: r.updated_at || r.created_at,
      to: "/inquiries",
    })),
  ]
    .map((n) => ({ ...n, time: Date.parse(n.at) }))
    .filter((n) => !Number.isNaN(n.time)) // can't place it in time: skip
    .sort((a, b) => b.time - a.time)
    .slice(0, 30);

  return items;
}

export function useNotifications() {
  const [meId, setMeId] = useState(null);
  const [items, setItems] = useState([]);
  const [seen, setSeen] = useState(0);
  const [loading, setLoading] = useState(true);

  // Who am I? (and what have I already seen)
  useEffect(() => {
    let cancelled = false;

    supabase.auth.getUser().then(({ data: { user } }) => {
      if (cancelled || !user) {
        setLoading(false);
        return;
      }
      let stored = readSeen(user.id);
      if (stored === null) {
        // First time in this browser: don't flood the bell with old activity
        stored = Date.now();
        writeSeen(user.id, stored);
      }
      setSeen(stored);
      setMeId(user.id);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const refresh = useCallback(async () => {
    if (!meId) return;
    const next = await fetchAll(meId);
    setItems(next);
    setLoading(false);
  }, [meId]);

  // Load now, then every minute and whenever the tab gets focus again
  useEffect(() => {
    if (!meId) return;
    let cancelled = false;

    const run = () => {
      fetchAll(meId).then((next) => {
        if (cancelled) return;
        setItems(next);
        setLoading(false);
      });
    };

    run();
    const timer = setInterval(run, POLL_MS);
    window.addEventListener("focus", run);

    return () => {
      cancelled = true;
      clearInterval(timer);
      window.removeEventListener("focus", run);
    };
  }, [meId]);

  const markAllRead = useCallback(() => {
    if (!meId) return;
    const newest = items.length ? items[0].time : 0;
    const time = Math.max(Date.now(), newest);
    writeSeen(meId, time);
    setSeen(time);
  }, [meId, items]);

  const unreadCount = items.filter((n) => n.time > seen).length;

  return { items, seen, unreadCount, loading, refresh, markAllRead };
}

export function timeAgo(time) {
  const seconds = Math.max(0, Math.floor((Date.now() - time) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(time).toLocaleDateString([], { month: "short", day: "numeric" });
}
