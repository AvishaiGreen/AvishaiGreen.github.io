// True when a fetch ended somewhere other than where it started, or on a
// sign-in wall, so its page must not replace a cached preview.
// Only www-normalization is followed across hosts: short-link hosts (e.g. lnkd.in) are intentionally not followed.
const bare = (h) => h.replace(/^www\./, "");

export function isBlockedRedirect(requested, finalUrl) {
  const a = new URL(requested);
  const b = new URL(finalUrl);
  if (bare(a.hostname) !== bare(b.hostname)) return true;
  return b.pathname !== a.pathname && /authwall|login|signup|checkpoint/i.test(b.pathname);
}
