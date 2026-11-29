import { decodeEntities } from "./og.js";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function card(url, p) {
  const img = p.image ? `<img src="${esc(p.image)}" alt="" loading="lazy">` : "";
  return `<a class="embed" href="${esc(url)}" target="_blank" rel="noopener">${img}` +
    `<span class="em-body"><span class="em-src">${esc(p.host)}</span>` +
    `<span class="em-ttl">${esc(p.title)}</span>` +
    (p.description ? `<span class="em-desc">${esc(p.description)}</span>` : "") +
    `</span></a>`;
}

// A paragraph holding only a link whose text is its own address.
const LINK_LINE = /<p>\s*<a href="([^"]+)">([^<]+)<\/a>\s*<\/p>/g;

// The picture of the first link that becomes a preview card, or "".
export function firstCardImage(html, previews) {
  for (const [, href, text] of String(html || "").matchAll(LINK_LINE)) {
    if (href !== text) continue;
    const p = previews[decodeEntities(href)];
    if (p) return p.image || "";
  }
  return "";
}

export function linkCards(html, previews) {
  return html.replace(LINK_LINE, (m, href, text) => {
    if (href !== text) return m;
    const url = decodeEntities(href);
    if (!/^https?:\/\//.test(url)) return m;
    if (previews[url]) return card(url, previews[url]);
    const host = new URL(url).hostname.replace(/^www\./, "");
    return `<p><a class="linkbtn" href="${esc(url)}" target="_blank" rel="noopener">↗ ${esc(host)}</a></p>`;
  });
}
