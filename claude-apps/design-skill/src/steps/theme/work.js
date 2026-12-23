// The first work for a user: understand the business and choose themes that suit it.
import { ask, askForLines } from "../../claude/answers.js";
import { claude } from "../../claude/connection.js";
import { wasStopped } from "../../claude/errors.js";
import { runningJob } from "../../claude/jobs.js";
import { redraw } from "../../events.js";
import { findLogo } from "../../logo/find.js";
import { readingPrompt } from "../../prompts/reading.js";
import { needsPictures, themesPrompt } from "../../prompts/themes.js";
import { aboutWebsitePrompt } from "../../prompts/website.js";
import { session, state } from "../../state.js";
import { chosenReader } from "../../website/chosen-reader.js";
import { findAddress } from "../../website/links.js";
import { forgetWebsite, lastVisit, visitWebsite } from "../../website/visit.js";
import {
  FIRST_ROUNDS,
  addToList,
  offerThemes,
  putThemesAside,
  startPairs,
} from "./choose.js";

/** The pairs start as soon as this many of the sixteen themes are known. */
const ENOUGH_FOR_PAIRS = 12;

/**
 * @param {string} wish  What the user wants instead of the themes they saw, or ''.
 * @param {() => void} onBusinessKnown  Called once Claude knows enough to plan layouts.
 */
export async function makeThemes(wish, onBusinessKnown) {
  const isAgain = !!wish || !!state.themes.length;
  if (isAgain) putThemesAside(wish);
  else {
    redraw();
    await openWebsite();
  }
  state.themes = [];
  state.list = [];
  state.pick = null;
  if (!state.layout[state.format]) state.theme = null;
  state.pairing = false;
  if (!isAgain) state.hist = [];
  redraw();

  const startedFor = state;
  const { format } = state;
  let lookedUp = false;
  const announceBusiness = () => {
    const isSame = startedFor === state && state.format === format;
    const isKnown = lookedUp && state.job && state.card;
    const isPlanned = state.layouts[format] || runningJob("layout", format);
    if (isSame && !isAgain && isKnown && !isPlanned) onBusinessKnown();
  };

  const images = needsPictures() ? { images: session.screenshots } : {};
  const choosing = askForLines(
    themesPrompt(isAgain, wish),
    { step: "theme", modelTier: "complex", ...images },
    (line) => useThemeLine(line, isAgain, announceBusiness),
  );
  if (isAgain) await choosing;
  else {
    const lookingUp = lookUpWebsite().then(() => {
      lookedUp = true;
      announceBusiness();
    });
    await Promise.all([choosing, readBrief(), lookingUp, findLogo()]);
  }

  if (state.list.length < 3) throw { code: "upstream_error" };
  if (state.pairing || state.themes.length) return;
  if (isAgain || state.list.length < 8) offerThemes();
  else startPairs(FIRST_ROUNDS);
}

/** Claude answers in several kinds of line. Each is used as soon as it is there. */
function useThemeLine(line, isAgain, announceBusiness) {
  if (line.about) {
    state.about = String(line.about);
    if (line.job) state.job = String(line.job);
    if (line.refs) state.refs = String(line.refs);
  }
  if (Array.isArray(line.taste) && !isAgain)
    state.notes = line.taste.map(String).slice(0, 8);
  if (line.brand && !state.card) {
    state.card = line;
    announceBusiness();
  }
  if (/^#[0-9a-f]{6}$/i.test(line.own || "") && !isAgain) {
    state.own = { hex: state.logo?.hex || line.own, base: String(line.base) };
  }
  if (addToList(line)) {
    const isEnough = state.list.length === ENOUGH_FOR_PAIRS;
    if (!isAgain && isEnough && !state.pairing && !state.themes.length)
      startPairs(FIRST_ROUNDS);
  }
}

/** Opens the website the user named, if they did not press the button themselves. */
async function openWebsite() {
  const typed = session.typedWebsite.trim();
  const inBrief = findAddress(state.brief);
  if (!typed && state.web) forgetWebsite();
  if (!chosenReader() || !claude.connectors) return;
  const wanted = typed || inBrief?.host;
  if (wanted && state.web?.q !== wanted) visitWebsite(wanted);
  await lastVisit();
}

/**
 * Claude's own thinking is not shown to pages. This is a real first step instead: what it
 * takes from the user's words, which the themes then use.
 */
async function readBrief() {
  if (state.brief.length < 20) return;
  const normal = (text) => text.toLowerCase().replace(/\s+/g, " ");
  try {
    await askForLines(
      readingPrompt(),
      { step: "theme", modelTier: "quick" },
      (line) => {
        const said = String(line.said || "").trim();
        const isQuote = !said || normal(state.brief).includes(normal(said));
        if (line.means && isQuote)
          state.heard.push({ said, means: String(line.means) });
      },
    );
  } catch (error) {
    // The themes do not depend on this.
    if (!["upstream_error", "empty_completion"].includes(error?.code))
      throw error;
  }
}

/** Without a reader, a web search can still say what is known about a website. */
async function lookUpWebsite() {
  const { web } = state;
  if (web?.state === "read") {
    const fonts = web.fonts.length
      ? `. Uses ${web.fonts.slice(0, 2).join(" and ")} now.`
      : "";
    const means = `Opened it: ${web.about || web.name}`.slice(0, 150) + fonts;
    state.heard.push({ said: web.host, means });
    redraw();
    return;
  }
  const query = web?.q || session.typedWebsite.trim();
  if (!query || !claude.limits?.webSearch) return;
  try {
    const prompt = aboutWebsitePrompt(query, !!findAddress(query));
    const text = (await ask(prompt, { step: "theme", webSearch: true })).trim();
    state.site = /^\W*NOTHING/.test(text) ? "" : text.slice(0, 2500);
  } catch (error) {
    if (wasStopped(error)) throw error;
  }
  state.heard.push({ said: query, means: whatSearchGave() });
  redraw();
}

function whatSearchGave() {
  if (state.site) return `Looked it up: ${state.site.split(/(?<=[.!?])\s/)[0]}`;
  if (session.screenshots.length) return "Uses your pictures to see it.";
  return "Could not see this site. Go back and add a screenshot: it brings your words, colours and logo.";
}
