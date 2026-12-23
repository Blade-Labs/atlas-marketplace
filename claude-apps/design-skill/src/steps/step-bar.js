// The five steps at the top: which one is open, which are done, and what each is doing.
import {
  failureOf,
  isFinishedUnseen,
  runningJob,
  slotOf,
} from "../claude/jobs.js";
import { currentLayouts, session, state } from "../state.js";
import { byId, create } from "../ui/dom.js";
import { isBlank, openStep } from "./flow.js";

const STEPS = {
  start: {
    name: "Business",
    isDone: () => !isBlank(),
    hasContent: () => true,
    activity: () => "",
  },
  theme: {
    name: "Theme",
    isDone: () => !!state.theme,
    hasContent: () => state.themes.length > 0 || state.pairing,
    activity: () => (state.web?.state === "busy" ? "Opening site" : "Reading"),
  },
  layout: {
    name: "Layout",
    isDone: () => !!state.layout[state.format],
    hasContent: () => currentLayouts().length > 0,
    activity() {
      const layouts = currentLayouts();
      const drawn = layouts.filter((layout) => !layout.busy).length;
      return layouts.length
        ? `${drawn} of ${layouts.length} drawn`
        : "Planning";
    },
  },
  design: {
    name: "Design",
    isDone: () => !!state.html[state.format],
    hasContent: () => !!state.html[state.format],
    activity() {
      const making = session.making[state.format];
      if (making?.quick) return "Changing";
      return making?.step === "check" ? "Checking" : "Drawing";
    },
  },
  skill: {
    name: "Your skill",
    isDone: () => !!state.skill && !state.stale,
    hasContent: () => !!state.skill,
    activity: () => (state.skill ? "Updating" : "Writing"),
  },
};

export function setUpStepBar() {
  byId("steps")
    .querySelector("ol")
    .append(...Object.keys(STEPS).map(stepItem));
}

function stepItem(step) {
  const button = create(
    "button",
    { type: "button", onclick: () => step !== state.view && openStep(step) },
    create("i", { className: "state", ariaHidden: "true" }),
    create(
      "span",
      {},
      create("b", { textContent: STEPS[step].name }),
      create("small"),
    ),
  );
  button.dataset.step = step;
  return create("li", {}, button);
}

export function drawStepBar() {
  for (const item of byId("steps").querySelectorAll("li")) {
    const button = item.firstElementChild;
    const { step } = button.dataset;
    const isOpen = step === state.view;
    const [kind, words] = statusOf(step);

    if (isOpen) button.setAttribute("aria-current", "step");
    else button.removeAttribute("aria-current");
    item.classList.toggle("now", isOpen);
    item.classList.toggle("done", STEPS[step].isDone());
    item.classList.toggle(
      "can",
      STEPS[step].hasContent() || !!runningJob(step),
    );
    for (const other of ["busy", "bad", "new"])
      item.classList.toggle(other, other === kind);

    const status = button.querySelector("small");
    if (status.textContent !== words) status.textContent = words;
    status.hidden = !words;
  }
}

/** @returns {['busy' | 'bad' | 'new' | '', string]} What a step is doing, in one or two words. */
function statusOf(step) {
  const job = runningJob(step);
  if (job)
    return ["busy", `${STEPS[step].activity()} ${timeSince(job.startedAt)}`];
  const slot = slotOf(step);
  if (failureOf(slot)) return ["bad", "Did not finish"];
  if (isFinishedUnseen(slot) && step !== state.view) return ["new", "Ready"];
  return ["", ""];
}

/** Minutes and seconds, such as 1:05. */
function timeSince(start) {
  const seconds = Math.floor((Date.now() - start) / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
