import { test } from "node:test";
import assert from "node:assert/strict";
import { bareUrl } from "../src/_lib/bareurl.js";

test("plain URL line", () => {
  assert.equal(bareUrl("https://example.com/a?b=1"), "https://example.com/a?b=1");
  assert.equal(bareUrl("  https://example.com/a  "), "https://example.com/a");
});

test("autolink <url>", () => {
  assert.equal(bareUrl("<https://example.com/a>"), "https://example.com/a");
});

test("[url](url) with text equal to href, ignoring backslash escapes", () => {
  assert.equal(bareUrl("[https://example.com/a](https://example.com/a)"), "https://example.com/a");
  assert.equal(bareUrl("[https://example.com/a\\_b](https://example.com/a_b)"), "https://example.com/a_b");
});

test("backslash-escaped plain URL", () => {
  assert.equal(bareUrl("https://example.com/a\\_b"), "https://example.com/a_b");
});

test("[text](url) with different text is not bare", () => {
  assert.equal(bareUrl("[read this](https://example.com/a)"), null);
});

test("sentence containing a URL is not bare", () => {
  assert.equal(bareUrl("See https://example.com/a for more"), null);
  assert.equal(bareUrl(""), null);
});
