// "Mix it": the colours of one theme, the lettering of another, and the corners.
import { runningJob } from "../../claude/jobs.js";
import { redraw } from "../../events.js";
import { saveState, state } from "../../state.js";
import { fontStack, fontStylesheet } from "../../theme/fonts.js";
import { themeSheet } from "../../theme/kit.js";
import { COLOUR_FIELDS, TYPE_FIELDS } from "../../theme/theme.js";
import { byId, create } from "../../ui/dom.js";
import { createPreview, showDesign } from "../../ui/preview-frame.js";
import { openViewer } from "../../ui/viewer.js";
import { markSkillStale } from "../skill/work.js";
import { borrowFrom, colourSource, setCorners, setOwnColour } from "./mix.js";

let shownSheet = "";

const CORNERS = { Square: 0, Soft: 10, Round: 22 };

/** Every change here costs nothing: the values change and everything is drawn again. */
const change = (apply) => () => {
  apply();
  markSkillStale();
  saveState();
  redraw();
};

/** @returns {boolean} There is something to mix. */
export function drawMix() {
  const { theme, themes, view, pick } = state;
  const canMix =
    !!theme &&
    (view === "theme" || view === "design") &&
    !runningJob() &&
    themes.some(({ id }) => id === pick);
  byId("mix-options").hidden = !canMix;
  if (!canMix) return false;

  themes.forEach(loadFonts);
  byId("mix-options").replaceChildren(
    create("h3", {
      textContent: view === "theme" ? "Mix it" : "Change the theme",
    }),
    option("Colours", ...themes.map(colourChip), ownColourChip()),
    option("Lettering", ...withDifferentType(themes).map(typeChip)),
    option("Corners", ...Object.entries(CORNERS).map(cornerChip)),
  );
  drawMixedTheme();
  return true;
}

/** The result on one sheet, beside the options. */
function drawMixedTheme() {
  const box = byId("mix-preview");
  box.hidden = state.view !== "theme";
  if (box.hidden) return;
  const html = themeSheet(state.theme, state.card);
  let preview = box.querySelector(".preview");
  if (!preview) {
    preview = createPreview("themeSheet", "your theme");
    box.append(preview);
  }
  preview.onclick = () =>
    openViewer({ format: "themeSheet", title: "Your theme", html });
  if (shownSheet === html) return;
  shownSheet = html;
  showDesign(preview, html);
}

function loadFonts(theme) {
  const href = fontStylesheet(theme);
  if (document.querySelector(`link[href="${href}"]`)) return;
  document.head.append(create("link", { rel: "stylesheet", href }));
}

const withDifferentType = (themes) =>
  themes.filter(
    (theme, i) =>
      themes.findIndex(({ display }) => display === theme.display) === i,
  );

const option = (title, ...chips) =>
  create(
    "div",
    { className: "option" },
    create("span", { textContent: title }),
    create("div", { className: "row" }, ...chips),
  );

function chip(label, isChosen, onclick, content) {
  const element = create(
    "button",
    { type: "button", className: "chip", onclick },
    content,
  );
  element.ariaPressed = String(isChosen);
  element.ariaLabel = label;
  return element;
}

function colourChip(theme) {
  const isChosen = !state.theme.own && colourSource() === theme;
  const swatches = [theme.ground, theme.panel, theme.accent].map((colour) => {
    const swatch = create("i");
    swatch.style.background = colour;
    return swatch;
  });
  return chip(
    `Colours of ${theme.name}`,
    isChosen,
    change(() => borrowFrom(theme, COLOUR_FIELDS)),
    create("span", { className: "swatches" }, ...swatches),
  );
}

function ownColourChip() {
  const { own, accent } = state.theme;
  const input = create("input", { type: "color", value: own || accent });
  input.onchange = change(() => setOwnColour(input.value));
  const className = own ? "chip own-colour on" : "chip own-colour";
  return create("label", { className }, input, "My own colour");
}

function typeChip(theme) {
  const { name, display, weight } = theme;
  const element = chip(
    `Type of ${name}: ${display}`,
    state.theme.display === display,
    change(() => borrowFrom(theme, TYPE_FIELDS)),
    display,
  );
  element.style.fontFamily = fontStack(display);
  element.style.fontWeight = weight;
  return element;
}

function cornerChip([name, radius]) {
  const distance = (corner) => Math.abs(corner - state.theme.radius);
  const nearest = Object.values(CORNERS).reduce((best, corner) =>
    distance(corner) < distance(best) ? corner : best,
  );
  return chip(
    `${name} corners`,
    nearest === radius,
    change(() => setCorners(radius)),
    name,
  );
}
