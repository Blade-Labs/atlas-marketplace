// How the steps follow each other: starting the work of a step, going there, and going back
// when the work did not succeed. The buttons on the steps call these functions.
import { inPlainWords, wasStopped } from "../claude/errors.js";
import {
  failureOf,
  markSeen,
  runJob,
  runningJob,
  slotOf,
  stopAllJobs,
  stopJob,
} from "../claude/jobs.js";
import { redraw } from "../events.js";
import { replaceState, saveState, session, state } from "../state.js";
import { shownTheme } from "../theme/shown.js";
import { byId, focusQuietly } from "../ui/dom.js";
import { currentMessage } from "../ui/messages.js";
import { closeViewer } from "../ui/viewer.js";
import { changeDesign, makeDesign } from "./design/work.js";
import { makeLayouts } from "./layout/work.js";
import { makeSkill } from "./skill/work.js";
import {
  forgetSeenIfFewLeft,
  offerOtherThemes,
  offerThemes,
} from "./theme/choose.js";
import { pickTheme } from "./theme/mix.js";
import { makeThemes } from "./theme/work.js";

/** @typedef {import('../state.js').State['view']} Step */

const saveAndRedraw = () => {
  saveState();
  redraw();
};

/** Shows the reason, unless the user stopped the work themselves. */
function explain(error) {
  if (!wasStopped(error)) currentMessage().textContent = inPlainWords(error);
}

/** Opens a step. @param {Step} step */
export function openStep(step) {
  state.view = step;
  const slot = slotOf();
  if (!markSeen(slot)) state.told = [];
  session.part = null;
  byId("piece-message").textContent = "";
  byId("comment").value = "";
  if (step !== "start") currentMessage().textContent = failureOf(slot) || "";
  saveAndRedraw();
  scrollTo({ top: 0 });
  focusQuietly(byId(step === "skill" ? "skill-title" : "work-title"));
  if (step === "skill") {
    session.openFileChosen = false;
    if (!state.skill && !runningJob("skill")) session.openFile = "SKILL.md";
    if (state.stale && !runningJob("skill")) startSkill();
  }
}

export function openStart() {
  openStep("start");
  byId("brief").focus();
}

/** Nothing has been given yet. Every step can still be looked at. */
export const isBlank = () =>
  !state.themes.length &&
  !state.list.length &&
  !state.pairing &&
  !state.theme &&
  !runningJob("theme");

/** Leaves the old work behind and starts with what stands in the form. */
export async function startOver(brief) {
  await stopAllJobs();
  session.skillDraft = "";
  session.making = {};
  const { format, logo, noLogo, web, savedIn } = state;
  replaceState({ brief, format, logo, noLogo, web, savedIn });
  return startThemes();
}

/** @param {string} [wish]  What the user wants instead of the themes they saw. */
async function startThemes(wish) {
  const startedFor = state;
  const { list, themes, theme, pick, card, seen, asked, themesOut } = state;
  const before = { list, themes, theme, pick, card };
  // These grow in place, so a copy is kept.
  Object.assign(before, {
    seen: [...seen],
    asked: [...asked],
    themesOut: [...themesOut],
  });
  openStep("theme");
  // The layouts use the theme's variables, so they can be drawn while the user still
  // compares themes.
  const planLayouts = () => startLayouts("", { quietly: true });
  const error = await runJob(() => makeThemes(wish, planLayouts), {
    slot: "theme",
    replace: true,
  });
  if (startedFor !== state || runningJob("theme")) return;

  if (!error) {
    if (!state.layouts[state.format] && !runningJob("layout")) planLayouts();
    return;
  }
  if (state.themes.length) return;
  if (state.list.length >= 6) {
    // It ended early, but there is enough to choose from.
    if (!state.pairing) offerThemes();
    saveAndRedraw();
    return;
  }
  Object.assign(state, before);
  if (!state.themes.length) {
    runningJob("layout")?.controller.abort();
    if (state.view === "theme" || !state.layouts[state.format])
      state.view = "start";
  }
  saveAndRedraw();
  explain(error);
}

/** Six others: the rest of Claude's choice at once, or a new choice if that is used up. */
export function shuffleThemes() {
  if (!offerOtherThemes()) {
    forgetSeenIfFewLeft();
    return startThemes();
  }
  saveAndRedraw();
  scrollTo({ top: 0 });
  focusQuietly(byId("work-title"));
}

export function wishForThemes(wish) {
  state.pairing = false;
  return startThemes(wish);
}

/**
 * @param {string} [wish]  What the user wants instead of the layouts they saw.
 * @param {{quietly?: boolean}} [options]  Quietly: the user stays where they are.
 */
export async function startLayouts(wish, { quietly = false } = {}) {
  const startedFor = state;
  const { format } = state;
  const previous = state.layouts[format];
  const chosen = state.layout[format];
  const isWorthKeeping = previous?.some((layout) => layout.html);
  if (!quietly) openStep("layout");
  const work = () => {
    if (isWorthKeeping) (state.shelf[format] ??= []).push(previous);
    return makeLayouts(format, wish);
  };
  const error = await runJob(work, {
    slot: `layout:${format}`,
    replace: !quietly,
  });
  if (startedFor !== state || runningJob("layout", format)) return;
  if (!error || state.layouts[format]?.some((layout) => layout.html)) return;

  if (isWorthKeeping)
    state.shelf[format] = state.shelf[format].filter((set) => set !== previous);
  if (previous) {
    state.layouts[format] = previous;
    if (chosen) state.layout[format] = chosen;
  } else {
    delete state.layouts[format];
    if (state.view === "layout" && state.format === format) {
      state.view = "theme";
      explain(error);
    }
  }
  saveAndRedraw();
}

/** Goes to the layouts, and starts on them if nobody has. */
export const openLayouts = () =>
  state.layouts[state.format] || runningJob("layout")
    ? openStep("layout")
    : startLayouts();

/** Puts the layouts on the page back on the shelf and takes the set before them. */
export async function showEarlierLayouts() {
  const { format } = state;
  await stopJob("layout");
  const current = state.layouts[format];
  const earlier = state.shelf[format]?.pop();
  if (!earlier) return;
  if (current?.some((layout) => layout.html))
    state.shelf[format].unshift(current);
  state.layouts[format] = earlier;
  saveAndRedraw();
}

/** @param {import('../state.js').Layout} layout */
export function useLayout(layout) {
  if (!state.theme) pickTheme(shownTheme());
  state.layout[state.format] = layout;
  runningJob("layout")?.controller.abort();
  return startDesign();
}

/** Draws the design in the chosen layout. The skill is written at the same time. */
async function startDesign() {
  const startedFor = state;
  const { format } = state;
  openStep("design");
  const drawing = runJob(() => makeDesign(format), {
    slot: `design:${format}`,
    replace: true,
  });
  startSkill({ quietly: true });
  const error = await drawing;
  if (startedFor !== state || runningJob("design", format)) return;
  if (
    error &&
    !state.html[format] &&
    state.view === "design" &&
    state.format === format
  ) {
    state.view = "layout";
    saveAndRedraw();
    explain(error);
  }
}

/** Changes the design as the user asked, about the part they point at if there is one. */
export async function requestChange(request) {
  const { part } = session;
  const { format } = state;
  session.part = null;
  closeViewer();
  redraw();
  const error = await runJob(() => changeDesign(format, request, part), {
    slot: `design:${format}`,
  });
  if (state.view !== "design" || state.format !== format) return;
  if (error) byId("comment").value = request;
  else scrollTo({ top: 0, behavior: "smooth" });
}

/** Goes to the skill, and starts on it if nobody has. */
export const openSkill = () =>
  state.skill || runningJob("skill") ? openStep("skill") : startSkill();

/** @param {{complaint?: string, quietly?: boolean}} [options]  Complaint: what was off in a trial. */
export async function startSkill({ complaint, quietly = false } = {}) {
  const startedFor = state;
  const { format, skill: previous } = state;
  state.trial = "";
  state.stale = false;
  session.skillDraft = "";
  if (!previous && (state.view !== "skill" || !session.openFileChosen)) {
    session.openFileChosen = false;
    session.openFile = "taste.md";
  }
  if (!quietly) openStep("skill");
  const error = await runJob(() => makeSkill(previous, complaint), {
    slot: "skill",
    replace: true,
  });
  if (startedFor !== state || runningJob("skill") || !error) return;
  state.stale = !!previous;
  if (!previous && state.view === "skill") {
    const hasDesign = state.html[format] || runningJob("design", format);
    state.view = hasDesign ? "design" : "layout";
    saveAndRedraw();
    explain(error);
  }
}
