import flows from './flows.cjs'
import design from './design.cjs'
import artifacts from './artifacts.cjs'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { chromium } from 'playwright-core'
import axe from 'axe-core'
import { unzipSync } from 'fflate'

const origin = 'http://127.0.0.1:48884'
const dist = new URL('../dist/', import.meta.url)
const files = new Set(readdirSync(dist, { recursive: true }))
const read = (path) => readFileSync(new URL(path, dist))
const catalog = JSON.parse(read('catalog.json'))
const shared = process.env.CDP_URL
const browser = shared
  ? await chromium.connectOverCDP(shared)
  : await chromium.launch({
      executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
    })
const failures = new Set()
async function audit(page, label) {
  await page.addScriptTag({ content: axe.source })
  const issues = await page.evaluate(async () => {
    const results = await window.axe.run(
      { exclude: [['svg[aria-hidden="true"]']] },
      {
        runOnly: {
          type: 'tag',
          values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
        },
        resultTypes: ['violations'],
      },
    )
    return results.violations.map(
      (v) =>
        v.id +
        ' ' +
        v.nodes
          .slice(0, 3)
          .map((n) => n.target + ' ' + n.failureSummary)
          .join(', '),
    )
  })
  for (const issue of issues) failures.add(label + ' ' + issue)
}
async function size(view, label) {
  const overflow = await view.locator('html').evaluate(async (el) => {
    await document.fonts.ready
    const modal = document.querySelector('dialog[open]')
    return Math.max(
      el.scrollWidth - innerWidth,
      modal ? modal.scrollWidth - modal.clientWidth : 0,
    )
  })
  assert.ok(overflow <= 1, label + ' horizontal overflow ' + overflow + 'px')
}
async function download(page, button, name) {
  const [result] = await Promise.all([
    page.waitForEvent('download'),
    button.click(),
  ])
  assert.equal(result.suggestedFilename(), name)
  const chunks = []
  for await (const chunk of await result.createReadStream()) chunks.push(chunk)
  return Buffer.concat(chunks)
}
async function example(view) {
  await view.locator('#example').press('Enter')
  await view.locator('#finish').press('Enter')
  const output = view.locator('#output')
  await output.waitFor()
  assert(await view.locator('#save').isDisabled())
  await view.locator('#approve').press('Space')
  assert(await view.locator('#save').isEnabled())
  return output
}
async function artifact(page, app, expected) {
  await page.goto(origin + '/artifacts/' + app.id + '.html')
  assert.equal(
    await page.textContent('header small'),
    'By ' + app.maker + ' · v' + app.version + ' · Local edition',
  )
  await size(page, 'artifact')
  await audit(page, app.id + ' input')
  const output = await example(page)
  await size(page, 'review')
  await audit(page, app.id + ' review')
  const original = await output.inputValue()
  await output.fill('Changed')
  assert(!(await page.locator('#approve').isChecked()))
  const save = page.locator('#save')
  assert(await save.isDisabled())
  await output.fill(original)
  await page.locator('#approve').check()
  const bytes = await download(page, save, app.file)
  assert.ok(
    bytes.equals(expected),
    'Downloaded Markdown differs from examples/' + app.id + '.md',
  )
}
async function marketplace(page, app, expected, first) {
  await page.goto(origin + '/#app/' + app.id)
  await page.waitForSelector('#start')
  assert.equal(await page.textContent('#modalTitle'), app.title)
  await size(page, 'listing')
  const prompt = page.locator('dialog #prompt').locator('..').locator('pre')
  const research = await prompt.textContent()
  for (const tool of ['atlas_index', 'atlas_search', 'atlas_fetch'])
    assert(research.includes(tool))
  assert(!research.includes('atlas_write'))
  if (first) await audit(page, 'listing')
  await page.locator('#simple summary').click()
  await page.locator('#sample').click()
  await page.locator('#simple form button').click()
  const quick = await page.locator('.output').inputValue()
  for (const [, , answer] of app.fields)
    assert(quick.includes(answer), 'Missing quick form answer')
  await page.locator('#back').click()
  await page.locator('#start').press('Enter')
  const frame = page.frameLocator('dialog iframe')
  await example(frame)
  await size(frame, 'embedded review')
  await frame.locator(app.entry === 'design' ? '#atlas' : '#transfer').click()
  const output = page.locator('.output')
  await output.waitFor()
  assert.equal(await output.inputValue(), expected.toString())
  await size(page, 'transfer')
  const write = await prompt.textContent()
  assert(
    write.includes(
      app.entry === 'design' ? 'atlas_write_instructions' : 'atlas_write ',
    ),
  )
  assert.equal(
    write.includes('atlas_write_instructions'),
    app.entry === 'design',
  )
  assert.match(write, /approval/i)
  assert.match(write, /read back/i)
  assert.equal(await page.evaluate(() => localStorage.atlasFiles), undefined)
  if (first) await audit(page, 'transfer')
  await page.locator('#keep').click()
  async function checkZip(path) {
    const zip = unzipSync(
      await download(page, page.locator('#zip'), 'My-Atlas.zip'),
    )
    assert.deepEqual(Object.keys(zip).sort(), [path, 'README.md'].sort())
    assert(expected.equals(zip[path]))
    assert(
      Buffer.from(zip['README.md'])
        .toString()
        .includes('- ' + path + '\n'),
    )
  }
  const includeSkill = page.locator('#includeSkill')
  if (app.entry === 'design') {
    assert(!(await includeSkill.isChecked()))
    await checkZip('skill-drafts/brand-design/SKILL.md')
    await includeSkill.check()
    await checkZip('.agents/skills/brand-design/SKILL.md')
  } else {
    assert.equal(await includeSkill.count(), 0)
    await checkZip(app.path)
  }
  await page.keyboard.press('Escape')
  await page.waitForURL(origin + '/#explore')
  if (first) {
    await size(page, 'market')
    await audit(page, 'market')
    await page.keyboard.press('/')
    assert(
      await page
        .locator('input[type=search]')
        .evaluate((el) => el === document.activeElement),
    )
  }
}

async function test(app, viewport, colorScheme, regression) {
  const mobile = viewport.width < 500
  const context = await browser.newContext({
    viewport,
    colorScheme,
    isMobile: mobile,
    hasTouch: mobile,
    serviceWorkers: 'block',
    acceptDownloads: true,
  })
  try {
    context.setDefaultTimeout(8000)
    await context.route('**/*', (route) => {
      const request = route.request()
      const url = new URL(request.url())
      const path = url.pathname.slice(1) || 'index.html'
      if (
        url.origin === origin &&
        request.method() === 'GET' &&
        !url.search &&
        files.has(path)
      ) {
        return route.fulfill({ path: new URL(path, dist).pathname })
      }
      failures.add('Unexpected request ' + url.origin + url.pathname)
      return route.abort()
    })
    await context.routeWebSocket('**/*', (socket) => {
      failures.add('Unexpected socket')
      return socket.close()
    })
    context.on('page', (page) =>
      page.on('pageerror', (error) => failures.add(error.message)),
    )
    const page = await context.newPage()
    if (regression) {
      const temp = mkdtempSync(join(tmpdir(), 'atlas-browser-'))
      try {
        await regression(page, origin, temp)
      } finally {
        rmSync(temp, { recursive: true, force: true })
      }
      return
    }
    if (!app) {
      await page.goto(origin)
      await page.waitForSelector('.empty')
      await audit(page, 'empty')
      return
    }
    const expected = read('examples/' + app.id + '.md')
    await artifact(page, app, expected)
    await marketplace(page, app, expected, app === catalog[0])
  } finally {
    await context.close()
  }
}

const mode = process.argv[2]
const subset =
  mode && mode !== '--regressions'
    ? catalog.filter((a) => a.id === mode)
    : catalog
try {
  if (mode === '--regressions' || !mode) {
    const has = (id) => catalog.some((a) => a.id === id)
    for (const fn of [
      has('design') && design,
      [
        'customer',
        'offer',
        'design',
        'jobs',
        'product',
        'problem',
        'voice',
        'company',
        'decision',
        'interview',
      ].every(has) && flows,
      artifacts,
    ]) {
      if (fn) await test(null, { width: 1440, height: 900 }, 'light', fn)
    }
    assert.deepEqual([...failures], [])
    console.log('Additional guided workflow regressions passed')
  }
  if (mode !== '--regressions') {
    assert(!mode || subset.length, 'Unknown listing')
    for (const viewport of [
      { width: 1440, height: 900 },
      { width: 390, height: 844 },
    ]) {
      for (const colorScheme of ['light', 'dark']) {
        for (const app of subset.length ? subset : [null]) {
          const label = [app?.id ?? 'empty', viewport.width, colorScheme].join(
            ' ',
          )
          try {
            await test(app, viewport, colorScheme)
          } catch (error) {
            console.error(label)
            throw error
          }
          console.log(label, 'checked')
        }
        assert.deepEqual([...failures], [])
      }
    }
    console.log(
      'Browser checks passed for',
      subset.length,
      'listings at two sizes and both themes.',
    )
  }
} finally {
  // Only Chromium launched by this process belongs to the test.
  if (!shared) await browser.close()
}

// Playwright holds the shared CDP transport open after the last context closes.
if (shared) process.exit(0)
