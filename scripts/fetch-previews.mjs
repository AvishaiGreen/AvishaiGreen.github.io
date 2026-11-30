import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { parseOg } from "../src/_lib/og.js";
import { isBlockedRedirect } from "../src/_lib/fetchguard.js";
import { bareUrl } from "../src/_lib/bareurl.js";
import { pickShow } from "../src/_lib/show.js";

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36";
const OUT = "src/_data/previews.json";
const SHOW = "src/_data/show.json";

function collectUrls() {
  const urls = new Set();
  for (const f of readdirSync("src/updates").filter((f) => f.endsWith(".md"))) {
    for (const line of readFileSync(`src/updates/${f}`, "utf8").split(/\r?\n/)) {
      const u = bareUrl(line);
      if (u) urls.add(u);
    }
  }
  // The LinkedIn post pasted under Homepage, shown as the On LinkedIn card.
  const home = JSON.parse(readFileSync("src/_data/home.json", "utf8"));
  if (home.latest_linkedin) urls.add(home.latest_linkedin);
  return [...urls];
}

async function fetchOne(url) {
  const res = await fetch(url, {
    headers: { "User-Agent": UA, "Accept-Language": "en" },
    redirect: "follow",
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  if (isBlockedRedirect(url, res.url)) throw new Error(`redirected to ${new URL(res.url).hostname}${new URL(res.url).pathname}`);
  const og = parseOg(await res.text(), res.url);
  if (!og.title && !og.description) throw new Error("no preview data");
  return { ...og, host: new URL(url).hostname.replace(/^www\./, "") };
}

const cache = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : {};
for (const url of collectUrls()) {
  try {
    cache[url] = await fetchOne(url);
    console.log(`ok    ${url}`);
  } catch (e) {
    console.log(`kept  ${url} (${e.message})${cache[url] ? "" : ", no cached copy: plain link will show"}`);
  }
}
writeFileSync(OUT, JSON.stringify(cache, null, 2) + "\n");

// The Watching card's poster, looked up on TVmaze by the show's name.
const query = String(JSON.parse(readFileSync("src/_data/home.json", "utf8")).watching || "").trim();
const old = existsSync(SHOW) ? JSON.parse(readFileSync(SHOW, "utf8")) : {};
if (query && old.query === query && old.image) {
  console.log(`show  ${query}: poster already found`);
} else if (query) {
  try {
    const res = await fetch(`https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(query)}`, { signal: AbortSignal.timeout(20000) });
    const show = pickShow(query, res.status === 404 ? null : res.ok ? await res.json() : null);
    if (!res.ok && res.status !== 404) throw new Error(`HTTP ${res.status}`);
    writeFileSync(SHOW, JSON.stringify(show, null, 2) + "\n");
    console.log(`show  ${query}: ${show.image ? `poster from ${show.url}` : "no matching show, text only"}`);
  } catch (e) {
    console.log(`show  ${query}: lookup failed (${e.message}), text only`);
  }
}
