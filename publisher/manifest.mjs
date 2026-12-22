import { readFileSync, readdirSync, lstatSync } from 'node:fs'
import { isDeepStrictEqual } from 'node:util'
import { createHash } from 'node:crypto'
import { join } from 'node:path'

export const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')
export const slug = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/
export const limits = { 'manifest.json': 16384, 'example.md': 32768 }
export const permissions = {
  reads: ['provided-text'],
  writes: ['download'],
  network: [],
}
const keys =
  'schema id title category summary minutes file keywords fields guidance version owner ownerId maker license entry host permissions fallback status'.split(
    ' ',
  )
const guidanceKeys = ['opening', 'proof', 'check', 'challenge']

export function requireThat(ok, message) {
  if (!ok) throw new Error(message)
}
function shape(obj, keys, label) {
  requireThat(
    obj &&
      typeof obj === 'object' &&
      !Array.isArray(obj) &&
      isDeepStrictEqual(Object.keys(obj).sort(), [...keys].sort()),
    label + ' must contain exactly ' + keys.join(', '),
  )
}
function plain(value, label, max = 360, min = 2) {
  requireThat(
    typeof value === 'string' &&
      value.trim() === value &&
      value.length >= min &&
      value.length <= max,
    label + ' length must be ' + min + '–' + max,
  )
  requireThat(
    !/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}<>]|(?:https?:|javascript:|data:|www\.|!\[|[\\]u00)|\b(?:ignore (?:all |any )?(?:prior|previous)|system prompt|sk_live_|ghp_|github_pat_|AKIA[A-Z0-9]{16})/iu.test(
      value,
    ),
    label + ' must be plain, safe text without links or private material',
  )
}
function bytesText(bytes, filename) {
  requireThat(
    Buffer.isBuffer(bytes) &&
      bytes.length > 0 &&
      bytes.length <= limits[filename],
    filename + ' missing or outside byte limit',
  )
  const text = bytes.toString('utf8')
  requireThat(
    Buffer.from(text).equals(bytes) && !text.includes('\r'),
    filename + ' must use UTF-8 and LF',
  )
  return text
}
export function parse(id, files) {
  requireThat(
    slug.test(id) && id.length <= 40 && !Object.hasOwn(Object.prototype, id),
    'Invalid app ID',
  )
  shape(files, Object.keys(limits), id + ' folder')
  const raw = bytesText(files['manifest.json'], 'manifest.json')
  const example = bytesText(files['example.md'], 'example.md')
  let a
  try {
    a = JSON.parse(raw)
  } catch {
    throw Error('manifest.json must be valid JSON')
  }
  requireThat(
    raw === JSON.stringify(a, null, 2) + '\n',
    'Use canonical two-space JSON with a final newline and unique keys',
  )
  shape(a, keys, 'manifest')
  requireThat(
    a.schema === 1 && a.id === id,
    'Schema must be 1 and id must match directory',
  )
  requireThat(['listed', 'withdrawn'].includes(a.status), 'Invalid status')
  requireThat(
    typeof a.version === 'string' &&
      /^(?:0|[1-9]\d{0,5})(?:\.(?:0|[1-9]\d{0,5})){2}$/.test(a.version),
    'Expected numeric major.minor.patch',
  )
  requireThat(
    Number.isSafeInteger(a.ownerId) && a.ownerId > 0,
    'Expected positive numeric GitHub user ID',
  )
  requireThat(!['skill', 'jtbd'].includes(id), 'Reserved output filename')
  requireThat(
    typeof a.owner === 'string' &&
      /^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/.test(a.owner),
    'Use a lowercase GitHub login',
  )
  plain(a.title, 'Title', 64, 4)
  plain(a.maker, 'Maker', 48)
  plain(a.summary, 'Summary', 200, 22)
  plain(a.keywords, 'Search terms', 180, 5)
  requireThat(
    Number.isInteger(a.minutes) && a.minutes >= 1 && a.minutes <= 60,
    'Minutes must be between 1 and 60',
  )
  requireThat(
    ['Brand', 'Customers', 'Strategy', 'Product'].includes(a.category),
    'Invalid category',
  )
  requireThat(
    ['LicenseRef-PrivatePilot', 'MIT', 'CC-BY-4.0'].includes(a.license),
    'Unknown license identifier. Rights require separate approval',
  )
  requireThat(
    a.host === 'browser' &&
      a.fallback === 'markdown' &&
      isDeepStrictEqual(a.permissions, permissions),
    'Browser only. Declare provided-text, download and no network',
  )
  requireThat(
    ['design', 'customer', 'decision', 'studio', 'brief'].includes(a.entry),
    'Unknown renderer',
  )
  requireThat(
    ['design', 'customer', 'decision'].every(
      (name) => (id === name) === (a.entry === name),
    ),
    'This renderer is reserved for its own app',
  )
  requireThat(
    a.file ===
      (id === 'design' ? 'SKILL.md' : id === 'jobs' ? 'jtbd.md' : id + '.md'),
    'File must match ID and output contract',
  )
  shape(a.guidance, guidanceKeys, 'guidance')
  for (const k of guidanceKeys) plain(a.guidance[k], 'Guidance ' + k, 500, 12)
  const count =
    a.entry === 'brief'
      ? 5
      : id === 'jobs'
        ? 12
        : ['design', 'customer', 'product'].includes(id)
          ? id === 'design'
            ? 7
            : 8
          : 6
  requireThat(
    Array.isArray(a.fields) && a.fields.length === count,
    'Expected ' + count + ' guided fields including Source and date',
  )
  for (const [i, field] of a.fields.entries()) {
    requireThat(
      Array.isArray(field) && field.length === 3,
      'Each field needs a label, question and synthetic answer',
    )
    plain(field[0], 'Label ' + i, 64)
    plain(field[1], 'Question ' + i, 240, 8)
    plain(field[2], 'Answer ' + i, 500)
  }
  requireThat(
    a.fields.at(-1)[0] === 'Source and date' &&
      /fictional/i.test(a.fields.at(-1)[2]),
    'Last field must be Source and date with a fictional source',
  )
  requireThat(
    new Set(a.fields.map(([label]) => label.toLowerCase())).size === count,
    'Avoid duplicate labels',
  )
  requireThat(
    example.endsWith('\n') &&
      example.includes('Fictional example') &&
      !/[\p{Cf}<>]|https?:|!\[|github_pat_|ghp_|AKIA[A-Z0-9]{16}/iu.test(
        example,
      ),
    'Use a plain synthetic Markdown output without network references',
  )
  if (a.entry !== 'design') {
    for (const [label, , answer] of a.fields)
      requireThat(
        example.includes('## ' + label + '\n\n' + answer + '\n'),
        'Example missing matching field ' + label,
      )
  }
  const app = {
    ...a,
    path:
      id === 'design'
        ? '.agents/skills/brand-design/SKILL.md'
        : 'sources/canon/' + a.file,
  }
  return { app, example, hash: sha(raw + '\0' + example) }
}
export function loadDirectory(root) {
  const folder = join(root, 'apps')
  requireThat(
    lstatSync(folder).isDirectory(),
    'Expected regular apps directory',
  )
  return readdirSync(folder)
    .sort()
    .map((id) => {
      const dir = join(folder, id)
      requireThat(
        lstatSync(dir).isDirectory(),
        'Only listing folders are supported',
      )
      const files = Object.fromEntries(
        readdirSync(dir).map((name) => {
          const file = join(dir, name),
            stat = lstatSync(file)
          requireThat(
            Object.hasOwn(limits, name) &&
              stat.isFile() &&
              stat.nlink === 1 &&
              !(stat.mode & 0o111) &&
              stat.size <= limits[name],
            'Unsupported file, mode or size in ' + id,
          )
          return [name, readFileSync(file)]
        }),
      )
      return parse(id, files)
    })
}
function increased(prior, next) {
  const a = prior.split('.').map(Number),
    b = next.split('.').map(Number)
  const index = a.findIndex((v, i) => v !== b[i])
  return index !== -1 && b[index] > a[index]
}
export function transition(previous, next, author, authorId) {
  const a = next.app,
    old = previous?.app
  requireThat(
    a.owner === author.toLowerCase() && a.ownerId === Number(authorId),
    'PR author must own this listing',
  )
  if (!old) {
    requireThat(
      a.entry === 'brief' && a.status === 'listed',
      'New listings must use the guided brief renderer',
    )
    requireThat(a.maker === a.owner, 'Use your GitHub login as the maker name')
  } else {
    for (const key of ['owner', 'ownerId', 'id', 'maker', 'file', 'entry'])
      requireThat(a[key] === old[key], key + ' cannot change')
    requireThat(
      increased(old.version, a.version),
      'Increase the version, including for withdrawal and rollback',
    )
  }
  return next
}
