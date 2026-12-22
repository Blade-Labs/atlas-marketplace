// Draws the pictures that social sites show for a link. Run it after changing an app's
// headline, the drawings or the card's styles, look at the pictures, and commit web/share/.
//   node scripts/share-pictures.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { loadDirectory } from '../publisher/manifest.mjs'
import { shareCard } from '../publisher/pages.mjs'
import { cardHash, pictured } from '../publisher/pictures.mjs'
import { onPage } from './camera.mjs'

// The card for every committed picture, by name. No app means the general picture.
const cards = (apps) =>
  new Map([
    ['general'],
    ...apps
      .filter((app) => pictured.includes(app.id))
      .map((app) => [app.id, app]),
  ])

const types = { css: 'text/css', svg: 'image/svg+xml', woff2: 'font/woff2' }
async function draw(page, apps) {
  let card
  // Nothing leaves this machine: every request is answered from web/.
  await page.route('**/*', (route) => {
    const name = new URL(route.request().url()).pathname.slice(1)
    if (!name) return route.fulfill({ contentType: 'text/html', body: card })
    const contentType = types[name.split('.').pop()]
    return contentType
      ? route.fulfill({ contentType, body: readFileSync('web/' + name) })
      : route.abort()
  })
  mkdirSync('web/share', { recursive: true })
  const sources = {}
  for (const [name, app] of cards(apps)) {
    card = shareCard(app)
    sources[name] = cardHash(app)
    await page.goto('http://localhost/')
    await page.evaluate(() => document.fonts.ready)
    writeFileSync('web/share/' + name + '.png', await page.screenshot())
    console.log('Drew', name)
  }
  const record = JSON.stringify(sources, null, 2) + '\n'
  writeFileSync('web/share/sources.json', record)
}

const apps = loadDirectory('.').map((record) => record.app)
await onPage({ viewport: { width: 1200, height: 630 } }, (page) =>
  draw(page, apps),
)
