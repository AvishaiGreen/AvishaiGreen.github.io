import { test, before } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import Eleventy from "@11ty/eleventy";
import site from "../src/_data/site.json" with { type: "json" };
import pubs from "../src/_data/publications.json" with { type: "json" };
import journals from "../src/_data/journals.json" with { type: "json" };

function read(p) {
  return readFileSync(new URL(`../_site/${p}`, import.meta.url), "utf8");
}
function exists(p) {
  return existsSync(new URL(`../_site/${p}`, import.meta.url));
}

before(async () => {
  const elev = new Eleventy("src", "_site", { configPath: "eleventy.config.js", quietMode: true });
  await elev.write();
});

test("home page builds", () => {
  assert.ok(exists("index.html"));
  assert.match(read("index.html"), /Welcome!/);
});

test("data files are consistent", () => {
  assert.equal(pubs.papers.length, 10);
  const keys = new Set(journals.journals.map((j) => j.key));
  for (const p of pubs.papers) assert.ok(keys.has(p.journal), `unknown journal ${p.journal}`);
  assert.equal(site.contact.length, 7);
  assert.ok(site.bio.includes("Quantitative"));
});

test("layout has header menu, CV link, footer and assets", () => {
  const html = read("index.html");
  for (const label of ["About", "Projects", "Publications", "CV", "Updates", "Contact"]) {
    assert.match(html, new RegExp(`>${label}</a>`));
  }
  assert.match(html, /href="\/cv\/avishai-green-cv\.pdf"/);
  assert.match(html, /<footer/);
  assert.match(html, /\/assets\/css\/site\.css/);
  assert.match(html, /\/assets\/js\/site\.js/);
  assert.doesNotMatch(html, /goatcounter/);
});
