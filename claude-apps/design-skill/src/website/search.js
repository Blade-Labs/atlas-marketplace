// Finds the address of a business by its name, and pages that have moved.
import { ask } from "../claude/answers.js";
import { claude } from "../claude/connection.js";
import { wasStopped } from "../claude/errors.js";
import { findAddressPrompt } from "../prompts/website.js";
import {
  findAddress,
  isTheirOwn,
  otherPageOf,
  plainText,
  withoutEndSlash,
} from "./links.js";

/** @typedef {import('./visit.js').Visit} Visit */

/** @param {Visit} visit @returns {Promise<{url: string, title: string}[]>} */
async function search(query, { reader, call, signal }) {
  if (reader.search) return reader.search(query, call);
  if (!claude.limits?.webSearch) throw { code: "address" };
  const text = await ask(findAddressPrompt(query), { webSearch: true, signal });
  return [...text.matchAll(/https?:\/\/[^\s)<>"\]]+/g)].map(([url]) => ({
    url,
    title: "",
  }));
}

const letters = (text) => text.replace(/[^\p{L}\p{N}]/gu, "");

/**
 * Websites that may belong to a business, the likeliest first. Those with its name in the
 * address come before the others.
 * @param {string} name
 * @param {Visit} visit
 */
export async function findWebsites(name, visit) {
  const byHost = new Map();
  for (const { url, title } of await search(name, visit)) {
    const host = findAddress(url)?.host;
    if (host && isTheirOwn(host) && !byHost.has(host)) {
      byHost.set(host, { host, url, title: plainText(title) });
    }
  }
  const key = letters(name.toLowerCase());
  const hasName = ({ host }) => Number(letters(host).includes(key));
  return [...byHost.values()].sort((a, b) => hasName(b) - hasName(a));
}

/**
 * Where a page that is gone may have moved to: a page below it, one a search finds, or the
 * home page.
 * @param {string} address
 * @param {Visit} visit
 */
export async function findNearbyPage(address, visit) {
  const site = new URL(address);
  const path = withoutEndSlash(site.pathname);
  const lastWord = path.split("/").pop().replace(/[-_]/g, " ");
  const orNothing = (error) => {
    if (wasStopped(error)) throw error;
    return [];
  };
  const otherPages = (addresses) =>
    addresses.map((other) => otherPageOf(site, other)).filter(Boolean);
  const isBelow = (url) => url.pathname.startsWith(`${path}/`);
  const depth = (url) => url.pathname.split("/").filter(Boolean).length;

  const listed = await visit.reader
    .readSource(`${site.origin}/sitemap.xml`, visit.call)
    .then((source) => [...new Set(source.match(/https?:\/\/[^\s<>"')\]]+/g))])
    .then(otherPages)
    .catch(orNothing);
  const below = listed.filter(isBelow).sort((a, b) => depth(a) - depth(b));
  if (below[0]) return below[0].href;

  const results = await search(`${site.host} ${lastWord}`, visit).catch(
    orNothing,
  );
  const found = otherPages(results.map(({ url }) => url));
  const hasWord = (url) =>
    lastWord &&
    decodeURI(url.pathname).toLowerCase().includes(lastWord.toLowerCase());
  return (found.find(isBelow) || found.find(hasWord))?.href || site.origin;
}
