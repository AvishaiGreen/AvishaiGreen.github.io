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

test("apex and www are the same host", () => {
  assert.equal(isBlockedRedirect("https://example.com/a", "https://www.example.com/a"), false);
  assert.equal(isBlockedRedirect("https://www.example.com/a", "https://example.com/a"), false);
});

test("a login-like path is fine when it was the requested path", () => {
  const u = "https://example.com/blog/login-best-practices";
  assert.equal(isBlockedRedirect(u, u), false);
});

test("a LinkedIn feed URL redirected to authwall is blocked", () => {
  assert.equal(
    isBlockedRedirect("https://www.linkedin.com/feed/update/urn:li:activity:1/", "https://www.linkedin.com/authwall?sessionRedirect=x"),
    true
  );
});

test("LinkedIn's own short links may lead to linkedin.com, and nowhere else", () => {
  const s = "https://lnkd.in/p/eB28YYTE";
  assert.equal(isBlockedRedirect(s, "https://www.linkedin.com/posts/avishai-green_x-share-1-xN6O/?utm_source=share"), false);
  assert.equal(isBlockedRedirect(s, "https://www.linkedin.com/authwall?trk=x"), true);
  assert.equal(isBlockedRedirect(s, "https://example.com/a"), true);
  assert.equal(isBlockedRedirect("https://bit.ly/x", "https://www.linkedin.com/posts/x"), true);
});
