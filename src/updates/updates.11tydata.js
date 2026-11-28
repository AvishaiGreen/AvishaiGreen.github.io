export default {
  layout: "layouts/post.njk",
  tags: "updates",
  nav: "updates",
  permalink: (data) => `/updates/${data.page.fileSlug.replace(/^\d{4}-\d{2}-\d{2}-/, "")}/`,
};
