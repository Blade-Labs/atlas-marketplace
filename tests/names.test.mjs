import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as names from '../web/names.js'

const app = (id) =>
  JSON.parse(readFileSync('apps/' + id + '/manifest.json', 'utf8'))
const example = (id) => readFileSync('apps/' + id + '/example.md', 'utf8')
const decision = {
  id: 'decision',
  title: 'Decision record',
  file: 'decision.md',
  entry: 'decision',
  path: 'sources/canon/decision.md',
  fields: ['Question', 'Decision', 'Why', 'Source and date'].map((x) => [x]),
}
const design = {
  id: 'design',
  title: 'Design skill builder',
  file: 'SKILL.md',
  entry: 'design',
  path: '.agents/skills/brand-design/SKILL.md',
  fields: [['Palette']],
}
const file = (parts, source = 'Team chat') =>
  '# Decision record\n\nWritten by the owner.\n\n' +
  Object.entries({ ...parts, 'Source and date': source })
    .map(([title, body]) => `## ${title}\n\n${body}\n`)
    .join('\n')
const stripe = file({ Decision: 'Agreed: Stripe', Why: 'Adyen wants volume' })
const marco = file({
  Decision: 'Agreed: Take Marco 2 days a week',
  Why: 'Finance has no budget for a full salary',
})

test('the first answer names a file, never a note about the file', () => {
  assert.equal(names.firstAnswer(decision, stripe), 'Agreed: Stripe')
  assert.equal(
    names.firstAnswer(design, example('design')),
    'Design rules for Fjord Kayak',
  )
  for (const id of ['company', 'customer', 'offer', 'voice']) {
    const a = { ...decision, ...app(id) }
    const own = example(id).replace(/^Fictional.*$/m, 'Written by the owner.')
    assert(own.includes(names.firstAnswer(a, own)), id)
    assert.doesNotMatch(names.firstAnswer(a, own), /^$|owner|Fictional|^#/, id)
  }
  assert.equal(names.firstAnswer(decision, 'My own words'), 'My own words')
})

test('an edit is told from an unrelated file', () => {
  const edits = [
    stripe.replace('volume', 'more volume'),
    stripe + '\n## Question\n\nWho takes our payments?\n',
    file({ Decision: 'Agreed: Stripe for now', Why: 'Adyen wants volume' }),
  ]
  for (const edit of edits) assert(names.isEditOf(decision, stripe, edit), edit)
  assert(!names.isEditOf(decision, stripe, marco))
  assert(!names.isEditOf(decision, marco, stripe))
  // Two short files with nothing in common but their source.
  const short = (choice) => file({ Decision: choice }, 'Weekly team meeting')
  assert(
    !names.isEditOf(decision, short('Agreed: June'), short('Agreed: Oslo')),
  )
  // Every design file has the same rules in it. The brand makes the difference.
  const oxbow = example('design').replaceAll('Fjord Kayak', 'Oxbow Bakery')
  assert(!names.isEditOf(design, example('design'), oxbow))
})

test('a new file gets a short name from its own words', () => {
  const suggest = (text, others = [], taken = []) =>
    names.suggestName(decision, text, others, (name) => !taken.includes(name))
  assert.equal(suggest(stripe, [marco]), 'stripe')
  assert.equal(suggest(marco, [stripe]), 'take-marco-2')
  assert.equal(suggest(stripe, [marco], ['stripe']), 'stripe-2')
  const question = 'What should the morning tour cost?'
  assert.equal(suggest(file({ Question: question })), 'morning-tour-cost')
  // The same question with another outcome is named after the outcome.
  const again = (choice) => file({ Question: question, Decision: choice })
  assert.equal(suggest(again('Agreed: 590'), [again('Agreed: 450')]), '590')
  assert.equal(suggest(file({ Decision: 'Agreed: Søndre Ærø' })), 'sondre-aero')
  assert.equal(suggest(file({ Decision: 'اتفقنا' })), '2')
})

test('a copy has a path of its own, and a skill the name of its folder', () => {
  const copy = names.savedAs(decision, 'decision-stripe')
  assert.equal(copy.file, 'decision-stripe.md')
  assert.equal(copy.path, 'sources/canon/decision-stripe.md')
  assert.equal(names.savedAs(decision, 'decision').file, 'decision.md')
  const skill = names.savedAs(design, 'design-oxbow')
  assert.equal(skill.file, 'SKILL.md')
  assert.equal(skill.path, '.agents/skills/brand-design-oxbow/SKILL.md')
  const text = names.withName(design, 'design-oxbow', example('design'))
  assert.equal(
    text,
    example('design').replace('name: brand-design', 'name: brand-design-oxbow'),
  )
  assert.equal(names.withName(design, 'design', text), text)
  assert.equal(names.withName(decision, 'decision-stripe', stripe), stripe)
})

test('a file from the computer is known by its name', () => {
  const key = (name, text = '') =>
    names.fileNamed([design, decision], name, text)?.key
  assert.equal(key('decision.md'), 'decision')
  assert.equal(key('Decision (2).md'), 'decision')
  assert.equal(key('decision-stripe.md'), 'decision-stripe')
  assert.equal(key('SKILL.md', example('design')), 'design')
  assert.equal(
    key('SKILL (1).md', 'name: brand-design-oxbow\n'),
    'design-oxbow',
  )
  for (const other of ['notes.md', 'decision-.md', 'decision-stripe.txt'])
    assert.equal(key(other), undefined, other)
})
