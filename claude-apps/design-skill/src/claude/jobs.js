// Every step works by itself, so the user can walk around while Claude works.
//
// A job belongs to a slot: a step, and for layouts and designs also the piece, such as
// "layout:deck". There is one job per slot.
import { emit, redraw } from "../events.js";
import { saveState, state } from "../state.js";
import { currentMessage } from "../ui/messages.js";
import { inPlainWords, wasStopped } from "./errors.js";

/** @typedef {{controller: AbortController, startedAt: number, done: Promise<void>}} Job */

/** @type {Map<string, Job>} */
const jobs = new Map();
/** What went wrong last, by slot. */
const failures = {};
/** Slots that finished while the user was looking at something else. */
const finishedUnseen = new Set();
let clock = null;

export const slotOf = (step = state.view, format = state.format) =>
  step === "layout" || step === "design" ? `${step}:${format}` : step;

/** The job that is running for a step, if there is one. */
export const runningJob = (step, format) => jobs.get(slotOf(step, format));

/** Stops with the job of this slot. */
export const signalOf = (slot) => jobs.get(slot)?.controller.signal;

export const failureOf = (slot) => failures[slot];
export const isFinishedUnseen = (slot) => finishedUnseen.has(slot);
/** The user looks at it now. Says whether it was new. */
export const markSeen = (slot) => finishedUnseen.delete(slot);

/** Keeps the message for its step, and shows it if the user is there. */
export function reportFailure(slot, text) {
  failures[slot] = text;
  if (slot === slotOf()) currentMessage().textContent = text;
}

/**
 * Runs a job in a slot. Without `replace`, a job that is already there goes on and this one
 * does nothing.
 * @returns {Promise<any>} The error, or undefined if all went well.
 */
export async function runJob(work, { slot = slotOf(), replace = false } = {}) {
  const earlier = jobs.get(slot);
  if (earlier) {
    if (!replace) return;
    earlier.controller.abort();
    await earlier.done;
    if (jobs.has(slot)) return;
  }

  let finish;
  const done = new Promise((resolve) => (finish = resolve));
  jobs.set(slot, {
    controller: new AbortController(),
    startedAt: Date.now(),
    done,
  });
  finishedUnseen.delete(slot);
  reportFailure(slot, "");
  startClock();
  redraw();
  try {
    await work();
    // Layouts that go on being drawn after one was chosen are no news.
    const isLeftover =
      slot === `layout:${state.format}` && state.layout[state.format];
    if (slot !== slotOf() && !isLeftover) finishedUnseen.add(slot);
  } catch (error) {
    if (!wasStopped(error)) reportFailure(slot, inPlainWords(error));
    return error || { code: "upstream_error" };
  } finally {
    jobs.delete(slot);
    saveState();
    redraw();
    finish();
  }
}

/** Stops the job of a step, if there is one, and waits until it has ended. */
export async function stopJob(step, format) {
  const job = runningJob(step, format);
  job?.controller.abort();
  await job?.done;
}

/** Stops everything and forgets all messages. */
export async function stopAllJobs() {
  const running = [...jobs.values()];
  for (const job of running) job.controller.abort();
  await Promise.all(running.map((job) => job.done));
  finishedUnseen.clear();
  for (const slot of Object.keys(failures)) delete failures[slot];
}

/** Ticks each second while something runs, and once more at the end. */
function startClock() {
  clock ??= setInterval(() => {
    if (!jobs.size) {
      clearInterval(clock);
      clock = null;
    }
    emit("second");
  }, 1000);
}
