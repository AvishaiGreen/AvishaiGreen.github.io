import { test } from "node:test";
import assert from "node:assert/strict";
import { streakDays } from "../src/assets/js/streak.js";

test("matches the WordPress site's figure on 2026-09-24", () => {
  assert.equal(streakDays("2023-10-08", new Date(2026, 8, 24, 9, 0)), 1082);
});

test("counts 1147 on 2026-11-28, any time of day", () => {
  assert.equal(streakDays("2023-10-08", new Date(2026, 10, 28, 0, 1)), 1147);
  assert.equal(streakDays("2023-10-08", new Date(2026, 10, 28, 23, 59)), 1147);
});

test("is 0 on the start date and never negative", () => {
  assert.equal(streakDays("2023-10-08", new Date(2023, 9, 8, 12)), 0);
  assert.equal(streakDays("2023-10-08", new Date(2023, 9, 1, 12)), 0);
});

test("is unaffected by DST changes (US fall-back 2026-11-01)", () => {
  assert.equal(streakDays("2026-10-31", new Date(2026, 10, 2, 12)), 2);
});
