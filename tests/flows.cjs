const assert = require('node:assert/strict')
module.exports = async (p, root, out) => {
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  const click = (s) => p.locator(s).first().click()
  const gone = () => p.waitForFunction(() => !location.hash.startsWith('#app/'))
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
    '#app/design',
    '#app/customer',
    '#app/decision',
  ])
  assert.equal(
    await p
      .getByRole('link', { name: 'Try a design example' })
      .getAttribute('href'),
    '#app/design/sample',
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
      assert.deepEqual(links, ['#app/' + id], query)
    else assert(links.includes('#app/' + id), query)
    if (id === 'company')
      assert.equal(
        await p
          .getByRole('link', { name: 'Open My Atlas' })
          .getAttribute('href'),
        '#folder',
      )
  }
  await search.fill('start my AI memory')
  await click('.memory-start a')
  await p
    .locator('dialog details summary')
    .filter({ hasText: 'existing folder' })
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
  await search.fill('match my brand')
  await click('#list a[href="#app/design"]')
  await click('#simple summary')
  const answer = p.locator('#simple textarea').first()
  await answer.fill('Private unsubmitted draft')
  await click('dialog a[href="#app/design/sample"]')
  await p.waitForSelector('.sampleText')
  assert(
    !(await p.locator('dialog').innerText()).includes(
      'Private unsubmitted draft',
    ),
  )
  await p.goBack()
  await p.waitForSelector('#start')
  assert.equal(await answer.inputValue(), 'Private unsubmitted draft')
  await answer.fill('')
  await p.keyboard.press('Escape')
  await gone()
  assert.equal(await search.inputValue(), 'match my brand')
  await search.fill('')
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
    await click('a[href="#app/' + id + '"]')
    await click('#start')
    const f = p.frameLocator('dialog iframe')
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
    if (id === 'customer')
      assert((await p.innerText('.content')).includes('offer.md'))
    await click('.close')
    await gone()
    console.log(id, 'reviewed and saved')
  }
  await click('#folder')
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
  await p.goto(root + '/#app/offer')
  await click('#start')
  const f = p.frameLocator('dialog iframe')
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
  p.once('dialog', (d) => d.accept())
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
