// Shows a design in its box while Claude is still writing it.
import { htmlFrom } from "../claude/answers.js";
import { dressed } from "../theme/shown.js";
import { createLiveFrame } from "../ui/live-frame.js";
import { showDesign } from "../ui/preview-frame.js";

/** Where a page cannot run the live view, the design is shown in steps this far apart. */
const FIRST_STEP = 4000;
const NEXT_STEP = 2600;

/**
 * @param {string} choiceId  The card whose box is drawn in.
 * @param {boolean} follow   Scroll along with what is being drawn.
 * @param {() => boolean} [isOnPage]  Says whether the card shows this design at the moment.
 * @returns {(answer: {text: string}) => void}
 */
export function drawWhileWriting(choiceId, follow, isOnPage = () => true) {
  let live = null;
  let liveBox = null;
  let nextStep = 0;
  return ({ text }) => {
    if (!isOnPage()) return;
    const html = htmlFrom(text);
    const box = document.querySelector(`[data-choice="${choiceId}"] .preview`);
    if (!html || !box) return;
    // The user may have been elsewhere, and the page has a new box since.
    if (liveBox !== box) {
      liveBox = box;
      live = createLiveFrame(box, follow);
      nextStep = Date.now() + FIRST_STEP;
    }
    if (/<head[^>]*>/i.test(html)) live.write(dressed(html));
    if (!live.isReady() && Date.now() > nextStep && /<body/i.test(html)) {
      nextStep = Date.now() + NEXT_STEP;
      showDesign(box, dressed(html));
    }
  };
}
