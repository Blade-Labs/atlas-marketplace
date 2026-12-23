// Four layouts to choose from: first a plan for each, then a quick preview of each.
import { ask, askForLines, htmlFrom } from "../../claude/answers.js";
import { inPlainWords, wasStopped } from "../../claude/errors.js";
import { reportFailure, runningJob } from "../../claude/jobs.js";
import { RANK } from "../../claude/queue.js";
import { cleanHtml } from "../../clean-html.js";
import { redraw } from "../../events.js";
import { layoutsPrompt } from "../../prompts/layouts.js";
import { previewPrompt } from "../../prompts/preview.js";
import { nextId, saveState, state } from "../../state.js";
import { drawWhileWriting } from "../draw-while-writing.js";

const COUNT = 4;

/** @param {import('../../formats.js').Piece} format @param {string} [wish] */
export async function makeLayouts(format, wish) {
  const previous = state.layouts[format] || [];
  if (wish) state.asked.push(`Layout: ${wish}`);
  /** @type {import('../../state.js').Layout[]} */
  const layouts = [];
  state.layouts[format] = layouts;
  if (!state.html[format] && !runningJob("design", format))
    delete state.layout[format];
  redraw();

  // Each preview is drawn as soon as its plan is there.
  const previews = [];
  const options = { step: `layout:${format}`, modelTier: "complex" };
  await askForLines(layoutsPrompt(format, previous, wish), options, (line) => {
    if (Array.isArray(line.views) && !state.views?.length) {
      state.views = line.views.map(String).slice(0, 6);
    }
    const isNew = !layouts.some((layout) => layout.name === String(line.name));
    if (
      !line.name ||
      !(line.spec || line.idea) ||
      !isNew ||
      layouts.length >= COUNT
    )
      return;
    const layout = {
      id: nextId("l"),
      name: String(line.name),
      idea: String(line.idea || ""),
      best: line.best === true,
      spec: String(
        line.spec ||
          `${line.name}. ${line.idea} Work out the arrangement from this name.`,
      ),
      html: "",
      busy: false,
    };
    layouts.push(layout);
    previews.push(drawPreview(format, layout));
  });
  if (!layouts.length) throw { code: "upstream_error" };
  await Promise.all(previews);
}

/** Never fails: a preview that did not work says so on its own card. */
export async function drawPreview(format, layout) {
  const step = `layout:${format}`;
  Object.assign(layout, {
    busy: true,
    failed: false,
    skipped: false,
    html: "",
  });
  redraw();
  try {
    const others = (state.layouts[format] || []).filter(
      (other) => other !== layout,
    );
    const text = await ask(previewPrompt(format, layout, others), {
      step,
      rank: RANK.preview,
      onText: drawWhileWriting(layout.id, false),
    });
    layout.html = cleanHtml(htmlFrom(text));
    if (!layout.html) throw { code: "upstream_error" };
  } catch (error) {
    layout.failed = true;
    layout.skipped = wasStopped(error);
    if (!layout.skipped) reportFailure(step, inPlainWords(error));
  }
  layout.busy = false;
  saveState();
  redraw();
}
