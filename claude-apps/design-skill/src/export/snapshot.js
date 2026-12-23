// Draws a finished design as pictures, so that Claude can look at it and a PDF can be made.
//
// The design is laid out in a hidden frame and then drawn as an SVG with the page inside. Such
// a picture may load nothing by itself, so fonts are put into it from the fonts/ folder.

const VIEWPORT_HEIGHT = 800;
const FONT_WAIT = 4000;
const NO_BACKGROUND = "rgba(0, 0, 0, 0)";

/** Typefaces the computer has itself. */
const SYSTEM_FONT =
  /^(serif|sans-serif|monospace|cursive|system-ui|ui-.*|Arial|Helvetica|Georgia|Times.*|Courier New)$/i;

/**
 * @param {string} html
 * @param {object} options
 * @param {number} options.width
 * @param {number} options.sliceHeight  The page is cut into pictures of this height.
 * @param {string} options.type         'image/png' or 'image/jpeg'
 * @param {number} options.maxSlices
 * @param {number} [options.scale]      Pixels in the picture for each pixel on the page.
 * @returns {Promise<Blob[] & {pageHeight: number}>} The pictures from the top down.
 */
export async function takePictures(
  html,
  { width, sliceHeight, type, maxSlices, scale = 1 },
) {
  const frame = document.createElement("iframe");
  // This page may read the design, but the scripts of the design never run.
  frame.setAttribute("sandbox", "allow-same-origin");
  frame.style.cssText = `position:fixed;left:-99999px;top:0;width:${width}px;height:${VIEWPORT_HEIGHT}px;border:0`;
  frame.srcdoc = html;
  const loaded = new Promise((resolve) => (frame.onload = resolve));
  document.body.append(frame);
  try {
    await loaded;
    const page = frame.contentDocument;
    await Promise.race([page.fonts.ready, wait(FONT_WAIT)]);
    endAnimations(page);
    const pageHeight = Math.ceil(
      Math.max(page.documentElement.scrollHeight, page.body.scrollHeight),
    );
    const { svg, background, fontSize } = await freeze(page);

    const pictures = Object.assign([], { pageHeight });
    for (
      let top = 0;
      top < pageHeight && pictures.length < maxSlices;
      top += sliceHeight
    ) {
      const height = Math.min(sliceHeight, pageHeight - top);
      const image = await loadSvg(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${pageHeight}" style="font-size:${fontSize}"><foreignObject width="${width}" height="${pageHeight}"><div xmlns="http://www.w3.org/1999/xhtml" style="height:${pageHeight}px;background:${background}">${svg}</div></foreignObject></svg>`,
        top === 0,
      );
      const canvas = document.createElement("canvas");
      canvas.width = width * scale;
      canvas.height = height * scale;
      const context = canvas.getContext("2d");
      context.scale(scale, scale);
      context.drawImage(image, 0, -top, width, pageHeight);
      pictures.push(await toBlob(canvas, type));
    }
    return pictures;
  } finally {
    frame.remove();
  }
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const toBlob = (canvas, type) =>
  new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob
          ? resolve(blob)
          : reject(new Error("The picture could not be drawn")),
      type,
      0.92,
    ),
  );

async function loadSvg(svg, isFirst) {
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await image.decode();
  if (isFirst) {
    // Safari needs a second look before the fonts are there.
    await wait(150);
    await image.decode();
  }
  return image;
}

/** Freezes every animation as it looks at its end. */
function endAnimations(page) {
  for (const animation of page.getAnimations()) {
    try {
      if (animation.effect.getComputedTiming().endTime === Infinity)
        animation.pause();
      else animation.finish();
      animation.commitStyles();
    } catch {
      // It has no end to go to. It stays as it is.
    }
  }
}

/** Turns the page into markup that looks the same without a browser window around it. */
async function freeze(page) {
  const view = page.defaultView;
  const root = page.documentElement;
  const fontFaces = await usedFontFaces(page);

  replaceCanvases(page);
  for (const element of page.querySelectorAll("link,script,noscript,base,meta"))
    element.remove();
  for (const input of page.querySelectorAll("input:checked"))
    input.setAttribute("checked", "");
  // A picture has no links and no window height. This writes down what those gave.
  for (const link of page.querySelectorAll("a[href]")) {
    const { color, textDecoration } = view.getComputedStyle(link);
    Object.assign(link.style, { color, textDecoration });
  }
  for (const style of page.querySelectorAll("style")) {
    style.textContent = withoutWindowHeights(
      style.textContent.replace(/@import[^;]+;/g, ""),
    );
  }
  for (const element of page.querySelectorAll('[style*="vh"]')) {
    element.setAttribute(
      "style",
      withoutWindowHeights(element.getAttribute("style")),
    );
  }
  const style = page.createElement("style");
  style.textContent = `${fontFaces}*,*::before,*::after{animation:none!important;transition:none!important}`;
  page.head.append(style);

  // In a browser the background of the body covers the whole page. Here it has to be painted.
  const rootStyle = view.getComputedStyle(root);
  const isClear =
    rootStyle.backgroundColor === NO_BACKGROUND &&
    rootStyle.backgroundImage === "none";
  const { background } = isClear ? view.getComputedStyle(page.body) : rootStyle;
  return {
    background: background.replace(/"/g, "'"),
    fontSize: rootStyle.fontSize,
    svg: new XMLSerializer().serializeToString(root),
  };
}

const withoutWindowHeights = (css) =>
  css.replace(
    /(-?\d*\.?\d+)[dsl]?vh\b/g,
    (_, number) => `${(number * VIEWPORT_HEIGHT) / 100}px`,
  );

/** A canvas loses its picture when it is copied, so a picture of it takes its place. */
function replaceCanvases(page) {
  for (const canvas of page.querySelectorAll("canvas")) {
    const image = page.createElement("img");
    image.src = canvas.toDataURL();
    image.style.cssText = canvas.style.cssText;
    image.className = canvas.className;
    image.width = canvas.clientWidth;
    image.height = canvas.clientHeight;
    canvas.replaceWith(image);
  }
}

/** @font-face rules, with the files inside, for the typefaces that the page really uses. */
async function usedFontFaces(page) {
  const families = new Set();
  for (const element of page.querySelectorAll("body, body *")) {
    for (const part of [null, "::before", "::after"]) {
      const { fontFamily } = page.defaultView.getComputedStyle(element, part);
      families.add(fontFamily.split(",")[0].replace(/["']/g, "").trim());
    }
  }
  const available = await (await fetch("fonts/index.json")).json();
  const rules = [];
  for (const family of families) {
    if (SYSTEM_FONT.test(family)) continue;
    for (const { style, weight, file } of available.filter(
      (font) => font.family === family,
    )) {
      const address = await fontAsDataUrl(`fonts/${file}`);
      rules.push(
        `@font-face{font-family:"${family}";font-style:${style};font-weight:${weight};src:url(${address})}\n`,
      );
    }
  }
  return rules.join("");
}

async function fontAsDataUrl(path) {
  const file = await (await fetch(path)).blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      resolve(reader.result.replace(/^data:[^;]*/, "data:font/woff2"));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
