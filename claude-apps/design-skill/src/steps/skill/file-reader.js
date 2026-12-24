// "Look inside your skill": a list of the files and the one that is open, also while Claude
// is still writing.
import { runningJob } from "../../claude/jobs.js";
import { guides, LIBRARY_RULES } from "../../export/guides.js";
import { FILE_NAMES } from "../../formats.js";
import { currentSkill } from "../../export/skill-text.js";
import { skillFiles } from "../../export/skill-files.js";
import { lostOn } from "../../logo/placing.js";
import { session, state } from "../../state.js";
import { escapeHtml } from "../../text.js";
import { byId, create } from "../../ui/dom.js";
import { fileUrl } from "../../ui/file-url.js";
import { markdownToHtml } from "../../ui/markdown.js";
import { createPreview, showDesign } from "../../ui/preview-frame.js";
import { openViewer } from "../../ui/viewer.js";

/** @typedef {import('../../export/guides.js').FileEntry} FileEntry */

/** The groups in the list, and what stands above each. Most are the first part of a path. */
const GROUPS = {
  "": "",
  formats: "formats/",
  method: "method/",
  theme: "theme/",
  examples: "examples/",
  myAtlas: "Goes into your folder My Atlas",
};

const ABOUT_FILE = {
  "SKILL.md":
    "The router. Claude reads it first and opens only what the job needs.",
  "taste.md":
    "Only yours: what you choose, what you turn down, and why. It grows with every piece.",
  "brand.md":
    "Who it is for, and how your colours, type, pictures and words are used.",
  [LIBRARY_RULES]:
    "Standing rules for the AI apps that use your folder My Atlas. They are saved there, not in the skill.",
  "theme/theme.css": "Your theme with its exact values, ready to paste.",
  "theme/kit.html": "Every part of your theme on one sheet.",
  "theme/logo.png": "Your logo, on a clear ground.",
  "theme/logo-on-dark.png": "Your logo for dark grounds.",
  "theme/logo-on-light.png": "Your logo for light grounds.",
};
const ABOUT_FOLDER = {
  formats: "The guide Claude opens for this kind of piece.",
  method: "How Claude works, for every kind of piece.",
  examples: "Your finished piece, as the example to match.",
};
const BADGES = { "taste.md": "Only yours", "SKILL.md": "Router" };

const folderOf = (path) => (path.includes("/") ? path.split("/")[0] : "");

const groupOf = (path) => (path === LIBRARY_RULES ? "myAtlas" : folderOf(path));

/** What the page shows now, so nothing is drawn twice. */
let drawnList = "";
/** @type {string | Blob | null} */
let drawnContent = null;

export function drawFileReader() {
  // The file that Claude is on right now, until the first skill is complete.
  const beingWritten =
    !state.skill && runningJob("skill") ? currentSkill(true).writing : "";
  if (beingWritten && !session.openFileChosen) session.openFile = beingWritten;
  const isRules = ([path]) => path === LIBRARY_RULES;
  const files = [...skillFiles(), ...guides.folder.filter(isRules)];
  const open = files.find(([path]) => path === session.openFile) || files[0];
  session.openFile = open[0];
  drawList(
    files.map(([path]) => path),
    beingWritten,
  );
  drawFile(open, files, session.openFile === beingWritten);
}

function openFile(path) {
  session.openFile = path;
  drawFileReader();
}

/** @param {string[]} paths */
function drawList(paths, beingWritten) {
  const key = [...paths, session.openFile, beingWritten].join();
  if (drawnList === key) return;
  drawnList = key;
  const groups = Object.entries(GROUPS).map(([group, label]) => {
    const inside = paths.filter((path) => groupOf(path) === group);
    if (!inside.length) return "";
    const title = create("span", {
      className: "small soft",
      textContent: label,
    });
    const buttons = inside.map((path) =>
      fileButton(path, path === beingWritten),
    );
    return create("div", {}, ...(label ? [title] : []), ...buttons);
  });
  byId("file-tree").replaceChildren(...groups.filter(Boolean));
}

function fileButton(path, isBeingWritten) {
  const badge = isBeingWritten ? "Writing" : BADGES[path];
  const className = isBeingWritten ? "badge writing" : "badge";
  const button = create(
    "button",
    { type: "button" },
    path.split("/").pop(),
    ...(badge ? [create("span", { className, textContent: badge })] : []),
  );
  if (path === session.openFile) button.setAttribute("aria-current", "true");
  button.onclick = () => {
    session.openFileChosen = true;
    openFile(path);
    // On a small screen the file is below the list.
    if (innerWidth < 900)
      byId("file-page").scrollIntoView({ block: "nearest" });
  };
  return button;
}

/** @param {FileEntry} file @param {FileEntry[]} files */
function drawFile([path, content], files, isBeingWritten) {
  byId("file-name").textContent = path;
  byId("file-about").textContent =
    ABOUT_FILE[path] || ABOUT_FOLDER[folderOf(path)];
  const body = byId("file-body");
  body.classList.toggle("live", isBeingWritten);
  if (drawnContent === content) return;
  drawnContent = content;

  if (path.endsWith(".png")) body.replaceChildren(logoView(path, content));
  else if (path.endsWith(".html")) drawDesign(body, path, content);
  else if (path.endsWith(".css")) {
    body.replaceChildren(create("pre", { textContent: content }));
  } else drawMarkdown(body, path, content, files);
  // What is being written is followed at its end.
  byId("file-page").scrollTop = isBeingWritten
    ? byId("file-page").scrollHeight
    : 0;
}

function logoView(path, file) {
  const isLostOnWhite =
    path === "theme/logo.png" && lostOn(state.logo, "#ffffff") > 0.1;
  const isDark = path.includes("on-dark") || isLostOnWhite;
  const image = create("img", { src: fileUrl(file), alt: "Your logo" });
  const view = create("div", { className: "logo-view" }, image);
  view.style.background = isDark ? "#141414" : "#ffffff";
  return view;
}

function drawDesign(body, path, html) {
  const piece = Object.keys(FILE_NAMES).find((name) =>
    path.includes(`/${FILE_NAMES[name]}.`),
  );
  const format = path === "theme/kit.html" ? "themeSheet" : piece;
  const preview = createPreview(format, path);
  preview.onclick = () => openViewer({ format, title: path, html });
  body.replaceChildren(preview);
  showDesign(preview, html);
}

function drawMarkdown(body, path, text, files) {
  // The lines at the top of SKILL.md are not Markdown and are shown as they are.
  const [front, values] = /^---\n([\s\S]*?)\n---\n/.exec(text) || ["", ""];
  body.innerHTML =
    (front ? `<pre>${escapeHtml(values)}</pre>` : "") +
    markdownToHtml(text.slice(front.length));

  const folder = path.includes("/") ? `${folderOf(path)}/` : "";
  const isFile = (wanted) => files.some(([other]) => other === wanted);
  for (const link of body.querySelectorAll("[data-file]")) {
    link.onclick = () => {
      const target = [link.dataset.file, folder + link.dataset.file].find(
        isFile,
      );
      if (!target) return;
      openFile(target);
      byId("skill-reader").scrollIntoView({ block: "start" });
    };
  }
}
