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
