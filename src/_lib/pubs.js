const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function boldName(authors) {
  return esc(authors).replace(/(Green, Avishai|Avishai Green)/g, "<b>$1</b>");
}

export function groupByYear(papers) {
  const groups = new Map();
  for (const p of [...papers].sort((a, b) => b.year - a.year)) {
    if (!groups.has(p.year)) groups.set(p.year, []);
    groups.get(p.year).push(p);
  }
  return [...groups].map(([year, items]) => ({ year, items }));
}

export function findJournal(key, journals) {
  return journals.find((j) => j.key === key);
}
