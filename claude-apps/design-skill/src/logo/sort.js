// The user adds logos and screenshots in one place. This tells them apart by looking.
import { claude } from "../claude/connection.js";
import { readLogo } from "./clean.js";
import { isSvg, loadPicture } from "./picture.js";

const WRONG_TYPE = "Use a PNG, SVG, JPG or WebP picture.";
const UNREADABLE =
  "This picture could not be read. Use a PNG, SVG, JPG or WebP.";
const NO_SCREENSHOTS = "Claude cannot look at screenshots here. A logo works.";

/**
 * A clear ground, a wide sign or a few flat colours make a logo. Everything else is a screenshot.
 * @param {File} file
 * @returns {Promise<{logo?: import('./clean.js').Logo | {photo: true}, screenshot?: File, problem?: string}>}
 */
export async function sortPicture(file) {
  if (!/^image\/(png|jpe?g|webp|svg)/.test(file.type))
    return { problem: WRONG_TYPE };
  try {
    const { naturalWidth: width, naturalHeight: height } =
      await loadPicture(file);
    const logo = await readLogo(file).catch(() => ({ photo: true }));
    if (isSvg(file) || looksLikeLogo(logo, width, height)) return { logo };
    return claude.limits?.images
      ? { screenshot: file }
      : { problem: NO_SCREENSHOTS };
  } catch {
    return { problem: UNREADABLE };
  }
}

function looksLikeLogo(logo, width, height) {
  if (logo.photo) return false;
  if (!logo.ground) return true;
  const isWideSign = width / height > 2.4 && height < 500;
  const hasFewColours = logo.busy < 9 && (width < 1000 || height < 560);
  return width < 320 || isWideSign || hasFewColours;
}
