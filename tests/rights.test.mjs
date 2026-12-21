import test from 'node:test'
import assert from 'node:assert/strict'
import { checkRights } from '../publisher/rights.mjs'
const origin = 'https://marketplace.example.invalid'
const grant = { origin, approvedLicenses: ['MIT'] }
test('disable unreviewed deployment even with environment settings', () => {
  assert.throws(() => checkRights([], origin))
  assert.throws(() =>
    checkRights(
      [{ id: 'demo', license: 'LicenseRef-PrivatePilot' }],
      origin,
      grant,
    ),
  )
  assert.throws(() =>
    checkRights([{ id: 'demo', license: 'CC-BY-4.0' }], origin, grant),
  )
  assert.equal(
    checkRights([{ id: 'demo', license: 'MIT' }], origin + '/', grant),
    origin,
  )
})
test('require a separate, exactly authorized storage origin', () => {
  for (const bad of [
    undefined,
    'http://a.example.com',
    origin + '/public',
    'https://blade-labs.github.io',
    'https://different.example.org',
  ]) {
    assert.throws(() => checkRights([], bad, grant))
  }
})
