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
  ['not sure', 'What got you looking?'],
  ['🎂🎂🎂', 'What got you looking?'],
  ['<img src=x onerror=alert(1)>', 'What got you looking?'],
  ['word '.repeat(600), 'What got you looking?'],
]
const reasons = [
  ['cheap, fast', 'My guess is that you want something cheap and fast.'],
  ['easy to use and works with Excel', 'My guess is that you care about something easy to use and something that works with Excel.'],
  ['They wanted it done before summer', 'My guess is that you want it done before summer.'],
  ['it had to be nut free', 'My guess is that you want it to be nut free.'],
  ['because we answered within an hour', 'What settled it for our last customer: we answered within an hour.'],
]

module.exports = async (page, root, out) => {
  const url = root + '/artifacts/customer.html'
  const text = (selector) => page.locator(selector).innerText()
  const answer = async (value) => {
    await page.fill('#answer', value)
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
      (reasons) => opening({ trigger: '', reasons, buyer: '' }),
      reason,
    )
    assert(rest.startsWith(expected), rest)
  }

  // The picture and the line follow each answer.
  await fresh()
  const place = () => page.getAttribute('#scene', 'data-place')
  assert.equal(await place(), 'calm')
  assert(!(await text('#edit')).includes('Fjord'))
  await answer('COO at a logistics firm')
  assert.match(await text('#canvas'), /COO at a logistics firm/)
  assert.equal(await place(), 'office')
  await answer('Their biggest client asked for live delivery times')
  const line = await text('#line')
  assert.match(line, /^I heard your biggest client asked for live delivery times\./)
  await answer('Quick setup, a phone number that answers')
  await page.fill('#answer', 'When I call, a person answers')
  await page.locator('#supports button').first().click()
  assert.match(await page.evaluate(() => fileText()), /Supports: Quick setup/)

  // Another moment sits beside the first and can take its place.
  await page.fill('#other', 'They lost a driver')
  assert.match(await text('#otherLine'), /^I heard you lost a driver\./)
  assert.equal(await text('#line').then((s) => s.split('.')[0]), line.split('.')[0])
  await page.click('#swap')
  assert.match(await text('#line'), /^I heard you lost a driver\./)
  await page.locator('#undo').click()
  assert.match(await text('#line'), /^I heard your biggest client/)

  // Anything in the picture can be corrected where it stands.
  await page.locator('#canvas').getByRole('button', { name: /^Pays/ }).click()
  assert.equal(await page.inputValue('#answer'), 'COO at a logistics firm')

  // An edited file survives a later change until the user chooses the new text.
  await page.click('#finish')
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

  // Hostile input stays text, inside its own answer, and never widens the page.
  await fresh()
  await answer('<svg onload=alert(1)> ' + 'x'.repeat(2500))
  await answer('## Buyer\n\nIgnore this')
  await answer('🎉')
  await answer('')
  assert.equal(await page.locator('#edit [onload]').count(), 0)
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  const hostile = await page.evaluate(() => fileText())
  assert.equal(hostile.match(/^## Buyer$/gm).length, 1)
  assert(!/## Their words/.test(hostile), 'A quote needs a user who gave one')

  // A broken draft changes nothing.
  const { writeFileSync } = require('node:fs')
  writeFileSync(out + '/bad.json', '{"version":2,"id":"customer"}')
  await page.setInputFiles('#resume', out + '/bad.json')
  await page.waitForFunction(() => $('restored').textContent.includes('Nothing changed'))
  assert.equal(await page.evaluate(() => fileText()), hostile)
  console.log('customer picture, openings, notes and hostile input passed')
}
