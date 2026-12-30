import { test, before } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { buildOnce, read, exists } from "./helpers/build.js";
import site from "../src/_data/site.json" with { type: "json" };
import pubs from "../src/_data/publications.json" with { type: "json" };
import home from "../src/_data/home.json" with { type: "json" };
import cv from "../src/_data/cv.json" with { type: "json" };
import show from "../src/_data/show.json" with { type: "json" };

before(buildOnce);

test("home page builds", () => {
  assert.ok(exists("index.html"));
  assert.match(read("index.html"), /Welcome!/);
});

test("data files are consistent", () => {
  assert.equal(pubs.papers.length, 10);
  assert.equal(site.contact.length, 7);
  assert.ok(site.bio.includes("Quantitative"));
});

test("layout has header menu, CV link, footer and assets", () => {
  const html = read("index.html");
  const menu = [...html.match(/<nav id="nav">[\s\S]*?<\/nav>/)[0].matchAll(/>([^<]+)<\/a>/g)].map((m) => m[1]);
  assert.deepEqual(menu, ["About", "Projects", "Publications", "Teaching", "CV", "Updates", "Contact"]);
  assert.ok(html.includes(`<a href="${cv.file}">CV</a>`), "CV link");
  assert.ok(existsSync(new URL(`../src${cv.file}`, import.meta.url)), "CV file exists");
  assert.match(html, /<footer/);
  assert.match(html, /href="\/assets\/css\/site\.css\?v=[a-z0-9]+"/);
  assert.match(html, /src="\/assets\/js\/site\.js\?v=[a-z0-9]+"/);
  assert.match(html, /data-goatcounter="https:\/\/avishaigreen\.goatcounter\.com\/count"/);
});

test("the header stays at the top of the screen when scrolling", () => {
  const css = readFileSync(new URL("../src/assets/css/site.css", import.meta.url), "utf8");
  const rule = css.match(/\.site-header \{[^}]*\}/)[0];
  assert.match(rule, /position: sticky; top: 0;/);
  assert.match(rule, /background: #f3f1ea;/);
});

test("home: band, streak, reading, watching", () => {
  const html = read("index.html");
  assert.match(html, /<h1>Welcome!<\/h1>/);
  assert.match(html, /Quantitative Social Sciences/);
  assert.ok(html.includes(`data-streak-start="${home.streak_start}"`));
  assert.match(html, /src="\/assets\/js\/streak\.js\?v=[a-z0-9]+"/);
  assert.match(html, /review\/custom_widget\/151519050\.currently-reading/);
  assert.ok(html.includes(home.watching.trim()), "watching");
});

test("home: no X card", () => {
  const html = read("index.html");
  assert.ok(!html.includes('class="card x"'), "x card");
  assert.ok(!html.includes("platform.twitter.com/widgets.js"), "x embed script");
  assert.ok(!("latest_tweet" in home), "home.json field");
});

test("home: LinkedIn card shows the pasted post, height-capped, with Read post and profile links", () => {
  const html = read("index.html");
  const lin = html.match(/<div class="card lin">[\s\S]*?<div class="card-links">[\s\S]*?<\/div>/)[0];
  assert.match(lin, /<span class="lbl">On LinkedIn<\/span>/);
  assert.match(lin, /<div class="lbody">(<img class="limg"[^>]*>)?<p class="ltext">/);
  assert.ok(lin.includes(`<a class="lpost" href="${home.latest_linkedin}" target="_blank" rel="noopener">`), "post link");
  assert.ok(lin.includes(`<a href="${home.latest_linkedin}" target="_blank" rel="noopener">Read post →</a>`), "read link");
  assert.ok(lin.includes(`<a href="https://www.linkedin.com/in/avishai-green-b92696a7/">Avishai Green on LinkedIn →</a>`), "profile link");
  assert.ok(!/<div class="links">\s*<a href="[^"]*linkedin/.test(html), "card links don't reuse the band's .links class");
});

test("home: updates with a cover image show it as a thumbnail", () => {
  // Read the images from the updates themselves, since they get swapped in Pages CMS.
  const items = read("index.html").match(/<a class="item"[\s\S]*?<\/a>/g);
  const dir = new URL("../src/updates/", import.meta.url);
  let checked = 0;
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".md"))) {
    const image = readFileSync(new URL(file, dir), "utf8").split(/^---\s*$/m)[1].match(/^image: *(\S.*?)\s*$/m)?.[1].replace(/^"(.*)"$/, "$1");
    const url = "/updates/" + file.replace(/^\d{4}-\d{2}-\d{2}-|\.md$/g, "") + "/";
    const item = items.find((i) => i.includes('href="' + url + '"'));
    if (!image || !item) continue;
    const src = image.replace(/&/g, "&amp;").replace(/'/g, "&#39;");
    assert.ok(item.includes('<img class="thumb" src="' + src + '" alt="" width="96" height="96" loading="lazy">'), item);
    checked++;
  }
  assert.ok(checked > 0, "at least one update on the homepage has a cover image");
});

test("home: an update without a cover image uses its preview card's picture", () => {
  const items = read("index.html").match(/<a class="item"[\s\S]*?<\/a>/g);
  const dartmouth = items.find((i) => i.includes("Spoke to The Dartmouth"));
  assert.match(dartmouth, /<img class="thumb" src="https:\/\/snworksceo\.imgix\.net\/[^"]+" alt="" width="96" height="96" loading="lazy">/);
});

test("home: Watching shows the show's poster, linked to its TVmaze page", () => {
  const card = read("index.html").match(/<div class="card watching">[\s\S]*?<\/div>\s*<\/div>/)[0];
  assert.ok(show.image && show.query === home.watching.trim(), "show.json matches Watching");
  assert.ok(card.includes(`<a class="book" href="${show.url}" target="_blank" rel="noopener"><img src="${show.image}" alt="" width="54" height="82" loading="lazy">`), card);
  assert.ok(card.includes(`<div class="t">${home.watching.trim()}</div>`), "title");
});

test("about: owner's text, photo", () => {
  const html = read("about/index.html");
  assert.match(html, /<h1>About<\/h1>/);
  assert.match(html, /Neukom Postdoctoral Fellow at Dartmouth College/);
  assert.match(html, /\/assets\/img\/avishai\.png/);
  assert.doesNotMatch(html, /Welcome!/);
});

test("teaching: own page, marked current in the menu, editable in Pages CMS", () => {
  const html = read("teaching/index.html");
  assert.match(html, /<h1>Teaching<\/h1>/);
  assert.match(html, /<a href="\/teaching\/" class="cur" aria-current="page">Teaching<\/a>/);
  assert.match(html, /Lies, Hypocrisy, and Bullshit: \(dis\)honesty in democratic discourse/);
  assert.match(html, /Dartmouth College, Spring 2027, Government and QSS/);
  assert.match(html, /Syllabus upcoming/);
  assert.ok(readFileSync(new URL("../.pages.yml", import.meta.url), "utf8").includes("path: src/teaching.md"));
});

test("projects: three sections, spelling fixed, links kept", () => {
  const html = read("projects/index.html");
  for (const h of ["Populism &amp; Truthfulness", "“Values” in Social Media", "Hypocrisy Accusations"]) assert.ok(html.includes(h), h);
  for (const bad of ["empiricaly", "Maching", "multinigual", "paltfrom", "ubiqitous", "colloboration", "Trilllò", "ther term", "avague", "relationshipsthrough", "truthfullnes", "reseach", "colloborating", "frim "]) assert.ok(!html.includes(bad), bad);
  assert.match(html, /papers\.ssrn\.com\/sol3\/papers\.cfm\?abstract_id=3382161/);
  assert.match(html, /arxiv\.org\/abs\/2409\.16807/);
  assert.ok(!html.replace(/<[^>]+>/g, "").includes("**"), "stray ** shown to visitors");
  assert.match(html, /<em><a href="https:\/\/www\.tandfonline\.com\/doi\/epdf\/10\.1080\/1369118X\.2026\.2633222[^"]*">How to Do Things with a Keyword/);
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
  const posts = [...arch.matchAll(/<h2><a href="([^"]+)">([^<]+)<\/a><\/h2>/g)].map((m) => ({ url: m[1], title: m[2] }));
  const files = readdirSync(new URL("../src/updates/", import.meta.url)).filter((f) => f.endsWith(".md"));
  assert.equal(posts.length, files.length);
  const urls = posts.map((p) => p.url);
  assert.ok(urls.indexOf("/updates/spoke-to-the-dartmouth-about-israeli-election/") < urls.indexOf("/updates/neukom-2026-fellow/"), "newest first");
  assert.ok(!arch.includes("test only hompeage"));
  for (const bad of ["heterogneous", "Netnayhu", "reserarch", "brililant"]) assert.ok(!arch.includes(bad), bad);

  assert.ok(exists("updates/spoke-to-the-dartmouth-about-israeli-election/index.html"));
  const single = read("updates/spoke-to-the-dartmouth-about-israeli-election/index.html");
  assert.match(single, /← All updates/);
  assert.match(single, /November 10, 2026/);
  assert.match(single, /class="(embed|linkbtn)"/);

  const homeItems = [...read("index.html").matchAll(/<a class="item" href="([^"]+)">/g)].map((m) => m[1]);
  assert.deepEqual(homeItems, urls.slice(0, 3));
});

test("Pages CMS config references existing paths and fields", () => {
  const cfg = readFileSync(new URL("../.pages.yml", import.meta.url), "utf8");
  for (const p of ["src/updates", "src/_data/home.json", "src/_data/publications.json", "src/_data/journals.json", "src/_data/site.json", "src/_data/cv.json", "src/about.md", "src/projects.md", "src/uploads"]) {
    assert.ok(cfg.includes(p), p);
    assert.ok(existsSync(new URL(`../${p}`, import.meta.url)), `missing ${p}`);
  }
  for (const f of ["streak_start", "watching", "watching_poster", "latest_linkedin", "email", "goatcounter", "icon", "color", "permalink"]) {
    assert.ok(cfg.includes(f), f);
  }
  assert.ok(!cfg.includes("latest_tweet"), "latest_tweet still in editor");
});

test("no [[ review note brackets reach visitors", () => {
  for (const f of ["about/index.html", "projects/index.html", "publications/index.html", "updates/index.html"]) {
    assert.doesNotMatch(read(f), /\[\[/, f);
  }
  assert.ok(exists("updates/spoke-to-the-dartmouth-about-israeli-election/index.html") ? !/\[\[/.test(read("updates/spoke-to-the-dartmouth-about-israeli-election/index.html")) : true);
});
