// The design itself: made from the chosen layout, checked by looking at it, changed on request.
import { ask, askForLines, htmlFrom } from "../../claude/answers.js";
import { claude } from "../../claude/connection.js";
import { wasStopped } from "../../claude/errors.js";
import { cleanHtml } from "../../clean-html.js";
import { redraw } from "../../events.js";
import { takePictures } from "../../export/snapshot.js";
import { FORMATS } from "../../formats.js";
import { changePrompt } from "../../prompts/change.js";
import { checkPrompt } from "../../prompts/check.js";
import { designPrompt } from "../../prompts/design.js";
import { session, state } from "../../state.js";
import { isInLibrary, libraryTheme } from "../../theme/library.js";
import { dressed } from "../../theme/shown.js";
import { offerTheme } from "../../theme/theme.js";
import { drawWhileWriting } from "../draw-while-writing.js";
import { markSkillStale } from "../skill/work.js";

/** The id of the one card on the design step. */
export const DESIGN_CARD = "final";

/**
 * Makes a design, or makes it again with a change.
 * @param {import('../../formats.js').Piece} format
 * @param {string} [change]
 */
export async function makeDesign(format, change) {
  const current = state.html[format];
  session.making[format] = { step: "draw", seen: [] };
  if (change) state.asked.push(change);
  state.html[format] = "";
  redraw();
  try {
    const isOnPage = () => state.view === "design" && state.format === format;
    const text = await ask(designPrompt(format, { change, current }), {
      step: `design:${format}`,
      modelTier: "complex",
      // A sheet of paper is seen as a whole: there is nothing to scroll along with.
      onText: drawWhileWriting(DESIGN_CARD, format !== "pdf", isOnPage),
    });
    const html = cleanHtml(htmlFrom(text));
    if (!html) throw { code: "upstream_error" };
    state.html[format] = await checkDesign(format, html);
    if (current) state.before[format] = current;
    if (change) markSkillStale();
  } catch (error) {
    state.html[format] = current || "";
    if (change) state.asked.pop();
    throw error;
  } finally {
    session.making[format] = null;
  }
}

/** Claude looks at pictures of what it made and repairs what it sees. */
async function checkDesign(format, html) {
  if (!claude.limits?.images) return html;
  const making = session.making[format];
  let checked = html;
  try {
    Object.assign(making, { step: "check", html });
    redraw();
    const options = {
      step: `design:${format}`,
      modelTier: "complex",
      images: await picturesForCheck(format, html),
    };
    await askForLines(checkPrompt(format, html), options, (repair) => {
      const repaired = replaceOnce(checked, repair);
      if (!repaired) return;
      checked = repaired;
      if (repair.see) making.seen.push(String(repair.see));
    });
  } catch (error) {
    // A design that could not be checked is still a design.
    if (wasStopped(error)) throw error;
  }
  return checked;
}

async function picturesForCheck(format, html) {
  const finished = dressed(html);
  const type = "image/jpeg";
  const { width } = FORMATS[format];
  const pictures = await takePictures(finished, {
    width,
    sliceHeight: 1000,
    scale: 0.8,
    type,
    maxSlices: 3,
  });
  if (format !== "landing") return pictures;
  const phone = await takePictures(finished, {
    width: 390,
    sliceHeight: 1100,
    type,
    maxSlices: 1,
  });
  return [...pictures, ...phone];
}

/**
 * Changes a design in place, in seconds. Only a change that touches everything makes it new.
 * @param {import('../../formats.js').Piece} format
 * @param {string} request
 * @param {{label: string, html: string} | null} part  What the user pointed at.
 */
export async function changeDesign(format, request, part) {
  const previous = { html: state.html[format], theme: state.theme };
  const change = part ? `${request} (about: ${part.label})` : request;
  const seen = [];
  let changes = 0;
  let startOver = false;
  session.making[format] = { quick: true, seen };
  state.asked.push(change);
  redraw();

  const useLine = (line) => {
    if (line.redo) startOver = true;
    if (line.theme && isInLibrary(line.theme)) {
      switchTheme(line.theme);
      changes++;
    }
    const changed = replaceOnce(state.html[format], line);
    if (changed) {
      state.html[format] = changed;
      changes++;
    }
    // A line that should have changed something but did not is not told to the user.
    if (line.see && (changed || line.theme || !line.find))
      seen.push(String(line.see));
  };

  try {
    const prompt = changePrompt(format, previous.html, request, part);
    await askForLines(
      prompt,
      { step: `design:${format}`, modelTier: "complex" },
      useLine,
    );
  } catch (error) {
    state.html[format] = previous.html;
    state.theme = previous.theme;
    state.asked.pop();
    throw error;
  } finally {
    session.making[format] = null;
  }

  if (startOver || (!changes && !seen.length)) {
    state.asked.pop();
    state.told = [];
    return makeDesign(format, change);
  }
  if (changes) {
    state.before[format] = previous.html;
    state.beforeTheme = previous.theme;
    markSkillStale();
  } else state.asked.pop();
  state.told = seen;
}

export function undoChange(format) {
  state.html[format] = state.before[format];
  delete state.before[format];
  if (state.beforeTheme) state.theme = state.beforeTheme;
  delete state.beforeTheme;
  state.told = [];
  state.asked.pop();
  markSkillStale();
}

function switchTheme(id) {
  let theme = state.themes.find(({ lib }) => lib === id);
  if (!theme) {
    theme = offerTheme({
      ...libraryTheme(id),
      idea: "You asked for this look",
    });
    state.themes.push(theme);
  }
  state.pick = theme.id;
  state.theme = { ...theme };
}

/** Replaces one exact piece of a design. Nothing if the piece is not there exactly once. */
export function replaceOnce(html, { find, replace }) {
  if (!find || typeof replace !== "string") return "";
  const parts = html.split(find);
  return parts.length === 2 ? cleanHtml(parts.join(replace)) : "";
}
