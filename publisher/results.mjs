// The finished example on an app's page, shown as something a user would want to have made.
import { readFileSync } from 'node:fs'
import { html, trusted } from './html.mjs'
import { scene } from './scenes.mjs'

// The apps whose own drawing of the example is shown, taken by scripts/app-pictures.mjs in two
// widths. Design skill builder has a picture too, with the colours of the example under it.
export const twoWidths = [
  'company',
  'decision',
  'interview',
  'jobs',
  'offer',
  'problem',
  'product',
  'voice',
]
const answerTo = (app, label) =>
  app.fields.find(([name]) => name === label)?.[2]
function customer([buyer, trigger, criteria, quote, poorFit]) {
  return html`<div class="buyer">
    <div class="buyer-picture">${trusted(scene('customer', 'buyer'))}</div>
    <div class="buyer-words">
      <p class="say">${buyer}</p>
      <blockquote>“${quote}”</blockquote>
      <dl>
        <div>
          <dt>Started looking when</dt>
          <dd>${trigger}</dd>
        </div>
        <div>
          <dt>Chose because</dt>
          <dd>${criteria}</dd>
        </div>
        <div>
          <dt>Not for</dt>
          <dd>${poorFit}</dd>
        </div>
      </dl>
    </div>
  </div>`
}
// A photograph of the app's own drawing: a wide one, and a tall one for a phone.
function photograph(app, root) {
  const size = (name) => {
    const header = readFileSync('web/results/' + name + '.png').subarray(16, 24)
    return html`width="${header.readUInt32BE(0)}"
    height="${header.readUInt32BE(4)}"`
  }
  const [wide, narrow] = [app.id + '-wide', app.id + '-narrow']
  const answers = app.fields
    .filter(([label]) => label !== 'Source and date')
    .map(([label, , answer]) => label + ': ' + answer)
  return html`<picture class="photograph">
    <source
      media="(max-width: 58rem)"
      srcset="${root}results/${narrow}.png"
      ${size(narrow)}
    />
    <img
      src="${root}results/${wide}.png"
      ${size(wide)}
      alt="The finished example, as the app draws it. ${answers.join(' ')}"
    />
  </picture>`
}
// The example file has a table of colours by role. Only plain hex values reach the page.
const colour = (example, role, usual) =>
  example.match(new RegExp(`^\\| ${role} \\| (#[0-9a-f]{6}) `, 'im'))?.[1] ??
  usual
// The page that the app draws from the example answers.
function design([headline, action], { example, root }) {
  const colours = [
    colour(example, 'Paper', '#f4e9cb'),
    colour(example, 'Text', '#14372c'),
    colour(example, 'Highlight', '#efb876'),
  ]
  return html`<div class="mock">
    <img
      class="screen"
      src="${root}results/design-wide.png"
      width="2400"
      height="1520"
      alt="A finished page in the chosen look, with the headline “${headline}”, the button “${action}” and a drawn kayak scene."
    />
    <ul class="chips" aria-label="Colours in the example">
      ${colours.map((hex) => html`<li><i style="background:${hex}"></i>${hex}</li>`)}
    </ul>
  </div>`
}

// Any other app: its first answer large, the rest as notes under their own names.
function brief(app) {
  const [first, ...rest] = app.fields.slice(0, -1)
  return html`<div class="letter">
    <p class="letter-label">${first[0]}</p>
    <p class="say">${first[2]}</p>
    ${rest.map(([label, , answer]) => html`<p class="letter-note"><b>${label}</b>${answer}</p>`)}
  </div>`
}
// Drawings made here, with the labels of the answers they need, in order.
const drawings = {
  customer: [
    customer,
    ['Buyer', 'Trigger', 'Buying criteria', 'Their words', 'Poor fit'],
  ],
  design: [design, ['Headline', 'Action']],
}
// `pictured` is false when the app's picture no longer shows this example.
export function result(app, example, { root, pictured }) {
  if (!pictured) return brief(app)
  if (twoWidths.includes(app.id)) return photograph(app, root)
  if (!Object.hasOwn(drawings, app.id)) return brief(app)
  const [draw, labels] = drawings[app.id]
  const answers = labels.map((label) => answerTo(app, label))
  // An app whose questions were renamed is shown like any other app.
  return answers.includes(undefined)
    ? brief(app)
    : draw(answers, { example, root })
}
