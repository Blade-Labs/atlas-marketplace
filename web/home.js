// The front page: search, bookmarks, My Atlas and the short reading pages.
const main = $('#main')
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

// My Atlas opens over the page the user was on, and closing it goes back there.
let beforeFolder = '#explore'
document.addEventListener('click', (e) => {
  if (e.target.closest('a[href="#folder"]') && location.hash !== '#folder')
    beforeFolder = location.hash || '#explore'
})
modal.onclose = () => {
  if (location.hash === '#folder')
    history.replaceState(null, '', location.pathname + beforeFolder)
}

const makerLink = (name) =>
  '<a href="#maker/' + encodeURIComponent(name) + '">' + esc(name) + '</a>'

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
  Featured: (a, b) => rank(a) - rank(b),
  Quickest: (a, b) => a.minutes - b.minutes,
  'Name A–Z': (a, b) => a.title.localeCompare(b.title),
}
function empty(title, text) {
  return `<div class="empty"><h3>${title}</h3><p>${text}</p><button id="clear">See all apps</button></div>`
}
function listing() {
  const onSaved = location.hash === '#saved'
  const filename = query.trim().toLowerCase()
  const isFile = apps.some((a) => a.file.toLowerCase() === filename)
  const terms = searchWords(query).filter((word) => !searchStopWords.has(word))
  const items = apps
    .filter(
      (a) =>
        (!onSaved || saved.includes(a.id)) &&
        (category === categories[0] || category === a.category) &&
        (isFile ? a.file.toLowerCase() === filename : matches(a, terms)),
    )
    .sort(orders[sort])
  if (!apps.length) {
    $('#list').innerHTML =
      '<div class="empty">No apps are listed yet. Files you saved are still in My Atlas.</div>'
    return
  }
  const memory =
    terms.includes('memory') && items.some((a) => a.id === 'company')
      ? '<aside class="memory-start" aria-label="AI memory"><p>Start with a company snapshot. The files you save here are in My Atlas.</p><a class="btn" href="#folder">Open My Atlas</a></aside>'
      : ''
  $('#list').innerHTML = items.length
    ? memory + items.map(card).join('')
    : onSaved
      ? empty('No bookmarks yet', 'Use the bookmark on an app to keep it here.')
      : empty('No matching apps', 'Try other words, or look through them all.')
  if ($('#clear'))
    $('#clear').onclick = () => {
      if (shown === 'explore') market()
      else location.hash = 'explore'
    }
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
  const example = byId('design')
    ? `<a class="btn primary hero-example" href="${appPage('design')}#example">See a finished one</a>`
    : ''
  const tabs = categories
    .map(
      (name, i) =>
        `<button data-cat="${esc(name)}" aria-pressed="${!i}" class="${i ? '' : 'active'}">${icon(categoryIcons[name])}${esc(name)}</button>`,
    )
    .join('')
  show(`<section class="hero">${scene()}
    <h1>Stop explaining your business to your AI</h1>
    <p>Small free apps. Answer a few questions and keep a file that any AI chat can read.</p>
    ${example}
    <label class="search">${icon('search')}<input type="search" aria-label="Search apps" placeholder="What do you keep repeating?"><kbd>/</kbd></label></section>
    <div class="filters"><div class="tabs">${tabs}</div>
    <label class="sort">${icon('sort')}<select aria-label="Sort apps">${Object.keys(
      orders,
    )
      .map((name) => '<option>' + name + '</option>')
      .join('')}</select>${icon('chev')}</label></div>
    <div id="list" class="grid"></div>
    <aside class="note"><h3>One file is a good start</h3><p>When your folder grows and your AI picks the wrong file, Atlas helps it find the right one.</p><a class="btn" href="#guide">When Atlas helps</a></aside>`)
  $('.tabs').onclick = (e) => {
    const chosen = e.target.closest('button')
    if (!chosen) return
    category = chosen.dataset.cat
    for (const tab of $('.tabs').children) {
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

const searchStopWords = new Set(
  'i a an the is my your our to me and who how get in on need with want us for what did we'.split(
    ' ',
  ),
)
function searchWords(text) {
  return text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []
}
function matches(a, terms) {
  const words = searchWords(
    [a.title, a.summary, a.keywords, a.category, a.file, a.maker].join(' '),
  )
  return terms.every((term) => words.some((word) => word.startsWith(term)))
}

function savedApps() {
  const gone = saved.some((id) => !byId(id))
  show(
    `<div class="lead"><h1>Saved apps</h1><p>Your bookmarks in this browser.${gone ? ' Some of these apps are no longer listed. Files you made with them are still in My Atlas.' : ''}</p></div><div class="grid" id="list"></div>`,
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
function makers() {
  const names = [...new Set(apps.map((a) => a.maker))]
  show(
    `<div class="lead"><h1>Makers</h1>${names.map((name) => '<p>' + makerLink(name) + '</p>').join('')}</div>`,
  )
}
function maker(name) {
  const made = apps.filter((a) => a.maker === name)
  show(
    `<div class="lead"><h1>${esc(name)}</h1><p>${made.length === 1 ? 'One app' : made.length + ' apps'}</p></div><div class="grid" id="list">${made.map(card).join('')}</div>`,
  )
}
function guide() {
  show(`<article class="read"><h1>When Atlas helps</h1>
    <h2>Start with a file</h2><p>Make one with an app here, download it and attach it to your next chat. That is all most people need at first.</p>
    <h2>Check that it works</h2><p>Attach the file to a new chat and ask something it should answer. If the answer is right, keep going with your folder. <a href="#folder">Open My Atlas</a></p>
    <h2>When a folder is not enough</h2><p>The folder grows. Your AI picks last year’s version, or cannot say where an answer came from. Atlas is for that moment. It finds the right file and shows you the source.</p>
    <h2>Try both before you move</h2><p>Ask the same question with your folder and with Atlas. Compare the sources and what each one missed. Move only if Atlas is better for you.</p>
    <h2>You approve every change</h2><p>Atlas shows the exact text and where it will go before anything is saved. If something is unclear, keep your download.</p>
    <a class="btn" href="#explore">See all apps</a></article>`)
}
function notFound() {
  show(
    '<div class="empty"><h1>This page is gone</h1><p>Files you saved are still in My Atlas.</p><a href="#explore">See all apps</a></div>',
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
  maker: makers,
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
  // Leaving My Atlas keeps the search the user had underneath it.
  if (shown === key) return
  shown = key
  for (const link of document.querySelectorAll('nav a'))
    if (link.hash === '#' + key) link.setAttribute('aria-current', 'page')
    else link.removeAttribute('aria-current')
  const name = apps.find(
    (a) => 'maker/' + encodeURIComponent(a.maker) === key,
  )?.maker
  if (name) maker(name)
  else (Object.hasOwn(views, key) ? views[key] : notFound)()
  window.scrollTo(0, 0)
}
countSaved()
counts()
route()
window.onhashchange = route
