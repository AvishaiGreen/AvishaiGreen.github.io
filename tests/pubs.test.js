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
