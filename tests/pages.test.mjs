import assert from 'node:assert/strict'
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { after, test } from 'node:test'
import { build } from '../publisher/build.mjs'
import { loadDirectory } from '../publisher/manifest.mjs'
import { appPage, startPage } from '../publisher/pages.mjs'
import { siteSettings } from '../publisher/site.mjs'
import { expected, sample } from '../scripts/new.mjs'
import { sources } from '../scripts/share-pictures.mjs'

// The build writes dist/ where it runs, so it runs in a folder of its own.
const root = resolve('.')
const records = loadDirectory(root)
const folder = mkdtempSync(join(tmpdir(), 'market-pages-'))
for (const name of ['web', 'publisher'])
  symlinkSync(join(root, name), join(folder, name), 'dir')
process.chdir(folder)
after(() => {
  process.chdir(root)
  rmSync(folder, { recursive: true, force: true })
})
const contributed = (status = 'listed') => {
  const app = { ...sample('project-handoff', 'maker-one', 91), status }
  return {
    app: { ...app, path: 'sources/canon/' + app.file },
    example: expected(app),
    hash: '',
  }
}
const read = (name) => readFileSync(join('dist', name), 'utf8')
const pageOf = (app) => read('apps/' + app.id + '/index.html')
const site = siteSettings({})
const metas = (page) =>
  Object.fromEntries(
    [
      ...page.matchAll(/<meta (?:name|property)="([^"]+)" content="([^"]*)"/g),
    ].map(([, name, content]) => [name, content]),
  )

test('every listed app has a page, a sitemap entry and what social sites need', () => {
  build([...records, contributed()], 'local', site)
  const sitemap = read('sitemap.xml')
  for (const { app } of [...records, contributed()]) {
    const address = site.address + '/apps/' + app.id + '/'
    const page = pageOf(app)
    const meta = metas(page)
    assert(page.includes(`<link rel="canonical" href="${address}"`))
    assert(page.includes(`<title>${app.title} · Atlas Marketplace</title>`))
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
  assert.match(
    metas(pageOf(records[0].app))['og:image'],
    /share\/company\.png$/,
  )
  assert.match(
    metas(pageOf(contributed().app))['og:image'],
    /share\/general\.png$/,
  )
})

test('every link and file a page names exists, at any address', () => {
  const pages = ['index.html']
  for (const { app } of [...records, contributed()])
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
  const { app } = contributed()
  const nasty = `"><img src=x onerror=alert(1)>'&`
  const hostile = {
    ...app,
    title: nasty,
    summary: nasty,
    maker: nasty,
    file: nasty,
    fields: app.fields.map(() => [nasty, nasty, nasty]),
    guidance: { opening: nasty, proof: nasty, check: nasty, challenge: nasty },
  }
  const own = records.map((record) => ({
    ...hostile,
    id: record.app.id,
    fields: Array(12).fill([nasty, nasty, nasty]),
  }))
  for (const each of [hostile, ...own])
    for (const page of [
      appPage(
        site,
        each,
        [each, { ...hostile, id: 'other' }],
        '# ' + nasty,
        'share/general.png',
      ),
      startPage(site, each, 'share/general.png'),
    ]) {
      assert(!page.includes('<img src=x'), each.id)
      assert(!page.includes('""><'), each.id)
      assert(page.includes('&quot;&gt;&lt;img src=x onerror=alert(1)&gt;'))
    }
})

test('a withdrawn app has no page, no sitemap entry and is not suggested', () => {
  build([...records, contributed('withdrawn')], 'local', site)
  assert(!existsSync('dist/apps/project-handoff'))
  for (const name of ['sitemap.xml', 'index.html', 'catalog.js'])
    assert(!read(name).includes('project-handoff'))
  const rest = records.filter(({ app }) => app.id !== 'offer')
  build(rest, 'local', site)
  for (const { app } of rest) assert(!pageOf(app).includes('../offer/'))
})

test('the site is private unless the release says public', () => {
  const pages = [
    'index.html',
    'apps/offer/index.html',
    'apps/offer/start/index.html',
  ]
  const hidden = (page) => metas(read(page)).robots === 'noindex, nofollow'
  for (const env of [{}, { MARKETPLACE_VISIBILITY: 'yes' }]) {
    build(records, 'local', siteSettings(env))
    assert.deepEqual(pages.map(hidden), [true, true, true])
    assert.equal(read('robots.txt'), 'User-agent: *\nDisallow: /\n')
  }
  const address = 'https://example.test/shop'
  build(
    records,
    'local',
    siteSettings({
      MARKETPLACE_VISIBILITY: 'public',
      MARKETPLACE_URL: address + '/',
    }),
  )
  // The page an app runs on is never listed.
  assert.deepEqual(pages.map(hidden), [false, false, true])
  assert.match(read('robots.txt'), /Disallow: \/shop\/artifacts\/\n/)
  assert(read('robots.txt').includes(`Sitemap: ${address}/sitemap.xml`))
  assert(read('sitemap.xml').includes(`<loc>${address}/apps/offer/</loc>`))
  assert.throws(() => siteSettings({ MARKETPLACE_URL: 'javascript:alert(1)' }))
})

test('share pictures match the headlines and drawings of today', () => {
  assert.deepEqual(
    JSON.parse(readFileSync('web/share/sources.json', 'utf8')),
    sources(records.map(({ app }) => app)),
    'Run node scripts/share-pictures.mjs, look at the pictures and commit them',
  )
})
