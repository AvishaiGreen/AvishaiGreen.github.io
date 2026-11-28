import { readFileSync } from "node:fs";
import { linkCards } from "./src/_lib/linkcards.js";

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

  return {
    dir: { input: "src", output: "_site", includes: "_includes", data: "_data" },
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
  };
}
