// Shows a design inside the page, scaled down. Designs are Claude's own HTML: they run with no
// scripts and no access to this page.
import { FORMATS } from "../formats.js";
import { create } from "./dom.js";

const sizeWatcher = new ResizeObserver((changes) => {
  for (const { target } of changes) fitFrames(target);
});

/** Scales the frames in a box to its width. The box may be taller or shorter than the design. */
export function fitFrames(box) {
  const scale = box.clientWidth / FORMATS[box.dataset.format].width;
  if (!scale) return;
  for (const frame of box.querySelectorAll("iframe")) {
    frame.style.transform = `scale(${scale})`;
    frame.style.height = `${Math.ceil(box.clientHeight / scale)}px`;
  }
}

/** An empty box that opens the design when it is pressed. @param {string} name  For screen readers. */
export function createPreview(format, name) {
  const { width, height } = FORMATS[format];
  const box = create("button", {
    className: "preview",
    type: "button",
    ariaLabel: `Open ${name}`,
  });
  box.dataset.format = format;
  box.style.aspectRatio = `${width}/${height}`;
  sizeWatcher.observe(box);
  return box;
}

/**
 * A frame with a finished design in it.
 * @param {boolean} [mayRead]  This page may look into it, to find the part the user points at.
 */
export function createFrame(html, width, height, mayRead = false) {
  const frame = create("iframe", { title: "Design", tabIndex: -1 });
  frame.setAttribute("sandbox", mayRead ? "allow-same-origin" : "");
  frame.style.width = `${width}px`;
  frame.style.height = `${height}px`;
  frame.srcdoc = html.replace(
    /<head[^>]*>/i,
    (head) => `${head}<base target="_blank">`,
  );
  return frame;
}

/** Puts a design in the box. What was there stays until the new one is ready to be seen. */
export function showDesign(box, html) {
  const { width, height } = FORMATS[box.dataset.format];
  const next = createFrame(html, width, height);
  next.style.visibility = "hidden";
  next.dataset.drawnAt = String(Date.now());
  next.onload = () => {
    next.style.visibility = "";
    for (const frame of box.querySelectorAll("iframe")) {
      if (frame !== next && frame.dataset.drawnAt < next.dataset.drawnAt)
        frame.remove();
    }
  };
  box.prepend(next);
  box.querySelector(".waiting")?.remove();
  box.classList.remove("drawing");
  fitFrames(box);
}

/** What stands in a box until there is a design. */
export const waitingNote = (text) =>
  create(
    "span",
    { className: "waiting" },
    create("span", { textContent: text }),
    create("span", { className: "progress" }, create("i")),
  );

/** The small label in the corner of a finished design. */
export const openLabel = () =>
  create("span", { className: "open-label", textContent: "Open full size" });
