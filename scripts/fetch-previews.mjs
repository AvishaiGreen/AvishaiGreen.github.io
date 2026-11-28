import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { parseOg } from "../src/_lib/og.js";
import { isBlockedRedirect } from "../src/_lib/fetchguard.js";
import { bareUrl } from "../src/_lib/bareurl.js";

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36";
const OUT = "src/_data/previews.json";

function collectUrls() {
  const urls = new Set();
  for (const f of readdirSync("src/updates").filter((f) => f.endsWith(".md"))) {
    for (const line of readFileSync(`src/updates/${f}`, "utf8").split(/\r?\n/)) {
      const u = bareUrl(line);
      if (u) urls.add(u);
    }
  }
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
  const og = parseOg(await res.text());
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
