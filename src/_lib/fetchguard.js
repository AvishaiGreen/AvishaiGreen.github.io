// True when a fetch ended somewhere other than where it started, or on a
// sign-in wall, so its page must not replace a cached preview.
// Across hosts, only www-normalization and a site's own short links are
// followed: lnkd.in (what LinkedIn's "Copy link to post" can give) may land on
// linkedin.com. Other short-link hosts are not followed.
const bare = (h) => h.replace(/^www\./, "");
const SHORT_LINKS = { "lnkd.in": "linkedin.com" };

export function isBlockedRedirect(requested, finalUrl) {
  const a = new URL(requested);
  const b = new URL(finalUrl);
  const from = bare(a.hostname), to = bare(b.hostname);
  if (from !== to && SHORT_LINKS[from] !== to) return true;
  return b.pathname !== a.pathname && /authwall|login|signup|checkpoint/i.test(b.pathname);
}
