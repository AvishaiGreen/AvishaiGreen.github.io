import { test, before } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { buildOnce, read, exists } from "./helpers/build.js";
import pubs from "../src/_data/publications.json" with { type: "json" };
import journals from "../src/_data/journals.json" with { type: "json" };

before(buildOnce);

test("every top-level page is built", () => {
  for (const p of ["index.html", "about/index.html", "projects/index.html", "publications/index.html", "updates/index.html", "contact/index.html"]) {
    assert.ok(exists(p), `missing ${p}`);
  }
});

test("every paper's journal resolves in journals.json", () => {
  const keys = new Set(journals.journals.map((j) => j.key));
  for (const p of pubs.papers) assert.ok(keys.has(p.journal), `unknown journal ${p.journal}`);
});

test("every path in .pages.yml exists", () => {
  const cfg = readFileSync(new URL("../.pages.yml", import.meta.url), "utf8");
  const paths = new Set(cfg.match(/\bsrc\/[\w./-]+/g) || []);
  assert.ok(paths.size > 0);
  for (const p of paths) {
    const clean = p.replace(/[.,]+$/, "");
    assert.ok(existsSync(new URL(`../${clean}`, import.meta.url)), `missing ${clean}`);
  }
});

test("home update list is the first three archive entries, in order", () => {
  const arch = [...read("updates/index.html").matchAll(/<h2><a href="([^"]+)">/g)].map((m) => m[1]);
  const home = [...read("index.html").matchAll(/<a class="item" href="([^"]+)">/g)].map((m) => m[1]);
  assert.ok(arch.length > 0, "archive lists no updates");
  assert.deepEqual(home, arch.slice(0, 3));
});

test("every update linked from the archive has a page", () => {
  const arch = [...read("updates/index.html").matchAll(/<h2><a href="([^"]+)">/g)].map((m) => m[1]);
  for (const href of arch) {
    assert.match(href, /^\/updates\/[^/]+\/$/);
    assert.ok(exists(`${href.slice(1)}index.html`), `missing page for ${href}`);
  }
});

test("sitemap lists every page and update once, with full addresses; robots.txt points to it", () => {
  const xml = read("sitemap.xml");
  assert.match(xml, /^<\?xml version="1\.0" encoding="utf-8"\?>\s*<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.equal(new Set(locs).size, locs.length, "duplicates");
  for (const l of locs) assert.match(l, /^https:\/\/avishaigreen\.github\.io\/[^\s]*$/);
  const arch = [...read("updates/index.html").matchAll(/<h2><a href="([^"]+)">/g)].map((m) => m[1]);
  for (const p of ["/", "/about/", "/projects/", "/publications/", "/teaching/", "/updates/", "/contact/", ...arch]) {
    assert.ok(locs.includes(`https://avishaigreen.github.io${p}`), `missing ${p}`);
  }
  assert.ok(!locs.some((l) => /sitemap|robots/.test(l)));
  assert.match(read("robots.txt"), /^Sitemap: https:\/\/avishaigreen\.github\.io\/sitemap\.xml$/m);
});

test("Google verification tag appears only when a code is set in the editor", () => {
  const cfg = readFileSync(new URL("../.pages.yml", import.meta.url), "utf8");
  assert.ok(cfg.includes("name: google_verification"));
  const site = JSON.parse(readFileSync(new URL("../src/_data/site.json", import.meta.url), "utf8"));
  const tag = read("index.html").match(/<meta name="google-site-verification" content="([^"]*)">/);
  if (site.google_verification) assert.ok(tag && tag[1].length > 10, "tag with code");
  else assert.equal(tag, null);
});
