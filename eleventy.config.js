import { readFileSync } from "node:fs";
import { linkCards, firstCardImage } from "./src/_lib/linkcards.js";
import { posterFor } from "./src/_lib/show.js";
import { verifyCode } from "./src/_lib/verify.js";
import { reviewNotes } from "./src/_lib/reviewnotes.js";
import { boldName, groupByYear, findJournal } from "./src/_lib/pubs.js";
import { readableDate, shortDate } from "./src/_lib/dates.js";

let previews = {};

export default function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy({ "src/assets": "assets", "src/uploads": "uploads", "src/cv": "cv" });
  eleventyConfig.amendLibrary("md", (md) => md.set({ linkify: true, html: true, typographer: false }));

  eleventyConfig.on("eleventy.before", () => {
    previews = JSON.parse(readFileSync("src/_data/previews.json", "utf8"));
  });

  eleventyConfig.addTransform("linkcards", function (content) {
    if (!(this.page.outputPath || "").endsWith(".html")) return content;
    return linkCards(content, previews);
  });

  eleventyConfig.addTransform("reviewnotes", function (content) {
    if (!(this.page.outputPath || "").endsWith(".html")) return content;
    return reviewNotes(content);
  });

  eleventyConfig.addFilter("boldName", boldName);
  eleventyConfig.addFilter("groupByYear", groupByYear);
  eleventyConfig.addFilter("findJournal", findJournal);
  eleventyConfig.addFilter("readableDate", readableDate);
  eleventyConfig.addFilter("shortDate", shortDate);
  eleventyConfig.addFilter("newestFirst", (arr) => [...arr].reverse());
  eleventyConfig.addFilter("head", (arr, n) => arr.slice(0, n));
  eleventyConfig.addFilter("firstCardImage", (html) => firstCardImage(html, previews));
  eleventyConfig.addFilter("posterFor", posterFor);
  eleventyConfig.addFilter("verifyCode", verifyCode);

  return {
    dir: { input: "src", output: "_site", includes: "_includes", data: "_data" },
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
  };
}
