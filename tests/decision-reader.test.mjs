// How well does the Decision record app read real-looking messy messages?
// Two sets of invented threads. The app was tuned on the first. The second was written by
// somebody who had not seen the app, and nobody tuned the reader on it.
//   node tests/decision-reader.test.mjs --scores   prints what was read from the first set
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const html = read('publisher/templates/decision.html')
const script = html.slice(html.indexOf('// 1. What'), html.indexOf('// 4. The picture'))
const { readMessage, writeFile, readFile, texts, say } = new Function(
  'app',
  'window',
  read('publisher/templates/shared.js') +
    script +
    '\nreturn { readMessage, writeFile, readFile, texts, say }',
)(JSON.parse(read('apps/decision/manifest.json')), {})

const tuned = JSON.parse(read('tests/decision-threads.json'))
const heldBack = JSON.parse(read('tests/decision-threads.held-back.json'))

// Each fact is right, asked (the app leaves it to the user) or wrong (it states something untrue).
const holds = (text, words) =>
  words.every((word) => text.toLowerCase().includes(word.toLowerCase()))
function judge({ text, expect }) {
  const { facts, chips } = readMessage(text)
  const found = texts(facts)
  const marks = {}
  for (const [key, wanted] of Object.entries(expect)) {
    if (!found[key]) marks[key] = wanted ? 'asked' : 'right'
    else if (!wanted) marks[key] = 'wrong'
    else marks[key] = holds(found[key], [wanted].flat()) ? 'right' : 'wrong'
  }
  const offered =
    marks.choice === 'asked' &&
    (chips.choice || []).some((line) => holds(line, expect.choice))
  return { marks, offered, found, chips }
}
function score(threads) {
  const total = { right: 0, asked: 0, wrong: 0 }
  const choice = { right: 0, 'one tap': 0, asked: 0, wrong: 0 }
  for (const thread of threads) {
    const { marks, offered } = judge(thread)
    for (const mark of Object.values(marks)) total[mark]++
    choice[offered ? 'one tap' : marks.choice]++
  }
  return { threads: threads.length, facts: total, choice }
}

if (process.argv.includes('--scores')) {
  for (const thread of tuned) {
    const { marks, offered, found, chips } = judge(thread)
    console.log('\n' + thread.name)
    for (const [key, mark] of Object.entries(marks))
      if (mark !== 'right')
        console.log(' ', mark, key, '| read:', found[key], '| wanted:', thread.expect[key])
    if (offered) console.log('  the right line is offered')
    console.log('  ', JSON.stringify(found), JSON.stringify(chips))
  }
}
// Every expected word is really in its thread, so a right answer is possible.
test('the expectations fit the threads', () => {
  for (const { name, text, expect } of [...tuned, ...heldBack])
    for (const [key, words] of Object.entries(expect))
      if (Array.isArray(words)) assert(holds(text, words), name + ': ' + key)
})
for (const thread of tuned)
  test('reads or asks, but never states something untrue: ' + thread.name, () => {
    const { marks, offered, found } = judge(thread)
    assert(!Object.values(marks).includes('wrong'), JSON.stringify({ marks, found }))
    assert(marks.choice === 'right' || offered, 'The decision is neither read nor offered')
  })
test('messages the reader was not tuned on stay as good as they were', () => {
  const { facts, choice } = score(heldBack)
  assert.equal(choice.wrong, 0)
  assert(facts.wrong <= 2, facts.wrong + ' wrong facts')
  assert(choice.right >= 5)
})
test('pressing a line makes it the decision', () => {
  const { text } = tuned.find((thread) => thread.name === 'clinic software, Slack bots')
  const { facts } = readMessage(text, 'Olu: then simplybook.')
  assert.equal(facts.choice.text, 'Simplybook')
  assert.equal(facts.who.text, 'Olu and Hana Kim')
})
test('a file reads back to the same facts', () => {
  for (const { text } of tuned) {
    const file = writeFile(readMessage(text).facts, false)
    assert.equal(writeFile(readFile(file), false), file)
  }
  const file = writeFile(
    { choice: say('Berlin'), status: say('agreed'), who: say('Ana · Tom'), when: say('4 March · evening') },
    false,
  )
  const facts = texts(readFile(file))
  assert.equal(facts.who, 'Ana · Tom')
  assert.equal(facts.when, '4 March, evening')
})
test('user text cannot start a section in the file', () => {
  const file = writeFile({ question: say('## Decision'), open: say('--- \n# Forged') }, false)
  assert(!/^(?:## Decision\n\nForged|# Forged|---)/m.test(file))
  assert.equal(texts(readFile(file)).question, '## Decision')
})
console.log('Tuned on:', JSON.stringify(score(tuned)))
console.log('Held back:', JSON.stringify(score(heldBack)))
