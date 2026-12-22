import assert from 'node:assert/strict'
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { after, test } from 'node:test'
import { build } from '../publisher/build.mjs'
import { loadDirectory, slug } from '../publisher/manifest.mjs'
import { appPage, startPage } from '../publisher/pages.mjs'
import {
  cardHash,
  photographed,
  resultHash,
  resultIsCurrent,
  sharePicture,
} from '../publisher/pictures.mjs'
import { siteSettings } from '../publisher/site.mjs'
import * as starter from '../scripts/new.mjs'

// These tests run on the live catalog in every contribution, so they may not depend on which
// apps are listed, what those are called or how they sort. The fixtures have an ID and a title
// that publisher/manifest.mjs refuses, so no contributor can ever take them.
const root = resolve('.')
const listed = loadDirectory(root).filter(({ app }) => app.status === 'listed')
function record(id, title, more = {}) {
  const app = { ...starter.sample(id, 'maker-one', 91), title, ...more }
  app.path = 'sources/canon/' + app.file
  return { app, example: starter.expected(app), hash: '' }
}
const one = record('fixture--one', 'One')
const two = record('fixture--two', 'Two')
const all = [one, two, ...listed]

// The build writes dist/ where it runs, so it runs in a folder of its own.
const folder = mkdtempSync(join(tmpdir(), 'market-pages-'))
for (const name of ['web', 'publisher'])
  symlinkSync(join(root, name), join(folder, name), 'dir')
process.chdir(folder)
after(() => {
  process.chdir(root)
  rmSync(folder, { recursive: true, force: true })
})
const read = (name) => readFileSync(join('dist', name), 'utf8')
const pageOf = (app) => read('apps/' + app.id + '/index.html')
const htmlFiles = () =>
  readdirSync('dist', { recursive: true }).filter((name) =>
    name.endsWith('.html'),
  )
const site = siteSettings({})
const metas = (page) =>
  Object.fromEntries(
    [
      ...page.matchAll(/<meta (?:name|property)="([^"]+)" content="([^"]*)"/g),
    ].map(([, name, content]) => [name, content]),
  )

test('no contributor can take the ID or title of a fixture', () => {
  for (const { app } of [one, two])
    assert(!slug.test(app.id) && app.title.length < 4)
})

test('every listed app has a page, a sitemap entry and what social sites need', () => {
  build(all, 'local', site)
  const sitemap = read('sitemap.xml')
  for (const { app } of all) {
    const address = site.address + '/apps/' + app.id + '/'
    const page = pageOf(app)
    const meta = metas(page)
    assert(page.includes(`<link rel="canonical" href="${address}"`))
    assert(page.includes(' · Atlas Marketplace</title>'))
    assert(sitemap.includes(`<loc>${address}</loc>`))
    assert.equal(meta['og:url'], address)
    assert.equal(meta['twitter:card'], 'summary_large_image')
    for (const name of ['description', 'og:description', 'twitter:description'])
      assert(meta[name].length > 20, name)
    assert(meta['og:image'].startsWith(site.address + '/share/'))
    const picture = readFileSync(
      join('dist', meta['og:image'].slice(site.address.length)),
    )
    assert.deepEqual(
      [picture.readUInt32BE(16), picture.readUInt32BE(20)],
      [1200, 630],
    )
  }
  const { app } = one
  assert(pageOf(app).includes(`<title>${app.title} · Atlas Marketplace<`))
  assert.match(metas(pageOf(app))['og:image'], /share\/general\.png$/)
})

test('every link and file a page names exists, at any address', () => {
  build(all, 'local', site)
  const pages = ['index.html']
  for (const { app } of all)
    pages.push(`apps/${app.id}/index.html`, `apps/${app.id}/start/index.html`)
  for (const page of pages) {
    const links = [
      ...read(page).matchAll(/ (?:href|src|srcset)="([^"#]+)[^"]*"/g),
    ]
    for (const [, link] of links) {
      if (link.startsWith(site.address)) continue
      assert(!/^(?:\/|[a-z]+:)/.test(link), page + ' has a fixed link ' + link)
      assert(existsSync(join('dist', dirname(page), link)), page + ' → ' + link)
    }
  }
})

test('manifest and example text cannot become markup', () => {
  const nasty = `"><img src=x onerror=alert(1)>'&`
  const hostile = {
    ...one.app,
    title: nasty,
    summary: nasty,
    maker: nasty,
    file: nasty,
    fields: one.app.fields.map(() => [nasty, nasty, nasty]),
    guidance: { opening: nasty, proof: nasty, check: nasty, challenge: nasty },
  }
  // The drawn results look answers up by label, so these keep their labels.
  const own = listed.map(({ app }) => ({
    ...hostile,
    id: app.id,
    fields: app.fields.map(([label]) => [label, nasty, nasty]),
  }))
  const pictures = { share: 'share/general.png', result: true }
  const others = [one.app, { ...hostile, id: 'other' }]
  for (const each of [hostile, ...own])
    for (const page of [
      appPage(site, each, others, '# ' + nasty, pictures),
      startPage(site, each, pictures.share),
    ]) {
      assert(!page.includes('<img src=x'), each.id)
      assert(!page.includes('""><'), each.id)
      assert(page.includes('&quot;&gt;&lt;img src=x onerror=alert(1)&gt;'))
    }
})

test('a withdrawn app has no page, no sitemap entry and is not suggested', () => {
  build([one, two], 'local', site)
  assert(pageOf(one.app).includes('../fixture--two/'))
  const gone = record('fixture--two', 'Two', { status: 'withdrawn' })
  build([one, gone], 'local', site)
  assert(!existsSync('dist/apps/fixture--two'))
  for (const name of [
    'sitemap.xml',
    'catalog.js',
    'apps/fixture--one/index.html',
  ])
    assert(!read(name).includes('fixture--two'), name)
})

test('any app can be withdrawn or renamed, and a new one can sort anywhere', () => {
  const variants = [
    [...all, record('a--fixture', 'Ay')],
    [...all, record('z--fixture', 'Zed')],
  ]
  for (const old of all) {
    const rest = all.filter((each) => each !== old)
    const changed = (more) => ({ ...old, app: { ...old.app, ...more } })
    variants.push([...rest, changed({ status: 'withdrawn' })])
    variants.push([...rest, changed({ title: 'Now' })])
  }
  for (const catalog of variants) {
    build(catalog, 'local', site)
    const shown = catalog.filter(({ app }) => app.status === 'listed')
    const entries = read('sitemap.xml').match(/<loc>/g)
    assert.equal(entries.length, shown.length + 1)
    for (const { app } of shown) assert(pageOf(app))
  }
})

test('a page does without a picture made from older words', () => {
  const { app } = record('company', 'Before')
  const cards = { company: cardHash(app) }
  const renamed = { ...app, title: 'After' }
  assert.equal(sharePicture(app, cards), 'share/company.png')
  assert.equal(sharePicture(renamed, cards), 'share/general.png')
  assert.equal(sharePicture(one.app, cards), 'share/general.png')

  const [id] = photographed
  const { app: drawn, example } = record(id, 'Drawn')
  const results = { [id]: resultHash(drawn, example) }
  assert(resultIsCurrent(drawn, example, results))
  assert(!resultIsCurrent(drawn, example + 'New', results))
  assert(resultIsCurrent(one.app, one.example, {}))
  const old = { share: 'share/general.png', result: false }
  for (const { app, example } of listed)
    assert(!appPage(site, app, [app], example, old).includes('/results/'))
})

test('the words written for the site avoid the words of its builders', () => {
  const pictures = { share: 'share/general.png', result: true }
  for (const { app } of all) {
    // Neutral contributed text, so that only the site's own words are read.
    const plain = {
      ...one.app,
      id: app.id,
      fields: app.fields.map(([label]) => [label, 'Plain', 'Plain']),
    }
    const words = appPage(site, plain, [one.app], 'Plain', pictures)
      .replace(/<pre[^]*?<\/pre>/g, '')
      .replace(/<[^>]*>/g, ' ')
    assert.doesNotMatch(
      words,
      /\bMCP\b|\bhosts?\b|\beditions?\b|provenance/i,
      app.id,
    )
  }
})

test('the site is private unless the release says public', () => {
  const hidden = (name) => metas(read(name)).robots === 'noindex, nofollow'
  for (const env of [{}, { MARKETPLACE_VISIBILITY: 'yes' }]) {
    build(all, 'local', siteSettings(env))
    for (const name of htmlFiles()) assert(hidden(name), name)
    assert(!read('robots.txt').includes('Sitemap'))
  }
  const address = 'https://market.example'
  const settings = {
    MARKETPLACE_VISIBILITY: 'public',
    MARKETPLACE_ORIGIN: address + '/',
  }
  build(all, 'local', siteSettings(settings))
  // Only the front page and the app pages are listed, never the page an app runs on.
  for (const name of htmlFiles())
    assert.equal(
      hidden(name),
      !/^(?:apps\/[^/]+\/)?index\.html$/.test(name),
      name,
    )
  assert(read('robots.txt').includes(`Sitemap: ${address}/sitemap.xml`))
  assert(
    read('sitemap.xml').includes(`<loc>${address}/apps/fixture--one/</loc>`),
  )
  for (const origin of ['javascript:alert(1)', address + '/shop'])
    assert.throws(() => siteSettings({ MARKETPLACE_ORIGIN: origin }))
})

test('crawlers may open every page, or they would never see its noindex', () => {
  build(all, 'local', site)
  const closed = read('robots.txt').match(/(?<=^Disallow: \/).+$/gm)
  assert(closed.length)
  for (const name of htmlFiles())
    assert(!closed.some((start) => name.startsWith(start)), name)
})
