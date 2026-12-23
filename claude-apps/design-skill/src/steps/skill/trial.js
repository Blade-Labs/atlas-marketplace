// "Does it work?": a fresh Claude gets only the skill and makes something with it.
import { ask, htmlFrom } from "../../claude/answers.js";
import { runJob, runningJob } from "../../claude/jobs.js";
import { cleanHtml } from "../../clean-html.js";
import { guides } from "../../export/guides.js";
import { skillFiles } from "../../export/skill-files.js";
import { withLogo } from "../../logo/placing.js";
import { trialPrompt } from "../../prompts/trial.js";
import { state } from "../../state.js";
import { shownTheme } from "../../theme/shown.js";
import { button, byId } from "../../ui/dom.js";
import {
  createPreview,
  openLabel,
  showDesign,
  waitingNote,
} from "../../ui/preview-frame.js";
import { openViewer } from "../../ui/viewer.js";
import { startSkill } from "../flow.js";

const IDEAS = [
  "A price list to hang on the wall",
  "An Instagram post",
  "A thank-you card",
  "An invoice",
];
/** The piece is shown while it is written: from this many characters on, and this often. */
const ENOUGH_TO_SHOW = 900;
const SHOW_EVERY = 2600;

/** What a fresh Claude would only look at, and pictures, are left out. */
const isReadable = ([path]) => !/^examples|kit\.html$|png$/.test(path);

export function setUpTrial() {
  const task = byId("trial-task");
  byId("trial-ideas").append(
    ...IDEAS.map((idea) => button(idea, () => (task.value = idea))),
  );
  byId("trial-start").onclick = () => runJob(tryOut, { slot: "trial" });
  byId("trial-repair").onclick = correctSkill;
}

export function drawTrial() {
  const isRunning = !!runningJob("trial");
  const isBusy = isRunning || !!runningJob("skill");
  byId("trial-start").disabled = isBusy || guides.status !== "ready";
  byId("trial-repair").disabled = isBusy;
  byId("trial-fix").hidden = !state.trial || isRunning;
}

async function tryOut() {
  state.task = byId("trial-task").value.trim() || IDEAS[0];
  state.trial = "";
  const preview = createPreview("pdf", "it full size");
  preview.onclick = () =>
    openViewer({ format: "pdf", title: state.task, html: state.trial });
  preview.append(waitingNote("A fresh Claude is reading your skill"));
  byId("trial-result").replaceChildren(preview);

  const withTheirLogo = (html) => withLogo(html, shownTheme());
  let shownAt = 0;
  const showSoFar = ({ text }) => {
    const html = htmlFrom(text);
    const body = html.search(/<body/i);
    const isEnough = body >= 0 && html.length - body >= ENOUGH_TO_SHOW;
    if (!isEnough || Date.now() - shownAt < SHOW_EVERY) return;
    shownAt = Date.now();
    showDesign(preview, withTheirLogo(html));
  };

  const text = await ask(
    trialPrompt(skillFiles().filter(isReadable), state.task),
    {
      step: "trial",
      modelTier: "complex",
      onText: showSoFar,
    },
  );
  const html = cleanHtml(htmlFrom(text));
  if (!html) throw { code: "upstream_error" };
  state.trial = withTheirLogo(html);
  showDesign(preview, state.trial);
  preview.append(openLabel());
}

/** What was off goes into the skill, so it is right the next time. */
function correctSkill() {
  const field = byId("trial-wrong");
  const complaint = field.value.trim();
  if (!complaint) {
    field.focus();
    return;
  }
  state.asked.push(`Skill: ${complaint}`);
  field.value = "";
  byId("trial-result").replaceChildren();
  startSkill({ complaint });
}
