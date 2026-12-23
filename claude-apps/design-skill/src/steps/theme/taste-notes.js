// "Your taste so far": notes the user can remove if they are wrong.
import { redraw } from "../../events.js";
import { saveState, state } from "../../state.js";
import { button, byId, create } from "../../ui/dom.js";

/** @returns {boolean} There is something to show. */
export function drawTaste() {
  const { notes, lean } = state;
  const isShown = state.view === "theme" && notes.length + lean.length > 0;
  byId("taste").hidden = !isShown;
  byId("notes").replaceChildren(
    ...notes.map((note) => noteLine(note, note, notes)),
    ...lean.map((guess) =>
      noteLine(
        `Seems to lean to ${guess}. A guess from your quick picks.`,
        guess,
        lean,
      ),
    ),
  );
  return isShown;
}

/** @param {string} text @param {string} entry @param {string[]} list  Where the entry is kept. */
function noteLine(text, entry, list) {
  const remove = button("×", () => {
    list.splice(list.indexOf(entry), 1);
    saveState();
    redraw();
  });
  remove.ariaLabel = `Remove: ${entry}`;
  return create("li", {}, create("span", { textContent: text }), remove);
}
