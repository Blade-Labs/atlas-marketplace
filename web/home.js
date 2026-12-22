// The front page: search, bookmarks, My files and the short reading pages.
const main = $('#main')
const searchStopWords = new Set(
  'i m a an ai am and are at be but can did do does don for from get have how in is it its keep keeps me my need not of on or our re so t than that the them they this to us want was we what when who will with you your'.split(
    ' ',
  ),
)
// Without a plural ending, so that "buys" finds "buy".
function searchWords(text) {
  const words = text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []
  return words.map((word) => (word.length > 3 ? word.replace(/s$/, '') : word))
}
const categories = ['All apps', ...new Set(apps.map((a) => a.category))]
let saved = []
let category = categories[0]
let query = ''
let sort = 'Featured'
let toastTimer

try {
  const marks = JSON.parse(localStorage.atlasMarks || '[]')
  if (Array.isArray(marks)) saved = marks.filter((id) => typeof id === 'string')
} catch {}
function persist() {
  try {
    localStorage.atlasMarks = JSON.stringify(saved)
    return true
  } catch {
    return false
  }
}
function toast(text) {
  clearTimeout(toastTimer)
  $('#toast').textContent = text
  toastTimer = setTimeout(() => ($('#toast').textContent = ''), 3500)
}
function countSaved() {
  $('#saved').innerHTML =
    icon('save') +
    'Saved apps' +
    (saved.length ? ' (' + saved.length + ')' : '')
}

// My files opens over the page the user was on, and closing it goes back there.
let beforeFolder = '#explore'
document.addEventListener('click', (e) => {
  if (e.target.closest('a[href="#folder"]') && location.hash !== '#folder')
    beforeFolder = location.hash || '#explore'
})
modal.onclose = () => {
  if (location.hash === '#folder')
    history.replaceState(null, '', location.pathname + beforeFolder)
}

function card(a) {
  const marked = saved.includes(a.id)
  return `<section class="card">${cover(a.id)}
    <button class="mark" data-id="${esc(a.id)}" aria-label="Bookmark ${esc(a.title)}" aria-pressed="${marked}">${icon('save')}</button>
    <div class="info">
      <div class="meta"><span class="tag">${esc(a.category)}</span><span>${icon('clock')}${esc(a.minutes)} min</span></div>
      <h3><a href="${appPage(a.id)}">${esc(a.title)}</a></h3>
      <p>${esc(a.summary)}</p>
      <div class="meta by"><span class="maker">${a.maker === 'Blade Labs' ? '<img src="assets/seal.svg" alt="">' : ''}By ${esc(a.maker)}</span><span>${icon('file')}${esc(a.file)}</span></div>
    </div></section>`
}
const featured = ['design', 'customer', 'decision']
const rank = (a) =>
  (featured.indexOf(a.id) + featured.length + 1) % (featured.length + 1)
const orders = {
  Featured: null, // or the best match first, while the user searches
  Quickest: (a, b) => a.minutes - b.minutes,
  'Name A–Z': (a, b) => a.title.localeCompare(b.title),
}
// The words an app is found by, and what a match in each place is worth.
const findable = new Map(
  apps.map((a) => [
    a,
    [
      [3, searchWords(a.title)],
      [2, searchWords(a.keywords + ' ' + pointers[a.id].search)],
      [1, searchWords([a.summary, a.category, a.file, a.maker].join(' '))],
    ],
  ]),
)
// The fewest letters to add, drop, change or swap to turn one word into another.
function distance(one, other) {
  const rows = [[...Array(other.length + 1).keys()]]
  for (let i = 1; i <= one.length; i++) {
    const row = (rows[i] = [i])
    for (let j = 1; j <= other.length; j++) {
      const change = one[i - 1] === other[j - 1] ? 0 : 1
      row[j] = Math.min(
        rows[i - 1][j] + 1,
        row[j - 1] + 1,
        rows[i - 1][j - 1] + change,
      )
      if (one[i - 1] === other[j - 2] && one[i - 2] === other[j - 1])
        row[j] = Math.min(row[j], rows[i - 2][j - 2] + 1)
    }
  }
  return rows[one.length][other.length]
}
// The words a term may stand for: those that begin with it or, when no app has any, those one
// wrong letter away. Long words may have two. The first letter has to be right.
function meant(term) {
  const known = [...findable.values()].flat().flatMap(([, words]) => words)
  if (known.some((word) => word.startsWith(term)))
    return (word) => word.startsWith(term)
  const wrong = term.length < 4 ? 0 : term.length < 7 ? 1 : 2
  return (word) => word[0] === term[0] && distance(term, word) <= wrong
}
function worth(a, matches) {
  const place = findable.get(a).find(([, words]) => words.some(matches))
  return place ? place[0] : 0
}
// The apps that match every word, best first. When there are none, the nearest three.
function search(list) {
  const filename = query.trim().toLowerCase()
  const sameFile = list.filter((a) => a.file.toLowerCase() === filename)
  if (sameFile.length) return { items: sameFile, exact: true }
  const terms = searchWords(query)
    .filter((word) => !searchStopWords.has(word))
    .map(meant)
  const found = list.map((a) => {
    const each = terms.map((term) => worth(a, term))
    return { a, all: each.every(Boolean), sum: each.reduce((n, x) => n + x, 0) }
  })
  found.sort((x, y) => y.sum - x.sum || rank(x.a) - rank(y.a))
  const matching = found.filter(({ all }) => all)
  const exact = matching.length > 0
  const nearest = exact ? matching : found.slice(0, 3)
  return { items: nearest.map(({ a }) => a), exact }
}
// The note takes the places that the last row of cards leaves open.
function startNote(cards) {
  const open = (columns) => columns - (cards % columns)
  return `<aside class="note filler" style="--of-three:${open(3)};--of-two:${open(2)}"><h2>One file is a good start</h2><p>Atlas is a separate app for your own computer, for when you use more than one AI app or your facts are spread over many files.</p><a class="btn" href="#guide">When Atlas helps</a></aside>`
}
function aboveList(items, exact) {
  if (!exact)
    return '<p class="above">Nothing matches all of that. These come closest.</p>'
  if (
    !searchWords(query).includes('memory') ||
    !items.some((a) => a.id === 'company')
  )
    return ''
  return '<aside class="above memory-start" aria-label="AI memory"><p>Start with a company snapshot. The files you save here are in My files.</p><a class="btn" href="#folder">Open My files</a></aside>'
}
function listing() {
  const list = $('#list')
  if (!apps.length) {
    list.innerHTML =
      '<div class="empty">No apps are listed yet. Files you saved are still in My files.</div>'
    return
  }
  if (location.hash === '#saved') {
    const kept = apps.filter((a) => saved.includes(a.id))
    list.innerHTML =
      kept.map(card).join('') ||
      '<div class="empty"><h2>No bookmarks yet</h2><p>Use the bookmark on an app to keep it here.</p><a class="btn" href="#explore">See all apps</a></div>'
    return
  }
  const { items, exact } = search(
    apps.filter((a) => [categories[0], a.category].includes(category)),
  )
  if (orders[sort]) items.sort(orders[sort])
  list.innerHTML =
    aboveList(items, exact) + items.map(card).join('') + startNote(items.length)
}
// Every view starts from an unfiltered list.
function show(view) {
  query = ''
  category = categories[0]
  sort = 'Featured'
  main.innerHTML = view
}
const categoryIcons = {
  'All apps': 'grid',
  Customers: 'people',
  Brand: 'brand',
  Product: 'cube',
  Strategy: 'flag',
}
function market() {
  const begin = byId('company')
    ? `<a class="btn primary" href="apps/company/start/index.html">Make your first file</a>`
    : ''
  const example = byId('design')
    ? `<a class="btn" href="${appPage('design')}#example">See a finished one</a>`
    : ''
  const tabs = categories
    .map(
      (name, i) =>
        `<button data-cat="${esc(name)}" aria-pressed="${!i}" class="${i ? '' : 'active'}">${icon(categoryIcons[name])}${esc(name)}</button>`,
    )
    .join('')
  show(`<section class="hero">${scene()}
    <h1>Stop explaining your business to your AI</h1>
    <p>Small free apps. Answer a few questions and keep a plain text file you can attach to an AI chat.</p>
    <div class="tabs hero-start">${begin}${example}</div>
    <label class="search">${icon('search')}<input type="search" aria-label="Search apps" placeholder="What do you keep repeating?"><kbd>/</kbd></label></section>
    <div class="filters"><div class="tabs">${tabs}</div>
    <label class="sort">${icon('sort')}<select aria-label="Sort apps">${Object.keys(
      orders,
    )
      .map((name) => '<option>' + name + '</option>')
      .join('')}</select>${icon('chev')}</label></div>
    <div id="list" class="grid"></div>`)
  $('.filters .tabs').onclick = (e) => {
    const chosen = e.target.closest('button')
    if (!chosen) return
    category = chosen.dataset.cat
    for (const tab of $('.filters .tabs').children) {
      tab.classList.toggle('active', tab === chosen)
      tab.setAttribute('aria-pressed', tab === chosen)
    }
    listing()
  }
  $('.search input').oninput = (e) => {
    query = e.target.value
    listing()
  }
  $('select').onchange = (e) => {
    sort = e.target.value
    listing()
  }
  listing()
}
main.addEventListener('click', (e) => {
  const mark = e.target.closest('.mark')
  if (!mark) return
  const { id } = mark.dataset
  saved = saved.includes(id) ? saved.filter((x) => x !== id) : [...saved, id]
  if (!persist()) toast('Bookmarks will last until this tab closes.')
  countSaved()
  mark.setAttribute('aria-pressed', saved.includes(id))
  if (location.hash === '#saved') listing()
})
document.addEventListener('keydown', (e) => {
  const search = $('.search input')
  if (
    modal.open ||
    e.key !== '/' ||
    !search ||
    document.activeElement === search
  )
    return
  e.preventDefault()
  search.focus()
})

function savedApps() {
  const gone = saved.some((id) => !byId(id))
  show(
    `<div class="lead"><h1>Saved apps</h1><p>Your bookmarks in this browser.${gone ? ' Some of these apps are no longer listed. Files you made with them are still in My files.' : ''}</p></div><div class="grid" id="list"></div>`,
  )
  listing()
}
function offlineCopies() {
  const copies = apps
    .map(
      (
        a,
      ) => `<section class="card">${cover(a.id)}<div class="info"><h3>${esc(a.title)}</h3><p>${esc(a.summary)}</p>
      <div class="tabs by"><a class="btn primary" download href="artifacts/${esc(a.id)}.html">Download<span class="sr-only"> ${esc(a.title)}</span></a></div></div></section>`,
    )
    .join('')
  show(`<div class="lead"><h1>Take an app with you</h1>
    <p>Each app is one file. It opens in your browser and works without internet.</p>
    ${apps.length ? '<a class="btn primary" download href="artifacts/Atlas-artifacts.zip">Download all (.zip)</a>' : ''}</div>
    <div class="grid">${copies}</div>`)
}
// What Atlas is, in three small pictures. Every sentence is from the public Atlas guide.
function guide() {
  const readers = ['Claude', 'Codex', 'Cursor']
  const parts = [
    [
      `<blockquote>590 kr, with breakfast</blockquote><p class="source">${icon('file')}decision.md</p><p class="source">${icon('clock')}4 March 2027</p>`,
      'You can see the source',
      'Atlas gives your AI the passage with the file it came from, and its date when it has one.',
    ],
    [
      '<p class="ask">Replace the saved price list?</p><p><span class="choice">Yes</span><span class="choice">Not now</span></p>',
      'It asks before it replaces or deletes',
      'That is the rule a new Library starts with. New facts that you state are saved without a question. You can change both.',
    ],
    [
      `<p class="library">${icon('folder')}Your Library</p><p>${readers.map((name) => `<span class="choice">${name}</span>`).join('')}</p>`,
      'It works with the AI apps you use',
      'Claude, Codex, Cursor and other apps that support MCP read the same folder.',
    ],
  ]
  show(`<article class="guide"><h1>When Atlas helps</h1>
    <p class="intro">Atlas is an app for your own computer, also from Blade Labs. It keeps your files in one folder, called your Library, and lets the AI apps you choose read it.</p>
    <figure><div class="scene">${parts
      .map(
        ([picture, title, text]) =>
          `<section><div class="slip" aria-hidden="true">${picture}</div><h2>${title}</h2><p>${text}</p></section>`,
      )
      .join(
        '',
      )}</div><figcaption>The price and the files are invented.</figcaption></figure>
    <div class="which"><section><h2>My files is enough</h2><p>Use it with one AI app, when you attach a file now and then. My files is part of this site. It is free and stays in this browser.</p><a class="btn" href="#folder">Open My files</a></section>
    <section><h2>Atlas is worth a look</h2><p>It is for more than one AI app, or facts that are spread over files, mail and old chats. You buy it once and install it. The guide says how, and what it cannot do yet.</p><a class="btn primary" href="https://bladelabs.io/atlas/guide/">Read the Atlas guide</a></section></div></article>`)
}
function notFound() {
  show(
    '<div class="empty"><h1>This page is gone</h1><p>Files you saved are still in My files.</p><a href="#explore">See all apps</a></div>',
  )
}

// Apps used to open here, at #app/customer and #app/customer/sample. Old links still work.
function movedTo(key) {
  const [, id, sample] = key.match(/^app\/([a-z0-9-]+)(\/sample)?$/) ?? []
  return byId(id) && appPage(id) + (sample ? '#example' : '')
}
const views = {
  explore: market,
  saved: savedApps,
  artifacts: offlineCopies,
  guide,
}
let shown
function route() {
  const key = location.hash.slice(1) || 'explore'
  const moved = movedTo(key)
  if (moved) {
    location.replace(moved)
    return
  }
  if (key === 'folder') {
    if (!shown) market()
    shown ??= 'explore'
    showFolder()
    return
  }
  if (modal.open) {
    if (!mayLeave()) {
      history.pushState(null, '', '#folder')
      return
    }
    modal.close()
  }
  // Leaving My files keeps the search the user had underneath it.
  if (shown === key) return
  shown = key
  for (const link of document.querySelectorAll('nav a'))
    if (link.hash === '#' + key) link.setAttribute('aria-current', 'page')
    else link.removeAttribute('aria-current')
  const view = Object.hasOwn(views, key) ? views[key] : notFound
  view()
  window.scrollTo(0, 0)
}
countSaved()
counts()
route()
window.onhashchange = route
