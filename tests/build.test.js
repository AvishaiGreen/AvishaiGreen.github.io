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

test("home: band, streak, reading, watching, X and LinkedIn cards", () => {
  const html = read("index.html");
  assert.match(html, /<h1>Welcome!<\/h1>/);
  assert.match(html, /Quantitative Social Sciences/);
  assert.match(html, /data-streak-start="2023-10-08"/);
  assert.match(html, /src="\/assets\/js\/streak\.js"/);
  assert.match(html, /review\/custom_widget\/151519050\.currently-reading/);
  assert.match(html, /Slow Horses/);
  assert.match(html, /<blockquote class="twitter-tweet"[^>]*><a href="https:\/\/twitter\.com\/AvishaiGreen\/status\/2125973627141001631">View on X<\/a>/);
  assert.match(html, /@avishaigreen on X →/);
  assert.match(html, /Avishai Green on LinkedIn →/);
  assert.match(html, /href="https:\/\/www\.linkedin\.com\/feed\/update\/urn:li:activity:7525954532305010688\/"/);
});

test("about: original text with review marks, photo", () => {
  const html = read("about/index.html");
  assert.match(html, /<h1>About<\/h1>/);
  assert.match(html, /Next year, I will begin a postdoctoral research fellowship at Dartmouth/);
  assert.match(html, /<mark class="review"/);
  assert.match(html, /\/assets\/img\/avishai\.png/);
  assert.doesNotMatch(html, /Welcome!/);
});

test("projects: three sections, spelling fixed, links kept", () => {
  const html = read("projects/index.html");
  for (const h of ["Populism &amp; Truthfulness", "“Values” in Social Media", "Hypocrisy Accusations"]) assert.ok(html.includes(h), h);
  for (const bad of ["empiricaly", "Maching", "multinigual", "paltfrom", "ubiqitous", "colloboration", "Trilllò", "ther term"]) assert.ok(!html.includes(bad), bad);
  assert.match(html, /papers\.ssrn\.com\/sol3\/papers\.cfm\?abstract_id=3382161/);
  assert.match(html, /arxiv\.org\/abs\/2409\.16807/);
});

test("contact: seven cards with colored icons", () => {
  const html = read("contact/index.html");
  assert.equal((html.match(/<svg class="ico"/g) || []).length, 7);
  assert.match(html, /style="color:#A6CE39"/);
  assert.match(html, /0000-0003-1493-5088/);
  assert.match(html, /href="mailto:/);
});

test("publications: 10 entries by year, shared journal covers, bold name", () => {
  const html = read("publications/index.html");
  assert.equal((html.match(/class="pub"/g) || []).length, 10);
  const years = [...html.matchAll(/<h2>(\d{4})<\/h2>/g)].map((m) => m[1]);
  assert.deepEqual(years, ["2026", "2025", "2024", "2023", "2022", "2019"]);
  assert.equal((html.match(/src="\/assets\/img\/covers\/jcmc\.jpeg"/g) || []).length, 2);
  assert.equal((html.match(/src="\/assets\/img\/covers\/ics\.jpg"/g) || []).length, 2);
  assert.match(html, /<b>Green, Avishai<\/b>, Yuya Shibuya/);
  assert.match(html, /\*Indicates both authors contributed equally/);
  assert.equal((html.match(/Liking Without Borders/g) || []).length, 1);
  assert.match(html, /journals\.sagepub\.com\/doi\/reader\/10\.1177\/14614448241307035/);
});

test("updates: archive, single pages, link cards, home list", () => {
  const arch = read("updates/index.html");
  const titles = [...arch.matchAll(/<h2><a href="[^"]+">([^<]+)<\/a><\/h2>/g)].map((m) => m[1]);
  assert.equal(titles.length, 7);
  assert.equal(titles[0], "Spoke to The Dartmouth about Israeli election");
  assert.equal(titles[6], "I have a website!");
  assert.ok(!arch.includes("test only hompeage"));
  for (const bad of ["heterogneous", "Netnayhu", "reserarch", "brililant"]) assert.ok(!arch.includes(bad), bad);

  assert.ok(exists("updates/spoke-to-the-dartmouth-about-israeli-election/index.html"));
  const single = read("updates/spoke-to-the-dartmouth-about-israeli-election/index.html");
  assert.match(single, /← All updates/);
  assert.match(single, /November 10, 2026/);
  assert.match(single, /class="(embed|linkbtn)"/);

  const home = read("index.html");
  const homeItems = [...home.matchAll(/<a class="item" href="([^"]+)">/g)].map((m) => m[1]);
  assert.deepEqual(homeItems, [
    "/updates/spoke-to-the-dartmouth-about-israeli-election/",
    "/updates/neukom-2026-fellow/",
    "/updates/participated-in-oxford-llms-workshop/",
  ]);
});

test("Pages CMS config references existing paths and fields", () => {
  const cfg = readFileSync(new URL("../.pages.yml", import.meta.url), "utf8");
  for (const p of ["src/updates", "src/_data/home.json", "src/_data/publications.json", "src/_data/journals.json", "src/_data/site.json", "src/_data/cv.json", "src/about.md", "src/projects.md", "src/uploads"]) {
    assert.ok(cfg.includes(p), p);
    assert.ok(existsSync(new URL(`../${p}`, import.meta.url)), `missing ${p}`);
  }
  for (const f of ["streak_start", "watching", "latest_tweet", "latest_linkedin", "email", "goatcounter", "icon", "color", "permalink"]) {
    assert.ok(cfg.includes(f), f);
  }
});
