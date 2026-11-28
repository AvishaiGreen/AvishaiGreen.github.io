import { test } from "node:test";
import assert from "node:assert/strict";
import { reviewNotes } from "../src/_lib/reviewnotes.js";

test("turns [[note]] into a review-note span", () => {
  assert.equal(reviewNotes("<p>Hello [[Outdated?]] world</p>"), '<p>Hello <span class="review-note">Outdated?</span> world</p>');
});

test("handles several notes and leaves other text alone", () => {
  assert.equal(
    reviewNotes("a [[x]] b [[y z]] c [single] d"),
    'a <span class="review-note">x</span> b <span class="review-note">y z</span> c [single] d'
  );
});

test("ignores empty and multi-line brackets", () => {
  const s = "a [[]] b [[line\nbreak]] c";
  assert.equal(reviewNotes(s), s);
});

test("keeps entities in the note as they are", () => {
  assert.equal(reviewNotes("[[missing &ldquo;of&rdquo;?]]"), '<span class="review-note">missing &ldquo;of&rdquo;?</span>');
});
