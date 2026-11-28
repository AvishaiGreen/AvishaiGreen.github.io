# Academic Website (Eleventy + GitHub Pages) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild https://greenavishai.wordpress.com/ as a free static site (Design C, "Editorial") on GitHub Pages, with a Pages CMS editor, while the WordPress site stays untouched.

**Architecture:** Eleventy 3 builds `src/` (Nunjucks templates, Markdown pages and posts, JSON data files) into `_site/`. A Node pre-build script fetches Open Graph preview data for links (posts' bare links, latest LinkedIn post) into `src/_data/previews.json`. Small browser scripts handle the crossword counter, Goodreads card, review marks and mobile menu. GitHub Actions runs previews, tests and build, then deploys to Pages.

**Tech Stack:** Node 24 locally (Node 22 in CI), @11ty/eleventy 3.1.8, Nunjucks, markdown-it (bundled with Eleventy), `node --test`, GitHub Actions, Pages CMS, GoatCounter.

**Spec:** `docs/superpowers/specs/2026-11-28-academic-site-redesign-design.md`

## Global Constraints

- Cost $0: no paid services, plans or domains.
- **No wording written by Claude in site content.** Text comes verbatim from the WordPress site. Allowed edits only: spelling fixes (Quantitative, empirically, Machine, multilingual, platform, ubiquitous, collaboration, heterogeneous, Netanyahu, research, brilliant, "i"→"I", Trillò), uniform author-list formatting, removal of stray quote marks and the stray "1" after "Digital Communication", removal of "test only hompeage" and the repeated bio block. UI labels already approved: "All updates →", "← All updates", "On X", "On LinkedIn", "@avishaigreen on X →", "Avishai Green on LinkedIn →", "📚 Reading:", "📺 Watching:", "NYT Crossword Streak", "days", "Link", "Download", "View on X".
- The WordPress site is not modified until the user approves the new site.
- Colors: green `#18392b`, gold `#e9c46a`, background `#f3f1ea`, white cards. Fonts: Fraunces (headings), Inter (body).
- Crossword streak: start `2023-10-08`; count = whole days since start (2026-09-24 → 1082; 2026-11-28 → 1147).
- Goodreads user `151519050`, shelf `currently-reading`, official widget URL (Task 9).
- Brand colors: ORCiD `#A6CE39`, Google Scholar `#4285F4`, Academia.edu `#41454A`, LinkedIn `#0A66C2`, Twitter `#1DA1F2`, Bluesky `#1185FE`, Mail `#C5221F`.
- Review marks: `<mark class="review" title="NOTE">text</mark>`; visible only when the URL contains `?review`.
- **Email address:** Claude never writes the user's email address into any file. `site.json` has `"email": ""`; the user fills it in (Task 7 Step 2). Every Mail link is stored as `"mailto:"` and templates append `site.email`.
- Claude never creates accounts, enters passwords, or changes account settings; the user does those steps (Task 15).
- All paths below are relative to the repository root (the folder the user chooses for the site).

## File structure

```
.github/workflows/deploy.yml      CI: previews → tests → build → deploy to Pages
.gitignore
.pages.yml                        Pages CMS editor configuration
package.json
eleventy.config.js                Eleventy setup: filters, link-card transform
scripts/
  fetch-previews.mjs              Pre-build: fetch OG data for links into src/_data/previews.json
  check-links.mjs                 Verification: check every link/image in _site
src/
  _lib/
    og.js                         parseOg(html), decodeEntities(s)
    linkcards.js                  linkCards(html, previews)
    pubs.js                       boldName, groupByYear, findJournal
    dates.js                      readableDate, shortDate
  _data/
    site.json                     name, email, bio, links, contact cards, goatcounter code
    home.json                     streak_start, watching, latest_tweet, latest_linkedin
    publications.json             { "papers": [...] }
    journals.json                 { "journals": [...] }  (cover per journal)
    cv.json                       { "file": "/cv/avishai-green-cv.pdf" }
    previews.json                 generated cache of OG data, committed
  _includes/
    layouts/base.njk  layouts/page.njk  layouts/post.njk
    partials/header.njk  partials/footer.njk
    icons/*.svg                   brand icons (Font Awesome Free / Academicons)
  assets/
    css/site.css
    js/streak.js  js/goodreads.js  js/site.js
    img/avishai.png  img/covers/*
    papers/ssrn-3382161.pdf
  cv/avishai-green-cv.pdf
  uploads/                        images used by updates (Pages CMS uploads here too)
  updates/*.md  updates/updates.11tydata.js
  index.njk  about.md  projects.md  contact.njk  publications.njk  updates.njk
tests/
  streak.test.js  og.test.js  linkcards.test.js  pubs.test.js  build.test.js
  fixtures/linkedin.html  fixtures/dartmouth.html
docs/
  how-to-edit.md
```

---

### Task 1: Project scaffold and smoke build

**Files:**
- Create: `package.json`, `.gitignore`, `eleventy.config.js`, `src/_includes/layouts/base.njk` (temporary), `src/index.njk` (temporary), `tests/build.test.js`

**Interfaces:**
- Produces: `npm run build` → `_site/`; `npm test` → `node --test "tests/*.test.js"`. `tests/build.test.js` builds the site once in `before()` and defines helpers `read(path)` and `exists(path)` (relative to `_site/`) that later tasks' appended tests use.

- [ ] **Step 1: Initialize the repo and install Eleventy**

```bash
git init -b main
npm init -y
npm install --save-dev @11ty/eleventy@3.1.8
```

- [ ] **Step 2: Replace `package.json` with**

```json
{
  "name": "avishai-green-site",
  "private": true,
  "type": "module",
  "scripts": {
    "previews": "node scripts/fetch-previews.mjs",
    "build": "eleventy",
    "serve": "eleventy --serve",
    "test": "node --test \"tests/*.test.js\"",
    "check-links": "node scripts/check-links.mjs"
  },
  "devDependencies": {
    "@11ty/eleventy": "3.1.8"
  }
}
```

Then run `npm install` so the lockfile matches.

- [ ] **Step 3: Write `.gitignore`**

```
node_modules/
_site/
.superpowers/
```

- [ ] **Step 4: Write the failing smoke test `tests/build.test.js`**

```js
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import Eleventy from "@11ty/eleventy";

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
```

- [ ] **Step 5: Run it to verify it fails**

Run: `npm test`
Expected: FAIL (no `index.html` produced).

- [ ] **Step 6: Write `eleventy.config.js` (skeleton; Tasks 4 and 5 extend it)**

```js
export default function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy({ "src/assets": "assets", "src/uploads": "uploads", "src/cv": "cv" });
  return {
    dir: { input: "src", output: "_site", includes: "_includes", data: "_data" },
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
  };
}
```

- [ ] **Step 7: Write temporary `src/_includes/layouts/base.njk` and `src/index.njk`**

`src/_includes/layouts/base.njk`:
```njk
<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Avishai Green</title></head>
<body>{{ content | safe }}</body></html>
```

`src/index.njk`:
```njk
---
layout: layouts/base.njk
permalink: /
---
<h1>Welcome!</h1>
```

- [ ] **Step 8: Run tests to verify pass**

Run: `npm test`
Expected: PASS, 1 test.

- [ ] **Step 9: Commit**

```bash
git add package.json package-lock.json .gitignore eleventy.config.js src tests docs
git commit -m "chore: scaffold Eleventy site with smoke build test"
```

---

### Task 2: Crossword streak counter

**Files:**
- Create: `src/assets/js/streak.js`, `tests/streak.test.js`

**Interfaces:**
- Produces: `export function streakDays(startISO: string, today: Date): number`. In a browser, the module fills every element with `data-streak-start="YYYY-MM-DD"` with the formatted count (`1,147`).

- [ ] **Step 1: Write the failing test `tests/streak.test.js`**

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { streakDays } from "../src/assets/js/streak.js";

test("matches the WordPress site's figure on 2026-09-24", () => {
  assert.equal(streakDays("2023-10-08", new Date(2026, 8, 24, 9, 0)), 1082);
});

test("counts 1147 on 2026-11-28, any time of day", () => {
  assert.equal(streakDays("2023-10-08", new Date(2026, 10, 28, 0, 1)), 1147);
  assert.equal(streakDays("2023-10-08", new Date(2026, 10, 28, 23, 59)), 1147);
});

test("is 0 on the start date and never negative", () => {
  assert.equal(streakDays("2023-10-08", new Date(2023, 9, 8, 12)), 0);
  assert.equal(streakDays("2023-10-08", new Date(2023, 9, 1, 12)), 0);
});

test("is unaffected by DST changes (US fall-back 2026-11-01)", () => {
  assert.equal(streakDays("2026-10-31", new Date(2026, 10, 2, 12)), 2);
});
```

- [ ] **Step 2: Run to verify it fails**

Run: `node --test tests/streak.test.js`
Expected: FAIL, cannot find module `streak.js`.

- [ ] **Step 3: Write `src/assets/js/streak.js`**

```js
export function streakDays(startISO, today) {
  const [y, m, d] = startISO.split("-").map(Number);
  const start = Date.UTC(y, m - 1, d);
  const now = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.max(0, Math.round((now - start) / 86400000));
}

if (typeof document !== "undefined") {
  for (const el of document.querySelectorAll("[data-streak-start]")) {
    el.textContent = streakDays(el.dataset.streakStart, new Date()).toLocaleString("en-US");
  }
}
```

- [ ] **Step 4: Run to verify pass**

Run: `node --test tests/streak.test.js`
Expected: PASS, 4 tests.

- [ ] **Step 5: Commit**

```bash
git add src/assets/js/streak.js tests/streak.test.js
git commit -m "feat: crossword streak day counter"
```

---

### Task 3: Open Graph parser and preview fetcher

**Files:**
- Create: `src/_lib/og.js`, `scripts/fetch-previews.mjs`, `tests/og.test.js`, `tests/fixtures/linkedin.html`, `tests/fixtures/dartmouth.html`, `src/_data/previews.json`

**Interfaces:**
- Produces: `export function parseOg(html: string): { title, description, image, published }` (strings, `""` when missing) and `export function decodeEntities(s: string): string`.
- Produces: `src/_data/previews.json` shaped `{ "<url>": { title, description, image, published, host } }`. The script collects (a) lines in `src/updates/*.md` that consist only of an `http(s)` URL and (b) `latest_linkedin` from `src/_data/home.json`. Existing entries are kept when a fetch fails.

- [ ] **Step 1: Create fixtures**

`tests/fixtures/dartmouth.html`:
```html
<html><head>
<meta property="og:title" content="Israeli&#x20;Dartmouth&#x20;community&#x20;members&#x20;reflect&#x20;on&#x20;country&#x2019;s&#x20;political&#x20;climate">
<meta property="og:description" content="Israel&#x2019;s&#x20;Oct.&#x20;27&#x20;parliamentary&#x20;election">
<meta property="og:image" content="https://snworksceo.imgix.net/drt/x.png?w=800&amp;h=600">
</head><body></body></html>
```

`tests/fixtures/linkedin.html`:
```html
<html><head>
<meta property="og:title" content="Avishai Green | Dartmouth College | 7 likes | LinkedIn">
<meta property="og:description" content="The new Israeli Knesset is sworn in today.
Shortly before the election">
<meta property="og:image" content="https://media.licdn.com/dms/image/abc?e=2147483647&amp;v=beta">
<script type="application/ld+json">{"@type":"SocialMediaPosting","datePublished":"2026-11-10T16:16:25.974Z"}</script>
</head></html>
```

- [ ] **Step 2: Write failing tests `tests/og.test.js`**

```js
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
```

(On Windows, git may convert the fixture's newline to `\r\n`; if the LinkedIn test fails only on that, add `tests/fixtures/* -text` to a `.gitattributes` file.)

- [ ] **Step 3: Run to verify fail**

Run: `node --test tests/og.test.js`
Expected: FAIL, module not found.

- [ ] **Step 4: Write `src/_lib/og.js`**

```js
const NAMED = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " " };

export function decodeEntities(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === "#") {
      const code = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return String.fromCodePoint(code);
    }
    return NAMED[e.toLowerCase()] ?? m;
  });
}

function meta(html, prop) {
  const re1 = new RegExp(`<meta[^>]+(?:property|name)="${prop}"[^>]*content="([^"]*)"`, "i");
  const re2 = new RegExp(`<meta[^>]+content="([^"]*)"[^>]*(?:property|name)="${prop}"`, "i");
  const m = html.match(re1) || html.match(re2);
  return m ? decodeEntities(m[1]) : "";
}

export function parseOg(html) {
  const ld = html.match(/"datePublished"\s*:\s*"([^"]+)"/);
  return {
    title: meta(html, "og:title"),
    description: meta(html, "og:description"),
    image: meta(html, "og:image"),
    published: meta(html, "article:published_time") || (ld ? ld[1] : ""),
  };
}
```

- [ ] **Step 5: Run to verify pass**

Run: `node --test tests/og.test.js`
Expected: PASS, 4 tests.

- [ ] **Step 6: Write `scripts/fetch-previews.mjs`**

```js
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { parseOg } from "../src/_lib/og.js";

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36";
const OUT = "src/_data/previews.json";

function collectUrls() {
  const urls = new Set();
  for (const f of readdirSync("src/updates").filter((f) => f.endsWith(".md"))) {
    for (const line of readFileSync(`src/updates/${f}`, "utf8").split(/\r?\n/)) {
      const t = line.trim();
      if (/^https?:\/\/\S+$/.test(t)) urls.add(t);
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
```

- [ ] **Step 7: Create `src/_data/previews.json`**

```json
{}
```

- [ ] **Step 8: Commit**

```bash
git add src/_lib/og.js scripts/fetch-previews.mjs tests/og.test.js tests/fixtures src/_data/previews.json
git commit -m "feat: Open Graph parser and link preview fetcher"
```

---

### Task 4: Link preview cards transform

**Files:**
- Create: `src/_lib/linkcards.js`, `tests/linkcards.test.js`
- Modify: `eleventy.config.js`

**Interfaces:**
- Consumes: `previews.json` shape and `decodeEntities` from Task 3.
- Produces: `export function linkCards(html: string, previews: object): string`. Replaces `<p><a href="U">U</a></p>` with `<a class="embed" …>` (image, `.em-src` host, `.em-ttl` title, `.em-desc` description) when `previews[U]` exists, else `<p><a class="linkbtn" …>↗ host</a></p>`. Registered as an Eleventy HTML transform.

- [ ] **Step 1: Write failing tests `tests/linkcards.test.js`**

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { linkCards } from "../src/_lib/linkcards.js";

const U = "https://www.thedartmouth.com/article/x";
const previews = { [U]: { title: "T <b>", description: "D", image: "https://img/x.png", published: "", host: "thedartmouth.com" } };

test("turns a bare link paragraph into a card", () => {
  const out = linkCards(`<p>Hi</p>\n<p><a href="${U}">${U}</a></p>`, previews);
  assert.match(out, /<a class="embed" href="https:\/\/www\.thedartmouth\.com\/article\/x"/);
  assert.match(out, /<span class="em-ttl">T &lt;b&gt;<\/span>/);
  assert.match(out, /<img src="https:\/\/img\/x\.png"/);
  assert.match(out, /<p>Hi<\/p>/);
});

test("falls back to a link button with the host name", () => {
  const V = "https://neukom.dartmouth.edu/research/x";
  assert.equal(
    linkCards(`<p><a href="${V}">${V}</a></p>`, {}),
    `<p><a class="linkbtn" href="${V}" target="_blank" rel="noopener">↗ neukom.dartmouth.edu</a></p>`
  );
});

test("leaves links with other text alone", () => {
  const html = `<p>See <a href="${U}">${U}</a> now</p>`;
  assert.equal(linkCards(html, previews), html);
});

test("handles &amp; in hrefs", () => {
  const W = "https://a.com/?x=1&y=2";
  const html = `<p><a href="https://a.com/?x=1&amp;y=2">https://a.com/?x=1&amp;y=2</a></p>`;
  const out = linkCards(html, { [W]: { title: "A", description: "", image: "", published: "", host: "a.com" } });
  assert.match(out, /class="embed"/);
});
```

- [ ] **Step 2: Run to verify fail**

Run: `node --test tests/linkcards.test.js`
Expected: FAIL, module not found.

- [ ] **Step 3: Write `src/_lib/linkcards.js`**

```js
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

export function linkCards(html, previews) {
  return html.replace(/<p>\s*<a href="([^"]+)">([^<]+)<\/a>\s*<\/p>/g, (m, href, text) => {
    if (href !== text) return m;
    const url = decodeEntities(href);
    if (previews[url]) return card(url, previews[url]);
    const host = new URL(url).hostname.replace(/^www\./, "");
    return `<p><a class="linkbtn" href="${esc(url)}" target="_blank" rel="noopener">↗ ${esc(host)}</a></p>`;
  });
}
```

- [ ] **Step 4: Run to verify pass**

Run: `node --test tests/linkcards.test.js`
Expected: PASS, 4 tests.

- [ ] **Step 5: Replace `eleventy.config.js` with**

```js
import { readFileSync } from "node:fs";
import { linkCards } from "./src/_lib/linkcards.js";

export default function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy({ "src/assets": "assets", "src/uploads": "uploads", "src/cv": "cv" });
  eleventyConfig.amendLibrary("md", (md) => md.set({ linkify: true, html: true, typographer: false }));

  eleventyConfig.addTransform("linkcards", function (content) {
    if (!(this.page.outputPath || "").endsWith(".html")) return content;
    const previews = JSON.parse(readFileSync("src/_data/previews.json", "utf8"));
    return linkCards(content, previews);
  });

  return {
    dir: { input: "src", output: "_site", includes: "_includes", data: "_data" },
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
  };
}
```

- [ ] **Step 6: Run all tests**

Run: `npm test`
Expected: PASS (all).

- [ ] **Step 7: Commit**

```bash
git add src/_lib/linkcards.js tests/linkcards.test.js eleventy.config.js
git commit -m "feat: link preview cards for bare links in content"
```

---

### Task 5: Publication and date helpers

**Files:**
- Create: `src/_lib/pubs.js`, `src/_lib/dates.js`, `tests/pubs.test.js`
- Modify: `eleventy.config.js` (register filters)

**Interfaces:**
- `Paper = { year: number, title: string, authors: string, journal: string, venue: string, link: string, download: string }`; `Journal = { key: string, name: string, cover: string }`.
- Filters produced: `boldName(authors): string` (HTML-escaped, wraps "Green, Avishai" / "Avishai Green" in `<b>`); `groupByYear(papers): {year, items}[]` newest year first, file order within a year; `findJournal(key, journals): Journal | undefined`; `readableDate(d): "November 10, 2026"`; `shortDate(d): "Nov 10, 2026"` (both UTC); `newestFirst(arr)` (reversed copy); `head(arr, n)`; `tweetUrl(u)` (x.com → twitter.com, which the embed script needs).

- [ ] **Step 1: Write failing tests `tests/pubs.test.js`**

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { boldName, groupByYear, findJournal } from "../src/_lib/pubs.js";
import { readableDate, shortDate } from "../src/_lib/dates.js";

test("bolds both name orders and escapes HTML", () => {
  assert.equal(boldName("Green, Avishai, Yuya Shibuya"), "<b>Green, Avishai</b>, Yuya Shibuya");
  assert.equal(boldName("Trillò, Tommaso*, Avishai Green*."), "Trillò, Tommaso*, <b>Avishai Green</b>*.");
  assert.equal(boldName("A & B"), "A &amp; B");
});

test("groups by year, newest first, keeping order within a year", () => {
  const g = groupByYear([{ year: 2025, title: "a" }, { year: 2026, title: "b" }, { year: 2025, title: "c" }]);
  assert.deepEqual(g.map((x) => x.year), [2026, 2025]);
  assert.deepEqual(g[1].items.map((x) => x.title), ["a", "c"]);
});

test("finds a journal by key", () => {
  const js = [{ key: "jcmc", cover: "/x.jpeg" }];
  assert.equal(findJournal("jcmc", js).cover, "/x.jpeg");
  assert.equal(findJournal("nope", js), undefined);
});

test("formats dates in UTC", () => {
  const d = new Date("2026-11-10T00:00:00Z");
  assert.equal(readableDate(d), "November 10, 2026");
  assert.equal(shortDate(d), "Nov 10, 2026");
  assert.equal(shortDate("2026-11-10T16:16:25.974Z"), "Nov 10, 2026");
});
```

- [ ] **Step 2: Run to verify fail**

Run: `node --test tests/pubs.test.js`
Expected: FAIL, module not found.

- [ ] **Step 3: Write `src/_lib/pubs.js`**

```js
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function boldName(authors) {
  return esc(authors).replace(/(Green, Avishai|Avishai Green)/g, "<b>$1</b>");
}

export function groupByYear(papers) {
  const groups = new Map();
  for (const p of [...papers].sort((a, b) => b.year - a.year)) {
    if (!groups.has(p.year)) groups.set(p.year, []);
    groups.get(p.year).push(p);
  }
  return [...groups].map(([year, items]) => ({ year, items }));
}

export function findJournal(key, journals) {
  return journals.find((j) => j.key === key);
}
```

- [ ] **Step 4: Write `src/_lib/dates.js`**

```js
const fmt = (d, month) =>
  new Date(d).toLocaleDateString("en-US", { timeZone: "UTC", year: "numeric", month, day: "numeric" });

export const readableDate = (d) => fmt(d, "long");
export const shortDate = (d) => fmt(d, "short");
```

- [ ] **Step 5: Run to verify pass**

Run: `node --test tests/pubs.test.js`
Expected: PASS, 4 tests.

- [ ] **Step 6: Register filters.** Add to the top of `eleventy.config.js`:

```js
import { boldName, groupByYear, findJournal } from "./src/_lib/pubs.js";
import { readableDate, shortDate } from "./src/_lib/dates.js";
```

and inside the exported function, before `return`:

```js
  eleventyConfig.addFilter("boldName", boldName);
  eleventyConfig.addFilter("groupByYear", groupByYear);
  eleventyConfig.addFilter("findJournal", findJournal);
  eleventyConfig.addFilter("readableDate", readableDate);
  eleventyConfig.addFilter("shortDate", shortDate);
  eleventyConfig.addFilter("newestFirst", (arr) => [...arr].reverse());
  eleventyConfig.addFilter("head", (arr, n) => arr.slice(0, n));
  eleventyConfig.addFilter("tweetUrl", (u) => (u || "").replace(/^https:\/\/(www\.)?x\.com\//, "https://twitter.com/"));
```

- [ ] **Step 7: Run all tests, commit**

Run: `npm test` → PASS

```bash
git add src/_lib/pubs.js src/_lib/dates.js tests/pubs.test.js eleventy.config.js
git commit -m "feat: publication and date helpers"
```

---

### Task 6: Copy images, PDFs and icons from WordPress

**Files:**
- Create: `src/assets/img/avishai.png`, `src/assets/img/covers/*`, `src/assets/papers/ssrn-3382161.pdf`, `src/cv/avishai-green-cv.pdf`, `src/uploads/...`, `src/_includes/icons/*.svg`

**Interfaces:**
- Produces these exact paths for later tasks:
  - `/assets/img/avishai.png`
  - `/assets/img/covers/{ics.jpg, jcmc.jpeg, nms.webp, ijcs.webp, cpss.png, joc.jpeg, routledge.webp, ssrn.jpeg}`
  - `/assets/papers/ssrn-3382161.pdf`, `/cv/avishai-green-cv.pdf`
  - `/uploads/2026/05/neukom.png`, `/uploads/2025/10/oxford-1.jpg`, `/uploads/2025/10/oxford-2.png`, `/uploads/2025/10/ecpr.png`, `/uploads/2025/08/llms-logo.jpg`
  - `src/_includes/icons/{mail,orcid,scholar,academia,linkedin,twitter,bluesky}.svg`, each one `<svg class="ico" … fill="currentColor">` with its license comment.

- [ ] **Step 1: Download WordPress files** (Bash)

```bash
W=https://greenavishai.wordpress.com/wp-content/uploads
mkdir -p src/assets/img/covers src/assets/papers src/cv src/uploads/2026/05 src/uploads/2025/10 src/uploads/2025/08
curl -sfL -o src/assets/img/avishai.png "$W/2025/08/avishai-blues-shirt-profile-copy-4.png?w=800"
curl -sfL -o src/assets/img/covers/ics.jpg "$W/2025/10/ics.jpg?w=300"
curl -sfL -o src/assets/img/covers/jcmc.jpeg "$W/2025/08/m_jcmc_28_5cover.jpeg?w=300"
curl -sfL -o src/assets/img/covers/nms.webp "$W/2025/08/nmsa_27_8.webp?w=300"
curl -sfL -o src/assets/img/covers/ijcs.webp "$W/2025/08/icsa_28_4.webp?w=300"
curl -sfL -o src/assets/img/covers/cpss.png "$W/2025/08/cpss.png?w=300"
curl -sfL -o src/assets/img/covers/joc.jpeg "$W/2025/08/m_jnlcom_75_4cover.jpeg?w=300"
curl -sfL -o src/assets/img/covers/routledge.webp "$W/2025/08/9781003267911.webp?w=300"
curl -sfL -o src/assets/img/covers/ssrn.jpeg "$W/2025/11/download-1.jpeg?w=300"
curl -sfL -o src/assets/papers/ssrn-3382161.pdf "$W/2025/11/ssrn-3382161.pdf"
curl -sfL -o src/cv/avishai-green-cv.pdf "$W/2026/10/avishai-green-academic-cv_octoberr_26_2-2.pdf"
curl -sfL -o src/uploads/2026/05/neukom.png "$W/2026/05/image.png?w=1440"
curl -sfL -o src/uploads/2025/10/oxford-1.jpg "$W/2025/10/whatsapp-image-2025-09-26-at-16.23.37_2053bd83.jpg?w=1440"
curl -sfL -o src/uploads/2025/10/oxford-2.png "$W/2025/10/image-2.png?w=1440"
curl -sfL -o src/uploads/2025/10/ecpr.png "$W/2025/10/image.png?w=1440"
curl -sfL -o src/uploads/2025/08/llms-logo.jpg "$W/2025/08/logo_llms_light.jpg?w=1440"
```

- [ ] **Step 2: Download icons and normalize them** (Bash)

```bash
mkdir -p src/_includes/icons
F=https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.6.0/svgs
curl -sfL -o src/_includes/icons/mail.svg $F/solid/envelope.svg
curl -sfL -o src/_includes/icons/linkedin.svg $F/brands/linkedin.svg
curl -sfL -o src/_includes/icons/twitter.svg $F/brands/twitter.svg
curl -sfL -o src/_includes/icons/bluesky.svg $F/brands/bluesky.svg
curl -sfL -o src/_includes/icons/scholar.svg $F/brands/google-scholar.svg
curl -sfL -o src/_includes/icons/orcid.svg $F/brands/orcid.svg
curl -sfL -o src/_includes/icons/academia.svg https://cdn.jsdelivr.net/gh/jpswalsh/academicons@1/svg/academia.svg
node -e '
const fs=require("fs");
for (const f of fs.readdirSync("src/_includes/icons")) {
  const p="src/_includes/icons/"+f, t=fs.readFileSync(p,"utf8");
  const vb=t.match(/viewBox="([^"]+)"/)[1];
  const paths=[...t.matchAll(/<path[^>]*?\sd="([^"]+)"/g)].map(m=>`<path d="${m[1]}"/>`).join("");
  const credit=f==="academia.svg"?"Academicons (SIL OFL 1.1)":"Font Awesome Free 6.6.0 (CC BY 4.0) https://fontawesome.com/license/free";
  fs.writeFileSync(p,`<svg class="ico" viewBox="${vb}" fill="currentColor" aria-hidden="true"><!-- ${credit} -->${paths}</svg>\n`);
}'
```

- [ ] **Step 3: Verify every file is non-empty and every icon has a path**

Run: `find src/assets src/cv src/uploads src/_includes/icons -type f -size -200c` → no output.
Run: `grep -L "<path d=" src/_includes/icons/*.svg` → no output.

- [ ] **Step 4: Look at the photo and covers** in the browser pane (open each file) to confirm they are images, not error pages.

- [ ] **Step 5: Commit**

```bash
git add src/assets src/cv src/uploads src/_includes/icons
git commit -m "chore: copy photo, covers, PDFs, post images and brand icons"
```

---

### Task 7: Data files

**Files:**
- Create: `src/_data/site.json`, `src/_data/home.json`, `src/_data/journals.json`, `src/_data/publications.json`, `src/_data/cv.json`
- Modify: `tests/build.test.js` (append)

**Interfaces:**
- Produces global template data: `site` (`name`, `email`, `bio`, `goatcounter`, `links[] {label,url}`, `contact[] {label,icon,color,detail,url}`), `home`, `journals.journals`, `publications.papers`, `cv.file`.
- Mail entries have `"url": "mailto:"`; templates render `href="{{ x.url }}{% if x.url == 'mailto:' %}{{ site.email }}{% endif %}"`.

- [ ] **Step 1: Write `src/_data/site.json`**

```json
{
  "name": "Avishai Green",
  "email": "",
  "bio": "I’m Avishai. I’m a Neukom Postdoctoral Fellow at Dartmouth College, in the Department of Government & the Program in Quantitative Social Sciences. My research is on the political aspects of the online communication of values, using the tools of Natural Language Processing. I am interested in political epistemology, post-truth, and populism.",
  "goatcounter": "",
  "links": [
    { "label": "Google Scholar", "url": "https://scholar.google.com/citations?user=tMhR4HUAAAAJ&hl=en" },
    { "label": "Mail", "url": "mailto:" },
    { "label": "Twitter", "url": "https://x.com/AvishaiGreen" },
    { "label": "LinkedIn", "url": "https://www.linkedin.com/in/avishai-green-b92696a7/" },
    { "label": "Bluesky", "url": "https://bsky.app/profile/avishaigreen.bsky.social" }
  ],
  "contact": [
    { "label": "Mail", "icon": "mail", "color": "#C5221F", "detail": "", "url": "mailto:" },
    { "label": "ORCiD", "icon": "orcid", "color": "#A6CE39", "detail": "0000-0003-1493-5088", "url": "https://orcid.org/0000-0003-1493-5088" },
    { "label": "Google Scholar", "icon": "scholar", "color": "#4285F4", "detail": "", "url": "https://scholar.google.com/citations?user=tMhR4HUAAAAJ&hl=en" },
    { "label": "Academia.edu", "icon": "academia", "color": "#41454A", "detail": "", "url": "https://huji.academia.edu/avishaigreen" },
    { "label": "LinkedIn", "icon": "linkedin", "color": "#0A66C2", "detail": "", "url": "https://www.linkedin.com/in/avishai-green-b92696a7/" },
    { "label": "Twitter", "icon": "twitter", "color": "#1DA1F2", "detail": "@AvishaiGreen", "url": "https://x.com/AvishaiGreen" },
    { "label": "Bluesky", "icon": "bluesky", "color": "#1185FE", "detail": "", "url": "https://bsky.app/profile/avishaigreen.bsky.social" }
  ]
}
```

- [ ] **Step 2 (user): Fill in the email address.** Ask the user to open `src/_data/site.json` and type the address they use on the current site's Contact page between the quotes of `"email": ""`, then save. Claude does not write it. Continue with the next steps meanwhile; nothing else depends on it.

- [ ] **Step 3: Write `src/_data/home.json`**

```json
{
  "streak_start": "2023-10-08",
  "watching": "Slow Horses",
  "latest_tweet": "https://x.com/AvishaiGreen/status/2125973627141001631",
  "latest_linkedin": "https://www.linkedin.com/feed/update/urn:li:activity:7525954532305010688/"
}
```

- [ ] **Step 4: Write `src/_data/cv.json`**

```json
{ "file": "/cv/avishai-green-cv.pdf" }
```

- [ ] **Step 5: Write `src/_data/journals.json`**

```json
{
  "journals": [
    { "key": "ics", "name": "Information, Communication & Society", "cover": "/assets/img/covers/ics.jpg" },
    { "key": "jcmc", "name": "Journal of Computer-Mediated Communication", "cover": "/assets/img/covers/jcmc.jpeg" },
    { "key": "nms", "name": "New Media & Society", "cover": "/assets/img/covers/nms.webp" },
    { "key": "ijcs", "name": "International Journal of Cultural Studies", "cover": "/assets/img/covers/ijcs.webp" },
    { "key": "cpss", "name": "Workshop on Computational Linguistics for the Political and Social Sciences", "cover": "/assets/img/covers/cpss.png" },
    { "key": "joc", "name": "Journal of Communication", "cover": "/assets/img/covers/joc.jpeg" },
    { "key": "routledge", "name": "The Elections in Israel, 2019–2021 (Routledge)", "cover": "/assets/img/covers/routledge.webp" },
    { "key": "ssrn", "name": "SSRN", "cover": "/assets/img/covers/ssrn.jpeg" }
  ]
}
```

- [ ] **Step 6: Write `src/_data/publications.json`** (order within a year = order on the current site; author strings and venue texts match mockup `design-c-pages-v10.html`; before committing, compare each title, author list and venue against that mockup and the WordPress Publications page, and correct any difference other than the allowed edits)

```json
{
  "papers": [
    {
      "year": 2026,
      "title": "How to Do Things with a Keyword: A Cross-Cultural Analysis of the Meanings and Functions of ‘Values’ on Twitter",
      "authors": "Green, Avishai, Yuya Shibuya, Tommaso Trillò, Saki Mizoroki, Rebecca Scharlach, Blake Hallinan, Pyung Hwa Park, Elad Segev, Shaul Shenhav, and Limor Shifman.",
      "journal": "ics",
      "venue": "<mark class=\"review\" title=\"Add volume/issue/year?\">Information, Communication &amp; Society</mark>",
      "link": "https://www.tandfonline.com/doi/epdf/10.1080/1369118X.2026.2633222?needAccess=true",
      "download": "https://www.tandfonline.com/doi/pdf/10.1080/1369118X.2026.2633222"
    },
    {
      "year": 2026,
      "title": "Global Creator Culture? Converging Values and Generic Practices in YouTube Reviews",
      "authors": "Hallinan, Blake, Tommaso Trillò, Saki Mizoroki, Rebecca Scharlach, Pyung Hwa Park, Avishai Green, and Limor Shifman.",
      "journal": "jcmc",
      "venue": "Journal of Computer-Mediated Communication 31, no. 1 (2026): zmaf024",
      "link": "https://doi.org/10.1093/jcmc/zmaf024",
      "download": "https://academic.oup.com/jcmc/article-pdf/31/1/zmaf024/66391367/zmaf024.pdf"
    },
    {
      "year": 2025,
      "title": "Liking Without Borders? Authenticity and the Evaluation of Instagram Photo Genres",
      "authors": "Trillò, Tommaso, Blake Hallinan, Saki Mizoroki, Rebecca Scharlach, Pyung Hwa Park, Avishai Green, Naama Weiss Yaniv, and Limor Shifman.",
      "journal": "jcmc",
      "venue": "Journal of Computer-Mediated Communication 30, no. 4 (2025): zmaf008",
      "link": "https://academic.oup.com/jcmc/article/30/4/zmaf008/8153397",
      "download": "https://academic.oup.com/jcmc/article-pdf/30/4/zmaf008/63402860/zmaf008.pdf"
    },
    {
      "year": 2025,
      "title": "The Expression of Values on Social Media: An Analytical Framework",
      "authors": "Shifman, Limor, Tommaso Trillò, Blake Hallinan, Saki Mizoroki, Avishai Green, Rebecca Scharlach, and Paul Frosh.",
      "journal": "nms",
      "venue": "<mark class=\"review\" title=\"Add volume/issue/year?\">New Media and Society</mark>",
      "link": "https://journals.sagepub.com/doi/full/10.1177/14614448241307035",
      "download": "https://journals.sagepub.com/doi/reader/10.1177/14614448241307035"
    },
    {
      "year": 2025,
      "title": "Broadcasting the Good Mom: A Cross-national Analysis of Mom Vloggers and Their Audiences",
      "authors": "Mizoroki, Saki, Tommaso Trillò, Blake Hallinan, Rebecca Scharlach, Pyung Hwa Park, Avishai Green, and Limor Shifman.",
      "journal": "ics",
      "venue": "<mark class=\"review\" title=\"Add volume/issue/year?\">Information, Communication &amp; Society</mark>",
      "link": "https://www.tandfonline.com/doi/full/10.1080/1369118X.2025.2581012",
      "download": "https://www.tandfonline.com/doi/pdf/10.1080/1369118X.2025.2581012"
    },
    {
      "year": 2024,
      "title": "#Values for money? The neoliberal construction of “values” across Instagram language communities",
      "authors": "Trillò, Tommaso*, Avishai Green*.",
      "journal": "ijcs",
      "venue": "<mark class=\"review\" title=\"Add volume/issue/year?\">International Journal of Cultural Studies</mark>",
      "link": "https://journals.sagepub.com/doi/full/10.1177/13678779241257531",
      "download": "https://journals.sagepub.com/doi/epub/10.1177/13678779241257531"
    },
    {
      "year": 2024,
      "title": "A Few Hypocrites: Few-Shot Learning and Subtype Definitions for Detecting Hypocrisy Accusations in Online Climate Change Debates",
      "authors": "Corral, Paulina Garcia*, Avishai Green*, Hendrik Meyer*, Anke Stoll, Xiaoyue Yan, and Myrthe Reuver.",
      "journal": "cpss",
      "venue": "In Proceedings of the 4th Workshop on Computational Linguistics for the Political and Social Sciences: Long and short papers, pp. 45-60. 2024",
      "link": "https://arxiv.org/abs/2409.16807",
      "download": "https://arxiv.org/pdf/2409.16807"
    },
    {
      "year": 2023,
      "title": "“I Love This Photo, I Can Feel Their Hearts!” How Users Across the World Evaluate Social Media Portraiture",
      "authors": "Trillò, Tommaso, Blake Hallinan, Avishai Green, Bumsoo Kim, Saki Mizoroki, Rebecca Scharlach, Paul Frosh, and Limor Shifman.",
      "journal": "joc",
      "venue": "<mark class=\"review\" title=\"Add volume/issue/year?\">Journal of Communication</mark>",
      "link": "https://academic.oup.com/joc/article/73/3/235/7078537",
      "download": "https://academic.oup.com/joc/article-pdf/73/3/235/50757231/jqad009.pdf"
    },
    {
      "year": 2022,
      "title": "Three in a (Right-Wing) Boat: Media, Politicians, and the Public in the Age of Digital Communication",
      "authors": "Zoizner, Alon, Keren Tsuriel, Dror K. Markus, Vered Porzycki, Guy Mor-Lan, Avishai Green, Effi Levi et al.",
      "journal": "routledge",
      "venue": "In The Elections in Israel, 2019–2021, pp. 259-282. Routledge, 2022",
      "link": "https://www.taylorfrancis.com/chapters/edit/10.4324/9781003267911-15/three-right-wing-boat-alon-zoizner-keren-tsuriel-dror-markus-vered-porzycki-guy-mor-lan-avishai-green-effi-levi-yariv-tsfati-israel-waismel-manor-tamir-sheafer-shaul-shenhav",
      "download": "https://www.researchgate.net/profile/Keren-Tsuriel/publication/376830959_Three_in_a_Right-Wing_Boat_Media_Politicians_and_the_Public_in_the_Age_of_Digital_Communication_1/links/658b2aad2468df72d3db2e44/Three-in-a-Right-Wing-Boat-Media-Politicians-and-the-Public-in-the-Age-of-Digital-Communication-1.pdf"
    },
    {
      "year": 2019,
      "title": "Speaking Bullshit to Power: Populism and the Rhetoric of Bullshit",
      "authors": "Green, Avishai.",
      "journal": "ssrn",
      "venue": "SSRN Electronic Journal. doi:10.2139/ssrn.3382161",
      "link": "https://papers.ssrn.com/sol3/papers.cfm?abstract_id=3382161",
      "download": "/assets/papers/ssrn-3382161.pdf"
    }
  ]
}
```

- [ ] **Step 7: Append a data sanity test to `tests/build.test.js`** (put the three `import` lines with the other imports at the top of the file)

```js
import site from "../src/_data/site.json" with { type: "json" };
import pubs from "../src/_data/publications.json" with { type: "json" };
import journals from "../src/_data/journals.json" with { type: "json" };
```

```js
test("data files are consistent", () => {
  assert.equal(pubs.papers.length, 10);
  const keys = new Set(journals.journals.map((j) => j.key));
  for (const p of pubs.papers) assert.ok(keys.has(p.journal), `unknown journal ${p.journal}`);
  assert.equal(site.contact.length, 7);
  assert.ok(site.bio.includes("Quantitative"));
});
```

- [ ] **Step 8: Run tests, commit**

Run: `npm test` → PASS

```bash
git add src/_data tests/build.test.js
git commit -m "feat: site, homepage, journal and publication data"
```

---

### Task 8: Base layout, header, footer, styles and site script

**Files:**
- Create: `src/_includes/layouts/page.njk`, `src/_includes/partials/header.njk`, `src/_includes/partials/footer.njk`, `src/assets/css/site.css`, `src/assets/js/site.js`
- Modify: `src/_includes/layouts/base.njk` (replace), `tests/build.test.js` (append)

**Interfaces:**
- Consumes: `site`, `cv.file`.
- Produces: `layouts/base.njk` (front matter `title`, `nav` ∈ `home|about|projects|publications|updates|contact`) and `layouts/page.njk` (green band with `title`; `photo: true` puts the photo beside the text). CSS classes later tasks use: `.band`, `.tband`, `.sub`, `.body`, `.prose`, `.with-photo`, `.lower`, `.news`, `.item`, `.more`, `.card`, `.lbl`, `.xw`, `.grid9`, `.reading`, `.book`, `.x`, `.follow`, `.lpost`, `.lhead`, `.ltext`, `.limg`, `.pubs`, `.note`, `.year`, `.pub`, `.cov`, `.ttl`, `.auth`, `.ven`, `.btns`, `.feed`, `.post`, `.date`, `.embed`, `.linkbtn`, `.contact`, `.back`, `mark.review`.

- [ ] **Step 1: Append failing layout test to `tests/build.test.js`**

```js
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
```

- [ ] **Step 2: Run to verify fail**

Run: `npm test`
Expected: FAIL on "layout has header menu…".

- [ ] **Step 3: Write `src/_includes/partials/header.njk`**

```njk
<header class="site-header">
  <a class="name" href="/">{{ site.name }}</a>
  <button class="menu-btn" aria-expanded="false" aria-controls="nav" aria-label="Menu">☰</button>
  <nav id="nav">
    <a href="/about/"{% if nav == "about" %} class="cur"{% endif %}>About</a>
    <a href="/projects/"{% if nav == "projects" %} class="cur"{% endif %}>Projects</a>
    <a href="/publications/"{% if nav == "publications" %} class="cur"{% endif %}>Publications</a>
    <a href="{{ cv.file }}">CV</a>
    <a href="/updates/"{% if nav == "updates" %} class="cur"{% endif %}>Updates</a>
    <a href="/contact/"{% if nav == "contact" %} class="cur"{% endif %}>Contact</a>
  </nav>
</header>
```

- [ ] **Step 4: Write `src/_includes/partials/footer.njk`**

```njk
<footer class="site-footer"><div class="inner">
  <span>{{ site.name }}</span>
  <span>{% for l in site.links %}<a href="{{ l.url }}{% if l.url == 'mailto:' %}{{ site.email }}{% endif %}">{{ l.label }}</a>{% endfor %}</span>
</div></footer>
```

- [ ] **Step 5: Replace `src/_includes/layouts/base.njk`**

```njk
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{% if title %}{{ title }} | {% endif %}{{ site.name }}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,600;1,9..144,400&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/assets/css/site.css">
  {% if site.goatcounter %}<script data-goatcounter="https://{{ site.goatcounter }}.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>{% endif %}
</head>
<body>
  {% include "partials/header.njk" %}
  <main>{{ content | safe }}</main>
  {% include "partials/footer.njk" %}
  <script src="/assets/js/site.js" defer></script>
</body>
</html>
```

- [ ] **Step 6: Write `src/_includes/layouts/page.njk`**

```njk
---
layout: layouts/base.njk
---
<div class="tband"><div class="inner"><h1>{{ title }}</h1></div></div>
<div class="body">
  {% if photo %}
  <div class="with-photo"><div class="prose">{{ content | safe }}</div><img class="photo" src="/assets/img/avishai.png" alt="Avishai Green"></div>
  {% else %}
  <div class="prose">{{ content | safe }}</div>
  {% endif %}
</div>
```

- [ ] **Step 7: Write `src/assets/js/site.js`**

```js
if (new URLSearchParams(location.search).has("review")) {
  document.documentElement.classList.add("review");
  for (const a of document.querySelectorAll('a[href^="/"]')) {
    const u = new URL(a.href);
    if (!u.pathname.endsWith("/")) continue;
    a.href = u.pathname + "?review" + u.hash;
  }
}
const btn = document.querySelector(".menu-btn");
if (btn) {
  btn.addEventListener("click", () => {
    const open = document.querySelector(".site-header").classList.toggle("open");
    btn.setAttribute("aria-expanded", String(open));
  });
}
```

- [ ] **Step 8: Write `src/assets/css/site.css`**

```css
* { box-sizing: border-box; }
body { margin: 0; font-family: Inter, system-ui, sans-serif; background: #f3f1ea; color: #1d1d1b; }
a { color: inherit; text-decoration: none; }
img { max-width: 100%; }
.photo { object-fit: cover; object-position: center 20%; display: block; }

/* header / footer */
.site-header { max-width: 1080px; margin: 0 auto; display: flex; justify-content: space-between; align-items: center; padding: 20px 40px; gap: 16px; }
.site-header .name { font-family: Fraunces, Georgia, serif; font-size: 23px; font-weight: 600; }
.site-header nav a { font-size: 14.5px; margin-left: 20px; padding-bottom: 3px; }
.site-header nav a.cur { border-bottom: 2px solid #18392b; font-weight: 600; }
.menu-btn { display: none; font-size: 22px; background: none; border: 0; cursor: pointer; color: #18392b; }
.site-footer { border-top: 1px solid #e0dccf; }
.site-footer .inner { max-width: 1080px; margin: 0 auto; padding: 22px 40px 40px; display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; font-size: 13.5px; color: #6f6a5c; }
.site-footer .inner a { margin-left: 16px; }

/* bands */
.band { background: #18392b; color: #f3f1ea; }
.band .inner { max-width: 1080px; margin: 0 auto; display: grid; grid-template-columns: 1fr 240px; gap: 56px; padding: 60px 40px; align-items: center; }
.band h1 { font-family: Fraunces, Georgia, serif; font-weight: 400; font-size: 52px; margin: 0 0 18px; color: #e9c46a; }
.band p { font-size: 18px; line-height: 1.7; color: #dfe6e1; margin: 0 0 22px; }
.band .links a { font-size: 14px; margin-right: 16px; color: #e9c46a; border-bottom: 1px solid rgba(233,196,106,.4); }
.band img { width: 240px; height: 300px; border-radius: 4px; }
.tband { background: #18392b; }
.tband .inner { max-width: 1080px; margin: 0 auto; padding: 40px 40px 36px; }
.tband h1 { font-family: Fraunces, Georgia, serif; font-weight: 400; font-size: 46px; margin: 0; color: #e9c46a; }
.tband .sub { color: #cfd8d2; font-size: 15px; margin: 0 0 8px; }

/* inner pages */
.body { max-width: 1080px; margin: 0 auto; padding: 44px 40px 64px; }
.prose { max-width: 720px; font-size: 18px; line-height: 1.75; }
.prose p { margin: 0 0 1.1em; }
.prose h2 { font-family: Fraunces, Georgia, serif; font-size: 28px; font-weight: 600; margin: 1.6em 0 .5em; }
.prose h2:first-child { margin-top: 0; }
.prose a { color: #18392b; border-bottom: 1px solid #b9c7be; }
.prose img { border-radius: 6px; margin: 8px 0; }
.with-photo { display: grid; grid-template-columns: 1fr 260px; gap: 56px; align-items: start; }
.with-photo img { width: 260px; height: 320px; border-radius: 4px; }
.back { display: inline-block; font-size: 15px; font-weight: 600; color: #18392b; margin-bottom: 18px; }

/* home */
.lower { max-width: 1080px; margin: 0 auto; display: grid; grid-template-columns: 1.6fr 1fr; gap: 48px; padding: 44px 40px 64px; }
.lower h2 { font-family: Fraunces, Georgia, serif; font-size: 26px; margin: 0 0 10px; font-weight: 600; }
.news a.item { font-size: 17px; padding: 12px 0; border-bottom: 1px dashed #cfcabb; display: flex; gap: 18px; }
.news a.item span { color: #8a826e; font-size: 14.5px; min-width: 100px; }
.news .more { display: inline-block; margin-top: 14px; font-size: 15px; color: #18392b; font-weight: 600; }
.card { background: #fff; border-radius: 6px; padding: 18px 20px; margin-bottom: 14px; }
.card .lbl { display: block; font-size: 13px; color: #666; margin-bottom: 8px; }
.xw { display: flex; gap: 18px; align-items: center; }
.xw .lbl { margin: 0 0 2px; }
.grid9 { display: grid; grid-template-columns: repeat(3, 18px); gap: 2px; }
.grid9 i { width: 18px; height: 18px; background: #fff; border: 1.5px solid #222; display: block; }
.grid9 i.k { background: #222; }
.xw b { font-family: Fraunces, Georgia, serif; font-size: 38px; line-height: 1; }
.card.reading[hidden] { display: none; }
.book { display: flex; gap: 14px; align-items: center; }
.book img { width: 54px; height: 82px; object-fit: cover; border-radius: 2px; box-shadow: 0 1px 4px rgba(0,0,0,.25); }
.book .t { font-family: Fraunces, Georgia, serif; font-size: 18px; font-weight: 600; line-height: 1.25; }
.book .au { font-size: 14px; color: #555; margin-top: 3px; }
.follow { display: inline-block; margin-top: 10px; font-size: 14px; font-weight: 600; color: #18392b; }
.x .twitter-tweet { margin: 0 !important; }
.lpost { display: block; border: 1px solid #e1e8ed; border-radius: 12px; padding: 12px 14px; }
.lhead { display: flex; gap: 10px; align-items: center; margin-bottom: 8px; }
.lhead .ico { width: 26px; height: 26px; flex: none; color: #0A66C2; }
.lhead b { display: block; font-size: 14.5px; }
.lhead small { color: #666; font-size: 12.5px; }
.ltext { font-size: 14.5px; line-height: 1.45; margin: 0 0 10px; white-space: pre-line; display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }
.limg { width: 100%; height: 130px; object-fit: cover; border-radius: 8px; display: block; }
#gr_custom_widget_1 { display: none; }

/* publications */
.pubs { max-width: 860px; }
.pubs .note { font-size: 14px; color: #6f6a5c; margin: 0 0 28px; }
.year { display: grid; grid-template-columns: 90px 1fr; gap: 20px; padding: 22px 0; border-top: 1px solid #ddd8ca; }
.year > h2 { font-family: Fraunces, Georgia, serif; font-size: 26px; font-weight: 600; margin: 0; color: #18392b; }
.pub { margin-bottom: 26px; display: grid; grid-template-columns: 72px 1fr; gap: 18px; align-items: start; }
.pub:last-child { margin-bottom: 0; }
.pub img.cov { width: 72px; height: 100px; object-fit: cover; border-radius: 2px; box-shadow: 0 1px 4px rgba(0,0,0,.2); background: #fff; }
.pub .ttl { font-family: Fraunces, Georgia, serif; font-size: 19px; font-weight: 600; line-height: 1.35; margin-bottom: 4px; }
.pub .auth { font-size: 14.5px; color: #4a463c; line-height: 1.55; }
.pub .auth b { color: #1d1d1b; }
.pub .ven { font-size: 14.5px; color: #4a463c; font-style: italic; margin-top: 2px; }
.btns { margin-top: 8px; display: flex; gap: 8px; }
.btns a { font-size: 12.5px; font-weight: 600; border: 1px solid #18392b; color: #18392b; border-radius: 99px; padding: 3px 12px; }
.btns a.fill { background: #18392b; color: #f3f1ea; }

/* updates */
.feed { max-width: 760px; }
.post { padding: 26px 0; border-top: 1px solid #ddd8ca; }
.post:first-child { border-top: 0; padding-top: 0; }
.post .date { font-size: 14px; color: #8a826e; margin-bottom: 4px; }
.post h2 { font-family: Fraunces, Georgia, serif; font-size: 25px; font-weight: 600; margin: 0 0 10px; }
.post .prose { font-size: 17px; }
.prose a.embed, a.embed { display: grid; grid-template-columns: 220px 1fr; background: #fff; border: 1px solid #ddd8ca; border-radius: 8px; overflow: hidden; margin: 6px 0 1em; }
.embed img { width: 100%; height: 100%; min-height: 150px; object-fit: cover; display: block; margin: 0; border-radius: 0; }
.embed .em-body { padding: 16px 18px; display: block; }
.embed .em-src { display: block; font-size: 12.5px; text-transform: uppercase; letter-spacing: .08em; color: #8a826e; margin-bottom: 6px; }
.embed .em-ttl { display: block; font-family: Fraunces, Georgia, serif; font-size: 19px; font-weight: 600; line-height: 1.3; color: #1d1d1b; margin-bottom: 6px; }
.embed .em-desc { display: block; font-size: 15px; line-height: 1.5; color: #555; }
.prose a.linkbtn, a.linkbtn { display: inline-flex; font-size: 14.5px; background: #fff; border: 1px solid #ddd8ca; border-radius: 6px; padding: 8px 12px; color: #18392b; }

/* contact */
.prose:has(.contact) { max-width: none; }
.contact { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; max-width: 860px; }
.prose .contact a { background: #fff; border-radius: 6px; padding: 18px 20px; border: 0; border-top: 3px solid #18392b; color: inherit; line-height: 1.4; }
.contact a .ico { width: 30px; height: 30px; display: block; margin-bottom: 10px; }
.contact a b { display: block; font-family: Fraunces, Georgia, serif; font-size: 19px; margin-bottom: 4px; }
.contact a .detail { font-size: 13.5px; color: #6f6a5c; }

/* review marks: invisible unless ?review */
mark.review { background: none; color: inherit; }
html.review mark.review { background: #fff1a8; outline: 1px solid #e3c94c; }
html.review mark.review::after { content: " [" attr(title) "]"; font-size: .75em; color: #8a6d00; font-style: normal; }

/* phones */
@media (max-width: 760px) {
  .site-header { padding: 16px 20px; flex-wrap: wrap; }
  .menu-btn { display: block; }
  .site-header nav { display: none; width: 100%; }
  .site-header.open nav { display: flex; flex-direction: column; }
  .site-header nav a { margin: 0; padding: 10px 0; border-top: 1px solid #e0dccf; }
  .band .inner, .with-photo, .lower { grid-template-columns: 1fr; gap: 28px; padding-left: 20px; padding-right: 20px; }
  .band h1 { font-size: 40px; }
  .band img, .with-photo img { width: 100%; max-width: 320px; height: auto; }
  .tband .inner, .body { padding-left: 20px; padding-right: 20px; }
  .tband h1 { font-size: 36px; }
  .year { grid-template-columns: 1fr; gap: 10px; }
  .contact { grid-template-columns: 1fr 1fr; }
  .prose a.embed, a.embed { grid-template-columns: 1fr; }
  .embed img { height: 180px; }
}
```

- [ ] **Step 9: Run tests**

Run: `npm test`
Expected: PASS (the temporary `index.njk` already uses `layouts/base.njk`).

- [ ] **Step 10: Commit**

```bash
git add src/_includes src/assets/css src/assets/js/site.js tests/build.test.js
git commit -m "feat: base layout, header, footer, styles, review mode and mobile menu"
```

---

### Task 9: Home page

**Files:**
- Create: `src/assets/js/goodreads.js`
- Modify: `src/index.njk` (replace), `tests/build.test.js` (append)

**Interfaces:**
- Consumes: `site`, `home`, `previews`, `collections.updates` (populated in Task 12; the update-list assertions are added there), filters `newestFirst`, `head`, `shortDate`, `tweetUrl`, icon `icons/linkedin.svg`.
- Produces: `/index.html`.

- [ ] **Step 1: Append failing test**

```js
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
```

- [ ] **Step 2: Run to verify fail**

Run: `npm test` → FAIL on the new test.

- [ ] **Step 3: Replace `src/index.njk`**

```njk
---
layout: layouts/base.njk
permalink: /
nav: home
---
<div class="band"><div class="inner">
  <div>
    <h1>Welcome!</h1>
    <p>{{ site.bio }}</p>
    <div class="links">{% for l in site.links %}<a href="{{ l.url }}{% if l.url == 'mailto:' %}{{ site.email }}{% endif %}">{{ l.label }}</a>{% endfor %}</div>
  </div>
  <img class="photo" src="/assets/img/avishai.png" alt="Avishai Green">
</div></div>

<div class="lower">
  <div class="news">
    <h2>Updates</h2>
    {% for post in collections.updates | newestFirst | head(3) %}
    <a class="item" href="{{ post.url }}"><span>{{ post.date | shortDate }}</span>{{ post.data.title }}</a>
    {% endfor %}
    <a class="more" href="/updates/">All updates →</a>
  </div>

  <div>
    <div class="card xw">
      <div class="grid9"><i></i><i class="k"></i><i></i><i></i><i></i><i></i><i></i><i class="k"></i><i></i></div>
      <div><span class="lbl">NYT Crossword Streak</span><b data-streak-start="{{ home.streak_start }}"></b> days</div>
    </div>

    <div class="card reading" hidden>
      <span class="lbl">📚 Reading:</span>
      <a class="book" id="book" target="_blank" rel="noopener">
        <img id="book-cover" alt="">
        <div><div class="t" id="book-title"></div><div class="au" id="book-author"></div></div>
      </a>
    </div>

    {% if home.watching %}
    <div class="card"><span class="lbl">📺 Watching:</span><div>{{ home.watching }}</div></div>
    {% endif %}

    {% if home.latest_tweet %}
    <div class="card x">
      <span class="lbl">On X</span>
      <blockquote class="twitter-tweet" data-conversation="none" data-dnt="true" data-width="300"><a href="{{ home.latest_tweet | tweetUrl }}">View on X</a></blockquote>
      <a class="follow" href="https://x.com/AvishaiGreen">@avishaigreen on X →</a>
    </div>
    {% endif %}

    {% if home.latest_linkedin %}
    {% set lp = previews[home.latest_linkedin] %}
    <div class="card lin">
      <span class="lbl">On LinkedIn</span>
      {% if lp %}
      <a class="lpost" href="{{ home.latest_linkedin }}" target="_blank" rel="noopener">
        <div class="lhead">{% include "icons/linkedin.svg" %}<div><b>{{ site.name }}</b>{% if lp.published %}<small>{{ lp.published | shortDate }}</small>{% endif %}</div></div>
        <p class="ltext">{{ lp.description }}</p>
        {% if lp.image %}<img class="limg" src="{{ lp.image }}" alt="" loading="lazy">{% endif %}
      </a>
      <a class="follow" href="https://www.linkedin.com/in/avishai-green-b92696a7/">Avishai Green on LinkedIn →</a>
      {% else %}
      <a class="follow" href="{{ home.latest_linkedin }}">Avishai Green on LinkedIn →</a>
      {% endif %}
    </div>
    {% endif %}
  </div>
</div>

<div id="gr_custom_widget_1"></div>
<script src="/assets/js/goodreads.js"></script>
<script src="https://www.goodreads.com/review/custom_widget/151519050.currently-reading?cover_position=left&cover_size=small&num_books=1&order=d&shelf=currently-reading&show_author=1&show_cover=1&show_rating=0&show_review=0&show_tags=0&show_title=1&sort=date_added&widget_bg_transparent=1&widget_id=1" onload="renderGoodreads()"></script>
<script type="module" src="/assets/js/streak.js"></script>
<script async src="https://platform.twitter.com/widgets.js" charset="utf-8"></script>
```

- [ ] **Step 4: Write `src/assets/js/goodreads.js`**

```js
function renderGoodreads() {
  if (typeof widget_code === "undefined") return;
  const src = document.getElementById("gr_custom_widget_1");
  src.innerHTML = widget_code;
  const img = src.querySelector(".gr_custom_book_container_1 img");
  const title = src.querySelector(".gr_custom_title_1 a");
  const author = src.querySelector(".gr_custom_author_1 a");
  if (!title) return;
  document.getElementById("book-title").textContent = title.textContent.trim();
  document.getElementById("book-author").textContent = author ? "by " + author.textContent.trim() : "";
  document.getElementById("book").href = title.href;
  if (img) document.getElementById("book-cover").src = img.src.replace(/\._S[XY]\d+_/, "._SY240_");
  document.querySelector(".card.reading").hidden = false;
}
```

- [ ] **Step 5: Run tests**

Run: `npm test` → PASS.

- [ ] **Step 6: Fill previews and look at the page**

Run: `npm run previews` (expect `ok` or `kept (reason)` per URL; at this point only the LinkedIn URL is collected), then `npm run serve` and open http://localhost:8080/ in the browser pane. Check: the streak shows today's count (1,147 on 2026-11-28), the Reading card shows a cover, the tweet renders, the LinkedIn card shows text and image.

- [ ] **Step 7: Commit**

```bash
git add src/index.njk src/assets/js/goodreads.js src/_data/previews.json tests/build.test.js
git commit -m "feat: home page with streak, Goodreads, X and LinkedIn cards"
```

---

### Task 10: About, Projects and Contact pages

**Files:**
- Create: `src/about.md`, `src/projects.md`, `src/contact.njk`
- Modify: `tests/build.test.js` (append)

**Interfaces:**
- Consumes: `layouts/page.njk`, `site.contact`, `site.email`, icons.
- Produces: `/about/`, `/projects/`, `/contact/`.

Source text: the WordPress About and Projects pages (`posts.json`/`pages.json` from the WordPress public API, `https://public-api.wordpress.com/rest/v1.1/sites/greenavishai.wordpress.com/posts/?type=page`). The Markdown below already holds that text with the allowed spelling fixes. Before committing, diff it word-for-word against the WordPress text and fix any difference that isn't an allowed edit or a mark.

- [ ] **Step 1: Append failing tests**

```js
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
```

- [ ] **Step 2: Run to verify fail**

Run: `npm test` → FAIL on the three new tests.

- [ ] **Step 3: Write `src/about.md`**

```md
---
layout: layouts/page.njk
title: About
nav: about
photo: true
permalink: /about/
---
<mark class="review" title="Outdated? You are now at Dartmouth">I’m Avishai. I’m a Political Science doctoral candidate at the Hebrew University of Jerusalem.</mark>

<mark class="review" title="Outdated?">I’m a doctoral researcher in the ERC-funded project <em>“How Varieties of Nationalism Shape our Polarized Politics”</em>, led by Prof. Noam Gidron.</mark>

Before, I was a doctoral researcher in the ERC-funded project *[DigitalValues – The Construction of Values in Digital Spheres,](https://digitalvalues.huji.ac.il/)* led by Prof. Limor Shifman.

<mark class="review" title="Outdated: the fellowship has started">Next year, I will begin a postdoctoral research fellowship at Dartmouth.</mark>

My research focuses on values in political communication, particularly truthfulness, sincerity, and authenticity. Methodologically, I employ Natural Language Processing (NLP) text-analysis as well as qualitative methods in studying both <mark class="review" title="users’ / politicians’?">regular user’s social media posts and politician’s speeches</mark>.
```

- [ ] **Step 4: Write `src/projects.md`**

```md
---
layout: layouts/page.njk
title: Projects
nav: projects
permalink: /projects/
---
## Populism & Truthfulness

I’ve long been interested in two defining strands of the era we live in: post-truth politics, the rise of populism — and the connection between them.

For my BA thesis, I authored “*[Speaking Bullshit to Power: Populism and the Rhetoric of Bullshit](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=3382161)*“, a theoretical investigation into the possible connections between populist rhetoric and <mark class="review" title="missing “of”?">a lack concern with the Truth</mark>.

During my MA, I set out to examine these theory-driven hypotheses empirically. My Master’s thesis, “*Telling it Like it Isn’t: Populism and Truthfulness – Embracing Sincerity, Abandoning Accuracy?*”, was a Supervised Machine Learning (SML) study of rhetorical appeals to sincerity and accuracy in populist political speech.

During my PhD, I expanded the scope of this project into a working paper, now under review.

## “Values” in Social Media

My PhD dissertation, ***What We Value When We Post About Values: The Construction of Political Values Through Social Media Discourse***, <mark class="review" title="“carried out”?">has been carried in conjunction with</mark> my role as a researcher in the [Digital Values](https://digitalvalues.huji.ac.il/) lab. In this context, I have led two comparative multilingual studies into how the term *“values”* is constructed and used on social media in English, German, Italian, Japanese, and Korean.

On Instagram, <mark class="review" title="missing “I”? tense?">Tommaso Trillò and co-write</mark> “<mark class="review" title="Title differs from Publications page">[*#Values for money? The visual and cultural construction of a keyword across Instagram language communities*](https://journals.sagepub.com/doi/full/10.1177/13678779241257531)</mark>”. On the photo-sharing platform, we found that the term “values” is used not for ethical or political arguments, but rather as a marketing tool in line with the platform’s consumerist ethos.

In a second, team-authored paper (<mark class="review" title="Published in 2026 (How to Do Things with a Keyword)">currently under review</mark>), which I led, we conducted a similar investigation using a large Twitter corpus — and found substantially different results.

## Hypocrisy Accusations

<mark class="review" title="“have led”?">My study of political values and my interest in the political perceptions of (dis)honesty has led me</mark> to study allegations of hypocrisy in political speech. I’ve been motivated by the recognition that accusations of hypocrisy are ubiquitous in political discourse and by a fundamental question: <mark class="review" title="extra “is”">is our shared preoccupation with hypocrisy is good or bad for democratic debate?</mark>

A collaboration that began at the 2023 International Communication Association (ICA) conference hackathon led me and an international team of researchers — Myrthe Reuver, Paulina Garcia Corral, Hendrik Meyer, Anke Stoll, and Xiaoyue Yan — to produce <mark class="review" title="comma after the title?">*[“A Few Hypocrites](https://arxiv.org/abs/2409.16807)*” a methodological paper</mark> comparing GPT-4 and LLaMA-based few-shot classifiers for hypocrisy detection (published in the proceedings of the 4th Workshop on Computational Linguistics for the Political and Social Sciences).

<mark class="review" title="Still current?">As part of my PhD project, I am working on a solo paper</mark> in which I utilize NLP tools in order to study <mark class="review" title="“accusations”?">partisan accusation of hypocrisy</mark> on American Twitter.
```

- [ ] **Step 5: Write `src/contact.njk`**

```njk
---
layout: layouts/page.njk
title: Contact
nav: contact
permalink: /contact/
---
<div class="contact">
  {% for c in site.contact %}
  <a href="{{ c.url }}{% if c.url == 'mailto:' %}{{ site.email }}{% endif %}"><span style="color:{{ c.color }}">{% include "icons/" + c.icon + ".svg" %}</span><b>{{ c.label }}</b>{% if c.detail %}<span class="detail">{{ c.detail }}</span>{% endif %}</a>
  {% endfor %}
</div>
```

- [ ] **Step 6: Run tests → PASS. Open `/about/`, `/about/?review`, `/projects/?review` and `/contact/` in the browser pane to check layout, marks and icon colors.**

- [ ] **Step 7: Commit**

```bash
git add src/about.md src/projects.md src/contact.njk tests/build.test.js
git commit -m "feat: About, Projects and Contact pages with review marks"
```

---

### Task 11: Publications page

**Files:**
- Create: `src/publications.njk`
- Modify: `tests/build.test.js` (append)

**Interfaces:**
- Consumes: `publications.papers`, `journals.journals`, filters `groupByYear`, `findJournal`, `boldName`.

- [ ] **Step 1: Append failing test**

```js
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
```

- [ ] **Step 2: Run → FAIL**

- [ ] **Step 3: Write `src/publications.njk`**

```njk
---
layout: layouts/base.njk
title: Publications
nav: publications
permalink: /publications/
---
<div class="tband"><div class="inner"><h1>Publications</h1></div></div>
<div class="body"><div class="pubs">
  <p class="note">*Indicates both authors contributed equally</p>
  {% for group in publications.papers | groupByYear %}
  <div class="year"><h2>{{ group.year }}</h2><div>
    {% for p in group.items %}
    {% set j = p.journal | findJournal(journals.journals) %}
    <div class="pub">
      <img class="cov" src="{{ j.cover }}" alt="{{ j.name }}" loading="lazy">
      <div>
        <div class="ttl">{{ p.title }}</div>
        <div class="auth">{{ p.authors | boldName | safe }}</div>
        <div class="ven">{{ p.venue | safe }}</div>
        <div class="btns">
          {% if p.link %}<a href="{{ p.link }}" target="_blank" rel="noopener">Link</a>{% endif %}
          {% if p.download %}<a class="fill" href="{{ p.download }}" target="_blank" rel="noopener">Download</a>{% endif %}
        </div>
      </div>
    </div>
    {% endfor %}
  </div></div>
  {% endfor %}
</div></div>
```

- [ ] **Step 4: Run → PASS. Compare the page side by side with the WordPress Publications page in the browser pane.**

- [ ] **Step 5: Commit**

```bash
git add src/publications.njk tests/build.test.js
git commit -m "feat: publications page generated from data with journal covers"
```

---

### Task 12: Updates (posts, archive, single page)

**Files:**
- Create: `src/updates/updates.11tydata.js`, `src/_includes/layouts/post.njk`, `src/updates.njk`, seven posts in `src/updates/`
- Modify: `tests/build.test.js` (append)

**Interfaces:**
- Produces: `collections.updates` (tag `updates`), pages `/updates/` and `/updates/<slug>/` where slug = file name without the date prefix. Front matter per post: `title`, `date`, optional `image`.

Two posts share 2025-10-16. On WordPress the Oxford post was published after the ECPR post, so they get times (`16:47` and `16:31`) to keep that order.

- [ ] **Step 1: Append failing test**

```js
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
```

- [ ] **Step 2: Run → FAIL**

- [ ] **Step 3: Write `src/updates/updates.11tydata.js`** (JS, so the date prefix can be stripped from the URL)

```js
export default {
  layout: "layouts/post.njk",
  tags: "updates",
  nav: "updates",
  permalink: (data) => `/updates/${data.page.fileSlug.replace(/^\d{4}-\d{2}-\d{2}-/, "")}/`,
};
```

- [ ] **Step 4: Write `src/_includes/layouts/post.njk`**

```njk
---
layout: layouts/base.njk
---
<div class="tband"><div class="inner">
  <p class="sub">{{ page.date | readableDate }}</p>
  <h1 style="font-size:40px">{{ title }}</h1>
</div></div>
<div class="body">
  <a class="back" href="/updates/">← All updates</a>
  <div class="prose">
    {% if image %}<img src="{{ image }}" alt="">{% endif %}
    {{ content | safe }}
  </div>
</div>
```

- [ ] **Step 5: Write `src/updates.njk`**

```njk
---
layout: layouts/base.njk
title: Updates
nav: updates
permalink: /updates/
---
<div class="tband"><div class="inner"><h1>Updates</h1></div></div>
<div class="body"><div class="feed">
  {% for post in collections.updates | newestFirst %}
  <article class="post">
    <div class="date">{{ post.date | readableDate }}</div>
    <h2><a href="{{ post.url }}">{{ post.data.title }}</a></h2>
    <div class="prose">
      {% if post.data.image %}<img src="{{ post.data.image }}" alt="">{% endif %}
      {{ post.content | safe }}
    </div>
  </article>
  {% endfor %}
</div></div>
```

- [ ] **Step 6: Write the seven posts** (text verbatim from WordPress with the allowed spelling fixes)

`src/updates/2026-11-10-spoke-to-the-dartmouth-about-israeli-election.md`:
```md
---
title: Spoke to The Dartmouth about Israeli election
date: 2026-11-10
---
<mark class="review" title="Missing verb?">Dartmouth’s student newspaper about</mark> the heterogeneous nature of any potential Eisenkot coalition, some of the topics they agree on, and why some voters (such as myself) were motivated to fly back from abroad to vote against the Netanyahu government.

https://www.thedartmouth.com/article/2026/11/hubbard-olds-israeli-dartmouth-community-members-reflect-on-countrys-political-climate-following-inconclusive-national-elections-results
```

`src/updates/2026-05-16-neukom-2026-fellow.md`:
```md
---
title: Neukom 2026 Fellow!
date: 2026-05-16
---
![](/uploads/2026/05/neukom.png)

https://neukom.dartmouth.edu/research/neukom-postdoctoral-fellows/class-2026
```

`src/updates/2025-10-16-participated-in-oxford-llms-workshop.md`:
```md
---
title: Participated in Oxford LLMs Workshop
date: 2025-10-16T16:47:00+03:00
---
Was a really great experience learning about cutting edge research on LLMs in social science and interacting with brilliant colleagues from around the world

![](/uploads/2025/10/oxford-1.jpg)

![](/uploads/2025/10/oxford-2.png)
```

`src/updates/2025-10-16-presented-at-ecpr-2025-thessaloniki.md`:
```md
---
title: Presented at ECPR 2025 @ Thessaloniki!
date: 2025-10-16T16:31:00+03:00
---
Enjoyed presenting working papers on 1) Populism & Truthfulness, 2) Hypocrisy accusations on American Twitter. Was great to get feedback & attend fascinating talks by brilliant colleagues!

![](/uploads/2025/10/ecpr.png)
```

`src/updates/2025-08-07-accepted-to-ecpr-2025-thessaloniki.md`:
```md
---
title: Accepted to ECPR 2025 @ Thessaloniki!
date: 2025-08-07
---
Will be presenting at two panels:

1. [Framing and Political Persuasion Strategies](https://ecpr.eu/Events/Event/PanelDetails/16452)
    - Polytechnic School, Floor: 2, Room: Wing B 1(301)
    - Tuesday 10:45 – 12:30 EEST (26/08/2025)
2. [Affective Polarization and Democratic Norms](https://ecpr.eu/Events/Event/PanelDetails/16401)
    - Theology Building, Room: Lecture room D, floor 3
    - Wednesday 15:45 – 17:30 EEST (27/08/2025)
```

`src/updates/2025-08-05-got-accepted-to-oxford-llms-workshop-for-social-science-researchers.md`:
```md
---
title: Got accepted to Oxford LLMs Workshop for Social Science researchers!
date: 2025-08-05
---
Looking forward to attending on September 22-26th!

https://llmsforsocialscience.net/posts/materials/

![](/uploads/2025/08/llms-logo.jpg)
```

`src/updates/2025-08-04-hello-world.md`:
```md
---
title: I have a website!
date: 2025-08-04
---
<mark class="review" title="Empty post: keep or delete?"></mark>
```

- [ ] **Step 7: Run → PASS**

Run: `npm test`. If only the home-list order fails, check the two 2025-10-16 `date` values.

- [ ] **Step 8: Refresh previews and look**

Run: `npm run previews` (now collects the Dartmouth, Neukom and Oxford LLMs URLs too), then `npm run serve`. In the browser pane open `/`, `/updates/`, and `/updates/spoke-to-the-dartmouth-about-israeli-election/`; the Dartmouth link should be a card with the article's image and headline.

- [ ] **Step 9: Commit**

```bash
git add src/updates src/updates.njk src/_includes/layouts/post.njk src/_data/previews.json tests/build.test.js
git commit -m "feat: updates archive, single pages and migrated posts"
```

---

### Task 13: Pages CMS configuration and how-to

**Files:**
- Create: `.pages.yml`, `docs/how-to-edit.md`
- Modify: `tests/build.test.js` (append)

**Interfaces:**
- Consumes: file paths and field names from Tasks 7, 10, 12. Every key in each JSON file is listed in `.pages.yml` (hidden where the user shouldn't edit it) so Pages CMS keeps it on save.

- [ ] **Step 1: Append failing test**

```js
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
```

- [ ] **Step 2: Run → FAIL**

- [ ] **Step 3: Write `.pages.yml`**

```yaml
media:
  input: src/uploads
  output: /uploads

content:
  - name: updates
    label: Updates
    type: collection
    path: src/updates
    filename: "{year}-{month}-{day}-{primary}.md"
    view:
      fields: [ title, date ]
      default:
        sort: date
        order: desc
    fields:
      - { name: title, label: Title, type: string, required: true }
      - { name: date, label: Date, type: date, required: true }
      - { name: image, label: Cover image (optional), type: image }
      - { name: body, label: Text, type: rich-text }

  - name: home
    label: Homepage
    type: file
    path: src/_data/home.json
    format: json
    fields:
      - { name: streak_start, label: Crossword streak start date, type: date }
      - { name: watching, label: Watching, type: string }
      - { name: latest_tweet, label: Latest tweet link, type: string }
      - { name: latest_linkedin, label: Latest LinkedIn post link, type: string }

  - name: publications
    label: Publications
    type: file
    path: src/_data/publications.json
    format: json
    fields:
      - name: papers
        label: Papers
        type: object
        list: true
        fields:
          - { name: year, label: Year, type: number }
          - { name: title, label: Title, type: string }
          - { name: authors, label: Authors, type: text }
          - { name: journal, label: Journal key (see Journals), type: string }
          - { name: venue, label: Venue details, type: string }
          - { name: link, label: Link address, type: string }
          - { name: download, label: Download address, type: string }

  - name: journals
    label: Journals
    type: file
    path: src/_data/journals.json
    format: json
    fields:
      - name: journals
        label: Journals
        type: object
        list: true
        fields:
          - { name: key, label: Key, type: string }
          - { name: name, label: Name, type: string }
          - { name: cover, label: Cover, type: image }

  - name: about
    label: About page
    type: file
    path: src/about.md
    fields:
      - { name: layout, type: string, hidden: true }
      - { name: title, type: string, hidden: true }
      - { name: nav, type: string, hidden: true }
      - { name: photo, type: boolean, hidden: true }
      - { name: permalink, type: string, hidden: true }
      - { name: body, label: Text, type: rich-text }

  - name: projects
    label: Projects page
    type: file
    path: src/projects.md
    fields:
      - { name: layout, type: string, hidden: true }
      - { name: title, type: string, hidden: true }
      - { name: nav, type: string, hidden: true }
      - { name: permalink, type: string, hidden: true }
      - { name: body, label: Text, type: rich-text }

  - name: site
    label: Bio, links and contact
    type: file
    path: src/_data/site.json
    format: json
    fields:
      - { name: name, label: Name, type: string }
      - { name: email, label: Email address, type: string }
      - { name: bio, label: Homepage bio, type: text }
      - { name: goatcounter, label: GoatCounter code, type: string }
      - name: links
        label: Links under the bio and in the footer
        type: object
        list: true
        fields:
          - { name: label, type: string }
          - { name: url, type: string }
      - name: contact
        label: Contact page cards
        type: object
        list: true
        fields:
          - { name: label, type: string }
          - { name: detail, type: string }
          - { name: url, type: string }
          - { name: icon, type: string, hidden: true }
          - { name: color, type: string, hidden: true }

  - name: cv
    label: CV
    type: file
    path: src/_data/cv.json
    format: json
    fields:
      - { name: file, label: CV PDF, type: file }
```

- [ ] **Step 4: Write `docs/how-to-edit.md`**

```md
# Editing your site

Bookmark https://app.pagescms.org, sign in with GitHub, and pick this repository.

## Add an update
1. Click **Updates**, then **Add an entry**.
2. Fill in Title and Date. Any past date works; the update takes its place in the timeline by date.
3. Write the text. Use the image button (or drag an image in) to add pictures.
4. To show a preview card for an article, put the article's address on its own line.
5. Click **Save**. The site updates about a minute later.

## Change the homepage cards
**Homepage** holds the crossword start date, Watching, the latest tweet link and the latest LinkedIn post link.
For tweets and LinkedIn posts, paste the post's address (on LinkedIn: "…" then "Copy link to post").

## Publications
**Publications** lists every paper. **Journals** sets each journal's cover once. A paper uses its journal's cover through its "Journal key" (ics, jcmc, nms, ijcs, cpss, joc, routledge, ssrn). For a new journal, add it under Journals first.

## CV
Open **CV**, upload the new PDF, and save.

## Review marks
Add `?review` to the end of a page's address (for example `/about/?review`) to see the marked passages in yellow, each with a note. To fix one, edit the text in the editor and remove the mark.

## Visitor stats
Your GoatCounter dashboard: https://YOUR-CODE.goatcounter.com (the code you chose when you signed up).
```

- [ ] **Step 5: Run the `humanizer` skill on `docs/how-to-edit.md`** and apply its edits (keep the steps and facts the same).

- [ ] **Step 6: Run → PASS, commit**

```bash
git add .pages.yml docs/how-to-edit.md tests/build.test.js
git commit -m "feat: Pages CMS editor configuration and how-to"
```

---

### Task 14: Deploy workflow and link checker

**Files:**
- Create: `.github/workflows/deploy.yml`, `scripts/check-links.mjs`

**Interfaces:**
- Produces: `npm run check-links` prints `BROKEN` lines (exit 1) for missing internal files and external 404/410/5xx, and `CHECK BY HAND` lines for 401/403/429/999 or timeouts (publishers that block scripts).

- [ ] **Step 1: Write `scripts/check-links.mjs`**

```js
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
  for (const m of readFileSync(f, "utf8").matchAll(/\s(?:href|src)="([^"#]+)/g)) {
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
```

- [ ] **Step 2: Run it against a fresh build**

Run: `npm run build && npm run check-links`
Expected: `0 broken`. Open every `CHECK BY HAND` address once in the browser pane (Taylor & Francis and SAGE are known to block scripts). Note any that really fail and report them to the user; don't guess replacement addresses.

- [ ] **Step 3: Write `.github/workflows/deploy.yml`**

```yaml
name: Build and deploy
on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm run previews
      - run: npm test
      - run: npm run build
      - uses: actions/upload-pages-artifact@v3
        with:
          path: _site
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

- [ ] **Step 4: Commit**

```bash
git add .github/workflows/deploy.yml scripts/check-links.mjs
git commit -m "ci: build, test and deploy to GitHub Pages; link checker"
```

---

### Task 15: Publish (the user does each step marked "user")

**Files:** possibly `src/_data/site.json` (GoatCounter code), content files (Step 6 fallback).

- [ ] **Step 1 (user):** Create or sign in to a GitHub account. Create a **public** repository named exactly `<username>.github.io`, with no README.
- [ ] **Step 2:** Add the remote and push. Git Credential Manager opens a GitHub sign-in window; **the user signs in**.

```bash
git remote add origin https://github.com/<username>/<username>.github.io.git
git push -u origin main
```

- [ ] **Step 3 (user, account setting):** In the repository: Settings → Pages → Source: **GitHub Actions**. Then Actions → "Build and deploy" → Run workflow.
- [ ] **Step 4:** When the run finishes (watch the Actions page in the browser pane), open `https://<username>.github.io/` and check Home, Publications, Updates, a single update and Contact. Read the `npm run previews` step in the run log: if LinkedIn shows `kept … HTTP 999` (or another refusal), tell the user the card is served from the copy fetched on this computer and will only change when they run `npm run previews` locally or LinkedIn stops blocking.
- [ ] **Step 5 (user):** Go to https://app.pagescms.org, sign in with GitHub, and install the Pages CMS GitHub app on this repository only.
- [ ] **Step 6:** With the user watching, open About in Pages CMS and check how the review marks look. If they show (highlighted or as visible tags): done. If the editor strips them: replace each `<mark class="review" title="NOTE">text</mark>` in content files with `text [[NOTE]]`, change `site.js` to wrap `[[…]]` in `<mark class="review">` when `?review` is on and remove them otherwise, add a test for that, commit, push, and check again.
- [ ] **Step 7:** In Pages CMS create an update titled "Test" dated today, save, confirm it appears on the live site, then delete it and confirm it's gone. Open About, change nothing, save; then `git pull` and `git log -p -1 -- src/about.md` to confirm the front matter (`layout`, `nav`, `photo`, `permalink`) and the marks survived.
- [ ] **Step 8 (user):** Create a GoatCounter account at https://www.goatcounter.com/signup and tell Claude the site code. Set `"goatcounter": "<code>"` in `src/_data/site.json`, then:

```bash
git add src/_data/site.json
git commit -m "feat: enable GoatCounter stats"
git push
```

Check that one visit appears in the GoatCounter dashboard.

---

### Task 16: Final checks and handover

- [ ] **Step 1:** `npm test` → all PASS. `npm run build && npm run check-links` → 0 broken; hand-check list opened.
- [ ] **Step 2:** In the browser pane, at desktop width and with `resize_window` preset `mobile`: Home, an update, Publications, Contact. The menu button opens and closes on mobile. Reset to `desktop` afterwards.
- [ ] **Step 3:** The streak shows the right count for today (start 2023-10-08).
- [ ] **Step 4:** Fallbacks: build locally with the Goodreads and Twitter script URLs temporarily changed to an invalid host; confirm the Reading card stays hidden and the X card shows "View on X"; then restore and rebuild. With `previews.json` temporarily `{}`, confirm the Dartmouth link shows as "↗ thedartmouth.com" and the LinkedIn card shows only its link; restore.
- [ ] **Step 5:** `/about/?review`, `/projects/?review`, `/publications/?review`, `/updates/?review` show yellow marks with notes; the same pages without `?review` show none.
- [ ] **Step 6:** Update the spec's status line to "built" and list anything that differed. Give the user the live address, the editor address, `docs/how-to-edit.md`, the hand-check results, and the switchover steps from spec section 10 (they decide when).
