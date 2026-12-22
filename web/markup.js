// Shared by the publisher and the browser: the publisher imports these files and the build
// drops the word `export` so that they also run as ordinary scripts.
export const esc = (x) =>
  String(x)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const shapes = {
  save: 'M6 4Q6 3 7 3H17Q18 3 18 4V21L12 17 6 21Z',
  folder:
    'M3 5Q3 4 5 4H10L13 7H20Q21 7 21 9V18Q21 20 19 20H5Q3 20 3 18ZM3 10H21',
  search: 'M18 10.5A7.5 7.5 0 1 1 3 10.5A7.5 7.5 0 1 1 18 10.5ZM16 16L21 21',
  clock: 'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12ZM12 7V12L15 14',
  grid: 'M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z',
  sort: 'M3 6H21M6 12H18M9 18H15',
  chev: 'M7 10L12 15 17 10',
  file: 'M5 3H14L19 8V21H5ZM14 3V8H19M9 12H15M9 16H13',
  x: 'M6 6L18 18M6 18L18 6',
  people:
    'M15 20V18Q15 14 11 14H6Q2 14 2 18V20M12 7A3.5 3.5 0 1 1 5 7A3.5 3.5 0 1 1 12 7M16 4Q22 7 16 10M18 14Q22 14 22 20',
  brand:
    'M4 17L10 6 21 3 18 14 7 20ZM6 18L13 11M16 10A2 2 0 1 1 12 10A2 2 0 1 1 16 10Z',
  cube: 'M3 7L12 2 21 7V17L12 22 3 17ZM3 7L12 12 21 7M12 12V22M8 5L17 10',
  back: 'M20 12H4M10 6L4 12 10 18',
  link: 'M10 14L14 10M8 11L5 14A3.5 3.5 0 0 0 10 19L13 16M16 13L19 10A3.5 3.5 0 0 0 14 5L11 8',
  lock: 'M6 11H18V21H6ZM8 11V8A4 4 0 0 1 16 8V11',
  send: 'M12 20V4M5 11L12 4 19 11',
  flag: 'M5 22V4Q9 1 13 4T21 4V14Q17 17 13 14T5 14',
}
export function icon(k) {
  return (
    '<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    shapes[k] +
    '"/></svg>'
  )
}
