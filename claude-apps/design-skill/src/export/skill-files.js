// All the files of the skill, as they are shown, tried, downloaded and saved.
import { runningJob } from "../claude/jobs.js";
import { FILE_NAMES } from "../formats.js";
import { state } from "../state.js";
import { themeVariables } from "../theme/css.js";
import { fontStylesheet } from "../theme/fonts.js";
import { themeSheet } from "../theme/kit.js";
import { dressed } from "../theme/shown.js";
import { blobFromDataUrl } from "../claude/tool-answers.js";
import { guides } from "./guides.js";
import { skillRouter } from "./skill-router.js";
import { currentSkill, parseSkill } from "./skill-text.js";
import { withInvisibleWrittenOut, withoutInvisible } from "./visible-text.js";

/** @typedef {import('./guides.js').FileEntry} FileEntry */

export const skillName = () => currentSkill(!!runningJob("skill")).name;

/** One snapshot for the Atlas review, the connector and the Markdown ZIP. */
export function atlasSkill() {
  const skill = parseSkill(state.skill);
  if (!skill || state.stale || runningJob("skill") || guides.status !== "ready")
    return null;
  const { name, taste, brand } = skill;
  // The downloaded skill asks Claude to keep its log up to date. Online copies are read-only.
  const log = taste.replace(
    /Add a line here after every piece: the date, what they chose or changed, and why\.\s*$/u,
    "",
  );
  const entries = [
    ["SKILL.md", skillRouter(name, skill)],
    ["taste.md", log],
    ["brand.md", brand],
    ...guides.skill,
  ];
  const files = Object.fromEntries(
    entries.map(([path, text]) => [path, withoutInvisible(text)]),
  );
  return { name, files };
}

/** The pieces that are finished. */
export const finishedPieces = () =>
  Object.keys(state.html).filter((piece) => state.html[piece]);

/** @param {string} [name]  Another name, if the user's folder already has a skill of this one. */
export function skillFiles(name = skillName()) {
  const skill = currentSkill(!!runningJob("skill"));
  const pieces = finishedPieces();
  /** @type {FileEntry[]} */
  const files = [
    ["SKILL.md", skillRouter(name, skill, { pieces, logo: state.logo })],
    ["taste.md", skill.taste],
    ["brand.md", skill.brand],
    ...themeFiles(),
    ...logoFiles(),
    ...guides.skill,
    ...pieces.map((piece) => [
      `examples/${FILE_NAMES[piece]}.html`,
      dressed(state.html[piece]),
    ]),
  ];
  return files.map(([path, content]) => [path, readable(path, content)]);
}

function readable(path, content) {
  if (content instanceof Blob) return content;
  return path.endsWith(".html")
    ? withInvisibleWrittenOut(content)
    : withoutInvisible(content);
}

/** @returns {FileEntry[]} */
function themeFiles() {
  const { theme, card } = state;
  if (!theme) return [];
  const css = `@import url("${fontStylesheet(theme)}");\n${themeVariables(theme)}\n`;
  return [
    ["theme/theme.css", css],
    ["theme/kit.html", themeSheet(theme, card)],
  ];
}

/** @returns {FileEntry[]} */
function logoFiles() {
  if (!state.logo) return [];
  const { src, light, dark } = state.logo;
  return [
    ["theme/logo.png", pictureFile(src)],
    ...(light
      ? [
          ["theme/logo-on-dark.png", pictureFile(light)],
          ["theme/logo-on-light.png", pictureFile(dark)],
        ]
      : []),
  ];
}

const pictures = new Map();
/** The same file every time, so the skill reader can tell that nothing has changed. */
function pictureFile(dataUrl) {
  if (!pictures.has(dataUrl)) pictures.set(dataUrl, blobFromDataUrl(dataUrl));
  return pictures.get(dataUrl);
}
