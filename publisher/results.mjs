// The finished example, drawn as something a user would want to have made.
// Every word comes from the example answers in the app's manifest.
import { html, trusted } from './html.mjs'
import { icon } from '../web/markup.js'
import { scene } from './scenes.mjs'

const answers = (app) => app.fields.map(([, , answer]) => answer)
const answerTo = (app, label) =>
  app.fields.find(([name]) => name === label)?.[2]
const sentence = (text) => text.replace(/[.!?]+$/, '')

function customer(app) {
  const [buyer, trigger, criteria, quote, poorFit] = [
    'Buyer',
    'Trigger',
    'Buying criteria',
    'Their words',
    'Poor fit',
  ].map((label) => answerTo(app, label))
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
function decision(app, example, root) {
  const [question, answer, why] = ['Question', 'Decision', 'Why'].map((label) =>
    answerTo(app, label),
  )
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
// The example file names its own colours. Only plain hex values reach the page.
function palette(example) {
  const found = [...new Set(example.match(/#[0-9a-f]{6}\b/gi) ?? [])]
  return found.length >= 3 ? found : ['#f4e9cb', '#14372c', '#efb876']
}
function design(app, example) {
  const [paper, ink, accent] = palette(example)
  const answer = answers(app)
  const [headline, action] = [answer[4], answer[5]]
  const screen = (kind) =>
    html`<div class="screen ${kind}">
      <div class="screen-bar"><i></i><i></i><i></i></div>
      <div class="screen-page">
        <div>
          <p class="screen-title">${headline}</p>
          <span class="screen-action">${action}</span>
        </div>
        <div class="screen-art">${trusted(waterside)}</div>
      </div>
    </div>`
  return html`<div class="mock" style="--p:${paper};--i:${ink};--a:${accent}">
    ${screen('wide')}${screen('phone')}
    <ul class="chips" aria-label="Colours in the example">
      ${[paper, ink, accent].map((hex) => html`<li><i style="background:${hex}"></i>${hex}</li>`)}
    </ul>
  </div>`
}
const waterside =
  '<svg viewBox="0 0 200 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill="#a8d3cd" d="M0 0H200V240H0Z"/><circle cx="142" cy="62" r="24" fill="#ffd98a"/><path fill="#5f9c8d" d="M0 140L52 62 92 118 132 76 200 142V240H0Z"/><path fill="#2f6f66" d="M0 158Q90 140 200 158V240H0Z"/><path fill="#f36638" d="M48 194Q100 218 156 192Q132 214 100 214T48 194Z"/><path stroke="#fffbe7" stroke-width="4" stroke-linecap="round" d="M78 206L126 168"/><circle cx="100" cy="170" r="8" fill="#efb692"/><path fill="#14372c" d="M88 200Q88 180 100 180T112 200Z"/></svg>'

function voice(app) {
  const [, feeling, use, avoid, redLines] = answers(app)
  return html`<div class="tones">
    <p class="never"><span>Never</span><s>${avoid}</s></p>
    <p class="always"><span>Like us</span>${use}</p>
    <p class="tone-note">${feeling} Leave out: ${redLines}</p>
  </div>`
}
function offer(app) {
  const [promise, terms, proof, next, check] = answers(app)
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
function problem(app) {
  const [hurts, cost, workaround, , disproof] = answers(app)
  return html`<div class="ache">
    <p class="say">${hurts}</p>
    <div class="ache-steps">
      <p><b>If they wait</b>${cost}</p>
      <p><b>What they do today</b>${workaround}</p>
      <p><b>What would prove us wrong</b>${disproof}</p>
    </div>
  </div>`
}
function product(app) {
  const [name, user, how, limits, today, , planned] = answers(app)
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
function jobs(app) {
  const answer = answers(app)
  return html`<div class="pull">
    <p class="say">
      When ${sentence(answer[0])}, I want to ${sentence(answer[1])}, so that
      ${sentence(answer[2])}.
    </p>
    <div class="pull-side toward">
      <h3>Draws them in</h3>
      <p>${answer[6]}</p>
      <p>${answer[7]}</p>
    </div>
    <div class="pull-side back">
      <h3>Holds them back</h3>
      <p>${answer[8]}</p>
      <p>${answer[9]}</p>
    </div>
  </div>`
}
function interview(app) {
  const [who, quote, reading, followUp, where] = answers(app)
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
function company(app) {
  const [identity, purpose, focus, remember, verify] = answers(app)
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
const drawings = {
  company,
  customer,
  decision,
  design,
  interview,
  jobs,
  offer,
  problem,
  product,
  voice,
}
export const result = (app, example, root) =>
  (Object.hasOwn(drawings, app.id) ? drawings[app.id] : brief)(
    app,
    example,
    root,
  )
