const assert = require('node:assert/strict')
const tick = require('./tick.cjs')
module.exports = async (p, root, out) => {
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  const click = (s) => p.locator(s).first().click()
  const stored = (id) =>
    p.evaluate((id) => JSON.parse(localStorage.atlasFiles || '{}')[id], id)
  // Another tab changes a saved file.
  const store = async (id, text) => {
    const tab = await p.context().newPage()
    await tab.goto(root)
    await tab.evaluate(
      ([id, text]) => {
        const files = JSON.parse(localStorage.atlasFiles)
        files[id] = text
        localStorage.atlasFiles = JSON.stringify(files)
      },
      [id, text],
    )
    await tab.close()
  }
  const page = (id) => 'apps/' + id + '/index.html'
  await p.goto(root)
  await p.evaluate(() => {
    localStorage.clear()
    sessionStorage.clear()
  })
  await p.reload()
  const cards = p.locator('#list .card h3 a')
  const listingLinks = () =>
    cards.evaluateAll((links) => links.map((link) => link.getAttribute('href')))
  assert.deepEqual((await listingLinks()).slice(0, 3), [
    page('design'),
    page('customer'),
    page('decision'),
  ])
  assert.equal(
    await p
      .getByRole('link', { name: 'See a finished one' })
      .getAttribute('href'),
    page('design') + '#example',
  )
  const search = p.getByRole('searchbox', { name: 'Search apps' })
  for (const [query, id] of [
    ['JTBD', 'jobs'],
    ['hair on fire', 'problem'],
    ['design skill', 'design'],
    ['match my brand', 'design'],
    ['make Claude design like us', 'design'],
    ['my AI keeps forgetting our brand', 'design'],
    ['what did we agree', 'decision'],
    ['client agreement', 'decision'],
    ['start my AI memory', 'company'],
    ['customer.md', 'customer'],
    [' SKILL.MD ', 'design'],
  ]) {
    await search.fill(query)
    const links = await listingLinks()
    if (query.trim().toLowerCase().endsWith('.md'))
      assert.deepEqual(links, [page(id)], query)
    else assert(links.includes(page(id)), query)
    if (id === 'company')
      assert.equal(
        await p
          .getByRole('link', { name: 'Open My files' })
          .getAttribute('href'),
        '#folder',
      )
  }
  // What people type when they are asked what they keep repeating.
  for (const [query, id] of [
    ['who buys', 'customer'],
    ['what do i sell', 'offer'],
    ['why did we choose', 'decision'],
    ['colors', 'design'],
    ['logo', 'design'],
    ['meeting', 'interview'],
    ['notes', 'interview'],
    // One or two wrong letters.
    ['prise', 'offer'],
    ['brnad', 'design'],
    ['custmoer', 'customer'],
  ]) {
    await search.fill('')
    await search.pressSequentially(query)
    assert((await listingLinks()).includes(page(id)), query)
    assert.equal(await p.locator('p.above').count(), 0, query)
  }
  await search.fill('qqqq')
  assert.equal(await cards.count(), 3)
  await p.getByText('These come closest.').waitFor()
  await search.fill('start my AI memory')
  await click('.memory-start a')
  await p
    .locator('dialog details summary')
    .filter({ hasText: 'folder you already have' })
    .click()
  await p.waitForSelector('#setupMemory')
  assert.match(
    await p
      .locator('#setupMemory')
      .evaluate((b) => b.previousElementSibling.textContent),
    /Ask before creating a folder/,
  )
  await p.goBack()
  await p.waitForSelector('#modal', { state: 'hidden' })
  assert.equal(await search.inputValue(), 'start my AI memory')
  // Back from an app's page returns to the front page.
  await click('#list a[href="' + page('company') + '"]')
  await p.waitForURL(root + '/' + page('company'))
  await p.goBack({ waitUntil: 'commit' })
  await p.waitForSelector('#list')
  // Addresses from before every app had its own page.
  for (const [old, now] of [
    ['#app/design', page('design')],
    ['#app/decision/sample', page('decision') + '#example'],
  ]) {
    await p.goto('about:blank')
    await p.goto(root + '/' + old)
    await p.waitForURL(root + '/' + now)
  }
  await p.goto(root + '/#app/no-such-app')
  await p.getByRole('heading', { name: 'This page is gone' }).waitFor()
  await p.goto(root + '/#explore')
  await p.waitForSelector('#list')
  await click('.mark')
  await click('#saved')
  await p.waitForSelector('.lead')
  assert.equal(await p.locator('.card').count(), 1)
  await click('nav a')
  for (const id of [
    'design',
    'offer',
    'customer',
    'jobs',
    'product',
    'problem',
    'voice',
    'company',
    'decision',
    'interview',
  ]) {
    await click('a[href="' + page(id) + '"]')
    await click('a.start')
    const f = p.frameLocator('iframe')
    await f.locator('#example').click()
    await f.locator('#finish').click()
    await tick(f)
    const draft = await f.locator('#output').inputValue()
    assert.equal(await stored(id), undefined)
    await f.locator('#transfer').click()
    await p.waitForSelector('#openFolder')
    assert.equal(await stored(id), draft)
    // Saving the same text again needs no question.
    await f.locator('#transfer').click()
    await p.waitForSelector('#openFolder')
    assert(!(await p.locator('#modal').isVisible()))
    if (id === 'design') {
      await click('#openFolder')
      assert.equal(
        await p.locator('.make-next').getAttribute('href'),
        '../../../' + page('voice'),
      )
      await click('#modal .close')
    }
    if (id === 'offer') {
      // An edit of the file that was just saved needs no question.
      await f.locator('#editText').click()
      await f.locator('#output').fill(draft + 'One more line')
      await f.locator('#transfer').click()
      await p.waitForFunction(() =>
        localStorage.atlasFiles.includes('One more line'),
      )
      assert(!(await p.locator('#modal').isVisible()))
      // Another tab changed the saved file, so both are shown and the user picks.
      await store(id, draft)
      await f.locator('#transfer').click()
      await p.getByText('You already have offer.md').waitFor()
      const marked = p.locator('.two-files mark')
      assert.equal(await marked.innerText(), 'One more line')
      await click('#keepStored')
      assert.equal(await stored(id), draft)
      await f.locator('#transfer').click()
      // The saved file changes while the question is open: ask again, about that one.
      await p.waitForSelector('#replace')
      await store(id, 'another edit')
      await click('#replace')
      await p.getByText('another edit').waitFor()
      assert.equal(await stored(id), 'another edit')
      await click('#replace')
      await p.waitForSelector('#modal', { state: 'hidden' })
      assert.equal(await stored(id), draft + 'One more line')
    }
    await p.goto(root + '/' + page(id))
    assert(await p.locator('#kept').isVisible())
    await p.goto(root)
    console.log(id, 'finished and saved')
  }
  await click('#folder')
  // Ten sheets of paper, and nothing left to suggest.
  assert.equal(await p.locator('.paper').count(), 10)
  assert.equal(await p.locator('.make-next').count(), 0)
  assert.equal(await p.getByText('Start with one file').count(), 0)
  const dl = p.waitForEvent('download')
  await click('#zip')
  await (await dl).saveAs(out + '/My-files.zip')
  // A saved file can be changed without a question, unless another tab changed it too.
  await click('[data-edit=customer]')
  await p.locator('.output').fill('My change')
  await click('#keep')
  await p.getByText('Saved in this browser.', { exact: true }).waitFor()
  assert.equal(await stored('customer'), 'My change')
  await click('[data-edit=customer]')
  await p.locator('.output').fill('My second change')
  await store('customer', 'v2')
  await click('#keep')
  await p.waitForSelector('#keepStored')
  assert.equal(await stored('customer'), 'v2')
  await click('#keepStored')
  await p.waitForSelector('.papers')
  assert.equal(await stored('customer'), 'v2')
  await click('#modal .close')
  assert.equal(
    await p.evaluate(() => {
      localStorage.atlasFiles = 'bad'
      return saveFile('offer', 'new', 'another edit')
    }),
    'unavailable',
  )
  // The page says so when the browser cannot keep a file.
  await p.goto(root + '/apps/offer/start/index.html')
  const f = p.frameLocator('iframe')
  await f.locator('#example').click()
  await f.locator('#finish').click()
  await f.locator('#transfer').click()
  await p.getByText('This browser cannot keep files.').waitFor()
  assert.equal(await p.evaluate(() => localStorage.atlasFiles), 'bad')
  await p.goto(root + '/artifacts/customer.html')
  await click('.helper summary')
  await p.fill('#source', 'Buyer: Ada\nBuyer: Lee')
  await click('#cite')
  assert((await p.innerText('#restored')).includes('Conflicting'))
  await p.fill('#source', 'Buyer: Ada\nTrigger: Weekend')
  await p.fill('#where', 'Interview 7')
  await click('#cite')
  assert.equal(await p.inputValue('#answer'), 'Ada')
  await p.fill('#answer', 'Revised')
  assert.equal(await p.inputValue('#trust'), 'Interpretation')
  const file = p.waitForEvent('download')
  await click('#more summary')
  await click('#suspend')
  await (await file).saveAs(out + '/draft.json')
  await click('#reset')
  await p.setInputFiles('#resume', out + '/draft.json')
  await p.waitForFunction(
    () => document.querySelector('#answer').value === 'Revised',
  )
  await click('#finish')
  assert((await p.inputValue('#output')).includes('Interview 7'))
  assert.deepEqual(errors, [])
  console.log(
    'stale tab, source attribution, draft recovery, correction and consent tests passed',
  )
}
