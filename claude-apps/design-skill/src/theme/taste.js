// "This or that": learns a taste from a few quick picks between two themes.
//
// It imagines 500 people with different tastes and how much each would like every theme.
// After each answer, those who would have answered the same are trusted more. What the
// trusted ones like is what the user probably likes.
import { isDark, luminance, vividness, warmth } from "./colour.js";
import { isSerif } from "./fonts.js";
import { LIBRARY } from "./library.js";

/**
 * One answer. a and b are positions in the library.
 * @typedef {{a: number, b: number, r: 'a' | 'b' | 'both' | 'none'}} Answer
 */

const HEAVY_FACE = /Archivo|Barlow/;

// What a theme is, in seven numbers read from its own values, with words for much and little of it.
const FEATURES = [
  {
    measure: (theme) => (isDark(theme.ground) ? 1 : 0),
    much: "dark backgrounds",
    little: "light backgrounds",
  },
  {
    // On a nearly black ground a little colour already measures as strong.
    measure: ({ ground }) =>
      Math.min(1, vividness(ground) * (luminance(ground) < 0.05 ? 1 : 3)),
    much: "coloured backgrounds",
    little: "plain backgrounds",
  },
  {
    measure: (theme) => warmth(theme.accent) * 0.5 + warmth(theme.ground),
    much: "warm colours",
    little: "cool colours",
  },
  {
    measure: (theme) => vividness(theme.accent),
    much: "a strong accent colour",
    little: "a quiet accent colour",
  },
  {
    measure: (theme) => (isSerif(theme.display) ? 1 : 0),
    much: "classic lettering",
    little: "plain, modern lettering",
  },
  {
    measure({ display, weight }) {
      if (HEAVY_FACE.test(display)) return 1;
      return /Bricolage/.test(display) || weight >= 800 ? 0.5 : 0;
    },
    much: "heavy headings",
    little: "lighter headings",
  },
  {
    measure: (theme) => theme.radius / 26,
    much: "round corners",
    little: "square corners",
  },
];

const sum = (values) => values.reduce((total, value) => total + value, 0);

/** Shifts and scales numbers so that their average is 0 and their usual distance from it 1. */
function standardise(values) {
  const mean = sum(values) / values.length;
  const spread =
    Math.sqrt(
      sum(values.map((value) => (value - mean) ** 2)) / values.length,
    ) || 1;
  return values.map((value) => (value - mean) / spread);
}

/** How each theme scores on each feature: LOOKS[theme][feature]. */
const LOOKS = (() => {
  const columns = FEATURES.map(({ measure }) =>
    standardise(LIBRARY.map(measure)),
  );
  return LIBRARY.map((_, theme) => columns.map((column) => column[theme]));
})();

/** Random numbers that are the same on every visit, so the 500 people never change. */
function seededRandom(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const bellCurve = (random) =>
  Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(6.2832 * random());

/** How much each imagined person likes each theme: PEOPLE[person][theme]. */
const PEOPLE = (() => {
  const random = seededRandom(7);
  return Array.from({ length: 500 }, () => {
    const cares = FEATURES.map(
      () => -Math.log(1 - random()) * (random() < 0.6 ? 1 : 0.2),
    );
    const favourite = FEATURES.map(
      (_, j) => LOOKS[Math.floor(random() * LOOKS.length)][j],
    );
    const likes = LOOKS.map((look) =>
      look.reduce(
        (total, value, j) => total - cares[j] * Math.abs(value - favourite[j]),
        0,
      ),
    );
    return standardise(
      standardise(likes).map((like) => like + 0.7 * bellCurve(random)),
    );
  });
})();

const chance = (x) => 1 / (1 + Math.exp(-x));

/** How likely it is that a person with these likes gives this answer. */
function likelihood(likes, { a, b, r: answer }) {
  if (answer === "a") return chance(2.2 * (likes[a] - likes[b]));
  if (answer === "b") return chance(2.2 * (likes[b] - likes[a]));
  if (answer === "both")
    return chance(2.2 * (likes[a] - 0.3)) * chance(2.2 * (likes[b] - 0.3));
  return chance(-2.2 * (likes[a] + 0.2)) * chance(-2.2 * (likes[b] + 0.2));
}

/** How far each person is trusted after these answers. Adds up to 1. */
function trustIn(history) {
  const weights = PEOPLE.map((likes) =>
    history.reduce((weight, answer) => weight * likelihood(likes, answer), 1),
  );
  const total = sum(weights) || 1;
  return weights.map((weight) => weight / total);
}

const difference = (a, b) =>
  sum(LOOKS[a].map((value, j) => (value - LOOKS[b][j]) ** 2));

/**
 * The next two themes to compare: favourites of people who are still trusted.
 * In the first three rounds they must also look clearly different.
 * @param {Answer[]} history
 * @param {number[]} open  Positions of the themes that may be shown.
 */
export function nextPair(history, open) {
  const trust = trustIn(history);
  const last = history.at(-1);
  const timesShown = (theme) =>
    history.filter(({ a, b }) => a === theme || b === theme).length;
  const haveMet = (x, y) =>
    history.some(({ a, b }) => (a === x && b === y) || (b === x && a === y));

  // Draws one person, the trusted ones more often, and takes their favourite.
  const draw = (other) => {
    let rest = Math.random();
    let person = 0;
    while (person < trust.length - 1 && (rest -= trust[person]) > 0) person++;
    const likes = PEOPLE[person];
    let favourite = -1;
    for (const theme of open) {
      if (theme === other || timesShown(theme) >= 2 || haveMet(theme, other))
        continue;
      if (last && (last.a === theme || last.b === theme)) continue;
      if (favourite < 0 || likes[theme] > likes[favourite]) favourite = theme;
    }
    return favourite;
  };

  const a = draw(-1);
  if (a < 0) return null;
  const candidates = Array.from({ length: history.length < 3 ? 18 : 3 }, () =>
    draw(a),
  )
    .filter((theme) => theme >= 0)
    .sort((x, y) => difference(a, y) - difference(a, x));
  return candidates.length ? { a, b: candidates[0] } : null;
}

/**
 * The themes to choose from: the best guess, then the ones most likely to be liked if that
 * guess is wrong. The order Claude gave them counts a little.
 */
export function finalists(count, history, open) {
  const trust = trustIn(history);
  const picked = [];
  // How much each person likes the best theme picked so far.
  const bestSoFar = PEOPLE.map(() => -9);
  const headStart = (place) =>
    (history.length ? 0.35 : 3) *
    (1 - place / open.length) *
    (history.length ? 0.3 : 1);

  while (picked.length < Math.min(count, open.length)) {
    let bestScore = -Infinity;
    let best = -1;
    open.forEach((theme, place) => {
      if (picked.includes(theme)) return;
      let score = headStart(place);
      PEOPLE.forEach((likes, person) => {
        score += trust[person] * Math.max(bestSoFar[person], likes[theme]);
      });
      if (score > bestScore) {
        bestScore = score;
        best = theme;
      }
    });
    picked.push(best);
    PEOPLE.forEach((likes, person) => {
      bestSoFar[person] = Math.max(bestSoFar[person], likes[best]);
    });
  }
  return picked;
}

/** What the answers show about a taste: only what came up more than once, and only as a guess. */
export function leanings(history) {
  return FEATURES.flatMap(({ much, little }, feature) => {
    let times = 0;
    let forMuch = 0;
    for (const { a, b, r: answer } of history) {
      if (answer !== "a" && answer !== "b") continue;
      const gap = LOOKS[a][feature] - LOOKS[b][feature];
      if (Math.abs(gap) < 1.2) continue;
      times++;
      if (gap > 0 === (answer === "a")) forMuch++;
    }
    const agreeing = Math.max(forMuch, times - forMuch);
    if (times < 3 || agreeing / times < 0.75) return [];
    return [forMuch >= times - forMuch ? much : little];
  });
}
