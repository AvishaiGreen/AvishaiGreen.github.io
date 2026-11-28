import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36";
const files = [];
(function walk(d) {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (p.endsWith(".html")) files.push(p);
  }
})("_site");

const refs = new Map();
for (const f of files) {
  const html = readFileSync(f, "utf8").replace(/<link[^>]+rel="preconnect"[^>]*>/g, "");
  for (const m of html.matchAll(/\s(?:href|src)="([^"#]+)/g)) {
    const u = m[1].replace(/&amp;/g, "&");
    if (u.startsWith("mailto:") || u.startsWith("data:")) continue;
    if (!refs.has(u)) refs.set(u, f);
  }
}

let broken = 0;
for (const [u, from] of refs) {
  if (u.startsWith("/")) {
    const path = join("_site", decodeURI(u.split("?")[0]));
    if (!existsSync(path) && !existsSync(join(path, "index.html"))) {
      console.log(`BROKEN        ${u}  (in ${from})`);
      broken++;
    }
    continue;
  }
  if (!/^https?:/.test(u)) continue;
  try {
    const r = await fetch(u, { headers: { "User-Agent": UA }, redirect: "follow", signal: AbortSignal.timeout(20000) });
    if ([401, 403, 429, 999].includes(r.status)) console.log(`CHECK BY HAND ${r.status} ${u}`);
    else if (r.status >= 400) {
      console.log(`BROKEN        ${r.status} ${u}  (in ${from})`);
      broken++;
    }
  } catch (e) {
    console.log(`CHECK BY HAND ${e.name} ${u}`);
  }
}
console.log(`${refs.size} links checked, ${broken} broken`);
process.exit(broken ? 1 : 0);
