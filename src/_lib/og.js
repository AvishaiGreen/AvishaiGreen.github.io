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

export function parseOg(html) {
  const ld = html.match(/"datePublished"\s*:\s*"([^"]+)"/);
  return {
    title: meta(html, "og:title"),
    description: meta(html, "og:description"),
    image: meta(html, "og:image"),
    published: meta(html, "article:published_time") || (ld ? ld[1] : ""),
  };
}
