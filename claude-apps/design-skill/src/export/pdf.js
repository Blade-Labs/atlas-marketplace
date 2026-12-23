// Slides and sheets become a real PDF: a sharp picture of each page.
import { FORMATS } from "../formats.js";
import { brandName, state } from "../state.js";
import { dressed } from "../theme/shown.js";
import { takePictures } from "./snapshot.js";

const DEFAULT_MAX_BYTES = 9_000_000;
/** How sharp the pictures are. The first one that gives a small enough file is used. */
const SCALES = { deck: [2, 1.5, 1.2, 1], pdf: [2.6, 2, 1.5, 1] };
const PAGES = {
  deck: { height: FORMATS.slide.height, max: 20 },
  pdf: { height: FORMATS.pdf.height, max: 1 },
};
const POINTS_PER_PIXEL = 0.75;

/** The last PDF of each piece. It is used again as long as the design is the same. */
const made = new Map();

/**
 * @param {'deck' | 'pdf'} piece
 * @returns {Promise<Blob | null>} Null if it cannot be made here or not small enough.
 */
export async function makePdf(piece, maxBytes = DEFAULT_MAX_BYTES) {
  const html = dressed(state.html[piece]);
  const last = made.get(piece);
  if (last?.html === html && last.blob.size <= maxBytes) return last.blob;
  if (!globalThis.jspdf) return null;

  for (const scale of SCALES[piece]) {
    const pages = await takePictures(html, {
      width: FORMATS[piece].width,
      sliceHeight: PAGES[piece].height,
      scale,
      type: "image/jpeg",
      maxSlices: PAGES[piece].max,
    });
    const blob = await bindPages(piece, pages);
    if (blob.size > maxBytes) continue;
    made.set(piece, { html, blob });
    return blob;
  }
  return null;
}

async function bindPages(piece, pictures) {
  const { width } = FORMATS[piece];
  const { height } = PAGES[piece];
  const size = [width * POINTS_PER_PIXEL, height * POINTS_PER_PIXEL];
  const orientation = width > height ? "landscape" : "portrait";
  const pdf = new globalThis.jspdf.jsPDF({
    unit: "pt",
    format: size,
    orientation,
    compress: true,
  });
  for (const [i, picture] of pictures.entries()) {
    // A page that is a few pixels too long would give an empty last sheet.
    if (i > 0 && i * height >= pictures.pageHeight - 20) break;
    if (i > 0) pdf.addPage(size, orientation);
    const bytes = new Uint8Array(await picture.arrayBuffer());
    pdf.addImage(bytes, "JPEG", 0, 0, ...size);
  }
  pdf.setProperties({ title: `${brandName()} ${FORMATS[piece].name}` });
  return pdf.output("blob");
}
