// The plain ground behind a logo: finding it and taking it away.
import { distance } from "../theme/colour.js";
import { enclosedParts } from "./regions.js";

/** Pixels this close to the ground colour are ground. */
const NEAR = 40;

const colourAt = ({ data }, at) => [
  data[at * 4],
  data[at * 4 + 1],
  data[at * 4 + 2],
];

/** The pixels on the four edges of a picture. */
function edgePixels({ width, height }) {
  const edge = [];
  for (let x = 0; x < width; x++) edge.push(x, (height - 1) * width + x);
  for (let y = 0; y < height; y++) edge.push(y * width, y * width + width - 1);
  return edge;
}

/**
 * Looks at the edges. One colour all around is a ground. Many colours mean a photo. A picture
 * that already has clear parts needs nothing taken away.
 * @param {ImageData} image
 * @returns {{ground: number[] | null, isPhoto: boolean}}
 */
export function findGround(image) {
  const { data, width, height } = image;
  let clear = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i] < 250) clear++;
  if (clear >= width * height * 0.02) return { ground: null, isPhoto: false };

  const edge = edgePixels(image);
  const median = [0, 1, 2].map(
    (channel) =>
      edge.map((at) => data[at * 4 + channel]).sort((a, b) => a - b)[
        edge.length >> 1
      ],
  );
  const same = edge.filter(
    (at) => distance(colourAt(image, at), median) < 26,
  ).length;
  return same > edge.length * 0.9
    ? { ground: median, isPhoto: false }
    : { ground: null, isPhoto: true };
}

/**
 * Makes the ground clear, with soft edges. Ground that is enclosed by the logo is a hole
 * inside black letters, but a part of the sign inside colour, such as a white letter in a badge.
 * @param {ImageData} image  Changed in place.
 * @param {number[]} ground
 */
export function removeGround(image, ground) {
  const { data, width, height } = image;
  const total = width * height;
  const colour = (at) => colourAt(image, at);
  const isGround = (at) => distance(colour(at), ground) < NEAR;
  const neighbours = (at) => {
    const x = at % width;
    return [
      x > 0 ? at - 1 : -1,
      x < width - 1 ? at + 1 : -1,
      at - width,
      at + width,
    ];
  };

  const outside = connectedToEdge(image, isGround, neighbours);
  const signColours = strongColours(image, outside);
  const part = enclosedParts({
    width,
    height,
    reach: 4,
    belongs: isGround,
    isOutside: (at) => outside[at] === 1,
    counts: (at) => at !== null && !isGround(at),
    isColoured: (at) =>
      signColours.some((strong) => distance(strong, colour(at)) < 48),
  });

  let furthest = 0;
  for (let at = 0; at < total; at += 3) {
    if (!outside[at])
      furthest = Math.max(furthest, distance(colour(at), ground));
  }
  // From this distance on a pixel is fully ink. Below it is a mix of ink and ground.
  const solid = Math.min(150, furthest * 0.7);
  for (let at = 0; at < total; at++) {
    if (outside[at]) {
      data[at * 4 + 3] = 0;
      continue;
    }
    if (
      part[at] ||
      neighbours(at).some((next) => next > 0 && next < total && part[next])
    )
      continue;
    const share = Math.min(1, distance(colour(at), ground) / solid);
    if (share < 1 && share > 0) {
      for (let channel = 0; channel < 3; channel++) {
        const mixed = data[at * 4 + channel];
        const ink = (mixed - ground[channel] * (1 - share)) / share;
        data[at * 4 + channel] = Math.max(0, Math.min(255, ink));
      }
    }
    data[at * 4 + 3] = Math.round(share < 0.12 ? 0 : share * 255);
  }
}

/** Marks the ground that can be reached from the edge of the picture. */
function connectedToEdge(image, isGround, neighbours) {
  const outside = new Uint8Array(image.width * image.height);
  const todo = edgePixels(image).filter(isGround);
  for (const at of todo) outside[at] = 1;
  while (todo.length) {
    for (const next of neighbours(todo.pop())) {
      if (
        next < 0 ||
        next >= outside.length ||
        outside[next] ||
        !isGround(next)
      )
        continue;
      outside[next] = 1;
      todo.push(next);
    }
  }
  return outside;
}

/** The sign's own strong colours, so that the coloured fringe of screen letters does not count. */
function strongColours(image, outside) {
  const total = outside.length;
  const byTone = new Map();
  for (let at = 0; at < total; at += 2) {
    if (outside[at]) continue;
    const colour = colourAt(image, at);
    if (Math.max(...colour) - Math.min(...colour) <= 60) continue;
    const key = colour.map((value) => value >> 5).join();
    const tone = byTone.get(key) || { count: 0, colour };
    tone.count++;
    byTone.set(key, tone);
  }
  return [...byTone.values()]
    .sort((a, b) => b.count - a.count)
    .filter((tone) => tone.count > total * 0.004)
    .slice(0, 4)
    .map((tone) => tone.colour);
}
