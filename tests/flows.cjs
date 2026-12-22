const assert = require('node:assert/strict')
module.exports = async (p, root, out) => {
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  const click = (s) => p.locator(s).first().click()
  // Answered in the page: other sessions of a shared browser can close a real dialog first.
  const agree = () => p.evaluate(() => void (window.confirm = () => true))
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
          .getByRole('link', { name: 'Open My Atlas' })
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
    await f.locator('#approve').check()
    const draft = await f.locator('#output').inputValue()
    await f.locator(id === 'design' ? '#atlas' : '#transfer').click()
    await p.waitForSelector('.output')
    assert.equal(await p.inputValue('.output'), draft)
    assert.equal(
      await p.evaluate(
        (id) => JSON.parse(localStorage.atlasFiles || '{}')[id],
        id,
      ),
      undefined,
    )
    await click('#keep')
    assert.equal(
      await p.evaluate((id) => JSON.parse(localStorage.atlasFiles)[id], id),
      draft,
    )
    if (id === 'design')
      assert.equal(
        await p.locator('.make-next').getAttribute('href'),
        '../../../' + page('voice'),
      )
    if (id === 'customer')
      assert((await p.innerText('.content')).includes('offer.md'))
    await click('.close')
    // The app is still there with its answers, so the same file can be saved again.
    if (id === 'offer') {
      await f.locator('#transfer').click()
      await p.locator('.output').fill(draft + 'One more line')
      await agree()
      await click('#keep')
      await p.waitForSelector('#downloadSaved')
      assert(
        await p.evaluate(() =>
          JSON.parse(localStorage.atlasFiles).offer.endsWith('One more line'),
        ),
      )
    }
    await p.goto(root + '/' + page(id))
    assert(await p.locator('#kept').isVisible())
    await p.goto(root)
    console.log(id, 'reviewed and saved')
  }
  await click('#folder')
  // Ten sheets of paper, and nothing left to suggest.
  assert.equal(await p.locator('.paper').count(), 10)
  assert.equal(await p.locator('.make-next').count(), 0)
  assert.equal(await p.getByText('Start with one file').count(), 0)
  const dl = p.waitForEvent('download')
  await click('#zip')
  await (await dl).saveAs(out + '/My-Atlas.zip')
  await click('[data-edit=customer]')
  const second = await p.context().newPage()
  await second.goto(root)
  await second.evaluate(() => {
    const x = JSON.parse(localStorage.atlasFiles)
    x.customer = 'v2'
    localStorage.atlasFiles = JSON.stringify(x)
  })
  await second.close()
  await click('#keep')
  assert((await p.innerText('.feedback')).includes('changed'))
  assert.equal(
    await p.evaluate(() => JSON.parse(localStorage.atlasFiles).customer),
    'v2',
  )
  await click('.close')
  await p.goto(root + '/apps/offer/start/index.html')
  const f = p.frameLocator('iframe')
  await f.locator('#example').click()
  const concurrent = await p.context().newPage()
  await concurrent.goto(root)
  await concurrent.evaluate(() => {
    const data = JSON.parse(localStorage.atlasFiles)
    data.offer = 'another edit'
    localStorage.atlasFiles = JSON.stringify(data)
  })
  await concurrent.close()
  await f.locator('#finish').click()
  await f.locator('#approve').check()
  await f.locator('#transfer').click()
  await agree()
  await click('#keep')
  assert((await p.innerText('.feedback')).includes('changed'))
  assert.equal(
    await p.evaluate(() => JSON.parse(localStorage.atlasFiles).offer),
    'another edit',
  )
  assert.equal(
    await p.evaluate(() => {
      localStorage.atlasFiles = 'bad'
      return saveFile('offer', 'new', 'another edit')
    }),
    'unavailable',
  )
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
  await click('#suspend')
  await (await file).saveAs(out + '/draft.json')
  await click('#reset')
  await p.setInputFiles('#resume', out + '/draft.json')
  await p.waitForFunction(
    () => document.querySelector('#answer').value === 'Revised',
  )
  await click('#finish')
  assert((await p.inputValue('#output')).includes('Interview 7'))
  await p.check('#approve')
  await p.fill('#output', 'Edited')
  assert(await p.locator('#save').isDisabled())
  assert.deepEqual(errors, [])
  console.log(
    'stale tab, source attribution, draft recovery, correction and consent tests passed',
  )
}
