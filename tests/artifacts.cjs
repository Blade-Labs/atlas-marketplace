const assert = require('node:assert/strict')
const ids = require('../dist/catalog.json')
  .filter((a) => a.entry !== 'design' && a.entry !== 'brief')
  .map((a) => a.id)
const shared = require('../dist/catalog.json')
  .filter((a) => a.entry === 'studio')
  .map((a) => a.id)

// What every app on the shared form promises about the user's own words.
async function testShared(p, id) {
  const click = async (s) => {
    // Quiet actions sit behind More.
    const more = p.locator('#more:not([open]):has(' + s + ') > summary')
    if (await more.count()) await more.click()
    await p.locator(s).click()
  }
  const file = () => p.inputValue('#output')
  const finish = async () =>
    click((await p.isVisible('#finish')) ? '#finish' : '#next')
  const { fields } = await p.evaluate(() => app)
  const order = await p.evaluate(() => order)

  // A pasted heading cannot forge a section, and markup stays text.
  await p.fill('#answer', 'mine\n## Forged\n---\n<img src=x onerror=alert(1)>')
  assert(!(await p.locator('#canvas img').count()))
  await finish()
  const text = await file()
  assert(!/^(?:## Forged|---)/m.test(text), text)
  assert(text.includes('Written by the owner'))
  assert(!text.includes('Fictional example'))
  assert(text.includes('## Not known yet'))
  assert(!text.includes(fields[order[1]][2]), 'example text leaked')

  // An edited file survives a changed answer until the user takes the new one.
  await click('#editText')
  await p.fill('#output', text + 'my own line\n')
  await click('#revise')
  await p.fill('#answer', 'a new answer')
  await finish()
  assert((await file()).includes('my own line'))
  await click('#refresh')
  assert((await file()).includes('a new answer'))
  assert(!(await file()).includes('my own line'))

  // A draft comes back as it was, and leaving warns until something is saved.
  await click('#revise')
  const warns = () =>
    p.evaluate(
      () => !dispatchEvent(new Event('beforeunload', { cancelable: true })),
    )
  assert(await warns())
  const saved = p.waitForEvent('download')
  await click('#suspend')
  const draft = require('node:fs').readFileSync(await (await saved).path())
  await p.waitForFunction(() => document.querySelector('#restored').textContent)
  assert(!(await warns()))
  await click('#reset')
  await click('.paste summary')
  await p.setInputFiles('#resume', {
    name: 'draft.json',
    mimeType: 'application/json',
    buffer: draft,
  })
  await p.waitForFunction(
    () => document.querySelector('#answer').value === 'a new answer',
  )

  // Pasted lines go to the question they name. The rest waits for the user.
  await click('#reset')
  await click('.paste summary')
  await p.fill('#source', fields[0][0] + ': first thing\nsomething loose')
  await p.fill('#where', 'A call, 3 May')
  await click('#cite')
  assert.equal(await p.inputValue('#answer'), 'first thing')
  assert.equal(await p.locator('#leftovers button').count(), 1)
  await finish()
  assert((await file()).includes('first thing\n\nFrom: A call, 3 May'))
}

async function testArtifacts(p, root, out) {
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  const click = async (s) => {
    // Quiet actions sit behind More.
    const more = p.locator('#more:not([open]):has(' + s + ') > summary')
    if (await more.count()) await more.click()
    await p.locator(s).click()
  }
  for (const [mobile, scheme] of [[false, 'light']]) {
    await p.setViewportSize(
      mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    )
    await p.emulateMedia({ colorScheme: scheme })
    for (const id of ids) {
      await p.goto(root + '/artifacts/' + id + '.html')
      await p.evaluate(() => document.fonts.ready)
      assert(await p.locator('#finish').isDisabled())
      await click('#example')
      assert((await p.inputValue('#answer')).length)

      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      )
      if (['design', 'customer'].includes(id))
        await p.screenshot({
          path: out + '/' + id + mobile + scheme + '.png',
          fullPage: true,
        })
      await click('#next')
      await click('#skip')
      await click('#undo')
      await click('#back')
      await p.fill('#answer', '<svg onload=alert(1)> naïve & bold')
      assert(!(await p.locator('#canvas [onload]').count()))
      await click('#undo')
      await click('#finish')
      const body = await p.inputValue('#output')
      assert(body.includes('Fictional example') && !body.includes('onload='))

      assert(await p.locator('#save').isDisabled())
      await click('#approve')
      const dl = p.waitForEvent('download')
      await click('#save')
      const d = await dl
      await d.saveAs(out + '/' + id + '.md')
      assert.equal(
        require('fs').readFileSync(out + '/' + id + '.md', 'utf8'),
        body,
      )
      await click('#revise')
      await click('#reset')
      assert.equal(await p.inputValue('#answer'), '')
      if (shared.includes(id)) await testShared(p, id)
      console.log(id, mobile ? 'mobile' : 'desktop', 'OK')
    }
  }
  assert.deepEqual(errors, [])
}
module.exports = testArtifacts
