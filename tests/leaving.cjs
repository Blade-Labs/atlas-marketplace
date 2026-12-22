// Text and answers are not lost by accident: every way out of an open file, and out of a start page.
const assert = require('node:assert/strict')
const [app] = require('../dist/catalog.json')

module.exports = async (page, root) => {
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  const front = root + '/index.html'
  const start = root + '/apps/' + app.id + '/start/index.html'
  const opened = page.locator('.output')
  // Back leads to My files. The other ways close the dialog.
  const closed = async (name) => {
    assert(!(await opened.isVisible()), name)
    if (name === 'the Back button') await page.locator('#modal .close').click()
    await page.locator('#modal').waitFor({ state: 'hidden' })
  }
  const inFrame = async (tab = page) =>
    (await tab.locator('iframe').elementHandle()).contentFrame()
  // My files opens over the page an app runs on.
  const openFile = async () => {
    await page.locator('#folder').click()
    await page.locator('[data-edit]').click()
    await opened.waitFor()
  }

  await page.goto(front)
  await page.evaluate((id) => {
    localStorage.atlasFiles = JSON.stringify({ [id]: 'Finished text' })
  }, app.id)
  await page.goto(start)
  await page.frameLocator('iframe').locator('body').waitFor()
  // Answered in the page: other sessions of a shared browser can close a real dialog first.
  await page.evaluate(() => {
    window.asked = 0
    window.answer = false
    window.confirm = () => {
      window.asked++
      return window.answer
    }
  })
  const exits = {
    'the Back button': () => page.locator('#back').click(),
    'the X button': () => page.locator('#modal .close').click(),
    Escape: () => page.keyboard.press('Escape'),
  }
  for (const [name, leave] of Object.entries(exits)) {
    await page.evaluate(() => {
      window.asked = 0
      window.answer = false
    })
    await openFile()
    await opened.fill('My own change')
    // Twice, because a browser may close a dialog on a second Escape whatever the page says.
    await leave()
    await leave()
    assert.equal(await page.evaluate(() => window.asked), 2, name)
    assert.equal(await opened.inputValue(), 'My own change', name)
    await page.evaluate(() => (window.answer = true))
    await leave()
    await closed(name)
    // Nothing changed, nothing to ask.
    await openFile()
    await leave()
    assert.equal(await page.evaluate(() => window.asked), 3, name)
    await closed(name)
  }

  // The app hands over more than this browser can hold.
  const frame = await inFrame()
  await frame.evaluate((id) => {
    const text = 'x'.repeat(300001)
    parent.postMessage({ kind: 'atlas-review', id, text }, location.origin)
  }, app.id)
  await page
    .getByText('This text is too long for My files. Download it instead.')
    .waitFor()
  await page.keyboard.press('Escape')

  assert.deepEqual(errors, [])
  console.log('leaving an open file passed')
  // Other sessions of a shared browser answer real prompts first, which stops this test.
  if (process.env.CDP_URL)
    return console.log('Prompts on leaving a start page: not checked here')
  await leavingStartPage(page, front, start, inFrame)
}

// A warning raised inside the frame holds back every way of leaving the page around it.
async function leavingStartPage(page, front, start, inFrame) {
  // Each starts a moment later, so that the open prompt does not hold up the test itself.
  const ways = {
    'the link to the app page': () =>
      void setTimeout(() => document.querySelector('.working-bar a').click()),
    reload: () => void setTimeout(() => location.reload()),
    'browser Back': () => void setTimeout(() => history.back()),
  }
  for (const [name, leave] of Object.entries(ways)) {
    const tab = await page.context().newPage()
    await tab.goto(front)
    await tab.goto(start)
    const frame = await inFrame(tab)
    await frame.locator('h1').first().click()
    await frame.evaluate('atlasUnsaved.warnWhile(() => true)')
    const asked = tab.waitForEvent('dialog')
    await tab.evaluate(leave)
    const dialog = await asked
    assert.equal(dialog.type(), 'beforeunload', name)
    await dialog.dismiss()
    assert.equal(tab.url(), start, name)
    await tab.close()
    console.log(name, 'asks first')
  }
}
