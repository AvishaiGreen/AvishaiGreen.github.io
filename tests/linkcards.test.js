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
  assert.match(out, /href="https:\/\/a\.com\/\?x=1&amp;y=2"/);
});

test("leaves relative bare links unchanged", () => {
  const html = `<p><a href="/about">/about</a></p>`;
  assert.equal(linkCards(html, {}), html);
});

test("firstCardImage: picture of the first link that becomes a card", async () => {
  const { firstCardImage } = await import("../src/_lib/linkcards.js");
  const V = "https://a.com/?x=1&y=2";
  const pv = { ...previews, [V]: { title: "t", image: "https://img/v.png", host: "a.com" } };
  assert.equal(firstCardImage(`<p>Hi</p>\n<p><a href="${U}">${U}</a></p>`, pv), "https://img/x.png");
  assert.equal(firstCardImage(`<p><a href="https://a.com/?x=1&amp;y=2">https://a.com/?x=1&amp;y=2</a></p>`, pv), "https://img/v.png");
  assert.equal(firstCardImage(`<p>See <a href="${U}">${U}</a> now</p>`, pv), "", "inline link is not a card");
  assert.equal(firstCardImage(`<p><a href="https://b.com/">https://b.com/</a></p>`, pv), "", "no preview");
  assert.equal(firstCardImage(undefined, pv), "");
});
