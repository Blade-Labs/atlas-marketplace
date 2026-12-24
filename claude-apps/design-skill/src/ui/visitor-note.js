// The line for somebody who has opened the public page of another person. Claude gives such a
// page no downloads and no connectors, and only says that they are not there.
import { cannotSaveHere } from "../claude/connection.js";
import { state } from "../state.js";
import { byId } from "./dom.js";

const TEXT =
  "This copy of the app belongs to somebody else and cannot save. Press Duplicate to get your own, which can save and download.";

/** Shown where there is something to save, and nowhere else. */
export function drawVisitorNote() {
  const hasDesign = state.view === "design" && !!state.html[state.format];
  show("design-visitor", cannotSaveHere() && hasDesign);
  show("skill-visitor", cannotSaveHere());
}

function show(id, isShown) {
  byId(id).hidden = !isShown;
  byId(id).textContent = isShown ? TEXT : "";
}
