// Where the app starts. It connects the screens to the page and draws them again whenever
// something changed. What the app knows is in state.js, how the steps follow in steps/flow.js.
import {
  claude,
  connectClaude,
  connectDownloads,
  connectSaving,
} from "./claude/connection.js";
import { on, redraw } from "./events.js";
import { state } from "./state.js";
import { drawFileReader } from "./steps/skill/file-reader.js";
import { drawSkill, getGuides, setUpSkill } from "./steps/skill/view.js";
import { drawStart, setUpStart } from "./steps/start/view.js";
import { drawStepBar, setUpStepBar } from "./steps/step-bar.js";
import { setUpPairs } from "./steps/theme/pairs.js";
import {
  drawCurrentComment,
  drawWorkbench,
  setUpWorkbench,
} from "./steps/workbench/view.js";
import { byId } from "./ui/dom.js";
import { fitAll, setUpFitting } from "./ui/fit.js";
import { setUpViewer } from "./ui/viewer.js";
import { drawVisitorNote } from "./ui/visitor-note.js";

const NEEDS_CLAUDE =
  "Open this in Claude to use it. It needs your own Claude to design.";

function drawPage() {
  drawStepBar();
  drawStart();
  drawWorkbench();
  drawSkill();
  drawVisitorNote();
  requestAnimationFrame(fitAll);
}

setUpStepBar();
setUpStart();
setUpWorkbench();
setUpPairs();
setUpSkill();
setUpViewer();
setUpFitting();

on("change", drawPage);
on("second", drawStepBar);
on("viewer", drawCurrentComment);
on("website", () => {
  drawStart();
  drawStepBar();
  // The first step of finding a theme is opening the website.
  if (state.view === "theme") drawWorkbench();
});
on("draft", () => {
  if (state.view === "skill") drawFileReader();
});

getGuides();
// Each of these asks Claude for one permission. The page can be used while they come in.
await connectClaude();
if (!claude.ask) byId("start-message").textContent = NEEDS_CLAUDE;
redraw();
await connectDownloads();
redraw();
await connectSaving();
redraw();
