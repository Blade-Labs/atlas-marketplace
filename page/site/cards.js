// Turns the list of cards into HTML. The build uses it to write the page, and the page uses it
// again when GitHub has a newer list. Everything in the list is text: nothing in it can add markup.

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
export const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (sign) => ENTITIES[sign])

const TEXT = (value, longest) => typeof value === 'string' && value.trim() !== '' && value.length <= longest
const PICTURE = /^[a-z0-9][a-z0-9/_-]*\.(?:jpg|png|webp)$/i
const ADDRESS = /^https:\/\/claude\.ai\/(?:code\/)?artifact\/[A-Za-z0-9-]+$/
export const COLOURS = ['lime', 'mint', 'sky', 'butter', 'lilac', 'coral']
export const SIZES = ['large', 'wide', 'small']

/** What is wrong with an app.json, in plain words. An empty list means it can be shown. */
export function problemsOf(app) {
  if (!app || typeof app !== 'object') return ['is not a JSON object']
  const problems = []
  const check = (fine, problem) => fine || problems.push(problem)
  check(/^[a-z0-9][a-z0-9-]{1,40}$/.test(app.id ?? ''), 'id: use lowercase letters, digits and dashes')
  check(TEXT(app.name, 30), 'name: up to 30 characters')
  check(TEXT(app.category, 20), 'category: up to 20 characters')
  check(TEXT(app.summary, 110), 'summary: up to 110 characters')
  check(
    Array.isArray(app.keeps) && app.keeps.length > 0 && app.keeps.length < 4 && app.keeps.every((k) => TEXT(k, 30)),
    'keeps: one to three things, up to 30 characters each',
  )
  check(TEXT(app.maker?.name, 40), 'maker.name: up to 40 characters')
  check(
    Array.isArray(app.pictures) &&
      app.pictures.length > 0 &&
      app.pictures.length < 4 &&
      app.pictures.every((p) => TEXT(p, 80) && PICTURE.test(p)),
    'pictures: one to three jpg, png or webp files in the folder of the app',
  )
  check(ADDRESS.test(app.address ?? ''), 'address: the claude.ai/artifact/ link')
  check(/^\d{4}-\d\d-\d\d$/.test(app.added ?? ''), 'added: the date as 2026-12-31')
  return problems
}

const ARROW =
  '<svg class="arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'

function makerOf(app) {
  const name = escapeHtml(app.maker.name)
  // Only our own apps carry our mark.
  const seal = app.maker.name === 'Blade Labs' ? '<span class="seal"></span>' : ''
  return `<span class="maker">By ${seal}${name}</span>`
}

function appCard(app, pictureAddress) {
  const pictures = app.pictures
    .map((picture, k) => `<img class="picture-${k + 1}" src="${escapeHtml(pictureAddress(app, picture))}" alt="">`)
    .join('')
  const keeps = app.keeps.map((thing) => `<span class="keeps">${escapeHtml(thing)}</span>`).join('')
  return `<li class="card app ${app.size}">
<a href="${escapeHtml(app.address)}" data-umami-event="atlas-marketplace-open" data-umami-event-app="${escapeHtml(app.id)}" target="_blank" rel="noopener" aria-label="Open ${escapeHtml(app.name)} in Claude">
<div class="art ${app.colour} shows-${app.pictures.length}" aria-hidden="true">${pictures}</div>
<div class="body"><div><h2>${escapeHtml(app.name)}</h2><p>${escapeHtml(app.summary)}</p>
<div class="foot">${keeps}${makerOf(app)}</div></div>
<span class="button go">Open in Claude ${ARROW}</span></div></a></li>`
}

const ART = {
  writing:
    '<div class="sketch writing"><p><s>In today’s fast-paced world,</s></p><p><s>we’re excited to announce</s></p><p><mark>The new menu starts Monday.</mark></p></div>',
  report:
    '<div class="sketch report"><b>Sales rose 12%</b><div class="bars"><i></i><i></i><i></i><i></i><i></i></div></div>',
  business:
    '<div class="sketch business"><p><span>We are</span><b>A bakery in Leeds</b></p><p><span>We sell to</span><b>12 cafés</b></p><p><span>Never say</span><b>“Artisanal”</b></p></div>',
}

const soonCard = (card) => `<li class="card soon">
<div class="art ${card.colour}" aria-hidden="true">${ART[card.art]}</div>
<h3>${escapeHtml(card.soon)}</h3><p>${escapeHtml(card.summary)}</p>
<div class="foot"><span class="keeps">${escapeHtml(card.keeps)}</span><span class="tag">Coming soon</span></div></li>`

const INVITATION = `<li class="card yours"><a href="https://github.com/Blade-Labs/atlas-marketplace/tree/main/claude-apps">
<div class="art" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></div>
<h3>Your app here</h3><p>Add it on GitHub. After a review it gets a card with your name on it.</p>
<div class="foot"><span class="keeps">Add your app</span></div></a></li>`

/** What is wrong with one card of the finished list. The page leaves out a card with a problem. */
export function problemsOfCard(card) {
  if (card?.invite === true) return []
  const problems = card?.soon ? [] : problemsOf(card)
  if (card?.soon) {
    if (!TEXT(card.soon, 30)) problems.push('soon: the name, up to 30 characters')
    if (!TEXT(card.summary, 110)) problems.push('summary: up to 110 characters')
    if (!TEXT(card.keeps, 30)) problems.push('keeps: up to 30 characters')
    if (!Object.hasOwn(ART, card.art)) problems.push(`art: one of ${Object.keys(ART).join(', ')}`)
  } else if (!SIZES.includes(card?.size)) problems.push(`size: one of ${SIZES.join(', ')}`)
  if (!COLOURS.includes(card?.colour)) problems.push(`colour: one of ${COLOURS.join(', ')}`)
  return problems
}

/** The cards as HTML, in the order of the list. */
export const cardsOf = (cards, pictureAddress) =>
  cards
    .map((card) => (card.invite ? INVITATION : card.soon ? soonCard(card) : appCard(card, pictureAddress)))
    .join('\n')
