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
