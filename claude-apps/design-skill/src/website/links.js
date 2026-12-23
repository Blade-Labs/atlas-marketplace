// Finds addresses in text, and the pages of a site that are worth reading. No page, no state.

/** Sites that write about a business but are not its own. */
const NOT_THEIR_OWN =
  /(^|\.)(wikipedia|facebook|instagram|linkedin|youtube|twitter|x|tiktok|yelp|tripadvisor|crunchbase|bloomberg|glassdoor|trustpilot|reddit|pinterest|amazon|apple|google|github|medium)\.(org|com|co)$/;
const FILE_NAME = /\.(js|ts|md|html?|css|png|jpe?g|svg|pdf|docx?|pptx?)$/i;
const USEFUL_PAGE =
  /guide|how-?it-?works|what-|why-|use-?case|product|feature|tour|example|docs|service|menu|shop|catalog|collection|about|pricing/i;
const USELESS_PAGE = /\.\w{2,4}$|login|sign|terms|privacy|legal|cookie|\/feed/i;

export const isTheirOwn = (host) => !NOT_THEIR_OWN.test(host);

const withoutWww = (host) => host.replace(/^www\./, "");
export const withoutEndSlash = (path) => path.replace(/\/+$/, "");

/**
 * The first website address in a text, also without https://. File names and email
 * addresses do not count.
 * @returns {{host: string, url: string} | null}
 */
export function findAddress(text) {
  const match = String(text).match(
    /(?<![@\w.-])(?:https?:\/\/)?((?:[\p{L}\p{N}-]+\.)+\p{L}{2,})(?::\d+)?(\/[^\s"<>]*)?(?![\w@])/iu,
  );
  if (!match || FILE_NAME.test(match[1])) return null;
  const address = match[0].replace(/[.,;)]+$/, "");
  return {
    host: withoutWww(match[1].toLowerCase()),
    url: /^https?:/i.test(address) ? address : `https://${address}`,
  };
}

/** Plain words from Markdown or HTML. */
export const plainText = (text) =>
  String(text || "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/data:\S+/g, "")
    .replace(/\\([\\[\]()*_])/g, "$1")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n+/g, "\n")
    .trim();

/** The address as a URL if it is another page of the same site, or null. */
export function otherPageOf(site, address) {
  try {
    const url = new URL(address);
    const isSameSite = withoutWww(url.host) === withoutWww(site.host);
    const isOtherPage =
      withoutEndSlash(url.pathname) !== withoutEndSlash(site.pathname);
    return isSameSite && isOtherPage ? url : null;
  } catch {
    return null;
  }
}

/** Up to two linked pages of the same site that say more about this one. */
export function pagesWorthReading(address, markdown) {
  const url = new URL(address);
  const here = withoutEndSlash(url.pathname);
  const pages = new Map();
  for (const [, target] of String(markdown || "").matchAll(/\]\(([^)\s]+)/g)) {
    let link;
    try {
      link = new URL(target, address);
    } catch {
      continue;
    }
    link.hash = "";
    link.search = "";
    const path = withoutEndSlash(link.pathname);
    if (
      link.host !== url.host ||
      path === here ||
      !path ||
      USELESS_PAGE.test(path)
    )
      continue;
    const isBelow = here && path.startsWith(`${here}/`);
    const depth = path.split("/").length;
    const score =
      (isBelow ? 3 : 0) + (USEFUL_PAGE.test(path) ? 2 : 0) - depth * 0.3;
    pages.set(path, { address: link.href, score });
  }
  return [...pages.values()]
    .filter(({ score }) => score > 0.5)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2)
    .map(({ address }) => address);
}
