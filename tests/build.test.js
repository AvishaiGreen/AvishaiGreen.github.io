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
