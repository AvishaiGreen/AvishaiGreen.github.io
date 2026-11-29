import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseOg, decodeEntities } from "../src/_lib/og.js";

const fx = (n) => readFileSync(new URL(`./fixtures/${n}`, import.meta.url), "utf8");

test("decodes hex, decimal and named entities", () => {
  assert.equal(decodeEntities("a&#x20;b&#8217;c&amp;d&quot;e&#39;f"), "a b’c&d\"e'f");
});

test("parses a news article", () => {
  const og = parseOg(fx("dartmouth.html"));
  assert.equal(og.title, "Israeli Dartmouth community members reflect on country’s political climate");
  assert.equal(og.description, "Israel’s Oct. 27 parliamentary election");
  assert.equal(og.image, "https://snworksceo.imgix.net/drt/x.png?w=800&h=600");
  assert.equal(og.published, "");
});

test("parses a LinkedIn post including JSON-LD date and multi-line text", () => {
  const og = parseOg(fx("linkedin.html"));
  assert.equal(og.description, "The new Israeli Knesset is sworn in today.\nShortly before the election");
  assert.equal(og.image, "https://media.licdn.com/dms/image/abc?e=2147483647&v=beta");
  assert.equal(og.published, "2026-11-10T16:16:25.974Z");
});

test("returns empty strings when nothing is present", () => {
  assert.deepEqual(parseOg("<html></html>"), { title: "", description: "", image: "", published: "" });
});

test("a relative og:image is resolved against the page address", () => {
  const html = '<meta property="og:title" content="T"><meta property="og:image" content="/img/logo/a.jpg">';
  assert.equal(parseOg(html, "https://llmsforsocialscience.net/").image, "https://llmsforsocialscience.net/img/logo/a.jpg");
  assert.equal(parseOg('<meta property="og:image" content="https://cdn.x/a.jpg">', "https://b.com/p").image, "https://cdn.x/a.jpg");
  assert.equal(parseOg("<html></html>", "https://b.com/").image, "");
});
