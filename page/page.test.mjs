import assert from 'node:assert/strict'
import { test } from 'node:test'
import { outdated, readCards } from './build.mjs'
import { cardsOf, problemsOf, problemsOfCard } from './site/cards.js'

const app = {
  id: 'notes',
  name: 'Notes',
  category: 'Writing',
  summary: 'Turns a meeting into decisions.',
  keeps: ['Decision file'],
  maker: { name: 'Mara Lind' },
  pictures: ['card.jpg'],
  address: 'https://claude.ai/artifact/abc123',
  added: '2027-01-02',
  size: 'wide',
  colour: 'mint',
}
const html = (...cards) => cardsOf(cards, (a, p) => `${a.id}/${p}`)
const ours = { app: 'design-skill', size: 'large', colour: 'lime' }
const invite = { invite: true }

test('the page in the repository is up to date', () => {
  assert.deepEqual(outdated(readCards()), [])
})

test('an app.json that is not safe or not complete is refused, in plain words', () => {
  assert.deepEqual(problemsOf(app), [])
  assert.match(problemsOf({ ...app, address: 'https://claude.ai.evil.example/artifact/x' })[0], /^address/)
  assert.match(problemsOf({ ...app, address: 'javascript:alert(1)' })[0], /^address/)
  assert.match(problemsOf({ ...app, pictures: ['../../secret.jpg'] })[0], /^pictures/)
  assert.match(problemsOf({ ...app, id: '../up' })[0], /^id/)
  assert.match(problemsOf({ ...app, summary: 'x'.repeat(200) })[0], /^summary/)
  assert.equal(problemsOf(null).length, 1)
})

test('text from an app cannot add markup, and only our apps carry our mark', () => {
  const text = html({ ...app, name: '<img src=x onerror=alert(1)>' })
  assert.doesNotMatch(text, /<img src=x/)
  assert.doesNotMatch(text, /class="seal"/)
  assert.match(html({ ...app, maker: { name: 'Blade Labs' } }), /class="seal"/)
})

test('marketplace.json decides the order, the size and the colour, and can hide an app', () => {
  assert.deepEqual(readCards([invite, ours]).map((card) => card.id ?? 'invite'), ['invite', 'design-skill'])
  assert.deepEqual(readCards([{ ...ours, hidden: true }, invite]), [invite])
  assert.match(html(...readCards([{ ...ours, size: 'small', colour: 'sky' }])), /class="card app small"[\s\S]*class="art sky/)
  assert.throws(() => readCards([{ ...ours, size: 'huge' }]), /size: one of large, wide, small/)
  assert.throws(() => readCards([{ app: 'nobody' }]), /claude-apps\/nobody\/app.json: does not exist/)
})

test('a class name or a drawing from the list cannot be made up', () => {
  assert.match(problemsOfCard({ ...app, colour: 'x" onclick="' })[0], /^colour/)
  assert.match(problemsOfCard({ soon: 'A', summary: 'B', keeps: 'C', art: 'constructor', colour: 'mint' })[0], /^art/)
})
