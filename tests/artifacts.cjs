const assert = require('node:assert/strict')
const tick = require('./tick.cjs')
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

  // Prose comes apart at its sentences, and nothing is lost.
  await click('#revise')
  await click('.paste summary')
  await p.fill('#source', 'we met dr. amina on monday. she wants it cheap! her boss said no')
  await click('#cite')
  assert.deepEqual(
    await p.locator('#leftovers button').allInnerTexts(),
    ['we met dr. amina on monday.', 'she wants it cheap!', 'her boss said no'],
  )
  if (typists[id]) await testTypist(p, id, click, finish)
}

// Real founders, typed key by key, and what each must find on the page and in the file.
const typists = {
  company: {
    typed: { 0: 'Velo Joost, bike repair in ghent, we come to ur house', 2: 'fill the tuesdays, they are empty', 4: 'prices for cargo bikes, ask me first' },
    file: ['prices for cargo bikes, ask me first'],
    never: [/everything else it needs/i],
  },
  jobs: {
    typed: { 0: 'When the winter come and my boiler make noise', 1: 'i want know if is dangerous or can wait', 2: 'i dont pay emergency price for nothing', 8: 'maybe i am not real technician they think' },
    page: ['When the winter come and my boiler make noise', 'I want know if is dangerous or can wait', 'Maybe i am not real technician they think'],
    never: [/When it is the winter/i, /one sentence/i],
  },
  offer: {
    typed: { 0: 'small cafes get there windows cleaned every 2 weeks', 1: '35 eur per time, outside only', 4: 'if i can really do fridays' },
    file: ['## Ready to publish?\n\nNot yet. Check this first: if i can really do fridays.', 'We have not said how we know this: Promise, Terms.'],
  },
  product: {
    typed: { 0: 'Rostr', 4: 'make a week plan, export to excel', 5: 'me, tested it on 18 dec' },
    file: ['## What you can say today\n\nHold it back. We have not marked this'],
  },
  voice: {
    typed: { 0: 'your bread is ready at 7. if its not, coffee is on us', 1: 'sorry for the late reply, the oven was down', 2: 'still warm if u come now', 4: 'artisanal, journey' },
    page: ['Your bread is ready at 7', 'Sorry for the late reply', 'Still warm if u come now'],
    file: ['Look for these first: artisanal, journey.'],
  },
}
async function testTypist(p, id, click, finish) {
  const { typed, page = [], file = [], never = [] } = typists[id]
  await click('#reset')
  const order = await p.evaluate(() => order)
  const last = Math.max(...Object.keys(typed).map((i) => order.indexOf(+i)))
  for (const i of order.slice(0, last + 1)) {
    if (typed[i]) await p.keyboard.type(typed[i])
    if (i !== order[last]) await click(typed[i] ? '#next' : '#skip')
  }
  const picture = await p.innerText('#result')
  for (const words of page) assert(picture.includes(words), words)
  await finish()
  const text = await p.inputValue('#output')
  for (const words of [...Object.values(typed), ...file])
    assert(text.includes(words), id + ' lost: ' + words + '\n' + text)
  for (const words of never) assert.doesNotMatch(picture + text, words)
  if (id !== 'offer') return

  // Known claims with nothing left to check are ready, and only those.
  await click('#revise')
  for (const [i, value] of [[4, 'nothing'], [0, null]]) {
    await p.evaluate((i) => correct(i), i)
    if (value) await p.fill('#answer', value)
    else await p.selectOption('#trust', { label: 'I know this' })
  }
  await finish()
  const ready = (await p.inputValue('#output')).split('## Ready to publish?')[1]
  assert.match(ready, /Small cafes get there windows/)
  assert(!ready.includes('35 eur'), ready)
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

      await tick(p)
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
