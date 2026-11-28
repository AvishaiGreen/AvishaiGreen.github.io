export function streakDays(startISO, today) {
  const [y, m, d] = startISO.split("-").map(Number);
  const start = Date.UTC(y, m - 1, d);
  const now = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.max(0, Math.round((now - start) / 86400000));
}

if (typeof document !== "undefined") {
  for (const el of document.querySelectorAll("[data-streak-start]")) {
    el.textContent = streakDays(el.dataset.streakStart, new Date()).toLocaleString("en-US");
  }
}
