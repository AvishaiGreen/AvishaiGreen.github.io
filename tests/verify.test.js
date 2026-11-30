import { test } from "node:test";
import assert from "node:assert/strict";
import { verifyCode } from "../src/_lib/verify.js";

test("verifyCode accepts the bare code or the whole tag Google shows", () => {
  assert.equal(verifyCode("abc123_-XYZ"), "abc123_-XYZ");
  assert.equal(verifyCode('  <meta name="google-site-verification" content="abc123_-XYZ" />  '), "abc123_-XYZ");
  assert.equal(verifyCode(""), "");
  assert.equal(verifyCode(undefined), "");
  assert.equal(verifyCode('bad "quote'), "", "anything else is ignored");
});
