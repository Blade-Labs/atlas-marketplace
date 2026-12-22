// Takes the pictures on an app's page from the app itself, so the page shows what the app
// really draws. Run it after a change to how an app looks, then look at the pictures and
// commit them. Run scripts/share-pictures.mjs after it.
//   node publisher/build.mjs && node scripts/app-pictures.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { loadDirectory } from '../publisher/manifest.mjs'
import { photographed, resultHash } from '../publisher/pictures.mjs'
import { twoWidths } from '../publisher/results.mjs'
import { onPage } from './camera.mjs'

const open = async (page, id, width, height) => {
  await page.setViewportSize({ width, height })
  await page.goto('http://localhost/artifacts/' + id + '.html#sample')
  await page.reload()
  await page.evaluate(() => document.fonts.ready)
}
// A drawing as plain SVG shapes. The app's own styles and variables become fixed colours.
const shapes = (page, selector) =>
  page.locator(selector).evaluate((drawing) => {
    const kept = {
      fill: 'rgb(0, 0, 0)',
      stroke: 'none',
      'stroke-width': '1px',
      'stroke-dasharray': 'none',
      'stroke-linecap': 'butt',
      'stroke-linejoin': 'miter',
      opacity: '1',
      'stop-color': 'rgb(0, 0, 0)',
      filter: 'none',
    }
    const copy = drawing.cloneNode(true)
    const originals = [...drawing.querySelectorAll('*')]
    const parts = [...copy.querySelectorAll('*')]
    parts.forEach((part, i) => {
      const style = getComputedStyle(originals[i])
      for (const name of ['class', 'style', 'data-at'])
        part.removeAttribute(name)
      for (const [name, usual] of Object.entries(kept)) {
        const value = style.getPropertyValue(name)
        if (value === usual) part.removeAttribute(name)
        else part.setAttribute(name, value)
      }
    })
    return copy.innerHTML
      .replaceAll('"sky"', '"app-sky"')
      .replaceAll('#sky', '#app-sky')
  })

// Leaves the drawing alone on the page, so that nothing around it shows in the margin.
const cleared = (page, id) =>
  id === 'decision' ||
  page.locator('#canvas').evaluate((canvas) => {
    for (let at = canvas; at !== document.body; at = at.parentElement)
      for (const other of at.parentElement.children)
        if (other !== at) other.style.visibility = 'hidden'
  })

async function takePictures(page) {
  await page.route('**/*', (route) => {
    const { pathname } = new URL(route.request().url())
    if (!/^\/artifacts\/[a-z-]+\.html$/.test(pathname)) return route.abort()
    const body = readFileSync('dist' + pathname)
    return route.fulfill({ contentType: 'text/html', body })
  })
  mkdirSync('publisher/scenes', { recursive: true })
  mkdirSync('web/results', { recursive: true })

  await open(page, 'customer', 1200, 900)
  const cast = await shapes(page, '#art svg')
  writeFileSync('publisher/scenes/customer.svg', cast + '\n')

  await open(page, 'decision', 1200, 900)
  const road = await shapes(page, '#land')
  // In the app the ground is the colour of the box around the drawing.
  const ground = await page
    .locator('#picture')
    .evaluate((box) => getComputedStyle(box).backgroundColor)
  writeFileSync(
    'publisher/scenes/decision.svg',
    `<rect width="1200" height="900" fill="${ground}"></rect>${road}\n`,
  )

  for (const id of twoWidths)
    for (const [name, width, margin] of [
      ['wide', 1100, 44],
      ['narrow', 420, 18],
    ]) {
      await open(page, id, width, 2000)
      const box = await page.locator('#canvas').boundingBox()
      // The road of Decision record fills its window. The other drawings get a margin.
      const edge = id === 'decision' ? 0 : margin
      const clip = {
        x: 0,
        y: box.y - edge,
        width,
        height: Math.ceil(box.height) + 2 * edge,
      }
      await cleared(page, id)
      const file = 'web/results/' + id + '-' + name + '.png'
      writeFileSync(file, await page.screenshot({ clip }))
      console.log('Took', file, width + 'x' + clip.height)
    }
  await open(page, 'design', 1200, 760)
  writeFileSync('web/results/design-wide.png', await page.screenshot())

  const sources = loadDirectory('.')
    .filter(({ app }) => photographed.includes(app.id))
    .map(({ app, example }) => [app.id, resultHash(app, example)])
  const record = JSON.stringify(Object.fromEntries(sources), null, 2) + '\n'
  writeFileSync('web/results/sources.json', record)
}
await onPage({ deviceScaleFactor: 2 }, takePictures)
