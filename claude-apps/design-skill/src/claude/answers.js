// Asks Claude and reads its answers while they are still being written.
import { redraw } from "../events.js";
import { claude } from "./connection.js";
import { signalOf } from "./jobs.js";

/**
 * @typedef {object} AskOptions
 * @property {string} step       The slot of the job this belongs to: stopping the job stops the question.
 * @property {'quick' | 'default' | 'complex'} [modelTier]
 * @property {Blob[]} [images]
 * @property {boolean} [webSearch]
 * @property {number} [rank]     See RANK in queue.js.
 * @property {(answer: {text: string}) => void} [onText]  Gets the whole text so far.
 */

/** Asks one question. @param {string} prompt @param {AskOptions} options */
export async function ask(prompt, { step, ...options }) {
  const { text } = await claude.ask(prompt, {
    cache: false,
    signal: signalOf(step),
    ...options,
  });
  return text;
}

/** Asks for a single small JSON object. An answer without one gives {}. */
export async function askForObject(prompt, options) {
  const text = await ask(prompt, { modelTier: "default", ...options });
  return JSON.parse(/\{[\s\S]*?\}/.exec(text)?.[0] || "{}");
}

/**
 * Asks for one JSON object per line and uses each line as soon as it is there.
 * Lines that are not JSON are left out.
 * @param {(item: object) => void} useItem
 */
export async function askForLines(prompt, options, useItem) {
  let used = 0;
  const useLine = (line) => {
    let item;
    try {
      item = JSON.parse(
        line
          .trim()
          .replace(/^```.*$/, "")
          .replace(/,$/, ""),
      );
    } catch {
      return;
    }
    if (item && typeof item === "object") {
      useItem(item);
      redraw();
    }
  };
  const read = (text, isComplete) => {
    const lines = text.slice(used).split("\n");
    const unfinished = lines.pop();
    for (const line of lines) {
      used += line.length + 1;
      useLine(line);
    }
    if (isComplete) useLine(unfinished);
  };
  read(
    await ask(prompt, { ...options, onText: ({ text }) => read(text, false) }),
    true,
  );
}

/** The HTML document inside an answer, or '' as long as there is none. */
export function htmlFrom(answer) {
  const start = answer.search(/<!doctype html|<html/i);
  return start < 0 ? "" : answer.slice(start).replace(/\n?```\s*$/, "");
}
