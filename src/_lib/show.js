// The Watching card's poster. Before each build the show typed under Watching
// is looked up on TVmaze (free, no key); a poster uploaded in the editor wins.

const norm = (s) => String(s || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

// Keeps TVmaze's best match only when its name and the typed text contain one
// another ("Slow Horses" matches "Slow Horses (season 4)"), so a loose search
// result never shows the wrong poster.
export function pickShow(query, api) {
  const q = String(query || "").trim();
  if (!api || !api.name) return { query: q };
  const a = norm(api.name), b = norm(q);
  if (!a || !b || !(a.includes(b) || b.includes(a))) return { query: q };
  return { query: q, title: api.name, image: api.image?.medium || "", url: api.url || "" };
}

export function posterFor(home, show) {
  const watching = String(home?.watching || "").trim();
  if (!watching) return null;
  if (home.watching_poster) return { image: home.watching_poster, url: "" };
  if (show && show.query === watching && show.image) return { image: show.image, url: show.url || "" };
  return null;
}
