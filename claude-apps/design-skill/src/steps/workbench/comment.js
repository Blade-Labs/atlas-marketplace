// The line where the user says in their own words what they want instead. It belongs to the
// step, and moves into the full-size viewer while that is open.
import { runningJob } from "../../claude/jobs.js";
import { session, state } from "../../state.js";
import { byId } from "../../ui/dom.js";
import { isViewerOpen } from "../../ui/viewer.js";

/** @param {() => import('./view.js').Screen | undefined} screenOf  The step the user is on. */
export function setUpComment(screenOf) {
  const field = byId("comment");
  byId("comment-form").onsubmit = (event) => {
    event.preventDefault();
    if (runningJob()) return;
    const words = field.value.trim();
    if (!words) {
      field.focus();
      return;
    }
    field.value = "";
    screenOf().onComment(words);
  };
  byId("point").onclick = () => screenOf().onPointAtPart();
  byId("part-remove").onclick = () => {
    session.part = null;
    drawComment(screenOf());
  };
}

/** @param {import('./view.js').Screen | undefined} screen */
export function drawComment(screen) {
  const form = byId("comment-form");
  form.hidden = !screen || !!runningJob() || !screen.canComment();

  if (state.view !== "design") session.part = null;
  const { part } = session;
  byId("part").hidden = !part;
  if (part) byId("part-name").textContent = `About: ${part.label}`;

  if (screen) byId("comment").placeholder = screen.commentHint();
  byId("point").hidden = !screen?.onPointAtPart || isViewerOpen();
  const home = byId(isViewerOpen() ? "viewer-comment" : "comment-dock");
  if (form.parentNode !== home) home.append(form);
}
