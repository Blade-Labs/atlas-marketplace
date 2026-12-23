// Takes everything out of a design that could act by itself. The page never runs scripts of a
// design, but the user downloads it, opens it elsewhere and gives it to others.

/** noscript and template go too: another browser setting reads what is inside in another way. */
const REMOVED =
  "script, noscript, template, iframe, frame, frameset, object, embed, applet, base, meta[http-equiv]";
const ADDRESSES = ["href", "xlink:href", "src", "action", "formaction"];
/** Stands for the address of the design itself. */
const OWN_PAGE = "https://design.invalid";
const LINK_PROTOCOLS = ["http:", "https:", "mailto:", "tel:"];

/** Cleaning a page can, in theory, make new markup out of old text, so the result is read again. */
const MOST_ROUNDS = 4;

/**
 * @param {string} html  One complete document.
 * @returns {string} The same text if there was nothing to take out. Empty if it cannot be cleaned.
 */
export function cleanHtml(html) {
  let cleaned = html;
  for (let round = 0; round < MOST_ROUNDS; round++) {
    const page = new DOMParser().parseFromString(cleaned, "text/html");
    if (!removeWhatActs(page)) return cleaned;
    cleaned = `<!DOCTYPE html>\n${page.documentElement.outerHTML}`;
  }
  return "";
}

/** @param {Document} page @returns {boolean} Whether there was anything to take out. */
function removeWhatActs(page) {
  let found = false;
  const remove = (part) => {
    part.remove();
    found = true;
  };
  for (const element of page.querySelectorAll(REMOVED)) {
    if (!isCharset(element)) remove(element);
  }
  for (const element of page.querySelectorAll("*")) {
    // An animation in an SVG can give a link another address.
    const target = element.getAttribute("attributeName") || "";
    if (/href$|^on/i.test(target.trim())) remove(element);
    for (const { name, value } of [...element.attributes]) {
      if (isAllowed(element, name.toLowerCase(), value)) continue;
      element.removeAttribute(name);
      found = true;
    }
  }
  return found;
}

const isCharset = (element) =>
  element.getAttribute("http-equiv")?.trim().toLowerCase() === "content-type";

function isAllowed(element, name, value) {
  if (name.startsWith("on") || name === "srcdoc") return false;
  if (!ADDRESSES.includes(name)) return true;
  const { protocol, origin } = readAddress(value);
  // A form may stay on its page, but never send what is typed to somebody else.
  if (name.endsWith("action")) return origin === OWN_PAGE;
  const isPicture = /^(img|image|source|link|use)$/i.test(element.localName);
  if (protocol === "data:") return isPicture;
  return LINK_PROTOCOLS.includes(protocol);
}

/** The browser's own reading, so "java\nscript:" is seen for what it is. */
function readAddress(value) {
  try {
    return new URL(value, OWN_PAGE);
  } catch {
    return { protocol: "", origin: "" };
  }
}
