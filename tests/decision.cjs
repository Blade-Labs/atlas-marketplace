// The Decision record app: reading messy words honestly, the picture, drafts and later decisions.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')

const chat = `Ana: Should we launch in June or wait for September?
Tom: maybe we do a small beta first
Tom: I still think June is too early, the docs are not ready
Lea: ok let's go with June, because the partners are waiting
Tom: Who tells the partners?`

const threads = require('./decision-threads.json')

module.exports = async function testDecision(p, url) {
  const click = (selector) => p.locator(selector).click()
  const canvas = () => p.innerText('#canvas')
  const fits = async () =>
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    )
  const paste = async (text) => {
    await p.goto(url)
    await p.fill('#source', text)
    await click('#cite')
    await fits()
  }
  // Real key presses, because a field can take a filled value and still refuse a keyboard.
  const type = async (selector, text) => {
    await click(selector)
    await p.keyboard.press('ControlOrMeta+a')
    await p.keyboard.type(text)
  }
  const blanks = () => p.locator('#canvas .ghost').count()
  const warns = () =>
    p.evaluate(
      () => !dispatchEvent(new Event('beforeunload', { cancelable: true })),
    )
  const file = async () => {
    await click('#finish')
    await fits()
    return p.inputValue('#output')
  }
  const saved = async (button) => {
    const [download] = await Promise.all([
      p.waitForEvent('download'),
      click(button),
    ])
    const path = join(
      fs.mkdtempSync(join(tmpdir(), 'atlas-decision-')),
      download.suggestedFilename(),
    )
    await download.saveAs(path)
    return path
  }

  let text
  // A real group chat: times and names become who and when, and a change of mind counts.
  const { text: shop } = threads.find((t) => t.name === 'web shop, WhatsApp')
  await paste(shop)
  assert.match(
    await canvas(),
    /doing the shopify thing[^]*Marek and Priya\s+14\/12[^]*Shopify, 39 a month\s+Nobody here can fix wordpress/,
  )
  assert(!(await canvas()).includes('Seen differently'))
  assert(!(await p.innerText('#left')).includes('09:'))
  assert((await blanks()) <= 2)
  assert(await warns())

  // An unsure reading asks. One press on the right line fills in the rest.
  const { text: clinic } = threads.find((t) => t.name.startsWith('clinic'))
  await paste(clinic)
  assert(!(await canvas()).includes('Simplybook'))
  assert((await blanks()) <= 2)
  assert(await p.locator('#lines button').first().evaluate((b) => b === document.activeElement))
  assert.match(await p.innerText('#restored'), /Is it this one\?/)
  await p.keyboard.press('Enter')
  assert.match(await canvas(), /Olu[^]*Simplybook/)
  assert.equal(await p.locator('#choices [aria-pressed=true]').count(), 0)
  assert.match(await p.innerText('#question'), /agreed, or still a proposal/)
  await click('#agreed')
  assert.match(await file(), /Agreed: Simplybook\n/)
  // The finish is a page to read beside the picture. The text can still be edited.
  assert(await p.locator('#picture').isVisible())
  assert.match(await p.innerText('#paper'), /Decision record[^]*Agreed: Simplybook/)
  assert(!(await p.innerText('#paper')).includes('##'))
  assert(!(await p.locator('#output').isVisible()))
  await click('#editText')
  await p.locator('#output').press('ControlOrMeta+End')
  await p.keyboard.type('Ask Hana first')
  await click('#editText')
  assert.match(await p.innerText('#paper'), /Ask Hana first/)

  // An opinion that is pressed stays one user's view until the user says it is agreed.
  await paste(threads.find((t) => t.name.startsWith('label design')).text)
  await p.locator('#leftLines .line', { hasText: 'blue one' }).click()
  await p.getByRole('button', { name: 'What we chose', exact: true }).click()
  assert.match(await canvas(), /Raised by\s+Femi[^]*Agreed, or still a proposal\?\s+The blue one/)
  assert.match(await file(), /Not confirmed as agreed: The blue one/)

  // A later choice replaces an earlier one, and the reason is offered, not guessed.
  await paste(threads.find((t) => t.name.startsWith('first hire')).text)
  assert.match(await canvas(), /Did this replace “Hire Paul as the full time cook”\?/)
  await click('#canvas .reason')
  await p.locator('#chips button', { hasText: 'we cant pay a full time' }).click()
  await click('#canvas .before')
  await p.locator('#chips button', { hasText: 'Paul' }).click()
  text = await file()
  assert.match(text, /Agreed: Take Mina 3 evenings a week instead/)
  assert.match(text, /## Why\n\n.*we cant pay a full time/)
  assert.match(text, /## Replaces\n\n- Hire Paul/)

  // A left-out line can be the decision too, and it is the first place on offer.
  await paste(shop)
  await p.locator('#leftLines .line', { hasText: 'woocomerce' }).click()
  assert.equal(await p.locator('#leftLines .row button').first().innerText(), 'What we chose')
  await p.keyboard.press('Tab')
  await p.keyboard.press('Enter')
  assert.match(await p.innerText('#canvas .choice'), /woocomerce/i)

  // A pricing change, stated as decided. Names and dates nobody gave stay missing.
  await paste(
    'We decided to raise the price from 29 to 39 euros because support costs doubled. We looked at a free plan but it brings too many questions. We will revisit if signups drop by a third.',
  )
  await click('#agreed')
  text = await file()
  assert.match(text, /Agreed: Raise the price from 29 to 39 euros\n/)
  assert.match(text, /## Why\n\nSupport costs doubled\n/)
  assert.match(text, /- Free plan · Why not: It brings too many questions/)
  assert.match(text, /## Look again\n\nIf signups drop by a third/)
  assert.match(text, /## Not known[^]*- Who decided\n- The date/)
  assert(!text.includes('## Who and when'))
  assert.match(await p.innerText('#reply'), /does not say who decided, or when/)

  // "Might" is asked about and stays a proposal.
  await paste('hey, we might raise the price to 39 because costs doubled')
  assert.match(await p.innerText('#hint'), /“might”/)
  assert(await p.locator('#canvas.proposed').count())
  text = await file()
  assert.match(text, /Proposed, not agreed: Raise the price to 39/)
  assert.match(await p.innerText('#reply'), /not confirmed as agreed/)

  // Typing a hedge into the answer has the same effect.
  await p.goto(url)
  await click('#cite')
  await click('#next')
  await type('#answer', 'Maybe hire a freelancer')
  await click('#next')
  assert.match(await p.innerText('#question'), /agreed, or still a proposal/)
  assert.match(await file(), /Proposed, not agreed: Hire a freelancer/)

  // A freelancer instead of an agency.
  await paste(
    'We went with the freelancer instead of the agency because she can start on Monday.',
  )
  assert.match(await canvas(), /The freelancer[^]*She can start on Monday/)
  assert.match(await file(), /- Agency\n/)

  // A messy chat keeps its disagreement and its open question.
  await paste(chat)
  assert.match(await canvas(), /Agreed, or still a proposal\?/)
  text = await file()
  assert.match(text, /Not confirmed as agreed: June/)
  assert.match(text, /## Disagreement\n\n- Tom: I still think June is too early/)
  assert.match(text, /## Still open\n\n- Tom: Who tells the partners\?/)
  await click('#revise')
  await click('#canvas .again')
  await type('#answer', 'When the docs are ready')
  assert.match(await canvas(), /When the docs are ready/)
  await click('#undo')
  assert(!(await canvas()).includes('When the docs are ready'))

  // Pause, then resume the draft with nothing lost.
  const before = await canvas()
  const draft = await saved('#suspend')
  await p.goto(url)
  await p.setInputFiles('#resume', draft)
  await p.locator('#edit').waitFor()
  assert.deepEqual(before.split(/\s+/), (await canvas()).split(/\s+/))
  fs.writeFileSync(draft, '{"version":2,"id":"decision","facts":{"who":7}}')
  await click('#paste')
  await p.setInputFiles('#resume', draft)
  await p.waitForFunction(() =>
    document.querySelector('#restored').textContent.includes('Nothing here'),
  )
  await p.evaluate(() => (document.querySelector('#restored').textContent = ''))
  fs.writeFileSync(
    draft,
    '{"version":2,"id":"decision","key":"choice","example":false,"facts":{"choice":{"text":"Berlin","from":"said"},"status":{"text":"maybe","from":"said"}}}',
  )
  await p.setInputFiles('#resume', draft)
  await p.waitForFunction(() =>
    document.querySelector('#restored').textContent.includes('Nothing here'),
  )
  assert.match(await canvas(), /Wait for September/)

  // A saved file opens again, and a newer decision keeps the old one on the road.
  await click('#recover')
  await click('#canvas .status')
  await click('#agreed')
  for (const [step, answer] of [
    ['again', 'When the partners ask'],
    ['source', 'Team chat, May'],
  ]) {
    while ((await p.evaluate('key')) !== step) await click('#skip')
    await type('#answer', answer)
    await click('#next')
  }
  const kept = await saved('#save')
  assert(!(await warns()))
  await p.goto(url)
  await p.setInputFiles('#resume', kept)
  await click('#replace')
  await type('#answer', 'Launch in September')
  await click('#next')
  await click('#agreed')
  assert.match(await canvas(), /Earlier decision[^]*June[^]*Launch in September/)
  text = await file()
  assert.match(text, /Agreed: Launch in September/)
  assert.match(text, /## Replaces\n\n- June · Reason then: The partners are/)
  assert.match(text, /- Also considered then: Wait for September/)
  assert.match(text, /- Look again then: When the partners ask/)
  assert.match(text, /- Said then in: Team chat, May/)

  // An edited file survives a look at the picture and is offered back after a change.
  await click('#editText')
  await p.locator('#output').press('ControlOrMeta+End')
  await p.keyboard.type('My own note')
  await click('#revise')
  await click('#finish')
  assert((await p.inputValue('#output')).endsWith('My own note'))
  await click('#revise')
  await click('#canvas .question')
  await type('#answer', 'When do we launch?')
  await click('#finish')
  assert(!(await p.inputValue('#output')).includes('My own note'))
  await click('#restoreEdit')
  assert((await p.inputValue('#output')).endsWith('My own note'))

  // Last month's decision and its replacement in one message.
  await paste(
    'Last month we agreed to do all support by phone because customers asked for it. We now decided to switch to email first, since calls ate two days a week.',
  )
  assert.match(await canvas(), /Do all support by phone[^]*Switch to email first/)

  // Nothing the user pasted disappears without a word.
  await paste(
    'We decided on Berlin. Eva knows a good landlord there. Parking costs 200 a month.\nTom: ok',
  )
  assert.deepEqual(await p.locator('#leftLines .line').allInnerTexts(), [
    'Eva knows a good landlord there.',
    'Parking costs 200 a month.',
    'Tom: ok',
  ])
  await p.locator('#leftLines .line').nth(1).click()
  await p.getByRole('button', { name: 'Still open', exact: true }).click()
  assert.match(await canvas(), /Still open\s+Parking costs 200 a month/)
  text = await file()
  assert(!text.includes('landlord'))
  assert.match(
    await p.innerText('#stillLeft'),
    /not in this file[^]*Eva knows a good landlord there\.[^]*Tom: ok/,
  )
  await click('#addNotes')
  assert.match(
    await p.inputValue('#output'),
    /## Notes\n\n- Eva knows a good landlord there\.\n- Tom: ok\n/,
  )
  assert(!(await p.locator('#stillLeft').isVisible()))
  await click('#revise')
  assert.match(await p.innerText('#seeNotes'), /2 notes in the file/)

  // More options than the picture can hold, and text it has to cut.
  await paste(
    'Decision: Berlin\nOptions: Prague, Vienna, remote, Lisbon, Rome\nReason: ' +
      'the lease is cheaper and '.repeat(40),
  )
  assert.match(await canvas(), /2 more options in the file/)
  assert.match(await p.innerText('#caption'), /The file has all of it/)
  text = await file()
  assert.match(text, /- Remote\n- Lisbon\n- Rome\n/)
  assert(text.includes('the lease is cheaper and '.repeat(38).trim()))

  // A line added to the file by hand is not lost when the file is opened again.
  const extra = join(fs.mkdtempSync(join(tmpdir(), 'atlas-decision-')), 'a.md')
  fs.writeFileSync(extra, text + '\n## My own part\n\nAsk the bank first\n')
  await p.goto(url)
  await p.setInputFiles('#resume', extra)
  await p.locator('#left').waitFor()
  assert.deepEqual(await p.locator('#leftLines .line').allInnerTexts(), [
    'My own part',
    'Ask the bank first',
  ])

  // The arrow back to the earlier decision stays inside the picture on small phones.
  const viewport = p.viewportSize()
  for (const width of [390, 320]) {
    await p.setViewportSize({ width, height: 844 })
    await p.goto(url)
    await p.evaluate(() => document.fonts.ready)
    const edges = await p.evaluate(() => {
      const picture = document.querySelector('#picture').getBoundingClientRect()
      return ['.back', '.tip'].map(
        (part) =>
          document.querySelector('#land ' + part).getBoundingClientRect().left -
          picture.left,
      )
    })
    assert(edges.every((left) => left >= 2), 'Arrow clipped ' + edges)
  }
  await p.setViewportSize(viewport)

  // Hostile, huge and wordless input.
  await paste(
    'We decided to <img src=x onerror=alert(1)> because </textarea><script>alert(1)</script>',
  )
  assert.equal(await p.locator('#canvas :is(img, script, svg)').count(), 0)
  assert.match(await canvas(), /<img src=x onerror=alert\(1\)>/)
  await paste('We decided to ' + 'x'.repeat(900) + ' because ' + 'why '.repeat(900))
  assert((await p.locator('#picture').boundingBox()).height < 1500)
  await paste('🎉🎉🔥')
  assert.match(await p.innerText('#restored'), /no decision/)
  assert(await p.locator('#finish').isDisabled())
  await click('#reset')
  await p.locator('#start').waitFor()

  // The listing shows the picture alone.
  await p.goto(url + '#sample')
  await p.reload()
  assert.match(await p.innerText('#inlineSample'), /590 kr, with breakfast/)
  assert.equal(await p.getByRole('button').count(), 0)
}
