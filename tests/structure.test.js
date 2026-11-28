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
