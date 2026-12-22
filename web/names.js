// What a finished file says and what a copy of it is called. Nothing here reads or saves files.
// The publisher and the tests import this file. The build drops the word `export`.

// The user's own answers in a file, without headings, notes and the source.
export function answers(a, text) {
  const asked = new Set(a.fields.map(([label]) => label))
  asked.delete('Source and date')
  const found = []
  let section = ''
  for (const line of text.split('\n')) {
    const heading = line.match(/^## (.+)/)?.[1].trim()
    if (heading) section = heading
    else if (
      asked.has(section) &&
      line.trim() &&
      !/^(A guess\.|Nothing is chosen yet\.)/.test(line)
    )
      found.push(line.trim().replace(/^(- |\\)/, ''))
  }
  return found
}
// What tells one file of an app from another. A design file has it in its title.
export function firstAnswer(a, text) {
  const title = text.match(/^# (.+)$/m)?.[1].trim()
  const plain = text
    .replace(/^---\n[^]*?\n---\n/, '')
    .split('\n')
    .find(
      (line) =>
        line.trim() &&
        !/^(#|Evidence · |Fictional example|Written by the owner)/.test(line),
    )
  const own = title === a.title ? '' : title
  return answers(a, text)[0] || own || plain?.trim() || ''
}

const wordsOf = (text) => text.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) ?? []
// The share of the words in one file that another one has too, from 0 to 1.
export function shared(a, one, other) {
  const said = (text) =>
    new Set(wordsOf([...answers(a, text), firstAnswer(a, text)].join(' ')))
  const words = [...said(one)]
  const there = said(other)
  return words.length
    ? words.filter((word) => there.has(word)).length / words.length
    : 0
}
// Whether a text is an edit of an earlier one. An unrelated file must never pass for one.
export const isEditOf = (a, before, after) => shared(a, before, after) > 0.5

const letters = { æ: 'ae', ø: 'o', œ: 'oe', ß: 'ss', đ: 'd', ł: 'l' }
// Lower-case letters, digits and single dashes, as a file name needs.
export const slug = (text) =>
  text
    .toLowerCase()
    .replace(/[æøœßđł]/g, (letter) => letters[letter])
    .normalize('NFD')
    .replace(/\p{M}|['’]/gu, '')
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 40)
    .replace(/^-+|-+$/g, '')

const small = new Set(
  'a an and are at be can design did do does for from had has have how i in is it its of on or our rules should so that the their them they this to us was we were what when where which who why will with you your'.split(
    ' ',
  ),
)
// A short name for a new file, from the first answer that the files beside it do not have.
export function suggestName(a, text, others, isFree) {
  const fresh = answers(a, text).find(
    (line) => !others.some((other) => other.includes(line)),
  )
  const [start] = (fresh ?? firstAnswer(a, text))
    .replace(/^(Agreed|Proposed|Not confirmed)[^:]*: /, '')
    .split(/[.,;:?!(]/)
  const words = slug(start)
    .split('-')
    .filter((word) => word && !small.has(word))
  const name = words.slice(0, 3).join('-')
  if (name && isFree(name)) return name
  for (let n = 2; ; n++) {
    const numbered = (name ? name + '-' : '') + n
    if (isFree(numbered)) return numbered
  }
}

// How a saved file is called. The first file of an app has the app's own names. Another one
// has a word after them: decision-stripe.md, or the folder brand-design-oxbow for a skill.
export function savedAs(a, key) {
  const more = key.slice(a.id.length)
  const longer = (name) => name.replace(/\.md$/, more + '.md')
  return a.entry === 'design'
    ? { ...a, key, path: a.path.replace(/(?=\/SKILL\.md$)/, more) }
    : { ...a, key, file: longer(a.file), path: longer(a.path) }
}
// A skill has to carry the name of its folder, or an AI may not load it.
export const withName = (a, key, text) =>
  a.entry === 'design' && key !== a.id
    ? text.replace(
        /^(---\n(?:(?!---).*\n)*?name: ).*$/m,
        (all, start) => start + 'brand-design' + key.slice(a.id.length),
      )
    : text
// Which saved file a file from the user's computer is, by its name. Undefined for others.
export function fileNamed(apps, name, text) {
  // A browser adds a number to a second download: decision (1).md.
  const file = name.toLowerCase().replace(/ ?\(\d+\)(?=\.md$)/, '')
  const a = apps.find((x) => x.file.toLowerCase() === file)
  if (a) {
    const folder = a.entry === 'design' && text.match(skillName)?.[1]
    return savedAs(a, a.id + (folder || ''))
  }
  for (const each of apps) {
    const start = each.file.toLowerCase().replace(/\.md$/, '-')
    if (each.entry === 'design' || !file.startsWith(start)) continue
    const more = file.endsWith('.md') && slug(file.slice(start.length, -3))
    if (more) return savedAs(each, each.id + '-' + more)
  }
}
const skillName = /^name: brand-design(-[a-z0-9-]+)$/m
