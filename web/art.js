// Every picture on the site is drawn here. The publisher imports this file and the build
// drops the word `export` so that it also runs as an ordinary script.
const seq = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
const path = (d, c, more = '') =>
  '<path d="' + d + '" fill="' + c + '" ' + more + '/>'
const circle = (x, y, r, c) =>
  '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/>'
const group = (tr, s) => '<g transform="' + tr + '">' + s + '</g>'
const line = (d, c, w = 2) =>
  path(
    d,
    'none',
    'stroke="' +
      c +
      '" stroke-width="' +
      w +
      '" stroke-linecap="round" stroke-linejoin="round"',
  )
export function scene() {
  let seed = 942
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const pine = (x, y, h, c) =>
    group(
      'translate(' + x + ' ' + y + ') scale(' + h / 100 + ')',
      path(
        'M-2 0V-14L-23-9 -14-23 -22-20 -9-40 -17-34 -8-55 -13-48 -5-70 -8-63 0-100 7-68 5-70 13-50 9-52 17-34 11-39 21-18 15-21 25-8 2-14V0Z',
        c,
      ),
    )
  const ridge = (x, w, f, h, c, n) =>
    path(
      'M' +
        x +
        ' 330 ' +
        seq(
          n,
          (i) =>
            'L' +
            (x + (w * i) / (n - 1)) +
            ' ' +
            (f(i / (n - 1)) + random() * 3),
        ) +
        ' V330Z',
      c,
    ) +
    seq(n, (i) => pine(x + (w * i) / n, f(i / n) + 5, h * (0.12 + random()), c))
  const forest = 'rgb(18,70,62)',
    green = 'rgb(42,105,83)',
    white = 'rgb(255,253,232)'
  let back =
    circle(809, 98, 63, 'rgb(255,209,111)') +
    seq(7, (i) =>
      group(
        'translate(' +
          (320 + i * 107) +
          ' ' +
          (32 + random() * 85) +
          ') scale(' +
          (random() + 0.4) +
          ')',
        path(
          'M-61 0Q-48-5-34-4Q-28-13-15-9Q0-33 17-11Q32-13 37-4L64 0Z',
          white,
        ),
      ),
    )
  let mountains =
    path(
      'M150 232L452 150 489 155 565 103 586 114 646 75 712 130 740 121 839 168 919 87 968 119 1030 49 1210 130V303H150Z',
      'rgb(132,188,171)',
    ) +
    path(
      'M467 169L565 103 586 114 646 75 580 145 576 130 533 145 556 121ZM646 75L712 130 668 108 660 119 650 96 627 120ZM846 161L919 87 941 136 918 116 873 153 899 119ZM957 139L1030 49 1065 82 1026 66 1017 93 1005 85Z',
      white,
    ) +
    path(
      'M375 225L522 160 550 171 665 124 711 152 751 145 812 174 902 127 942 147 1098 66 1200 90V244Z',
      'rgb(90,158,142)',
    ) +
    path(
      'M551 182L665 124 647 148 664 139 615 179ZM880 152L902 127 899 144 910 141 880 167ZM969 157L1098 66 1060 117 1072 114 976 186Z',
      'rgb(154,200,170)',
    )
  const lake =
    path('M214 218H1200V325H214Z', 'rgb(154,210,194)') +
    seq(90, (i) =>
      line(
        'M' +
          (475 + random() * 650) +
          ' ' +
          (219 + random() * 99) +
          'h' +
          random() * 50,
        i % 3 ? 'rgb(199,226,194)' : 'rgb(98,174,157)',
        random() * 2,
      ),
    )
  const balloon = group(
    'translate(876 45) rotate(7)',
    line('M-10 56L-5 72H5L10 56M0 56V72', forest, 1.3) +
      path('M-5 72h10l-1 7h-8Z', forest) +
      path(
        'M-10 58C-16 46-37 33-37 8A37 37 0 0 1 37 8C37 31 16 46 10 58Z',
        'rgb(212,79,37)',
      ) +
      path(
        'M-7 58C-9 48-26 24-25 5Q-23-29 0-29Q23-29 25 5C26 24 9 48 7 58Z',
        white,
      ) +
      path('M-2 58C-3 39-16-29 0-29S3 39 2 58Z', 'rgb(238,103,54)') +
      line('M-9 58h18', forest, 4),
  )
  return (
    '<svg aria-hidden="true" viewBox="0 0 1200 320" preserveAspectRatio="xMaxYMid slice"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#b9e2dd"/><stop offset=".65" stop-color="#fff3cd"/></linearGradient><linearGradient id="fade"><stop stop-color="#e4f2e8" offset=".38"/><stop stop-color="#e4f2e8" stop-opacity="0" offset=".65"/></linearGradient><filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".6" numOctaves="3" stitchTiles="stitch"/></filter></defs><path fill="url(#sky)" d="M0 0H1200V320H0Z"/>' +
    back +
    mountains +
    ridge(
      353,
      847,
      (t) => 192 + 20 * Math.sin(t * 5) - 50 * t,
      16,
      'rgb(66,133,109)',
      280,
    ) +
    lake +
    ridge(922, 290, (t) => 242 - 95 * t * t, 44, green, 112) +
    ridge(
      430,
      348,
      (t) => 208 + 47 * t - 26 * Math.sin(4 * t),
      31,
      green,
      130,
    ) +
    path('M399 245 Q562 231 692 266T895 322H388Z', 'rgb(145,180,99)') +
    ridge(
      880,
      331,
      (t) => 329 - 105 * t - 8 * Math.sin(t * 6),
      51,
      forest,
      91,
    ) +
    ridge(395, 360, (t) => 248 + 86 * t, 60, forest, 110) +
    pine(1132, 284, 202, forest) +
    pine(1180, 247, 218, forest) +
    pine(1082, 285, 123, forest) +
    pine(1025, 303, 95, forest) +
    group(
      'translate(834 255)',
      path('M-19 0H21L15 5H-11Z', forest) +
        path('M0-3H-17L0-39ZM3-3H15L3-33Z', white) +
        line('M1 0v-40', forest, 1.3),
    ) +
    seq(5, (i) =>
      group(
        'translate(' +
          (681 + i * 17) +
          ' ' +
          (51 + 17 * Math.sin(i)) +
          ') scale(' +
          (i % 2 ? 0.58 : 0.85) +
          ')',
        line('M-8 -3Q-3 -3 0 2Q3 -3 8 -4', forest),
      ),
    ) +
    balloon +
    '<path fill="url(#fade)" d="M0 0H1200V320H0Z"/><rect width="100%" height="100%" filter="url(#grain)" opacity=".085" style="mix-blend-mode:multiply"/></svg>'
  )
}
const ink = '#173e39',
  paper = '#fffbe7',
  red = '#f36638',
  blue = '#6a97df',
  lime = '#bde568',
  gold = '#ffd062'
const tones = {
  customer: '#f9c6a5',
  design: '#cdc5f1',
  jobs: '#f9df88',
  product: '#a9d8f6',
  problem: '#f5b5b4',
  offer: '#b4e3bf',
  company: '#f8d999',
  voice: '#a9ddd9',
  interview: '#c8c0ed',
  decision: '#efc3ab',
}
const spareTones = ['#bcdfc8', '#f5ce99', '#b9d8f8', '#e2cbf6', '#ffd062']
// An app without its own colour always gets the same one of the spare colours.
export function tone(id) {
  if (Object.hasOwn(tones, id)) return tones[id]
  const sum = [...id].reduce((n, letter) => n + letter.charCodeAt(0), 0)
  return spareTones[sum % spareTones.length]
}
const star = 'M0-10Q1-1 8 0Q1 1 0 10Q-1 1-8 0Q-1-1 0-10'
const page = (tr, fill) =>
  group(
    tr,
    path('M-40-47H24L40-31V49H-40Z', fill) +
      path('M24-47V-31H40', gold) +
      line('M-26-17H10M-26-2H25M-26 13H23M-26 28H4', ink, 3),
  )
// The object that stands for an app. It is drawn around 0,0 and is about 150 wide.
function emblem(id) {
  const g = group,
    c = circle,
    p = path,
    l = line
  const art = {
    customer: g(
      'rotate(-12)',
      p('M-40-32L-9-24H9L40-32V29H-40Z', gold) +
        [-1, 1]
          .map((m) =>
            g(
              'scale(' + m + ' 1)',
              p('M15-28V-49Q29-56 43-49V-22Z', ink) +
                p('M9-20L13-40Q27-47 46-40L48-20Z', red) +
                p('M5 26V-16Q5-28 25-28H43Q52-27 56-17L70 20Z', ink) +
                p(
                  'M10 19V-16Q10-24 25-24L43-23Q49-22 52-14L65 20Z',
                  '#397267',
                ) +
                l('M18-13L17 4', paper, 3) +
                c(38, 23, 33, ink) +
                c(38, 23, 27, gold) +
                c(38, 23, 23, ink) +
                c(38, 23, 18, '#8bd2d5') +
                p('M22 30L45 7 53 16 31 39Z', '#cef4ef', 'stroke="none"') +
                c(32, 16, 5, paper),
            ),
          )
          .join('') +
        c(0, -5, 11, ink) +
        c(0, -5, 6, gold),
    ),
    design:
      g(
        'rotate(10)',
        p('M-68-38H48V44H-68Z', ink) +
          p('M-73-44H44V38H-73Z', paper) +
          p('M-73-44H44V-28H-73Z', '#9374db') +
          c(-63, -36, 2, ink) +
          c(-54, -36, 2, ink) +
          c(-45, -36, 2, ink) +
          p('M-62-17H-20V25H-62Z', gold) +
          c(-41, 4, 14, red) +
          p('M-10 25L9-16 29 25Z', '#7dc0a4'),
      ) +
      g(
        'translate(38 2) rotate(29)',
        p('M-11-43Q-11-53 0-53Q11-53 11-43V33L0 56-11 33Z', red) +
          p('M-11-29H11V32H-11Z', gold) +
          p('M-11 32H11L0 56Z', paper) +
          p('M-4 47H4L0 56Z', ink) +
          l('M1-29V31', ink, 1.7) +
          p('M-11-38H11V-29H-11Z', '#91c9c4'),
      ),
    jobs: g(
      'translate(-6 4)',
      c(6, 1, 55, ink) +
        [red, paper, red, paper, red]
          .map((f, i) => c(0, 0, 55 - i * 11, f))
          .join('') +
        l('M0 0L72-51', ink, 7) +
        l('M0 0L72-51', paper, 2) +
        p('M44-32L49-52 74-68 69-49 90-48 65-30Z', '#4a9776') +
        l('M45-32L70-50', ink),
    ),
    product: g(
      'rotate(-7)',
      p('M-58-25L0-55 58-25V29L0 58-58 29Z', gold) +
        p('M0 4L58-25V29L0 58Z', red) +
        p('M-58-25L0-55 58-25 0 4Z', paper) +
        p('M-37-36L20-6V14L36 6V-14L-21-44Z', '#6fb79b') +
        l('M-45 16L-20 29M-45 24L-30 32', ink, 3),
    ),
    problem:
      p(
        'M-26 48C-68 19-33-2-29-26L-14-6Q6-30-4-60Q36-41 27-9L41-26Q64 17 31 48Q0 66-26 48Z',
        red,
      ) + p('M-12 51Q-30 35-12 16L-6 28 8-7Q45 44 12 53Z', gold),
    offer: g(
      'rotate(-20)',
      p('M-71-35H24L67 0 24 35H-71Z', ink) +
        p('M-72-40H24L65-5 24 30H-72Z', paper) +
        c(32, -5, 7, gold) +
        l('M34-5Q89-55 83-6Q79 13 61 10', ink, 3) +
        g('translate(-24 -5) scale(2.4)', p(star, red)),
    ),
    voice: g(
      'rotate(-16)',
      p('M-39 12L-33 52H-9L-17 10Z', gold) +
        p('M-61-18H-30L42-46V44L-30 18H-61Z', paper) +
        p('M-61-18H-27V18H-61Z', blue) +
        p('M40-46C12-46 12 44 40 44S68-46 40-46Z', red) +
        c(39, 0, 10, ink) +
        l('M64-24L75-31M68 0H84M63 21L75 31', ink, 4),
    ),
    company:
      p('M-56 45V-48H13V45ZM13-15H54V45H13Z', paper) +
      seq(9, (i) =>
        p(
          'M' +
            (-44 + (i % 3) * 17) +
            ' ' +
            (-36 + Math.floor(i / 3) * 23) +
            'h10v13h-10Z',
          blue,
        ),
      ) +
      p('M25 45V11H42V45Z', red) +
      l('M-71 46H70', ink, 4),
    interview:
      page('rotate(-12)', paper) +
      g(
        'translate(35 -14)',
        p('M-36-25H36V21H0L-18 36V21H-36Z', gold) +
          seq(3, (i) => c(i * 15 - 15, -2, 3, ink)),
      ),
    decision:
      page('rotate(9)', paper) +
      c(33, 22, 32, lime) +
      l('M17 20L30 33 51 9', ink, 6),
  }
  return Object.hasOwn(art, id) ? art[id] : page('rotate(-10)', paper)
}
export function cover(id) {
  return (
    '<svg viewBox="0 0 360 160" aria-hidden="true" style="background:' +
    tone(id) +
    '">' +
    '<g opacity=".24">' +
    seq(9, (i) =>
      line(
        'M-15 ' +
          (66 + i * 10) +
          ' Q93 ' +
          (157 + i * 6) +
          ' 175 ' +
          (74 + i * 11) +
          'T380 ' +
          (70 + i * 11),
        paper,
        1.4,
      ),
    ) +
    '</g>' +
    '<g transform="translate(180 80)" stroke="' +
    ink +
    '" stroke-width="2.6" stroke-linejoin="round">' +
    '<ellipse rx="121" ry="38" fill="none" transform="rotate(-16)" stroke-dasharray="4 5" stroke-width="1.25" opacity=".55"/>' +
    seq(4, (i) =>
      group(
        [
          'translate(-100 -30)',
          'translate(104 32) scale(.8)',
          'translate(-79 49) scale(.55)',
          'translate(85 -44) scale(.5)',
        ][i],
        path(star, i % 2 ? ink : paper),
      ),
    ) +
    emblem(id) +
    '</g></svg>'
  )
}

// The world behind the object in an app's opening picture. Each one is drawn from x -700 to
// 1600 and y 0 to 640, with the object at 430,330, so that it can be cropped to any shape.
const hills = (y, height, wave, colour) =>
  path(
    'M-700 640V' +
      y +
      seq(24, (i) => {
        const x = -700 + i * 100
        return (
          'Q' +
          (x + 50) +
          ' ' +
          (y - height * Math.sin(i * wave + 1)) +
          ' ' +
          (x + 100) +
          ' ' +
          (y - height * Math.sin(i * wave + wave / 2 + 1) * 0.6)
        )
      }) +
      'V640Z',
    colour,
  )
const cloud = (x, y, size) =>
  group(
    'translate(' + x + ' ' + y + ') scale(' + size + ')',
    path('M-61 0Q-48-5-34-4Q-28-13-15-9Q0-33 17-11Q32-13 37-4L64 0Z', paper),
  )
const scatter = (n, step, draw) =>
  seq(n, (i) => draw(-660 + i * step, 40 + ((i * 211) % 560), i))
const sparkle = (x, y, size, colour) =>
  group(
    'translate(' + x + ' ' + y + ') scale(' + size + ')',
    path(star, colour),
  )
const faded = (opacity, s) => '<g opacity="' + opacity + '">' + s + '</g>'
const backdrops = {
  customer: () =>
    circle(690, 150, 76, gold) +
    cloud(180, 120, 1.7) +
    cloud(900, 90, 1.3) +
    hills(330, 90, 0.9, '#eda883') +
    hills(420, 60, 1.3, '#7db0a0') +
    path('M-700 500H1600V640H-700Z', '#4c8f86') +
    seq(26, (i) =>
      line(
        'M' +
          (-650 + i * 87) +
          ' ' +
          (520 + ((i * 37) % 100)) +
          'h' +
          (30 + ((i * 23) % 60)),
        '#a8d8cb',
        3,
      ),
    ),
  design: () =>
    circle(60, 420, 210, '#b3a7ea') +
    circle(790, 180, 190, '#f7b8a0') +
    path('M560 380H860V680H560Z', '#ffe09a') +
    path('M-420 640L-250 330 -80 640Z', '#a9d6c4') +
    circle(1180, 480, 170, '#a9d6c4') +
    path('M-660 90H-480V270H-660Z', '#f7b8a0') +
    faded(
      0.35,
      seq(46, (i) =>
        seq(5, (j) => circle(-680 + i * 50, 60 + j * 130, 3, ink)),
      ),
    ),
  jobs: () =>
    faded(
      0.55,
      seq(
        7,
        (i) =>
          '<circle cx="410" cy="342" r="' +
          (250 + i * 120) +
          '" fill="none" stroke="' +
          paper +
          '" stroke-width="' +
          (30 - i * 3) +
          '"/>',
      ),
    ) +
    line('M-520 560Q-240 610-90 480T170 440', ink, 5) +
    faded(
      1,
      seq(4, (i) =>
        circle(
          -520 + i * 175,
          560 + [0, 20, -42, -112][i],
          13,
          i % 2 ? red : paper,
        ),
      ),
    ) +
    line('M1010 210V320', ink, 6) +
    path('M1010 210L1100 240 1010 272Z', red),
  product: () =>
    faded(
      0.5,
      seq(16, (i) =>
        line(
          'M' + (-1100 + i * 190) + ' 640L' + (0 + i * 190) + ' 0',
          paper,
          3,
        ),
      ) +
        seq(16, (i) =>
          line(
            'M' + (-1100 + i * 190) + ' 0L' + (0 + i * 190) + ' 640',
            paper,
            3,
          ),
        ),
    ) +
    [
      [40, 520, 0.9],
      [810, 130, 0.7],
      [850, 540, 1.1],
      [1210, 330, 0.9],
    ]
      .map(([x, y, size]) =>
        group(
          'translate(' + x + ' ' + y + ') scale(' + size + ')',
          path('M-58-25L0-55 58-25 0 4Z', paper) +
            path('M-58-25L0 4V58L-58 29Z', '#7fb9e6') +
            path('M58-25L0 4V58L58 29Z', blue),
        ),
      )
      .join(''),
  problem: () =>
    seq(18, (i) => {
      const turn = (i * Math.PI) / 9
      const at = (r, a) => 430 + r * Math.cos(a) + ' ' + (340 + r * Math.sin(a))
      return path(
        'M430 340L' + at(1400, turn) + 'L' + at(1400, turn + 0.17) + 'Z',
        '#f9cbc3',
      )
    }) +
    circle(430, 350, 235, '#fbe0c4') +
    scatter(15, 158, (x, y, i) =>
      sparkle(x, y, 1 + (i % 3) * 0.7, i % 2 ? red : paper),
    ),
  offer: () =>
    faded(
      0.55,
      seq(12, (i) =>
        path('M' + (-700 + i * 200) + ' 0h100V640h-100Z', '#c9eccf'),
      ),
    ) +
    line('M-700 60Q-200 190 300 80T1600 90', ink, 3) +
    seq(19, (i) => {
      const x = -640 + i * 116
      const y = 98 + 34 * Math.sin(i * 0.72 + 0.4)
      return path(
        'M' +
          (x - 30) +
          ' ' +
          y +
          'H' +
          (x + 30) +
          'L' +
          x +
          ' ' +
          (y + 62) +
          'Z',
        [red, gold, paper, blue][i % 4],
      )
    }) +
    path('M-700 560H1600V640H-700Z', '#8ccaa0'),
  company: () =>
    circle(650, 120, 62, '#fff1c4') +
    cloud(120, 130, 1.5) +
    cloud(1050, 110, 1.8) +
    seq(24, (i) => {
      const height = 90 + ((i * 97) % 210)
      return path(
        'M' + (-700 + i * 98) + ' ' + (505 - height) + 'h84V505h-84Z',
        i % 2 ? '#edbd74' : '#f3cb87',
      )
    }) +
    path('M-700 500H1600V640H-700Z', '#7fb39c') +
    seq(14, (i) => line('M' + (-660 + i * 165) + ' 575h80', paper, 6)),
  voice: () =>
    seq(8, (i) =>
      line(
        'M' +
          (560 + i * 78) +
          ' ' +
          (300 - 62 - i * 34) +
          'Q' +
          (640 + i * 104) +
          ' 270 ' +
          (600 + i * 82) +
          ' ' +
          (300 + 40 + i * 34),
        [paper, red, gold, blue][i % 4],
        15 - i,
      ),
    ) +
    faded(
      0.65,
      seq(38, (i) => {
        const height =
          16 + 58 * Math.abs(Math.sin(i * 0.8) * Math.cos(i * 0.31))
        return line(
          'M' + (-680 + i * 60) + ' ' + (560 - height) + 'V' + (560 + height),
          paper,
          14,
        )
      }),
    ),
  interview: () =>
    [
      [780, 130, 1.9, '#f7c9b4'],
      [870, 470, 1.4, '#ddd7f7'],
      [1250, 280, 2, '#b4a9e6'],
      [-480, 250, 1.8, '#ddd7f7'],
    ]
      .map(([x, y, size, colour]) =>
        group(
          'translate(' + x + ' ' + y + ') scale(' + size + ')',
          path(
            'M-62-42Q-62-52-52-52H52Q62-52 62-42V22Q62 32 52 32H-20L-42 56V32H-52Q-62 32-62 22Z',
            colour,
          ) + line('M-38-26H36M-38-8H22', paper, 6),
        ),
      )
      .join(''),
  decision: () =>
    hills(350, 60, 0.8, '#e6ad90') +
    path('M-700 430H1600V640H-700Z', '#8fb99b') +
    path(
      'M330 640Q400 500 160 440L-60 392 -70 402 110 452Q250 520 130 640Z',
      '#fbe9c6',
    ) +
    path(
      'M480 640Q470 520 740 450L1010 396 1018 408 820 462Q640 540 700 640Z',
      '#fbe9c6',
    ) +
    cloud(240, 90, 1.4) +
    cloud(980, 130, 1.6),
}
const plainBackdrop = () =>
  faded(
    0.5,
    seq(11, (i) =>
      line(
        'M-700 ' +
          (150 + i * 46) +
          'Q-250 ' +
          (430 + i * 26) +
          ' 160 ' +
          (190 + i * 48) +
          'T900 ' +
          (230 + i * 44) +
          'T1600 ' +
          (180 + i * 46),
        paper,
        5,
      ),
    ),
  ) +
  scatter(12, 198, (x, y, i) =>
    sparkle(x, y, 1.4 + (i % 3) * 0.8, i % 2 ? ink : paper),
  )

const crops = {
  right: ['-600 0 1400 640', 'xMaxYMid'],
  left: ['100 0 1400 640', 'xMinYMid'],
  centre: ['-470 70 1800 500', 'xMidYMid'],
}
// The large picture at the top of an app's page. `side` is where the object stands.
export function opening(id, side) {
  const [box, align] = crops[side]
  const backdrop = Object.hasOwn(backdrops, id) ? backdrops[id] : plainBackdrop
  return (
    '<svg viewBox="' +
    box +
    '" preserveAspectRatio="' +
    align +
    ' slice" aria-hidden="true">' +
    backdrop() +
    '<g transform="translate(430 330) scale(3)" stroke="' +
    ink +
    '" stroke-width="1.8" stroke-linejoin="round">' +
    emblem(id) +
    '</g></svg>'
  )
}
// Someone to put a customer profile next to.
export function portrait() {
  return (
    '<svg viewBox="0 0 320 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
    path('M0 0H320V360H0Z', '#bfe0dc') +
    circle(248, 74, 34, gold) +
    path('M0 210L74 118 118 160 176 96 246 176 320 128V360H0Z', '#7db0a0') +
    path('M0 252Q90 226 170 250T320 240V360H0Z', '#4c8f86') +
    group(
      'translate(160 214)',
      path(
        'M-62-66Q-66-138 0-138Q66-138 62-66Q74-20 52-8H-52Q-74-20-62-66Z',
        '#6b3f2a',
      ) +
        path('M-20-22H20V24H-20Z', '#d99a75') +
        path(
          'M-46-78Q-46-122 0-122Q46-122 46-78Q46-14 0-14Q-46-14-46-78Z',
          '#efb692',
        ) +
        path(
          'M-48-72Q-40-112 6-112Q30-92 48-76Q50-126 0-128Q-52-126-48-72Z',
          '#6b3f2a',
        ) +
        circle(-17, -70, 4, ink) +
        circle(17, -70, 4, ink) +
        line('M-13-42Q0-30 13-42', ink, 3) +
        path('M-112 146Q-108 26-34 10L0 40 34 10Q108 26 112 146Z', red) +
        path('M-40 12L0 46 40 12 46 40 0 78-46 40Z', gold) +
        line('M0 78V146', ink, 3) +
        path('M-84 40L-58 24V146H-84Z', ink) +
        path('M84 40L58 24V146H84Z', ink),
    ) +
    '</svg>'
  )
}
