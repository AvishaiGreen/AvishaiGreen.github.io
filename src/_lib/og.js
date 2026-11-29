const NAMED = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " " };

export function decodeEntities(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === "#") {
      const code = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return String.fromCodePoint(code);
    }
    return NAMED[e.toLowerCase()] ?? m;
  });
}

function meta(html, prop) {
  const re1 = new RegExp(`<meta[^>]+(?:property|name)="${prop}"[^>]*content="([^"]*)"`, "i");
  const re2 = new RegExp(`<meta[^>]+content="([^"]*)"[^>]*(?:property|name)="${prop}"`, "i");
  const m = html.match(re1) || html.match(re2);
  return m ? decodeEntities(m[1]) : "";
}

// baseUrl (the page's address) turns a relative og:image into a full one.
export function parseOg(html, baseUrl) {
  const img = meta(html, "og:image");
  const ld = html.match(/"datePublished"\s*:\s*"([^"]+)"/);
  return {
    title: meta(html, "og:title"),
    description: meta(html, "og:description"),
    image: img && baseUrl ? new URL(img, baseUrl).href : img,
    published: meta(html, "article:published_time") || (ld ? ld[1] : ""),
  };
}
