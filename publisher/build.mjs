import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  rmSync,
  mkdtempSync,
  renameSync,
  existsSync,
} from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { zipSync } from 'fflate'
import { loadDirectory, sha, requireThat } from './manifest.mjs'
import {
  appPage,
  frontPage,
  generalPicture,
  robots,
  sitemap,
  startPage,
} from './pages.mjs'
import { pointers } from './pitches.mjs'
import { resultIsCurrent, sharePicture } from './pictures.mjs'
import { siteSettings } from './site.mjs'

// A reviewed set of static files. Directory contents never determine what gets published.
const assets = [
  'theme.js',
  'files.js',
  'shelf.js',
  'home.js',
  'page.js',
  'start.js',
  'style.css',
  'page.css',
  'assets/atlas.css',
  'assets/lockup.svg',
  'assets/lockup-dark.svg',
  'assets/seal.svg',
  'assets/seal-dark.svg',
  'assets/jost-latin-wght-normal.woff2',
  'assets/crimson-pro-latin-wght-normal.woff2',
  'assets/Crimson-Pro-OFL.txt',
  'assets/Jost-OFL.txt',
  'fonts/inter-OFL.txt',
  'fonts/inter-normal.woff2',
  'fonts/quicksand-normal.woff2',
  'fonts/quicksand-LICENSE.txt',
  'results/company-narrow.png',
  'results/company-wide.png',
  'results/decision-narrow.png',
  'results/decision-wide.png',
  'results/design-wide.png',
  'results/interview-narrow.png',
  'results/interview-wide.png',
  'results/jobs-narrow.png',
  'results/jobs-wide.png',
  'results/offer-narrow.png',
  'results/offer-wide.png',
  'results/problem-narrow.png',
  'results/problem-wide.png',
  'results/product-narrow.png',
  'results/product-wide.png',
  'results/voice-narrow.png',
  'results/voice-wide.png',
  generalPicture,
  'share/company.png',
  'share/customer.png',
  'share/decision.png',
  'share/design.png',
  'share/interview.png',
  'share/jobs.png',
  'share/offer.png',
  'share/problem.png',
  'share/product.png',
  'share/voice.png',
]
// The publisher imports these files. Browsers get them as ordinary scripts, so that the
// front page also opens straight from a folder.
const sharedScripts = ['markup.js', 'art.js', 'prompts.js', 'names.js']
const asScript = (path) =>
  Buffer.from(readFileSync('web/' + path, 'utf8').replace(/^export /gm, ''))
const scriptData = (obj) =>
  JSON.stringify(obj).replaceAll('<', '\\u003c').replaceAll('>', '\\u003e')
// The plain app files are copies of what an app's page offers, so search engines never list them.
function unlisted(template) {
  const charset = '<meta charset="utf-8">'
  requireThat(template.includes(charset), 'A template needs ' + charset)
  return template.replace(
    charset,
    charset + '<meta name="robots" content="noindex, nofollow">',
  )
}
function standalone(app, files, edition = 'browser') {
  const template = readFileSync(
    'publisher/templates/' +
      (app.entry === 'brief' ? 'studio' : app.entry) +
      '.html',
    'utf8',
  )
  const replacements = {
    '/*SHARED*/': readFileSync('publisher/templates/shared.js', 'utf8').replace(
      'HOST_EDITION',
      edition,
    ),
    '/*APP*/': scriptData(app),
    APP_MINUTES: String(app.minutes),
    APP_MAKER: app.maker.replaceAll('&', '&amp;'),
    APP_VERSION: app.version,
    APP_TITLE: app.title.replaceAll('&', '&amp;'),
    '<!--LOGO-->': files['assets/lockup.svg'].toString(),
    '/*OFL*/':
      '/*' +
      files['assets/Crimson-Pro-OFL.txt'] +
      '\n' +
      files['assets/Jost-OFL.txt'] +
      '*/',
    FONT1:
      files['assets/crimson-pro-latin-wght-normal.woff2'].toString('base64'),
    FONT2: files['assets/jost-latin-wght-normal.woff2'].toString('base64'),
  }
  return unlisted(template).replace(
    /\/\*SHARED\*\/|\/\*APP\*\/|APP_MAKER|APP_VERSION|APP_MINUTES|APP_TITLE|<!--LOGO-->|\/\*OFL\*\/|FONT[12]/g,
    (key) => replacements[key],
  )
}

export function build(records, revision = 'local', site = siteSettings()) {
  requireThat(
    revision === 'local' || /^[a-f0-9]{40}$/.test(revision),
    'Bad release revision',
  )
  const files = Object.fromEntries(
    assets.map((path) => [path, readFileSync('web/' + path)]),
  )
  for (const path of sharedScripts) files[path] = asScript(path)
  const apps = [],
    examples = Object.create(null),
    bundles = {},
    listings = []
  const sorted = [...records].sort((a, b) => (a.app.id < b.app.id ? -1 : 1))
  for (const { app, example, hash } of sorted) {
    if (app.status === 'withdrawn') continue
    requireThat(
      !apps.some(
        (x) =>
          x.id === app.id ||
          x.file.toLowerCase() === app.file.toLowerCase() ||
          x.title.toLowerCase() === app.title.toLowerCase(),
      ),
      'Duplicate listing, title or filename',
    )
    const body = Buffer.from(standalone(app, files))
    apps.push(app)
    examples[app.id] = example
    bundles[app.id + '.html'] = body
    files['artifacts/' + app.id + '.html'] = body
    files['examples/' + app.id + '.md'] = Buffer.from(example)
    const claude = existsSync('publisher/templates/' + app.entry + '.html')
      ? Buffer.from(standalone(app, files, 'claude'))
      : null
    if (claude) files['claude/' + app.id + '.html'] = claude
    listings.push({
      id: app.id,
      version: app.version,
      input: hash,
      html: sha(body),
      example: sha(example),
    })
  }
  for (const app of apps) {
    const picture = sharePicture(app)
    const folder = 'apps/' + app.id + '/'
    files[folder + 'index.html'] = Buffer.from(
      appPage(site, app, apps, examples[app.id], {
        share: picture,
        result: resultIsCurrent(app, examples[app.id]),
      }),
    )
    files[folder + 'start/index.html'] = Buffer.from(
      startPage(site, app, picture),
    )
  }
  files['index.html'] = Buffer.from(frontPage(site))
  files['sitemap.xml'] = Buffer.from(sitemap(site, apps))
  files['robots.txt'] = Buffer.from(robots(site))
  files['catalog.json'] = Buffer.from(JSON.stringify(apps, null, 2) + '\n')
  files['catalog.js'] = Buffer.from(
    'const apps=' +
      scriptData(apps) +
      ';\nconst examples=' +
      scriptData(examples) +
      ';\nconst pointers=' +
      scriptData(pointers(apps)) +
      ';\n',
  )
  if (apps.length)
    files['artifacts/Atlas-artifacts.zip'] = zipSync(bundles, {
      level: 6,
      mtime: new Date(2000, 0, 1),
    })
  const hashes = Object.fromEntries(
    Object.keys(files)
      .sort()
      .map((k) => [k, sha(files[k])]),
  )
  const receipt = {
    revision,
    digest: sha(JSON.stringify(hashes)),
    listings,
    files: hashes,
  }
  files['release.json'] = Buffer.from(JSON.stringify(receipt, null, 2) + '\n')
  const tmp = mkdtempSync('.market-build-')
  try {
    for (const [key, data] of Object.entries(files)) {
      const path = join(tmp, key)
      mkdirSync(join(path, '..'), { recursive: true })
      writeFileSync(path, data)
    }
    if (existsSync('dist')) rmSync('dist', { recursive: true })
    renameSync(tmp, 'dist')
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
  console.log('Built', apps.length, 'listings at', revision, receipt.digest)
  return receipt
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  build(loadDirectory('.'))
