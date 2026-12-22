// Draws the pictures that social sites show for a link. Run it after changing an app's
// headline, the drawings or the card's styles, look at the pictures, and commit web/share/.
//   node scripts/share-pictures.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { loadDirectory, sha } from '../publisher/manifest.mjs'
import { shareCard } from '../publisher/pages.mjs'
import { onPage } from './camera.mjs'

const pictured =
  'company customer decision design interview jobs offer problem product voice'.split(
    ' ',
  )
// The card for every committed picture, by name.
export function cards(apps) {
  const own = pictured.map((id) => [id, apps.find((app) => app.id === id)])
  return new Map(
    [['general'], ...own].map(([name, app]) => [name, shareCard(app)]),
  )
}
// What each picture was drawn from. A test compares it with today's cards.
export const sources = (apps) =>
  Object.fromEntries([...cards(apps)].map(([name, card]) => [name, sha(card)]))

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
  for (const [name, html] of cards(apps)) {
    card = html
    await page.goto('http://localhost/')
    await page.evaluate(() => document.fonts.ready)
    writeFileSync('web/share/' + name + '.png', await page.screenshot())
    console.log('Drew', name)
  }
  const record = JSON.stringify(sources(apps), null, 2) + '\n'
  writeFileSync('web/share/sources.json', record)
}

const main = () =>
  onPage({ viewport: { width: 1200, height: 630 } }, (page) =>
    draw(
      page,
      loadDirectory('.').map((record) => record.app),
    ),
  )
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await main()
