import assert from "node:assert/strict";
import { test } from "node:test";
import { isDark } from "../../src/theme/colour.js";
import { LIBRARY } from "../../src/theme/library.js";
import { finalists, leanings, nextPair } from "../../src/theme/taste.js";

const everything = LIBRARY.map((_, position) => position);
const darkOnes = everything.filter((i) => isDark(LIBRARY[i].ground));
const lightOnes = everything.filter((i) => !isDark(LIBRARY[i].ground));
const alwaysDark = darkOnes
  .slice(0, 5)
  .map((dark, i) => ({ a: dark, b: lightOnes[i * 3], r: "a" }));

test("a pair never repeats a theme that was just shown", () => {
  const history = [];
  for (let round = 0; round < 8; round++) {
    const pair = nextPair(history, everything);
    assert.notEqual(pair.a, pair.b);
    const last = history.at(-1);
    if (last) {
      assert.ok(![last.a, last.b].includes(pair.a));
      assert.ok(![last.a, last.b].includes(pair.b));
    }
    history.push({ ...pair, r: "a" });
  }
});

test("somebody who always picks the dark one gets more dark themes", () => {
  const share = (history) =>
    finalists(6, history, everything).filter((i) => darkOnes.includes(i))
      .length;
  assert.ok(share(alwaysDark) > share([]));
});

test("a taste is only named after it came up several times", () => {
  assert.deepEqual(leanings(alwaysDark.slice(0, 1)), []);
  assert.ok(leanings(alwaysDark).includes("dark backgrounds"));
});

test("the finalists are different themes", () => {
  const picked = finalists(6, [], everything);
  assert.equal(new Set(picked).size, 6);
});
