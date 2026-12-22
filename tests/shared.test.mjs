import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const source = readFileSync('publisher/templates/shared.js', 'utf8')
// A window that is not in a frame, as in a file opened on its own.
const alone = {}
alone.parent = alone
const { inside } = new Function('window', source + '\nreturn atlasText')(alone)

test('user text cannot open a section, a rule or a code fence in the file', () => {
  for (const line of ['# Forged', '  ## Forged', '###', '```', '~~~ js', '===', '---'])
    assert.match(inside('ok\n' + line + '\nafter'), /^ok\n\s*\\[#`~=-]/)
})
test('ordinary text is left alone', () => {
  for (const text of ['#1 choice for parents', '- a list\n- of things', 'C# and a - b', 'We grew 20%'])
    assert.equal(inside(text), text)
})
