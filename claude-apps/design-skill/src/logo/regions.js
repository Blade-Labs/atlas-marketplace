// Finds connected areas of pixels and decides which of them are part of a coloured shape.

/**
 * Marks every connected area of pixels that lies mostly inside colour.
 *
 * A pixel is looked at together with its neighbours to the left and right, above and below.
 * Beside the edge of an area, letters are blurred, so the colour is read `reach` pixels away.
 *
 * @param {object} options
 * @param {number} options.width
 * @param {number} options.height
 * @param {number} options.reach
 * @param {(at: number) => boolean} options.belongs     The pixel is of the kind that is grouped.
 * @param {(at: number | null) => boolean} options.counts  The pixel beside the area is evidence.
 *   Null if it lies outside the picture.
 * @param {(at: number | null) => boolean} options.isColoured  That evidence speaks for colour.
 * @param {(at: number) => boolean} [options.isOutside]  Pixels that are never looked at.
 * @returns {Uint8Array} One entry for each pixel: 1 if it is part of a coloured shape.
 */
export function enclosedParts(options) {
  const {
    width,
    height,
    reach,
    belongs,
    counts,
    isColoured,
    isOutside = () => false,
  } = options;
  const total = width * height;
  const marked = new Uint8Array(total);
  const seen = new Uint8Array(total);
  const inPicture = (at) => at >= 0 && at < total;

  for (let start = 0; start < total; start++) {
    if (seen[start] || isOutside(start) || !belongs(start)) continue;
    seen[start] = 1;
    const area = [start];
    let coloured = 0;
    let evidence = 0;
    for (let i = 0; i < area.length; i++) {
      const at = area[i];
      const x = at % width;
      const neighbours = [
        [x > reach ? at - 1 : -1, at - reach],
        [x < width - reach - 1 ? at + 1 : -1, at + reach],
        [at - width, at - reach * width],
        [at + width, at + reach * width],
      ];
      for (const [next, further] of neighbours) {
        if (!inPicture(next) || isOutside(next)) continue;
        if (belongs(next)) {
          if (!seen[next]) {
            seen[next] = 1;
            area.push(next);
          }
          continue;
        }
        const beside = inPicture(further) ? further : null;
        if (!counts(beside)) continue;
        evidence++;
        if (isColoured(beside)) coloured++;
      }
    }
    if (coloured > evidence * 0.5) for (const at of area) marked[at] = 1;
  }
  return marked;
}
