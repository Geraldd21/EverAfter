

const HOSTS = new Set([
  "facebook.com", "www.facebook.com", "m.facebook.com",
  "web.facebook.com", "fb.com", "www.fb.com",
]);

const LINE_RE = /\n*Facebook:\s*(https:\/\/www\.facebook\.com\/\S+)\s*$/i;

// Returns { url } (url may be null when empty) or { error }
export function normalizeFacebookUrl(input) {
  const raw = (input || "").trim();
  if (!raw) return { url: null };

  let u;
  try {
    u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    return { error: "That doesn't look like a valid link." };
  }

  if (!HOSTS.has(u.hostname.toLowerCase())) {
    return { error: "Please paste your Facebook Page link (facebook.com/...)." };
  }

  const path = u.pathname.replace(/\/+$/, "");
  if (!path) return { error: "Please link to your Page, not the Facebook home page." };

  // Pages without a nice name look like /profile.php?id=123
  if (path === "/profile.php") {
    const id = u.searchParams.get("id");
    if (!id) return { error: "That link is missing the Page ID." };
    return { url: `https://www.facebook.com/profile.php?id=${encodeURIComponent(id)}` };
  }

  // Drops tracking parameters like ?mibextid=...
  return { url: `https://www.facebook.com${path}` };
}

// "Hello\n\nFacebook: https://..." -> { text: "Hello", url: "https://..." }
export function splitFacebookLine(description) {
  const value = description || "";
  const match = value.match(LINE_RE);
  if (!match) return { text: value, url: null };
  return { text: value.slice(0, match.index).trimEnd(), url: match[1] };
}

export function joinFacebookLine(text, url) {
  const base = (text || "").trim();
  if (!url) return base;
  return base ? `${base}\n\nFacebook: ${url}` : `Facebook: ${url}`;
}
