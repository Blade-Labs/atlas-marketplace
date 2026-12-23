// The last step: the finished work and the skill, to read, to take along and to try.
import { runningJob } from "../../claude/jobs.js";
import { guides, loadGuides } from "../../export/guides.js";
import { skillFiles } from "../../export/skill-files.js";
import { parseSkill } from "../../export/skill-text.js";
import { redraw } from "../../events.js";
import { FORMATS } from "../../formats.js";
import { session, state } from "../../state.js";
import { byId } from "../../ui/dom.js";
import { drawFileReader } from "./file-reader.js";
import { drawFinishedPieces } from "./finished-pieces.js";
import { drawSaving, setUpSaving } from "./saving.js";
import { drawTrial, setUpTrial } from "./trial.js";

export function setUpSkill() {
  setUpSaving();
  setUpTrial();
  byId("guides-retry").onclick = getGuides;
  byId("skill-stop").onclick = () =>
    (runningJob("trial") || runningJob("skill"))?.controller.abort();
}

/** Fetches the files that are the same for everybody. The page can be used meanwhile. */
export async function getGuides() {
  const loading = loadGuides();
  redraw();
  await loading;
  redraw();
}

export function drawSkill() {
  byId("skill").hidden = state.view !== "skill";
  if (state.view !== "skill") return;
  const progress = {
    isWritten: !!parseSkill(state.skill),
    isWriting: !!runningJob("skill"),
    isDrawing: !!runningJob("design"),
  };
  const isComplete =
    guides.status === "ready" &&
    progress.isWritten &&
    !progress.isWriting &&
    !progress.isDrawing;

  byId("skill-title").textContent = title(progress);
  byId("skill-about").textContent = about(progress);
  byId("guides-problem").hidden = guides.status !== "failed";
  byId("trial").hidden = !progress.isWritten;
  byId("skill-stop").hidden = !progress.isWriting && !runningJob("trial");
  const reader = byId("skill-reader");
  const topBefore = reader.getBoundingClientRect().top;
  drawFileReader();
  drawFinishedPieces();
  byId("file-count").textContent = fileCount(isComplete, progress);
  drawSaving(isComplete && !runningJob("save"));
  drawTrial();

  // What comes in above must not push away what the user is reading.
  const moved = reader.getBoundingClientRect().top - topBefore;
  if (session.openFileChosen && Math.abs(moved) > 2) {
    scrollBy({ top: moved, behavior: "instant" });
  }
}

const pieceName = () => FORMATS[state.format].name;

function title({ isWritten, isWriting }) {
  if (isWritten) return `Your ${pieceName()} and your skill`;
  return isWriting ? "Your skill, as it is written" : "Your skill, so far";
}

function about({ isWritten, isWriting, isDrawing }) {
  if (!isWritten && !isWriting) {
    return state.theme
      ? "The guides are ready to read. Your theme is in too. Your taste and finished work join as you go."
      : "The guides are ready to read. Your theme, taste and finished work join as you go.";
  }
  if (!isWritten) {
    return "Claude writes down your taste here. Look around: every other file is ready.";
  }
  if (isWriting)
    return "Claude is bringing your skill up to date with your last changes.";
  if (isDrawing) {
    return `Your skill is written. Your ${pieceName()} is still being made and joins it when it is done.`;
  }
  return "Take both with you. The skill lets any Claude make the next piece in your taste: a page, a deck, a PDF, a post.";
}

function fileCount(isComplete, { isWritten, isDrawing }) {
  const count = skillFiles().length;
  if (isComplete) {
    return `${count} files: a router, a guide for each kind of piece, your theme, your work as examples, and your taste.`;
  }
  let what = "your taste is written";
  if (guides.status !== "ready") what = "its guides are loaded";
  else if (isDrawing || (!isWritten && !state.html[state.format])) {
    what = `your ${pieceName()} is finished`;
  } else if (isWritten) what = "it is up to date";
  return `You can take it as soon as ${what}. ${count} files are ready to read below.`;
}
