// The buttons that download one finished piece.
import { claude } from "../claude/connection.js";
import { runningJob } from "../claude/jobs.js";
import { downloadPiece } from "../export/download.js";
import { button } from "../ui/dom.js";

/** @typedef {import('../formats.js').Piece} Piece */

const AS_WEB_PAGE = ["html", "As a web page"];
/** Per piece the kinds of file it can become. @type {Record<Piece, ['pdf' | 'html', string][]>} */
const KINDS = {
  landing: [["html", "Download my website"]],
  deck: [["pdf", "Download my deck (PDF)"], AS_WEB_PAGE],
  pdf: [["pdf", "Download my one-page (PDF)"], AS_WEB_PAGE],
};

/**
 * @param {Piece} piece
 * @param {HTMLElement} message  Where the user reads how it went.
 * @param {{isMain?: boolean}} [options]  Main: the first button stands out.
 */
export const pieceButtons = (piece, message, { isMain = false } = {}) =>
  KINDS[piece].map(([kind, label], i) => {
    const className = isMain && i === 0 ? "primary" : "";
    const download = button(label, () => save(piece, kind, message), className);
    download.disabled = !claude.downloads || !!runningJob("design", piece);
    return download;
  });

async function save(piece, kind, message) {
  message.className = "small";
  message.textContent = "Preparing the file…";
  try {
    message.textContent = nextStep(
      piece,
      kind,
      await downloadPiece(piece, kind),
    );
  } catch {
    message.className = "small error";
    message.textContent = "It was not saved. Press again to try once more.";
  }
}

/** What the user can do with the file. */
function nextStep(piece, wanted, saved) {
  if (wanted !== saved) {
    return "The PDF could not be made here, so this is the web version. Open it and choose Print, then Save as PDF.";
  }
  return piece === "landing"
    ? "Downloaded. Open it in any browser, or give it to whoever runs your website."
    : "Downloaded.";
}
