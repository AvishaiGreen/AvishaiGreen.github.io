import { readFileSync, existsSync } from "node:fs";
import Eleventy from "@11ty/eleventy";

let building;

// Builds the site into _site once per process.
export function buildOnce() {
  building ??= (async () => {
    const elev = new Eleventy("src", "_site", { configPath: "eleventy.config.js", quietMode: true });
    await elev.write();
  })();
  return building;
}

export function read(p) {
  return readFileSync(new URL(`../../_site/${p}`, import.meta.url), "utf8");
}

export function exists(p) {
  return existsSync(new URL(`../../_site/${p}`, import.meta.url));
}
