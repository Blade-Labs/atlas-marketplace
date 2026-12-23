// One place for the logo and for screenshots. The app tells them apart itself.
import { redraw } from "../../events.js";
import { readLogo } from "../../logo/clean.js";
import { groundFor } from "../../logo/placing.js";
import { sortPicture } from "../../logo/sort.js";
import { saveState, session, state } from "../../state.js";
import { button, byId, create } from "../../ui/dom.js";
import { fileUrl } from "../../ui/file-url.js";
import { currentMessage } from "../../ui/messages.js";

const MOST_SCREENSHOTS = 4;
const ONLY_A_LINK =
  "Your browser gave only a link to that picture. Copy the picture and paste it here, or save it first.";
const STANDS_ON_PHOTO =
  "This one stands on a photo, so it cannot be cut out. Claude will look for the logo in it.";

export function setUpFiles() {
  const input = byId("file-input");
  byId("add-files").onclick = () => input.click();
  input.onchange = () => {
    const files = [...input.files];
    input.value = "";
    addFiles(files);
  };
  setUpDropping();
  addEventListener("paste", (event) => {
    const files = [...(event.clipboardData?.files || [])];
    const pictures = files.filter((file) => file.type.startsWith("image/"));
    if (!pictures.length || state.view !== "start") return;
    event.preventDefault();
    addFiles(pictures);
  });
}

/** Files may be dropped anywhere on the start page. */
function setUpDropping() {
  const area = byId("drop-area");
  // Entering a child counts as leaving its parent, so both are counted.
  let depth = 0;
  const isForUs = ({ dataTransfer }) =>
    state.view === "start" &&
    [...(dataTransfer?.types || [])].some((type) =>
      /Files|uri-list|html/.test(type),
    );

  addEventListener("dragenter", (event) => {
    if (!isForUs(event)) return;
    event.preventDefault();
    depth++;
    area.classList.add("over");
  });
  addEventListener("dragover", (event) => {
    if (!isForUs(event)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
  });
  addEventListener("dragleave", () => {
    depth = Math.max(0, depth - 1);
    if (!depth) area.classList.remove("over");
  });
  addEventListener("drop", (event) => {
    if (!isForUs(event)) return;
    event.preventDefault();
    depth = 0;
    area.classList.remove("over");
    const files = [...event.dataTransfer.files];
    if (files.length) addFiles(files);
    else byId("start-message").textContent = ONLY_A_LINK;
  });
}

/** @param {File[]} files */
async function addFiles(files) {
  const message = currentMessage();
  message.textContent = "";
  byId("drop-area").classList.add("busy");
  for (const file of files) {
    const { problem, screenshot, logo } = await sortPicture(file);
    if (problem) message.textContent = problem;
    else if (screenshot) {
      session.screenshots = [...session.screenshots, screenshot].slice(
        -MOST_SCREENSHOTS,
      );
    } else if (logo.photo)
      message.textContent = "This picture could not be read as a logo.";
    else {
      state.logo = { ...logo, file: file.name };
      state.noLogo = false;
    }
  }
  byId("drop-area").classList.remove("busy");
  saveState();
  redraw();
}

export function drawFiles() {
  const { logo } = state;
  const figures = session.screenshots.map(screenshotFigure);
  if (logo) figures.unshift(logoFigure(logo));
  byId("files").replaceChildren(...figures);
  byId("drop-area").classList.toggle("has", figures.length > 0);
}

function logoFigure(logo) {
  const image = create("img", { src: logo.src, alt: "Logo" });
  image.style.background = groundFor(logo);
  return figure(image, () => {
    state.logo = null;
    saveState();
    redraw();
  });
}

function screenshotFigure(file) {
  const image = create("img", { src: fileUrl(file), alt: "Screenshot" });
  const shown = figure(image, () => {
    removeScreenshot(file);
    redraw();
  });
  if (!state.logo && file !== session.websiteScreenshot) {
    shown.append(
      button("It is my logo", () => useAsLogo(file), "plain use-as-logo"),
    );
  }
  return shown;
}

function figure(image, remove) {
  const cross = button("×", remove, "remove");
  cross.ariaLabel = `Remove: ${image.alt}`;
  return create(
    "figure",
    {},
    image,
    create("figcaption", { textContent: image.alt }),
    cross,
  );
}

function removeScreenshot(file) {
  session.screenshots = session.screenshots.filter((other) => other !== file);
}

async function useAsLogo(file) {
  const logo = await readLogo(file).catch(() => null);
  if (!logo || logo.photo) {
    byId("start-message").textContent = STANDS_ON_PHOTO;
    return;
  }
  state.logo = logo;
  removeScreenshot(file);
  saveState();
  redraw();
}
