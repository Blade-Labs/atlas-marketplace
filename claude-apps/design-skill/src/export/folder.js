// My Atlas: the folder that every app adds to. Atlas finds a skill only in .agents/skills, and
// rules only in AGENTS.md. Both are outside sources/, so they are never read as material.
import { FILE_NAMES, FORMATS, PIECES } from "../formats.js";
import { brandName, state } from "../state.js";
import { oneLine, today } from "../text.js";
import { dressed } from "../theme/shown.js";
import { guides } from "./guides.js";
import { makePdf } from "./pdf.js";
import { skillFiles, skillName } from "./skill-files.js";

/** @typedef {import('./guides.js').FileEntry} FileEntry */
/** @typedef {{parent: string, name: string, files: FileEntry[]}} NamedFolder */

/**
 * What goes into the folder.
 * @typedef {object} FolderContents
 * @property {FileEntry[]} shared  Files every app needs. Only written where they are missing.
 * @property {FileEntry} notes     What the user chose, as a dated note.
 * @property {NamedFolder} skill
 * @property {NamedFolder} work    The finished pieces.
 */

/**
 * @param {object} [options]
 * @param {string} [options.name]  Another name for the skill, if this one is taken.
 * @param {number} [options.maxPdfBytes]  A PDF is drawn less sharp to stay below this.
 * @returns {Promise<FolderContents>}
 */
export async function folderContents({ name = skillName(), maxPdfBytes } = {}) {
  const topic = `${today()}-${name.replace(/-design(?=-|$)/, "") || name}`;
  return {
    shared: guides.folder,
    notes: [`sources/design/${topic}.md`, designNotes()],
    skill: { parent: ".agents/skills", name, files: skillFiles(name) },
    work: {
      parent: "outputs/design",
      name: topic,
      files: await finishedWork(maxPdfBytes),
    },
  };
}

async function finishedWork(maxPdfBytes) {
  /** @type {FileEntry[]} */
  const files = [];
  for (const piece of PIECES) {
    if (!state.html[piece]) continue;
    files.push([`${FILE_NAMES[piece]}.html`, dressed(state.html[piece])]);
    if (piece === "landing") continue;
    const pdf = await makePdf(piece, maxPdfBytes).catch(() => null);
    if (pdf) files.push([`${FILE_NAMES[piece]}.pdf`, pdf]);
  }
  return files;
}

const bullets = (lines) => lines.map((line) => `- ${line}`).join("\n");

/** @returns {string} The note as Markdown: the user's words, what was found, what they chose. */
function designNotes() {
  const { brief, notes, lean, hist, refs, site } = state;
  const day = today();
  const business = brandName();
  const quote = brief
    .trim()
    .split("\n")
    .map((words) => `> ${words}`)
    .join("\n");
  const taste = notes.map(
    (note) => `${oneLine(note)} (Claude's note, shown to the user, ${day})`,
  );
  const guess = `Seems to lean to ${lean.join(", ")} (a guess from ${hist.length} quick picks between two themes, ${day})`;
  const found = [
    refs && `The pictures they added show: ${oneLine(refs)}`,
    site && `From a web search, not checked: ${oneLine(site)}`,
  ].filter(Boolean);

  return `---
title: Design choices for ${business.replace(/:/g, "")}
date: ${day}
app: design-skill
---

# Design choices for ${business}

## What the user said

${quote}
${taste.length ? `\n${bullets(taste)}\n` : ""}${lean.length ? `- ${guess}\n` : ""}${found.length ? `\n## What was found\n\n${bullets(found)}\n` : ""}
## What the user chose and rejected

${bullets(themeChoices())}
${bullets(layoutChoices())}
${bullets(state.asked.map((change) => `Asked for: ${oneLine(change)}`))}
`.replace(/\n{3,}/g, "\n\n");
}

function themeChoices() {
  const { theme, themes, themesOut, pick } = state;
  const passedOver = themes
    .filter(({ id }) => id !== pick)
    .map(({ name }) => name);
  return [
    `Theme: ${theme.name}${theme.mixed ? `, mixed from ${theme.mixed}` : ""}.`,
    `Colours: ground ${theme.ground}, surface ${theme.surface}, text ${theme.ink}, accent ${theme.accent}, strong panel ${theme.panel}.`,
    `Type: ${theme.display} for headings, ${theme.text} for text. Corners ${theme.radius} px.`,
    ...[...themesOut, ...passedOver].map(
      (name) => `Theme not chosen: ${oneLine(name)}`,
    ),
  ];
}

function layoutChoices() {
  return Object.entries(state.layout).flatMap(([format, chosen]) => {
    const { name } = FORMATS[format];
    const piece = name[0].toUpperCase() + name.slice(1);
    const others = state.layouts[format].filter(({ id }) => id !== chosen.id);
    return [
      `${piece} layout: ${oneLine(chosen.name)}. ${oneLine(chosen.idea).replace(/\.$/, "")}.`,
      ...others.map((layout) => `Layout not chosen: ${oneLine(layout.name)}.`),
    ];
  });
}
