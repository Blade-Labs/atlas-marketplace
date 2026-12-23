// A page may not open other websites. A connector in the user's own account can. This is the
// list of connectors the app understands, and which one the user chose.
import { exa } from "./readers/exa.js";
import { firecrawl } from "./readers/firecrawl.js";
import { jina } from "./readers/jina.js";

const STORAGE_KEY = "design-skill-reader";

/**
 * A connector that can open websites. Each answers in its own way; its adapter turns the
 * answers into the same shape.
 * @typedef {object} Reader
 * @property {string} name         As the connector is called in Claude.
 * @property {string[]} gives      What it can see: Words, Picture, Colours, Fonts, Logo.
 * @property {string} description  One line for the user.
 * @property {string} connectUrl   Where the user adds it to Claude.
 * @property {(url: string, call: CallTool, onProgress: (text: string) => void) => Promise<Page>} open
 * @property {(url: string, call: CallTool) => Promise<string>} readWords  The words of one more page.
 * @property {(url: string, call: CallTool) => Promise<string>} readSource  A page as it is, for lists of links.
 * @property {(query: string, call: CallTool) => Promise<{url: string, title: string}[]>} [search]
 *   Without it, Claude's own web search finds the address.
 * @property {(url: string, call: CallTool) => Promise<string>} [readPictureText]
 *   Reads an address whose answer is a picture written as text.
 */

/** @typedef {(tool: string, input: object, options?: {retry?: boolean}) => Promise<object>} CallTool */

/**
 * What a reader found on one page.
 * @typedef {object} Page
 * @property {string} [name]
 * @property {string} [about]
 * @property {string} [text]
 * @property {Blob | null} [picture]
 * @property {string[]} [logoUrls]  Likely logo files, the best first.
 * @property {string[]} [fonts]
 */

/** @type {Reader[]} */
export const READERS = [firecrawl, jina, exa];

let chosen = READERS.find(({ name }) => name === load());

/** @returns {Reader | undefined} */
export const chosenReader = () => chosen;

export function chooseReader(reader) {
  chosen = reader;
  try {
    localStorage.setItem(STORAGE_KEY, reader.name);
  } catch {
    // Not kept for the next visit.
  }
}

function load() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}
