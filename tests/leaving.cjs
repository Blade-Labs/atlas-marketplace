// Text and answers are not lost by accident: every way out of a review, and out of a start page.
const assert = require('node:assert/strict')
const [app] = require('../dist/catalog.json')

module.exports = async (page, root) => {
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  const front = root + '/index.html'
  const start = root + '/apps/' + app.id + '/start/index.html'
  const review = page.locator('.output')
  const isOpen = () => page.locator('#modal').evaluate((modal) => modal.open)
  const inFrame = async (tab = page) =>
    (await tab.locator('iframe').elementHandle()).contentFrame()
  // What the app does when the user hands over a finished text.
  const handOver = async (text) => {
    const frame = await inFrame()
    await frame.evaluate(
      ([id, text]) =>
        parent.postMessage({ kind: 'atlas-review', id, text }, location.origin),
      [app.id, text],
    )
  }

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
    'the X button': () => page.locator('.close').click(),
    Escape: () => page.keyboard.press('Escape'),
  }
  for (const [name, leave] of Object.entries(exits)) {
    await page.evaluate(() => {
      window.asked = 0
      window.answer = false
    })
    await handOver('Finished text')
    await review.waitFor()
    await review.fill('My own change')
    // Twice, because a browser may close a dialog on a second Escape whatever the page says.
    await leave()
    await leave()
    assert.equal(await page.evaluate(() => window.asked), 2, name)
    assert.equal(await review.inputValue(), 'My own change', name)
    await page.evaluate(() => (window.answer = true))
    await leave()
    assert(!(await isOpen()), name)
    // Nothing changed, nothing to ask.
    await handOver('Finished text')
    await review.waitFor()
    await leave()
    assert.equal(await page.evaluate(() => window.asked), 3, name)
    assert(!(await isOpen()), name)
  }

  await handOver('x'.repeat(300001))
  await page
    .getByText('This text is too long for My Atlas. Download it instead.')
    .waitFor()
  assert.equal(await review.count(), 0)
  await page.keyboard.press('Escape')

  assert.deepEqual(errors, [])
  console.log('leaving a review passed')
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
