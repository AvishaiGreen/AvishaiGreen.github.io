// Returns the URL if the line is a link on its own, else null. Accepts the
// shapes an editor may save: plain, <url>, or [url](url), with markdown
// backslash escapes removed.
const unescape = (s) => s.replace(/\\([\\`*_{}[\]()#+\-.!~|<>])/g, "$1");
const isUrl = (s) => /^https?:\/\/\S+$/.test(s);

export function bareUrl(line) {
  const t = unescape(String(line).trim());
  if (isUrl(t)) return t;
  const auto = t.match(/^<(\S+)>$/);
  if (auto && isUrl(auto[1])) return auto[1];
  const md = t.match(/^\[([^\]]+)\]\((\S+)\)$/);
  if (md && isUrl(md[2]) && md[1] === md[2]) return md[2];
  return null;
}
