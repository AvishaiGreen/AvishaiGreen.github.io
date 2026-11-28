// Turns plain-text review notes, written as [[note]] in content, into spans.
// The spans are hidden by CSS unless the page address has ?review.
export function reviewNotes(html) {
  return html.replace(/\[\[([^\]\n]+)\]\]/g, '<span class="review-note">$1</span>');
}
