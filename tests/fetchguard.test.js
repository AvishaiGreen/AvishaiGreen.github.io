import { test } from "node:test";
import assert from "node:assert/strict";
import { isBlockedRedirect } from "../src/_lib/fetchguard.js";

test("same host and ordinary path is fine", () => {
  assert.equal(isBlockedRedirect("https://www.linkedin.com/feed/update/1/", "https://www.linkedin.com/feed/update/1/"), false);
});

test("redirect to another host is blocked", () => {
  assert.equal(isBlockedRedirect("https://example.com/a", "https://other.example.net/a"), true);
});

test("sign-in walls are blocked", () => {
  const req = "https://www.linkedin.com/feed/update/1/";
  assert.equal(isBlockedRedirect(req, "https://www.linkedin.com/authwall?trk=x"), true);
  assert.equal(isBlockedRedirect(req, "https://www.linkedin.com/login"), true);
  assert.equal(isBlockedRedirect(req, "https://www.linkedin.com/signup"), true);
  assert.equal(isBlockedRedirect(req, "https://www.linkedin.com/checkpoint/challenge"), true);
});
