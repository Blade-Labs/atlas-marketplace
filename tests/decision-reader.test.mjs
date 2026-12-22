// How well does the Decision record app read real-looking messy messages?
// Two sets of invented threads. The app was tuned on the first. The second was written by an
// AI agent that had not seen the app, and nobody has tuned the reader on it. Keep it that way.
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
function judge({ text, expect, line, reasonLine }, pressed) {
  const { facts, chips } = readMessage(text, pressed)
  const found = texts(facts)
  const marks = {}
  for (const [key, wanted] of Object.entries(expect)) {
    if (!found[key]) marks[key] = wanted ? 'asked' : 'right'
    else if (!wanted) marks[key] = 'wrong'
    else marks[key] = holds(found[key], [wanted].flat()) ? 'right' : 'wrong'
  }
  // The line a user would press, if the app shows it.
  const press =
    marks.choice === 'asked' &&
    (chips.choice || []).find((row) =>
      line ? line.some((words) => holds(row, words)) : holds(row, expect.choice),
    )
  const offered = Boolean(press)
  // The right reason, or the decision this one replaces, stands ready to be pressed.
  const offers = (key, words) =>
    marks[key] === 'asked' && (chips[key] || []).some((row) => holds(row, words))
  const why = offers('reason', reasonLine || expect.reason)
  const earlier = offers('before', expect.before)
  return { marks, offered, press, why, earlier, found, chips }
}
function score(threads) {
  const total = { right: 0, asked: 0, wrong: 0 }
  const choice = { right: 0, 'one tap': 0, asked: 0, wrong: 0, 'wrong after the tap': 0 }
  const reason = { right: 0, offered: 0, asked: 0, wrong: 0 }
  for (const thread of threads) {
    const first = judge(thread)
    const { marks, offered } = first
    // With one press on the right line, is the reason there or on offer?
    const { marks: after, why } = offered ? judge(thread, first.press) : first
    if (offered && after.choice === 'wrong') choice['wrong after the tap']++
    if (thread.expect.reason) reason[why ? 'offered' : after.reason]++
    for (const mark of Object.values(marks)) total[mark]++
    choice[offered ? 'one tap' : marks.choice]++
  }
  return { threads: threads.length, facts: total, choice, reason }
}

if (process.argv.includes('--scores')) {
  for (const thread of tuned) {
    const { marks, offered, why, earlier, found, chips } = judge(thread)
    console.log('\n' + thread.name)
    if (why) console.log('  the right reason is offered')
    if (earlier) console.log('  the earlier decision is offered')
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
  assert.equal(choice['wrong after the tap'], 0)
  assert(choice.right + choice['one tap'] >= 11)
})
for (const { name, text, tap } of tuned.filter((thread) => thread.tap))
  test('after one press: ' + name, () => {
    const { facts } = readMessage(text, tap.press)
    const found = texts(facts)
    assert(holds(found.choice, tap.choice), found.choice)
    assert.equal(found.who, tap.who)
    assert.notEqual(found.status, 'agreed')
    if (tap.notPath) assert(!holds([found.path1, found.path2, found.path3].join(), [tap.notPath]))
  })
test('a line that only points at another line is never the choice', () => {
  assert.equal(readMessage('Ana: hello\nTom: ok lets do that', 'Tom: ok lets do that').facts.choice, undefined)
})
test('a decision that is replaced later is offered, not filed', () => {
  const { text } = tuned.find((thread) => thread.name === 'first hire, changed later')
  const { facts, chips } = readMessage(text)
  assert.equal(facts.before, undefined)
  assert.match(chips.before[0], /Paul/)
})
test('pressing a line makes it the decision', () => {
  const { text } = tuned.find((thread) => thread.name === 'clinic software, Slack bots')
  const { facts } = readMessage(text, 'Olu: then simplybook.')
  assert.equal(facts.choice.text, 'Simplybook')
  assert.equal(facts.who.text, 'Olu')
  assert.equal(facts.status, undefined)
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
