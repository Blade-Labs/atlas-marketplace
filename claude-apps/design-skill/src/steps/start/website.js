// The website field: what the user types, how opening it goes, and what Claude sees there.
import { session, state } from "../../state.js";
import { groundFor } from "../../logo/placing.js";
import { button, byId, create } from "../../ui/dom.js";
import { fileUrl } from "../../ui/file-url.js";
import { chosenReader } from "../../website/chosen-reader.js";
import { findAddress } from "../../website/links.js";
import { visitWebsite } from "../../website/visit.js";
import { openReaderDialog } from "./reader-dialog.js";

/** Why a website could not be opened. {reader} is the connector. */
const PROBLEMS = {
  server_not_connected: "{reader} is not connected in your Claude yet.",
  needs_reauth: "{reader} needs you to sign in again in Claude.",
  no_mcp: "Connectors do not work in this view. Drop a screenshot instead.",
  selection_required:
    "You have two connectors named {reader}. Choose one in Claude, then try again.",
  nothing: "I could not find it. Try the full address, or drop a screenshot.",
  not_in_manifest: "You did not allow {reader} here.",
  consent_required: "You did not allow {reader} here.",
  approval_required: "Claude needs your yes before {reader} can open it.",
  blocked_by_policy: "{reader} cannot be used here.",
  rate_limited: "{reader} is busy, or its free limit for today is used up.",
  tool_error:
    "{reader} could not open it. The site may block it, or the free limit for today is used up.",
};
const MUST_CONNECT = ["server_not_connected", "needs_reauth"];

const plainButton = (label, onclick) => button(label, onclick, "plain");

export function setUpWebsite() {
  const field = byId("website");
  field.oninput = () => (session.typedWebsite = field.value);
  field.onkeydown = (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    lookUp(field.value);
  };
  field.onpaste = () =>
    setTimeout(() => findAddress(field.value) && lookUp(field.value), 50);
  byId("look-up").onclick = () => lookUp(field.value);
  byId("choose-reader").onclick = () => {
    const isWaiting = field.value.trim() && state.web?.state !== "read";
    openReaderDialog(isWaiting ? () => lookUp(field.value) : null);
  };
}

/** Opens a website, after the user has chosen what opens it. */
function lookUp(text, chosenUrl) {
  const query = text.trim();
  if (!query) return;
  if (chosenReader()) visitWebsite(query, chosenUrl);
  else openReaderDialog(() => lookUp(query, chosenUrl));
}

export function drawWebsite() {
  drawWebsitePreview();
  const { web } = state;
  const isBusy = web?.state === "busy";
  const field = byId("website");
  field.value ||= web?.q || "";
  session.typedWebsite = field.value;
  byId("look-up").disabled = isBusy;

  const status = byId("website-status");
  const words = statusWords(web);
  status.classList.toggle("busy", isBusy);
  status.replaceChildren(...words);
  status.hidden = !words.length;
}

/** @param {import('../../website/visit.js').Website | null} web @returns {(string | Node)[]} */
function statusWords(web) {
  if (web?.state === "busy") return [web.say];
  if (web?.state === "read") return readWords(web);
  if (web?.state === "no") return problemWords(web);
  return [];
}

function readWords(web) {
  const words = [
    web.gone ? `${web.gone} is not there, so Claude read another page. ` : "",
    create("b", { textContent: web.gone ? web.at : web.host }),
    web.seen
      ? " read. "
      : " read, words only. Drop a screenshot so Claude can see the look. ",
  ];
  if (web.others?.length) {
    const others = web.others
      .slice(0, 2)
      .map(({ host, url }) =>
        plainButton(host, () => lookUp(web.q, new URL(url).origin)),
      );
    words.push("Not yours? ", ...others);
  } else if (web.seen && !web.logo && !state.logo) {
    words.push("Claude will cut the logo out of the picture.");
  }
  return words.filter(Boolean);
}

function problemWords({ code }) {
  const reader = chosenReader();
  const tryAgain = () => lookUp(byId("website").value);
  const problem = PROBLEMS[code] || "{reader} could not open it.";
  const words = [problem.replace("{reader}", reader?.name), " "];
  if (code === "no_mcp") return words;

  const mustConnect = MUST_CONNECT.includes(code);
  if (mustConnect) {
    const link = { href: reader.connectUrl, target: "_blank", rel: "noopener" };
    words.push(create("a", { ...link, textContent: "Connect it" }), ", then ");
  }
  words.push(
    plainButton(mustConnect ? "try again" : "Try again", tryAgain),
    " or ",
    plainButton("use another", () => openReaderDialog(tryAgain)),
    ".",
  );
  return words;
}

/** The website as Claude sees it takes the place of the examples. */
function drawWebsitePreview() {
  const { web, logo } = state;
  const picture = session.websiteScreenshot;
  const isSeen = web?.state === "read" && !!picture;
  byId("website-preview").hidden = !isSeen;
  byId("examples").hidden = isSeen;
  if (!isSeen) return;

  const findings = create("div", { className: "findings" });
  if (logo) {
    const sign = create("img", {
      className: "found-logo",
      src: logo.src,
      alt: "Your logo",
    });
    sign.style.background = groundFor(logo);
    findings.append(sign);
  }
  const swatches = (web.paint || []).map((colour) => {
    const swatch = create("i", { title: colour });
    swatch.style.background = colour;
    return swatch;
  });
  findings.append(create("span", { className: "swatches" }, ...swatches));
  if (web.fonts.length) {
    findings.append(
      create("span", { textContent: web.fonts.slice(0, 2).join(", ") }),
    );
  }
  byId("website-preview").replaceChildren(
    create("p", {
      className: "preview-title",
      textContent: "What Claude sees now",
    }),
    create("img", { src: fileUrl(picture), alt: `Picture of ${web.host}` }),
    findings,
    create("p", {
      className: "small soft",
      textContent:
        "Claude keeps your facts, names and logo. The new look is yours to pick.",
    }),
  );
}
