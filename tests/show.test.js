import { test } from "node:test";
import assert from "node:assert/strict";
import { pickShow, posterFor } from "../src/_lib/show.js";

const api = {
  name: "Ludwig",
  url: "https://www.tvmaze.com/shows/68919/ludwig",
  image: { medium: "https://static.tvmaze.com/m.jpg", original: "https://static.tvmaze.com/o.jpg" },
};

test("pickShow keeps the TVmaze match when its name matches what was typed", () => {
  assert.deepEqual(pickShow("Ludwig ", api), {
    query: "Ludwig", title: "Ludwig", image: "https://static.tvmaze.com/m.jpg", url: "https://www.tvmaze.com/shows/68919/ludwig",
  });
  assert.equal(pickShow("ludwig (season 2)", api).image, "https://static.tvmaze.com/m.jpg");
});

test("pickShow rejects a match with a different name, or no result", () => {
  assert.deepEqual(pickShow("Slow Horses", api), { query: "Slow Horses" });
  assert.deepEqual(pickShow("Ludwig", null), { query: "Ludwig" });
  assert.deepEqual(pickShow("Ludwig", { ...api, image: null }), { query: "Ludwig", title: "Ludwig", image: "", url: api.url });
});

test("posterFor: an uploaded poster wins, then a matching lookup, else nothing", () => {
  const show = { query: "Ludwig", title: "Ludwig", image: "https://static.tvmaze.com/m.jpg", url: "https://www.tvmaze.com/shows/68919/ludwig" };
  assert.deepEqual(posterFor({ watching: "Ludwig", watching_poster: "/uploads/p.jpg" }, show), { image: "/uploads/p.jpg", url: "" });
  assert.deepEqual(posterFor({ watching: "Ludwig " }, show), { image: show.image, url: show.url });
  assert.equal(posterFor({ watching: "Slow Horses" }, show), null, "lookup is for an older entry");
  assert.equal(posterFor({ watching: "" }, show), null);
  assert.equal(posterFor({ watching: "Ludwig" }, { query: "Ludwig" }), null);
  assert.equal(posterFor({ watching: "Ludwig" }, undefined), null);
});
