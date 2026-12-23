// Finds the logo in the user's screenshots. Claude says where it is, and the page cuts it out.
import { askForObject } from "../claude/answers.js";
import { claude } from "../claude/connection.js";
import { logoPlacePrompt, logoEdgesPrompt } from "../prompts/logo.js";
import { redraw } from "../events.js";
import { session, state } from "../state.js";
import { readLogo } from "./clean.js";
import { createCanvas, loadPicture } from "./picture.js";

/** Places are given in units of a picture 1000 wide. */
const UNITS = 1000;

export async function findLogo() {
  if (state.logo || state.noLogo || !claude.limits?.images) return;
  for (const file of session.screenshots) {
    try {
      const area = await locateLogo(file);
      if (!area) continue;
      state.logo = { ...(await readLogo(file, area)), found: true };
      if (state.own && state.logo.hex) state.own.hex = state.logo.hex;
      state.heard.push({
        said: "Your logo",
        means:
          "Cut out of your picture. If it is not right, change it at the top.",
      });
      redraw();
      return;
    } catch (error) {
      if (["cancelled", "rate_limited"].includes(error?.code)) throw error;
      // This picture did not work. The next one may.
    }
  }
}

/** Asks twice: roughly in the whole picture, then closely in the part around it. */
async function locateLogo(file) {
  const picture = await loadPicture(file);
  const width = picture.naturalWidth;
  // The logo stands at the top. The rest of a long page is not needed.
  const height = Math.min(picture.naturalHeight, width * 1.1);
  if (width < 300) return null;

  const whole = { x: 0, y: 0, w: width, h: height };
  const rough = await askWhere(picture, whole, 1200, logoPlacePrompt);
  if (!rough) return null;

  const unit = width / UNITS;
  const margin = Math.max(rough.w * 0.5, rough.h * 1.2, 20);
  const left = Math.max(0, (rough.x - margin) * unit);
  const top = Math.max(0, (rough.y - margin) * unit);
  const around = {
    x: left,
    y: top,
    w: Math.min(width, (rough.x + rough.w + margin) * unit) - left,
    h: Math.min(height, (rough.y + rough.h + margin) * unit) - top,
  };
  const close = await askWhere(picture, around, 1000, logoEdgesPrompt);
  if (!close) return null;

  const fine = around.w / UNITS;
  const padding = Math.max(3, close.h * fine * 0.12);
  const x = Math.max(0, around.x + close.x * fine - padding);
  const y = Math.max(0, around.y + close.y * fine - padding);
  return {
    x,
    y,
    w: Math.min(width - x, close.w * fine + 2 * padding),
    h: Math.min(height - y, close.h * fine + 2 * padding),
  };
}

/** Shows Claude one part of a picture and asks for the place of the logo in it. */
async function askWhere(picture, part, drawnWidth, prompt) {
  const scale = Math.min(3, drawnWidth / part.w);
  const canvas = createCanvas(part.w * scale, part.h * scale);
  canvas
    .getContext("2d")
    .drawImage(
      picture,
      part.x,
      part.y,
      part.w,
      part.h,
      0,
      0,
      canvas.width,
      canvas.height,
    );
  const image = await new Promise((resolve) =>
    canvas.toBlob(resolve, "image/png"),
  );

  const question = prompt(UNITS, Math.round((UNITS * part.h) / part.w));
  const place = await askForObject(question, {
    step: "theme",
    images: [image],
  });
  const isPlace = ["x", "y", "w", "h"].every((key) =>
    Number.isFinite(place[key]),
  );
  return isPlace && place.w > 0 && place.h > 0 ? place : null;
}
