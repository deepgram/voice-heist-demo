import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

const source = readFileSync("client/src/leaderboard.js", "utf8")
  .replace('import "./fonts.js";', "");
const entries = Array.from({ length: 15 }, (_, i) => ({
  rank: i + 1,
  codename: `Player ${i + 1}`,
  score: 100 - i,
}));
const topTen = entries.slice(0, 10).map((entry) => entry.rank);

function checkToday(ownRank, expectedRanks) {
  const todayRows = {};
  runInNewContext(source + "\nrenderToday(entries, null);", {
    document: { getElementById: () => todayRows },
    localStorage: { getItem: () => `Player ${ownRank}` },
    fetch: async () => ({ ok: true, json: async () => ({}) }),
    setInterval: () => {},
    entries,
  });
  const html = todayRows.innerHTML;
  assert.deepEqual(
    Array.from(html.matchAll(/data-rank="(\d+)"/g), ([, rank]) => Number(rank)),
    expectedRanks,
  );
  assert.match(html, new RegExp(`class="trow mine" data-rank="${ownRank}"`));
}

test("today's leaderboard renders rank 10 once for the 11th-place viewer", () => {
  checkToday(11, [...topTen, 11, 12]);
});

test("today's leaderboard keeps both neighbors for the 12th-place viewer", () => {
  checkToday(12, [...topTen, 11, 12, 13]);
});
