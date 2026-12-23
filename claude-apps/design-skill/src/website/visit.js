// Opens the user's website with the reader they connected and notes what Claude should know.
import { claude, connectConnectors } from "../claude/connection.js";
import { wasStopped } from "../claude/errors.js";
import { emit, redraw } from "../events.js";
import { readLogo } from "../logo/clean.js";
import { saveState, session, state } from "../state.js";
import { chosenReader } from "./chosen-reader.js";
import {
  findAddress,
  pagesWorthReading,
  plainText,
  withoutEndSlash,
} from "./links.js";
import { coloursIn, fetchPicture } from "./pictures.js";
import { findNearbyPage, findWebsites } from "./search.js";

/**
 * @typedef {object} Website
 * @property {string} q       What the user typed.
 * @property {'busy' | 'read' | 'no'} state
 * @property {string} [say]   While busy: what is happening.
 * @property {string} [code]  When it failed: why.
 * @property {{host: string, url: string}[]} [others]  Other websites it could have been.
 *
 * Once it is read:
 * @property {string} [by]    The reader that opened it.
 * @property {string} [url]
 * @property {string} [host]
 * @property {string} [at]    The page that was read, without https://.
 * @property {string} [gone]  The page the user named, if it is not there.
 * @property {string} [name]
 * @property {string} [about]
 * @property {string} [text]
 * @property {string[]} [fonts]
 * @property {string[]} [paint]  Colours measured in its picture.
 * @property {boolean} [seen]    There is a picture of it.
 * @property {boolean} [logo]    There is a logo file.
 */

/**
 * One go at opening a website.
 * @typedef {object} Visit
 * @property {import('./chosen-reader.js').Reader} reader
 * @property {import('./chosen-reader.js').CallTool} call  Calls a tool of the reader.
 * @property {AbortSignal} signal
 * @property {() => boolean} isCurrent  False once a newer visit has taken over.
 * @property {(text: string) => void} onProgress
 */

const TEN_MINUTES = 600_000;

let controller = null;
let done = Promise.resolve();

/** Resolves when the visit that was started last has ended. */
export const lastVisit = () => done;

/** Stops the visit and forgets the website. */
export function forgetWebsite() {
  controller?.abort();
  controller = null;
  state.web = null;
}

/**
 * @param {string} query     A website address, or the name of a business.
 * @param {string} [chosenUrl]  The address, when the user already picked it from a list.
 */
export function visitWebsite(query, chosenUrl) {
  controller?.abort();
  controller = new AbortController();
  if (session.websiteScreenshot) {
    session.screenshots = session.screenshots.filter(
      (file) => file !== session.websiteScreenshot,
    );
    session.websiteScreenshot = null;
  }
  if (state.logo?.web) state.logo = null;
  state.web = { q: query, state: "busy", say: "Looking for it…" };
  emit("website");
  done = visit(query, chosenUrl, controller);
  return done;
}

async function visit(query, chosenUrl, mine) {
  const reader = chosenReader();
  const isCurrent = () => mine === controller;
  const onProgress = (text) => {
    if (!isCurrent()) return;
    state.web.say = text;
    emit("website");
  };
  const call = callerFor(reader, mine.signal);
  try {
    const plan = { reader, call, signal: mine.signal, isCurrent, onProgress };
    const website = await openAndRead(query, chosenUrl, plan);
    if (!website) return;
    state.web = website;
  } catch (error) {
    if (!isCurrent()) return;
    state.web = wasStopped(error)
      ? null
      : {
          q: query,
          state: "no",
          code: error?.code || "upstream_error",
          others: [],
        };
  }
  saveState();
  emit("website");
  if (state.view !== "start") redraw();
}

/**
 * @param {Visit} visit
 * @returns {Promise<Website | null>} Null if another visit has taken over.
 */
async function openAndRead(query, chosenUrl, visit) {
  const { reader, isCurrent } = visit;
  if (!(await connectConnectors())) throw { code: "no_mcp" };

  let url = chosenUrl || findAddress(query)?.url;
  let others = [];
  if (!url) {
    const [first, ...rest] = await findWebsites(query, visit);
    if (!first) throw { code: "nothing" };
    url = new URL(first.url).origin;
    others = rest.slice(0, 3);
  }
  if (!isCurrent()) return null;

  const host = findAddress(url)?.host || url;
  const opened = await openPage(url, host, visit);
  if (!opened) return null;
  const { page, gone } = opened;
  url = opened.url;

  const morePages = readMorePages(url, page.text, visit);
  // It is awaited further down. Until then a failure must not count as unhandled.
  morePages.catch(() => {});
  const text = plainText(page.text).slice(0, 5000);
  const logo = await firstUsableLogo(page.logoUrls, visit);
  if (!isCurrent()) return null;
  if (!text && !page.picture) throw { code: "nothing" };

  if (page.picture && claude.limits?.images) {
    const file = new File([page.picture], `${host}.jpg`, {
      type: page.picture.type,
    });
    session.websiteScreenshot = file;
    session.screenshots = [file, ...session.screenshots].slice(0, 4);
  }
  if (logo && (!state.logo || state.logo.found) && !state.noLogo)
    state.logo = logo;
  const paint = page.picture
    ? await coloursIn(page.picture).catch(() => [])
    : [];
  const firstOf = (value) => plainText(Array.isArray(value) ? value[0] : value);
  const fonts = [...new Set((page.fonts || []).filter(Boolean))].slice(0, 4);
  return {
    q: query,
    by: reader.name,
    state: "read",
    url,
    host,
    others: others.filter((other) => other.host !== host),
    name: firstOf(page.name || host).slice(0, 60),
    about: firstOf(page.about).slice(0, 300),
    fonts: fonts.map(plainText),
    text: text + (await morePages),
    at: url.replace(/^https?:\/\/(www\.)?|\/$/g, ""),
    gone,
    seen: !!session.websiteScreenshot,
    logo: !!logo,
    paint,
  };
}

/** Opens a page. If it is gone, looks for one close by. @param {Visit} visit */
async function openPage(url, host, visit) {
  const { reader, call, isCurrent, onProgress } = visit;
  const { pathname } = new URL(url);
  const isHomePage = pathname.length <= 1;
  onProgress(`Opening ${host}…`);
  const page = await reader.open(url, call, onProgress).catch((error) => {
    if (!isHomePage && ["tool_error", "nothing"].includes(error?.code))
      return null;
    throw error;
  });
  if (page && !isMissing(page)) return { page, url, gone: "" };
  if (isHomePage) throw { code: "nothing" };

  const gone = host + withoutEndSlash(pathname);
  onProgress(`${gone} is not there. Looking close by…`);
  const nearby = await findNearbyPage(url, visit);
  if (!isCurrent()) return null;
  onProgress(`Opening ${nearby.replace(/^https?:\/\//, "")}…`);
  const other = await reader.open(nearby, call, onProgress);
  if (isMissing(other)) throw { code: "nothing" };
  return { page: other, url: nearby, gone };
}

/** Many sites answer with a page that only says that there is no page. */
function isMissing({ name, text, picture }) {
  const title = Array.isArray(name) ? name[0] : name;
  if (/\b404\b|page not found|not found$/i.test(title || "")) return true;
  const words = String(text || "");
  return !picture && words.length < 400 && /\b404\b|not found/i.test(words);
}

/** @param {Visit} visit */
async function readMorePages(url, markdown, { reader, call }) {
  const texts = await Promise.all(
    pagesWorthReading(url, markdown).map(async (address) => {
      try {
        const text = await reader.readWords(address, call);
        if (isMissing({ text })) return "";
        const words = plainText(text).slice(0, 2600);
        return `\n\nAnother page, ${new URL(address).pathname}:\n${words}`;
      } catch (error) {
        if (wasStopped(error)) throw error;
        return "";
      }
    }),
  );
  return texts.join("");
}

/** @param {Visit} visit */
async function firstUsableLogo(addresses = [], { reader, call }) {
  const unique = new Set(
    addresses.filter((url) => typeof url === "string" && url),
  );
  for (const url of [...unique].slice(0, 3)) {
    try {
      const file = await fetchPicture(url, "w=720&output=png", reader, call);
      if (!file) continue;
      const logo = await readLogo(file);
      if (!logo.photo && logo.ratio < 14 && logo.ratio > 0.2)
        return { ...logo, web: true };
    } catch (error) {
      if (wasStopped(error)) throw error;
    }
  }
  return null;
}

/** Calls the reader's tools. A call that may work the second time is made once more. */
function callerFor(reader, signal) {
  return async function call(tool, input, { retry = true } = {}) {
    try {
      const cache = { staleTime: TEN_MINUTES, gcTime: TEN_MINUTES };
      return await claude.connectors.callTool(reader.name, tool, input, {
        signal,
        cache,
      });
    } catch (error) {
      if (!retry || !error?.retryable || signal.aborted) throw error;
      const wait = error.retryAfterMs || 900 + Math.random() * 900;
      await new Promise((resolve) => setTimeout(resolve, wait));
      return call(tool, input, { retry: false });
    }
  };
}
