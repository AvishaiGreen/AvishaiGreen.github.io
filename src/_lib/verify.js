// Google Search Console's verification code, pasted in the editor either bare
// or as the whole <meta> tag Google shows. Anything else is ignored.
export function verifyCode(input) {
  const s = String(input || "").trim();
  const m = s.match(/content="([\w-]+)"/);
  const code = m ? m[1] : s;
  return /^[\w-]+$/.test(code) ? code : "";
}
