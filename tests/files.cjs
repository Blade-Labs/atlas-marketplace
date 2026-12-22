// My files holds several files of one app: two decisions, two skills, and files from before.
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { unzipSync } = require('fflate')

const payments = `Ben: Stripe or Adyen for card payments?
Zoe: Adyen wants a minimum volume we do not have
Ben: ok let's go with Stripe`
const hiring = `Zoe: do we hire Anna full time?
Ben: finance has no budget for a full salary
Zoe: ok let's go with Marco, two days a week`

module.exports = async (page, root, out) => {
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  const frame = page.frameLocator('iframe')
  const modal = page.locator('#modal')
  const stored = () =>
    page.evaluate(() => JSON.parse(localStorage.atlasFiles || '{}'))
  const today = await page.evaluate(() =>
    new Date().toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }),
  )
  // Real key presses, because a field can take a filled value and still refuse a keyboard.
  const type = async (field, text) => {
    await field.click()
    await page.keyboard.press('ControlOrMeta+a')
    await page.keyboard.type(text)
  }
  const says = (words) => page.locator('#said').getByText(words).waitFor()
  const said = (file) => says(file + ' is in My files')
  const updated = (file) => says(file + ' is updated in My files.')
  // The message of the save before goes away first, so that it cannot pass for the new one.
  const save = async () => {
    if (await page.locator('#said .close').count())
      await page.locator('#said .close').click()
    await frame.locator('#transfer').click()
  }
  const decide = async (thread) => {
    await type(frame.locator('#source'), thread)
    await frame.locator('#cite').click()
    await frame.locator('#finish').click()
  }
  const startOver = async () => {
    await frame.locator('#revise').click()
    await frame.locator('#reset').click()
  }
  const addToEnd = async (field, text) => {
    await field.click()
    await page.keyboard.press('ControlOrMeta+End')
    await page.keyboard.type(text)
  }
  const downloaded = async (selector) => {
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.locator(selector).click(),
    ])
    const target = out + '/' + download.suggestedFilename()
    await download.saveAs(target)
    return target
  }
  const unzipped = async () => unzipSync(readFileSync(await downloaded('#zip')))

  // Two unrelated decisions, one after the other in the same tab.
  await page.goto(root + '/apps/decision/start/index.html')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await decide(payments)
  await save()
  await said('decision.md')
  const first = (await stored()).decision
  assert.match(first, /Stripe/)
  await startOver()
  await decide(hiring)
  await save()
  await page.getByText('You already have decision.md').waitFor()
  assert.deepEqual(await stored(), { decision: first })
  assert.deepEqual(await modal.locator('.content button').allInnerTexts(), [
    'Keep both',
    'Replace the saved one',
    'Do not save the new one',
  ])

  // Not saving leaves the saved file and the text in the app as they are.
  await page.locator('#keepStored').click()
  await modal.waitFor({ state: 'hidden' })
  assert.deepEqual(await stored(), { decision: first })
  assert.match(await frame.locator('#output').inputValue(), /Marco/)

  // The suggested name comes from the new file. It can be changed, but not to nothing.
  await save()
  const name = page.getByLabel('Name of the new file')
  assert.match(await name.inputValue(), /^[a-z0-9]+(-[a-z0-9]+)*$/)
  assert.doesNotMatch(await name.inputValue(), /stripe/)
  await type(name, '!!')
  await page.keyboard.press('Enter')
  await page.getByText('Give it a name with letters or numbers.').waitFor()
  await type(name, 'Hiring Marco')
  await page.keyboard.press('Enter')
  await said('decision-hiring-marco.md')
  assert.equal((await stored()).decision, first)
  assert.match((await stored())['decision-hiring-marco'], /Marco/)

  // An edit of the second one goes to the second one, without a question.
  await frame.locator('#editText').click()
  await addToEnd(frame.locator('#output'), 'He starts in May')
  await save()
  await updated('decision-hiring-marco.md')
  assert(!(await modal.isVisible()))
  const two = await stored()
  assert.deepEqual(Object.keys(two), ['decision', 'decision-hiring-marco'])
  assert.equal(two.decision, first)
  const second = two['decision-hiring-marco']
  assert.match(second, /He starts in May/)

  // The drawer tells them apart, counts both, and gives each its own download.
  assert.equal(await page.innerText('#folder'), 'My files (2)')
  await page.locator('#openFolder').click()
  const titles = await page.locator('.paper h3').allInnerTexts()
  assert.equal(titles.length, 2)
  assert.match(titles[0], /Stripe/)
  assert.match(titles[1], /Anna|Marco/)
  assert.equal(await page.getByText('Saved ' + today).count(), 2)
  const copy = await downloaded('[data-download=decision-hiring-marco]')
  assert(copy.endsWith('/decision-hiring-marco.md'))
  assert.equal(readFileSync(copy, 'utf8'), second)
  const zip = await unzipped()
  const folder = 'sources/canon/'
  assert.deepEqual(Object.keys(zip).sort(), [
    'README.md',
    folder + 'decision-hiring-marco.md',
    folder + 'decision.md',
  ])
  const zipped = (file) => Buffer.from(zip[folder + file]).toString()
  assert.equal(zipped('decision.md'), first)
  assert.equal(zipped('decision-hiring-marco.md'), second)

  // Removing one leaves the other. The download brings it back under its own name.
  await page.locator('[data-remove=decision-hiring-marco]').click()
  await page.waitForFunction(() => !localStorage.atlasFiles.includes('Marco'))
  assert.deepEqual(await stored(), { decision: first })
  assert.equal(await page.innerText('#folder'), 'My files (1)')
  await page.locator('#import').setInputFiles(copy)
  await page.getByText('Your decision-hiring-marco.md').waitFor()
  await page.locator('#keep').click()
  await page.locator('.papers').waitFor()
  assert.deepEqual(await stored(), two)
  await modal.locator('.close').click()

  // Replacing changes the file that is named, and no other.
  await startOver()
  await decide(payments.replaceAll('Stripe', 'Mollie'))
  await save()
  await page.getByText('You already have decision.md').waitFor()
  await page.locator('#replace').click()
  await updated('decision.md')
  const replaced = await stored()
  assert.match(replaced.decision, /Mollie/)
  assert.equal(replaced['decision-hiring-marco'], second)
  assert.equal(Object.keys(replaced).length, 2)

  // A second decision in nearly the same words is still another decision.
  await startOver()
  await decide(payments.replaceAll('Stripe', 'Mollie').replace('card', 'shop'))
  await save()
  await page.getByText('You already have decision.md').waitFor()
  await page.locator('#keepStored').click()
  assert.deepEqual(await stored(), replaced)

  // Put over the finished text without starting over, it passes for an edit and replaces the file.
  // The replaced texts can be brought back, the newest first, also after a second save.
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  const keepEarlier = page.locator('#keepEarlier')
  await decide(payments)
  await save()
  await said('decision.md')
  assert.equal(await keepEarlier.count(), 0)
  await frame.locator('#editText').click()
  await type(frame.locator('#output'), first.replace('card', 'shop'))
  await frame.locator('#transfer').click()
  await updated('decision.md')
  const shop = (await stored()).decision
  assert.match(shop, /shop payments/)
  assert.deepEqual(Object.keys(await stored()), ['decision'])
  await addToEnd(frame.locator('#output'), 'Asked twice')
  await frame.locator('#transfer').click()
  await page.waitForFunction(() =>
    localStorage.atlasFiles.includes('Asked twice'),
  )
  const latest = (await stored()).decision
  assert.equal(
    await keepEarlier.innerText(),
    'Keep the earlier decision.md too',
  )
  await keepEarlier.click()
  await says('The earlier one is in My files too, as decision-')
  assert.deepEqual(Object.values(await stored()), [latest, shop])
  await keepEarlier.click()
  await page.waitForFunction(() => !document.querySelector('#keepEarlier'))
  assert.deepEqual(Object.values(await stored()), [latest, shop, first])
  assert.equal(await page.innerText('#folder'), 'My files (3)')
  // The app still updates the file it was working on, and closing the message ends the offer.
  await addToEnd(frame.locator('#output'), ' and again')
  await frame.locator('#transfer').click()
  await updated('decision.md')
  await page.locator('#said .close').click()
  await frame.locator('#transfer').click()
  await said('decision.md')
  assert.equal(await keepEarlier.count(), 0)
  assert.equal(Object.keys(await stored()).length, 3)

  // Two skills need two folders, and each is switched on by itself.
  await page.goto(root + '/apps/design/start/index.html')
  await frame.locator('#example').click()
  await frame.locator('#finish').click()
  await save()
  await said('SKILL.md')
  const brand = (await stored()).design
  const other = brand.replaceAll('Fjord Kayak', 'Oxbow Bakery')
  await frame.locator('#output').fill(other)
  await save()
  assert.equal(await page.locator('#newName').inputValue(), 'oxbow-bakery')
  await page.locator('#keepBoth').click()
  await said('SKILL.md')
  const skills = await stored()
  assert.equal(skills.design, brand)
  assert.match(
    skills['design-oxbow-bakery'],
    /^name: brand-design-oxbow-bakery$/m,
  )
  // Saving the second one again asks nothing, although the name inside it was changed.
  await save()
  await said('SKILL.md')
  assert(!(await modal.isVisible()))
  assert.deepEqual(await stored(), skills)
  await page.locator('#openFolder').click()
  await page.locator('[data-switch=design-oxbow-bakery]').check()
  const packed = await unzipped()
  assert(packed['skill-drafts/brand-design/SKILL.md'])
  assert(packed['.agents/skills/brand-design-oxbow-bakery/SKILL.md'])
  await modal.locator('.close').click()

  // Files from before a file could have a copy, one of them from an app that is gone.
  await page.evaluate((decision) => {
    localStorage.clear()
    localStorage.atlasFiles = JSON.stringify({ decision, gone: 'Old words' })
  }, first)
  await page.goto(root + '/index.html#folder')
  await page.locator('.papers').waitFor()
  assert.match(await page.locator('.paper h3').first().innerText(), /Stripe/)
  await page.getByText('gone (no longer listed)').waitFor()
  assert.equal(await page.getByText(/ · Saved /).count(), 0)
  assert.equal(await page.locator('[data-download]').count(), 2)
  await page.locator('[data-edit=decision]').click()
  const editor = page.locator('.output')
  assert.equal(await editor.inputValue(), first)
  await addToEnd(editor, 'Checked again')
  await page.locator('#keep').click()
  await page.getByText('Saved ' + today).waitFor()
  assert.deepEqual(await stored(), {
    decision: first + 'Checked again',
    gone: 'Old words',
  })

  assert.deepEqual(errors, [])
  console.log('several files of one app passed')
}
