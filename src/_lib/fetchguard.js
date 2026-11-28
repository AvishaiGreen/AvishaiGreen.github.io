// True when a fetch ended somewhere other than where it started, or on a
// sign-in wall, so its page must not replace a cached preview.
export function isBlockedRedirect(requested, finalUrl) {
  const a = new URL(requested);
  const b = new URL(finalUrl);
  return a.hostname !== b.hostname || /authwall|login|signup|checkpoint/i.test(b.pathname);
}
