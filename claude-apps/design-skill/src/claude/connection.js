// What the page gets from Claude. Everything is null until connected, and stays null where
// the page is open outside Claude.
import { takeTurns } from "./queue.js";

export const claude = {
  /** Asks the user's own Claude: ask(prompt, options) gives {text}. */
  ask: null,
  /** What questions may carry, such as pictures or a web search. */
  limits: null,
  /** Saves files on the user's computer. */
  downloads: null,
  /** The connectors in the user's account. */
  connectors: null,
};

const use = async (name) => (await globalThis.claude?.use(name)) ?? null;

export async function connectClaude() {
  const sample = await use("sample");
  if (!sample) return;
  claude.ask = takeTurns(sample);
  claude.limits = await sample.limits().catch(() => null);
}

export async function connectDownloads() {
  claude.downloads = await use("downloads");
}

/** Claude has answered whether the page may save files and use connectors. */
let hasAnswered = false;

/** Claude is there, but gives the page no way to save. */
export const cannotSaveHere = () =>
  hasAnswered && (!claude.downloads || !claude.connectors);

/** The last thing the page asks for at the start. */
export async function connectSaving() {
  await connectConnectors();
  hasAnswered = !!globalThis.claude;
}

/** Connects once. May be called again by work that cannot wait for its turn at the start. */
export async function connectConnectors() {
  claude.connectors ??= await use("mcp");
  return claude.connectors;
}
