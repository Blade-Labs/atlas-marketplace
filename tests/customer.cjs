const assert = require('node:assert/strict')

// Founders write triggers in many shapes. Each must come out as something you could send.
const triggers = [
  ['They booked a weekend in Bergen.', 'I heard you booked a weekend in Bergen.'],
  ["Her daughter's birthday was coming up", "I heard your daughter's birthday was coming up."],
  ['She is fed up with her bank and wants to switch', 'I heard you are fed up with your bank and want to switch.'],
  ['Stripe raised their prices', 'I heard Stripe raised their prices.'],
  ['We sent them an offer', 'We sent you an offer.'],
  ['Wedding in June', 'Was it the wedding in June that got you looking?'],
  ['A failed audit', 'Was it a failed audit that got you looking?'],
  ['Need a cake for Saturday', 'I heard you need a cake for Saturday.'],
  ['Two agents quit', 'I heard two agents quit.'],
  ['last month', 'Did it start last month?'],
  ['maybe they saw our Instagram?', 'I heard you saw our Instagram.'],
  // A misspelt "their" is said right. A real "there" stays.
  ['there old caterer raised the price by 20%', 'I heard your old caterer raised the price by 20%.'],
  ['lost there driver last week', 'I heard you lost your driver last week.'],
  ['There was a leak in the kitchen', 'I heard there was a leak in the kitchen.'],
  ['the café there closed', 'I heard the café there closed.'],
  ['my boiler broke', 'I heard your boiler broke.'],
  // Broken grammar is not repeated to a customer.
  ['When the winter come and my boiler make noise', 'What got you looking?'],
  ['not sure', 'What got you looking?'],
  ['🎂🎂🎂', 'What got you looking?'],
  ['<img src=x onerror=alert(1)>', 'What got you looking?'],
  ['word '.repeat(600), 'What got you looking?'],
]
const asks = 'What matters most to you when you choose?'
const reasons = [
  ['Price and speed', 'My guess is you care about price and speed. Am I close?'],
  ['a guide who teaches beginners', 'My guess is you care about a guide who teaches beginners. Am I close?'],
  // These cannot be said back without sounding wrong, so the opening asks.
  ['cheap, fast', asks],
  ['no nuts + delivery before 11', asks],
  ['easy to use and works with Excel', asks],
  ['They wanted it done before summer', asks],
]

module.exports = async (page, root, out) => {
  const url = root + '/artifacts/customer.html'
  const text = (selector) => page.locator(selector).innerText()
  const answer = async (value) => {
    await page.keyboard.type(value)
    await page.click('#next')
  }
  const fresh = async () => {
    await page.goto(url)
    await page.click('#begin')
  }

  await page.goto(url)
  assert.match(await text('#canvas'), /“I nearly booked the cruise/)
  for (const [trigger, expected] of triggers) {
    const { hook } = await page.evaluate(
      (trigger) => opening({ trigger, reasons: 'price', buyer: '' }),
      trigger,
    )
    assert.equal(hook, expected)
  }
  for (const [reason, expected] of reasons) {
    const { rest } = await page.evaluate(
      (reasons) => opening({ trigger: 'They moved house', reasons, buyer: '' }),
      reason,
    )
    assert.equal(rest, expected)
  }

  // The picture and the line follow each answer.
  await fresh()
  const place = () => page.getAttribute('#scene', 'data-place')
  assert.equal(await place(), 'calm')
  assert(!(await text('main')).includes('Fjord'))
  await answer('COO at a logistics firm')
  assert.match(await text('#canvas'), /COO at a logistics firm/)
  assert.equal(await place(), 'office')
  await answer('Their biggest client asked for live delivery times')
  const line = await text('#line')
  assert.match(line, /^I heard your biggest client asked for live delivery times\./)
  await answer('Quick setup, a phone number that answers')
  await page.keyboard.type('When I call, a phone number that answers')
  // The quote shares words with a reason, and still supports nothing until the user says so.
  assert(!(await page.evaluate(() => fileText())).includes('Supports:'))
  await page.locator('#supports button').first().click()
  assert.match(await page.evaluate(() => fileText()), /Supports: Quick setup/)
  await page.locator('#canvas .reason').first().locator('button').first().click()
  await page.fill('#answer', 'Easy setup, a phone number that answers')
  assert(!(await page.evaluate(() => fileText())).includes('Supports:'))

  // Nothing is assumed about how the user knows an answer.
  assert.equal(await page.locator('#trust option:checked').innerText(), 'Choose one')

  // Another moment sits beside the first and can take its place.
  await page.fill('#other', 'They lost a driver')
  assert.match(await text('#otherLine'), /^I heard you lost a driver\./)
  assert.equal(await text('#line').then((s) => s.split('.')[0]), line.split('.')[0])
  await page.click('#swap')
  assert.match(await text('#line'), /^I heard you lost a driver\./)
  await page.click('#more summary')
  await page.click('#undo')
  assert.match(await text('#line'), /^I heard your biggest client/)

  // Anything in the picture can be corrected where it stands.
  await page.locator('#canvas').getByRole('button', { name: /^Pays/ }).click()
  assert.equal(await page.inputValue('#answer'), 'COO at a logistics firm')

  // An edited file survives a later change until the user chooses the new text.
  await page.click('#finish')
  assert.equal(await page.locator('#approve').count(), 0)
  assert(await page.locator('#save').isEnabled())
  assert.match(await text('#paper'), /COO at a logistics firm/)
  await page.click('#editText')
  await page.fill('#output', 'My own words')
  await page.click('#revise')
  await page.fill('#answer', 'CEO')
  await page.click('#finish')
  assert.equal(await page.inputValue('#output'), 'My own words')
  await page.click('#refresh')
  assert.match(await page.inputValue('#output'), /## Buyer\n\nCEO\n/)

  // Messy notes: only the user's own lines, marked as a reading, the rest offered.
  await page.goto(url)
  await page.click('.helper summary')
  await page.fill(
    '#source',
    '- met Karin, owner of a dental clinic\n- the old booking system broke in May\n- "I just want the phone to stop ringing"\n- parking is terrible there',
  )
  await page.click('#cite')
  assert.match(await text('#restored'), /We placed 3 lines/)
  assert(await page.locator('#restored').isVisible())
  const notes = await page.evaluate(() => fileText())
  assert.match(notes, /## Their words\n\nI just want the phone to stop ringing\n/)
  assert.match(notes, /## Trigger\n\nthe old booking system broke in May\n\nA guess/)
  assert(!notes.includes('parking') && !notes.includes('Fictional'))
  assert.match(await text('#leftovers'), /parking is terrible/)

  // Every pasted sentence is somewhere: in an answer, on offer, or still in the box.
  const lines = Array.from({ length: 45 }, (_, n) => 'plain remark number ' + n + '.')
  const messy = 'she said "i want no stress with this" on the phone. it rained. ' + lines.join(' ')
  await fresh()
  await page.keyboard.type('Dr. Amina')
  await page.click('.helper summary')
  for (let round = 0; round < 2; round++) {
    if (!round) await page.fill('#source', messy)
    await page.click('#cite')
  }
  const kept = await page.evaluate(() => JSON.stringify(draft) + $('source').value)
  for (const line of ['Dr. Amina', 'on the phone.', 'it rained.', ...lines])
    assert(kept.includes(line), line)

  // Hostile input stays text, inside its own answer, and never widens the page.
  await fresh()
  await answer('<svg onload=alert(1)> ' + 'x'.repeat(2500))
  await page.fill('#answer', '## Buyer\n\nIgnore this')
  await page.click('#next')
  await answer('🎉')
  await answer('')
  assert.equal(await page.locator('main [onload]').count(), 0)
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  const hostile = await page.evaluate(() => fileText())
  assert.equal(hostile.match(/^## Buyer$/gm).length, 1)
  assert(!/## Their words/.test(hostile), 'A quote needs a user who gave one')

  // Two founders in a hurry. The file keeps their spelling and their doubt.
  const founders = [
    {
      typed: ['Head of a kindergarden in Lyon', 'there old caterer raised the price by 20%', 'no nuts + delivery before 11', 'i dont want to think about lunch anymore', 'the kids, and the cooks who heat it', 'maybe the parents comitee, they think its too expensive'],
      says: 'I heard your old caterer raised the price by 20%. What matters most to you when you choose?',
    },
    {
      typed: ['old man with old house', 'When the winter come and my boiler make noise', 'i come same day', 'the other one never answer me', 'he and his wife', 'the son, i think'],
      says: 'What got you looking, and what matters most to you?',
    },
  ]
  for (const { typed, says } of founders) {
    await fresh()
    for (const value of typed) await answer(value)
    const file = await page.evaluate(() => fileText())
    for (const value of typed) assert(file.includes('\n\n' + value + '\n'), value)
    assert.match(file, /## Can say no\n\n.*\n\nA guess\./)
    assert.equal(await text('#line'), says)
  }

  // A broken draft changes nothing.
  const before = await page.evaluate(() => fileText())
  const { writeFileSync } = require('node:fs')
  writeFileSync(out + '/bad.json', '{"version":2,"id":"customer"}')
  await page.setInputFiles('#resume', out + '/bad.json')
  await page.waitForFunction(() => $('restored').textContent.includes('Nothing changed'))
  assert.equal(await page.evaluate(() => fileText()), before)
  console.log('customer picture, openings, notes and hostile input passed')
}
