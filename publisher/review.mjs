import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { build } from './build.mjs'
import { limits, parse, requireThat, transition } from './manifest.mjs'

const git = (...args) =>
  execFileSync('git', args, { maxBuffer: 4 * 1024 * 1024 })
const lines = (...args) =>
  git(...args)
    .toString()
    .split('\0')
    .filter(Boolean)
const filePattern =
  /^apps\/([a-z][a-z0-9-]{0,39})\/(manifest\.json|example\.md)$/

// No checkout, interpolation, filters, installs, templates or scripts from the candidate.
export function readTree(ref) {
  const tree = new Map()
  for (const row of lines('ls-tree', '-r', '-z', '-l', ref, '--', 'apps')) {
    const [meta, path] = row.split('\t')
    const [mode, type, oid, size] = meta.split(/\s+/)
    const match = filePattern.exec(path)
    requireThat(
      match && !row.slice(row.indexOf('\t') + 1).includes('\t'),
      'Only manifest.json and example.md may appear under apps/<id>/',
    )
    const [, id, file] = match
    requireThat(
      mode === '100644' && type === 'blob' && Number(size) <= limits[file],
      'Bad size, object or mode for ' + path,
    )
    if (!tree.has(id)) tree.set(id, {})
    tree.get(id)[file] = git('cat-file', 'blob', oid)
  }
  return [...tree].map(([id, files]) => parse(id, files))
}

export function inspect(base, head, author, authorId) {
  requireThat(
    [base, head].every((ref) => /^[a-f0-9]{40}$/.test(ref)),
    'Use full Git commit IDs',
  )
  requireThat(/^[a-z0-9-]{1,39}$/i.test(author || ''), 'Missing GitHub login')
  requireThat(
    git('rev-parse', 'HEAD').toString().trim() === base,
    'Check out the trusted base before reviewing',
  )
  requireThat(
    git('merge-base', base, head).toString().trim() === base,
    'Update the branch and request a new review',
  )
  const paths = lines(
    'diff',
    '--no-ext-diff',
    '--no-renames',
    '--name-only',
    '-z',
    base,
    head,
    '--',
  )
  const id = filePattern.exec(paths[0])?.[1]
  requireThat(
    id && paths.every((path) => filePattern.exec(path)?.[1] === id),
    'Change exactly one app directory. Publisher or workflow changes need platform review',
  )
  const previous = readTree(base).find((x) => x.app.id === id)
  const records = readTree(head)
  const next = records.find((x) => x.app.id === id)
  requireThat(
    next,
    'Withdraw with status and a new version instead of deleting the app',
  )
  transition(previous, next, author, authorId)
  return { previous, next, records }
}

export function review(base, head, author, authorId) {
  const { previous, next, records } = inspect(base, head, author, authorId)
  const release = build(records, head)
  const { app } = next
  const report = [
    '# Marketplace preview',
    '',
    'Review only fictional data in a new browser profile. Open dist/index.html or the standalone HTML. Review the exact version before approving.',
    '',
    'App ID · ' + app.id,
    'Version · ' + (previous?.app.version || 'new') + ' → ' + app.version,
    'Status · ' + app.status,
    'Submitted by · ' + app.owner,
    'Base · ' + base,
    'Candidate · ' + head,
    'Listing SHA-256 · ' + next.hash,
    'Deployment content SHA-256 · ' + release.digest,
    '',
    'Prior permissions · ' + JSON.stringify(previous?.app.permissions ?? null),
    'Requested permissions · ' + JSON.stringify(app.permissions),
    '',
    'The browser checks run separately. No automatic quality badge. Confirm evidence, rights, accessibility, usefulness in a fresh chat and every host claim before approving.',
    'Only the reviewed renderer is included. This preview has no direct access to an Atlas Library.',
    '',
  ].join('\n\n')
  writeFileSync('report.md', report)
  return release
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  try {
    review(...process.argv.slice(2))
  } catch (error) {
    // Do not echo candidate strings as runner commands or Markdown.
    const reason = error.message.startsWith('Command failed')
      ? 'Git object lookup failed. Check the trusted base and candidate history.'
      : error.message.replace(/[^A-Za-z0-9 .,/_()-]/g, ' ').slice(0, 200)
    writeFileSync('report.md', '# Preview withheld\n\n    ' + reason + '\n')
    console.error('Preview withheld:', reason)
    process.exitCode = 1
  }
}
