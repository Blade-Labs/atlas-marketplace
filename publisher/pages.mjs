// Every page of the site that is not an app: the front page, one page for each app, the page
// each app runs on, the share pictures, robots.txt and the sitemap.
// Links between pages are relative and name index.html, so the site works at any address.
import { html, trusted } from './html.mjs'
import { pitch, relatedApps } from './pitches.mjs'
import { result } from './results.mjs'
import { cover, tone } from '../web/art.js'
import { cardGround, cardPicture, pagePicture, sky } from './scenes.mjs'
import { icon } from '../web/markup.js'
import { atlasRead, interview } from '../web/prompts.js'

export const generalPicture = 'share/general.png'
const siteName = 'Atlas Marketplace'
const invitation = 'Stop explaining your business to your AI'
const licences = {
  'LicenseRef-PrivatePilot':
    'It is in a private pilot, so ask its maker first.',
  MIT: 'It has the MIT licence.',
  'CC-BY-4.0': 'It has the CC BY 4.0 licence.',
}
const appAddress = (site, app) => site.address + '/apps/' + app.id + '/'
const glyph = (name) => trusted(icon(name))
const scripts = (root, names) =>
  names.map((name) => html`<script src="${root}${name}.js"></script>`)

function head(site, about) {
  const { root, title, description, address, picture, pictureText } = about
  const image = site.address + '/' + picture
  const hidden = !site.listed || about.indexed === false
  return html`<meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${title}</title>
    <meta name="description" content="${description}" />
    ${hidden && html`<meta name="robots" content="noindex, nofollow" />`}
    <link rel="canonical" href="${address}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="${siteName}" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:url" content="${address}" />
    <meta property="og:image" content="${image}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${pictureText}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${title}" />
    <meta name="twitter:description" content="${description}" />
    <meta name="twitter:image" content="${image}" />
    <meta name="twitter:image:alt" content="${pictureText}" />
    <link rel="icon" href="${root}assets/seal.svg" />
    <link rel="stylesheet" href="${root}assets/atlas.css" />
    <link rel="stylesheet" href="${root}style.css" />
    <script src="${root}theme.js"></script>`
}

function siteHeader(root, front) {
  return html`<header>
    <div class="wrap bar">
      <a class="logo" href="${front}#explore"
        ><picture
          ><source
            media="(prefers-color-scheme:dark)"
            srcset="${root}assets/lockup-dark.svg" />
          <img
            src="${root}assets/lockup.svg"
            alt="Atlas Marketplace" /></picture
      ></a>
      <nav aria-label="Site">
        <a href="${front}#explore">Apps</a>
        <a href="${front}#artifacts">Take an app with you</a>
        <a href="${front}#guide">When Atlas helps</a>
      </nav>
      <div class="actions">
        <a class="btn" id="saved" href="${front}#saved"
          >${glyph('save')}Saved apps</a
        >
        <a class="btn primary" id="folder" href="${front}#folder"
          >${glyph('folder')}My files</a
        >
      </div>
    </div>
  </header>`
}
function siteFooter(root, front) {
  return html`<footer class="wrap">
    <span class="maker"
      ><img src="${root}assets/seal.svg" alt="" />Blade Labs · Atlas Marketplace
      · Powered by ZeroH</span
    >
    <a href="${front}#guide">When Atlas helps</a>
  </footer>`
}
const page = (attributes, headPart, body) => `<!doctype html>
${html`<html lang="en" data-theme="atlas" ${attributes}>
  <head>
    ${headPart}
  </head>
  ${body}
</html>`}
`

export function frontPage(site) {
  return page(
    '',
    head(site, {
      root: '',
      title: siteName + ' · ' + invitation,
      description:
        'Small free apps. Answer a few questions and keep a plain text file you can attach to an AI chat.',
      address: site.address + '/',
      picture: generalPicture,
      pictureText: invitation,
    }),
    html`<body>
      ${siteHeader('', '')}
      <main class="wrap" id="main">
        <h1>${invitation}</h1>
        <p>
          The list of apps needs JavaScript. If nothing appears here, reload the
          page.
        </p>
      </main>
      ${siteFooter('', '')}
      <dialog id="modal" aria-labelledby="modalTitle"></dialog>
      <div id="toast" role="status"></div>
      ${scripts('', ['markup', 'art', 'prompts', 'catalog', 'files', 'names', 'shelf', 'home'])}
    </body>`,
  )
}

// The first lines of the finished file, laid out as a sheet of paper.
function fileGlance(example) {
  const blocks = example
    .replace(/^---\n[\s\S]*?\n---\n/, '')
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter((block) => block && !block.startsWith('Evidence · '))
  return blocks.slice(0, 12).map((block) => {
    const [, marks, heading] = block.match(/^(#{1,3}) (.+)$/) ?? []
    if (!heading) return html`<p>${block}</p>`
    return marks === '#'
      ? html`<p class="sheet-title">${heading}</p>`
      : html`<p class="sheet-heading">${heading}</p>`
  })
}
const minutes = (app) =>
  app.minutes === 1 ? '1 minute' : app.minutes + ' minutes'
const startLink = (label) =>
  html`<a class="btn primary start" href="start/index.html">${label}</a>`

function relatedCard(app) {
  const { headline } = pitch(app)
  return html`<a class="next-app" href="../${app.id}/index.html"
    >${trusted(cover(app.id))}<span
      ><b>${app.title}</b
      >${headline === app.title ? app.summary : headline}</span
    ></a
  >`
}

// `pictures.share` is the picture for social sites. `pictures.result` is false when the
// app's own picture of its finished example is out of date.
export function appPage(site, app, apps, example, pictures) {
  const root = '../../'
  const front = root + 'index.html'
  const words = pitch(app)
  return page(
    html` data-app="${app.id}"`,
    html`${head(site, {
        root,
        title: app.title + ' · ' + siteName,
        description: app.summary,
        address: appAddress(site, app),
        picture: pictures.share,
        pictureText:
          pictures.share === generalPicture ? invitation : words.headline,
      })} <link rel="stylesheet" href="${root}page.css" />`,
    html`<body>
      ${siteHeader(root, front)}
      <main
        class="app-page ${words.side}"
        style="--tone:${tone(app.id)};--sky:${sky(app.id)}"
      >
        <section class="opening">
          <div class="opening-picture">
            ${trusted(pagePicture(app.id, words.side))}
          </div>
          <div class="opening-words">
            ${words.headline !== app.title && html`<p class="app-name">${app.title}</p>`}
            <h1>${words.headline}</h1>
            <p class="opening-line">${words.line}</p>
            ${startLink('Make mine')}
            <p class="small">About ${minutes(app)}. Free, no account.</p>
            <p class="small" id="kept" hidden>
              You already saved a file from this app.
              <a href="${front}#folder">Open My files</a>
            </p>
          </div>
        </section>

        <section class="example wrap" id="example">
          <h2>${words.result}</h2>
          ${result(app, example, { root, pictured: pictures.result })}
          <p class="small invented">
            An invented example. Yours will be about you.
          </p>
        </section>

        <section class="reuse-it wrap">
          <div class="sheet" aria-hidden="true">
            <span class="sheet-tab">${app.file}</span>
            <div class="sheet-body"><div>${fileGlance(example)}</div></div>
          </div>
          <div class="next-chat">
            <h2>Your next chat starts with this file.</h2>
            <div class="composer">
              <span class="attached">${glyph('file')}${app.file}</span>
              <p>${words.ask}</p>
              <span class="send">${glyph('send')}</span>
            </div>
            <p>Attach it in Claude, ChatGPT or any other AI chat, and ask.</p>
          </div>
          <details class="whole-file">
            <summary>Read the whole example file</summary>
            <pre class="sampleText">${example}</pre>
            <a
              class="btn"
              id="sampleDownload"
              download="${app.file}"
              href="${root}examples/${app.id}.md"
              >Download the example</a
            >
          </details>
        </section>

        <section class="closing">
          <div class="wrap">
            <h2>${words.close}</h2>
            ${startLink('Start now')}
            <p class="where">
              ${glyph('lock')}<span
                >Your answers stay in this browser. The app sends them nowhere.
                You choose where the file goes.</span
              >
            </p>
          </div>
        </section>

        <section class="after wrap">
          <div class="folder-grows">
            <h2>When the folder grows</h2>
            <p>
              One file is plenty for now. Atlas is a separate app for your own
              computer, for when you use more than one AI app or your facts are
              spread over many files.
            </p>
            <a href="${front}#guide">When Atlas helps</a>
          </div>
          <div class="next-apps">
            <h2>Make next</h2>
            ${relatedApps(app, apps).map(relatedCard)}
          </div>
        </section>

        <section class="other-ways wrap" aria-label="More about this app">
          <details>
            <summary>Do it in a chat instead</summary>
            <p>
              Paste this into Claude or ChatGPT. It asks you the same questions,
              one at a time.
            </p>
            <pre>${interview(app)}</pre>
            <button data-copy="text" hidden>Copy text</button>
          </details>
          <details>
            <summary>Use what is already in your Atlas Library</summary>
            <p>
              For a chat that is connected to Atlas. It looks things up for you
              and changes nothing. Bring back only what you want to use.
            </p>
            <pre>${atlasRead}</pre>
            <button data-copy="text" hidden>Copy text</button>
          </details>
          <details id="about">
            <summary>About this app</summary>
            <p>Made by ${app.maker}. Version ${app.version}.</p>
            <p>
              It works only with what you type or paste. Leave out passwords and
              secrets.
            </p>
            <p class="tabs">
              <a class="btn" download href="${root}artifacts/${app.id}.html"
                >Download to use offline</a
              >
              <button data-copy="link" hidden>${glyph('link')}Copy link</button>
            </p>
            <p class="small">
              Want to copy or change the app itself? ${licences[app.license]}
            </p>
          </details>
          <p id="said" role="status"></p>
        </section>
      </main>
      ${siteFooter(root, front)} ${scripts(root, ['files', 'page'])}
    </body>`,
  )
}

// The app fills this page in a frame. docs/architecture.md says why it is a frame.
export function startPage(site, app, picture) {
  const root = '../../../'
  return page(
    html` data-app="${app.id}" data-home="${root}index.html"`,
    head(site, {
      root,
      title: 'Make ' + app.file + ' · ' + app.title,
      description: app.summary,
      address: appAddress(site, app),
      picture,
      pictureText: app.title,
      indexed: false,
    }),
    html`<body class="working">
      <header class="working-bar">
        <a class="btn" href="../index.html"
          >${glyph('back')}<span>${app.title}</span></a
        >
        <a class="btn" id="folder" href="${root}index.html#folder"
          >${glyph('folder')}My files</a
        >
      </header>
      <div id="said" role="status"></div>
      <main>
        <h1 class="sr-only">Make ${app.file}</h1>
        <iframe
          name="atlas-marketplace-local"
          title="${app.title}"
          src="${root}artifacts/${app.id}.html"
        ></iframe>
      </main>
      <dialog id="modal" aria-labelledby="modalTitle"></dialog>
      ${scripts(root, ['markup', 'art', 'prompts', 'catalog', 'files', 'names', 'shelf', 'start'])}
    </body>`,
  )
}

// A share picture is this card, photographed by scripts/share-pictures.mjs.
export function shareCard(app) {
  return page(
    '',
    html`<meta charset="utf-8" /><link
        rel="stylesheet"
        href="assets/atlas.css"
      /><link rel="stylesheet" href="style.css" /><link
        rel="stylesheet"
        href="page.css"
      />`,
    html`<body
      class="share-card"
      style="--tone:${cardGround(app?.id ?? 'company')}"
    >
      ${trusted(cardPicture(app?.id ?? 'company'))}
      <div>
        <img src="assets/lockup.svg" alt="" />
        <p>${app ? pitch(app).headline : invitation}</p>
        <span>${app ? app.title + ', a free app' : 'Small free apps'}</span>
      </div>
    </body>`,
  )
}

export function sitemap(site, apps) {
  const addresses = [
    site.address + '/',
    ...apps.map((app) => appAddress(site, app)),
  ]
  return `<?xml version="1.0" encoding="UTF-8"?>
${html`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  ${addresses.map(
    (address) => html` <url><loc>${address}</loc></url> `,
  )}</urlset
>`}
`
}
// Crawlers may read every page, because a crawler that is turned away never sees its noindex.
// The files named here cannot carry a noindex of their own.
export function robots(site) {
  return `User-agent: *
Disallow: /artifacts/Atlas-artifacts.zip
Disallow: /catalog.json
Disallow: /examples/
Disallow: /release.json
${site.listed ? `Sitemap: ${site.address}/sitemap.xml\n` : ''}`
}
