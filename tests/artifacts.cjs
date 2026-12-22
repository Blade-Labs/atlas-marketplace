const assert = require('node:assert/strict')
const ids = require('../dist/catalog.json')
  .filter((a) => a.entry !== 'design' && a.entry !== 'brief')
  .map((a) => a.id)
async function testArtifacts(p, root, out) {
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  const click = (s) => p.locator(s).click()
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

      if (id === 'jobs')
        assert((await p.innerText('#canvas')).includes('Anxiety'))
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
      assert(!(await p.locator('#canvas svg').count()))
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
      console.log(id, mobile ? 'mobile' : 'desktop', 'OK')
    }
  }
  assert.deepEqual(errors, [])
}
module.exports = testArtifacts
