// The finished example, drawn as something a user would want to have made.
// Every word comes from the example answers in the app's manifest.
import { html, trusted } from './html.mjs'
import { icon } from '../web/markup.js'
import { scene } from './scenes.mjs'

const answerTo = (app, label) =>
  app.fields.find(([name]) => name === label)?.[2]
const sentence = (text) => text.replace(/[.!?]+$/, '')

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
// A photograph of the app's own drawing: the wide road, or the tall one on a phone.
function decision([question, answer, why], { root }) {
  return html`<picture class="road">
    <source
      media="(max-width: 58rem)"
      srcset="${root}results/decision-narrow.png"
      width="840"
      height="1896"
    />
    <img
      src="${root}results/decision-wide.png"
      width="2200"
      height="1296"
      alt="A road that forks at the question “${question}” The road taken says “${answer}”, with the reason written on it: ${why} The paths not taken, who decided and what is still open stand beside it."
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

function voice([feeling, use, avoid, redLines]) {
  return html`<div class="tones">
    <p class="never"><span>Never</span><s>${avoid}</s></p>
    <p class="always"><span>Like us</span>${use}</p>
    <p class="tone-note">${feeling} Leave out: ${redLines}</p>
  </div>`
}
function offer([promise, terms, proof, next, check]) {
  return html`<div class="ticket">
    <div class="ticket-main">
      <p class="say">${promise}</p>
      <p>${terms}</p>
    </div>
    <div class="ticket-stub">
      <p><b>See for yourself</b>${proof}</p>
      <p><b>Next step</b>${next}</p>
    </div>
    <p class="ticket-check"><b>Check first</b> ${check}</p>
  </div>`
}
function problem([hurts, cost, workaround, disproof]) {
  return html`<div class="ache">
    <p class="say">${hurts}</p>
    <div class="ache-steps">
      <p><b>If they wait</b>${cost}</p>
      <p><b>What they do today</b>${workaround}</p>
      <p><b>What would prove us wrong</b>${disproof}</p>
    </div>
  </div>`
}
function product([name, user, how, limits, today, planned]) {
  return html`<div class="shelf-pair">
    <div class="today">
      <h3>${trusted(icon('cube'))} Today</h3>
      <p class="say">${today}</p>
      <p>${how}</p>
    </div>
    <div class="later">
      <h3>${trusted(icon('clock'))} Not yet</h3>
      <p class="say">${planned}</p>
      <p>${limits}</p>
    </div>
    <p class="shelf-name">${name}. ${user}</p>
  </div>`
}
function jobs([situation, motivation, outcome, push, pull, anxiety, habit]) {
  return html`<div class="pull">
    <p class="say">
      When ${sentence(situation)}, I want to ${sentence(motivation)}, so that
      ${sentence(outcome)}.
    </p>
    <div class="pull-side toward">
      <h3>Draws them in</h3>
      <p>${push}</p>
      <p>${pull}</p>
    </div>
    <div class="pull-side back">
      <h3>Holds them back</h3>
      <p>${anxiety}</p>
      <p>${habit}</p>
    </div>
  </div>`
}
function interview([who, quote, reading, followUp, where]) {
  return html`<div class="heard">
    <blockquote>
      “${quote}”
      <footer>${who}. ${where}</footer>
    </blockquote>
    <div class="heard-notes">
      <p><b>What it might mean</b>${reading}</p>
      <p><b>Ask next</b>${followUp}</p>
    </div>
  </div>`
}
function company([identity, purpose, focus, remember, verify]) {
  return html`<div class="letter">
    <p class="say">${identity}</p>
    <p>${purpose}</p>
    <p class="letter-note"><b>What matters now</b>${focus}</p>
    <p class="letter-note"><b>Always remember</b>${remember}</p>
    <p class="letter-note"><b>Check first</b>${verify}</p>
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
// Each drawing with the labels of the answers it needs, in order.
const drawings = {
  company: [
    company,
    ['Identity', 'Purpose', 'Focus', 'Constraints', 'What changes'],
  ],
  customer: [
    customer,
    ['Buyer', 'Trigger', 'Buying criteria', 'Their words', 'Poor fit'],
  ],
  decision: [decision, ['Question', 'Decision', 'Why']],
  design: [design, ['Headline', 'Action']],
  interview: [
    interview,
    [
      'Context',
      'Verbatim quote',
      'Interpretation',
      'Follow-up',
      'Source locator',
    ],
  ],
  jobs: [
    jobs,
    ['Situation', 'Motivation', 'Outcome', 'Push', 'Pull', 'Anxiety', 'Habit'],
  ],
  offer: [offer, ['Promise', 'Terms', 'Proof', 'Next step', 'Evidence status']],
  problem: [
    problem,
    ['Immediate problem', 'Cost of waiting', 'Workaround', 'Disproof'],
  ],
  product: [
    product,
    [
      'Product',
      'User',
      'How it works',
      'Limits',
      'Available now',
      'Planned only',
    ],
  ],
  voice: [voice, ['Voice', 'Use', 'Avoid', 'Red lines']],
}
// `pictured` is false when the drawing needs a picture that no longer shows this example.
export function result(app, example, { root, pictured }) {
  if (!Object.hasOwn(drawings, app.id)) return brief(app)
  const [draw, labels] = drawings[app.id]
  const answers = labels.map((label) => answerTo(app, label))
  // An app whose questions were renamed is shown like any other app.
  if (answers.includes(undefined) || !pictured) return brief(app)
  return draw(answers, { example, root })
}
