// Real local Git objects, isolated build and filesystem publication. No GitHub identity or approval is simulated here.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  cpSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
  rmSync,
  symlinkSync,
  renameSync,
  mkdirSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { sha } from '../publisher/manifest.mjs'
import { sample, expected } from './new.mjs'

const dir = mkdtempSync(join(tmpdir(), 'market-rehearsal-'))
const root = resolve('.')
const git = (...args) =>
  execFileSync('git', args, {
    cwd: dir,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim()
const commit = (msg) => {
  git('-c', 'commit.gpgsign=false', 'commit', '-qm', msg)
  return git('rev-parse', 'HEAD')
}
function add(a) {
  const path = join(dir, 'apps', a.id)
  mkdirSync(path, { recursive: true })
  writeFileSync(join(path, 'manifest.json'), JSON.stringify(a, null, 2) + '\n')
  writeFileSync(join(path, 'example.md'), expected(a))
  git('add', '--', 'apps/' + a.id)
}
function inspect(base, head, author, fail) {
  git('switch', '--detach', base)
  let output
  try {
    output = execFileSync(
      process.execPath,
      [
        'publisher/review.mjs',
        base,
        head,
        author,
        author === 'maker-one' ? '91' : '92',
      ],
      { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    )
  } catch (e) {
    if (!fail) throw Error(e.stderr)
    assert.match(e.stderr, fail)
    console.log('Correctly withheld:', e.stderr.trim())
    return
  }
  assert(!fail, 'Invalid contribution passed')
  const receipt = JSON.parse(readFileSync(join(dir, 'dist/release.json')))
  assert.equal(receipt.revision, head)
  console.log(output.trim())
  return receipt
}
function verify(folder, receipt) {
  assert.equal(sha(JSON.stringify(receipt.files)), receipt.digest)
  for (const [path, hash] of Object.entries(receipt.files))
    assert.equal(sha(readFileSync(join(folder, path))), hash)
}
function publish(receipt, tip) {
  assert.equal(receipt.revision, tip, 'Stale candidate')
  const folder = join(dir, 'versions', tip)
  if (!existsSync(folder)) {
    verify(join(dir, 'dist'), receipt)
    mkdirSync(join(dir, 'versions'), { recursive: true })
    cpSync(join(dir, 'dist'), folder, { recursive: true })
  }
  verify(folder, receipt)
  symlinkSync(folder, join(dir, 'staged'))
  renameSync(join(dir, 'staged'), join(dir, 'live'))
}
const live = () => JSON.parse(readFileSync(join(dir, 'live/catalog.json')))
try {
  // Two of the site's own listings are enough, so no contributed ID or title can clash.
  for (const name of ['apps/company', 'apps/design', 'web', 'publisher'])
    cpSync(name, join(dir, name), { recursive: true })
  symlinkSync(join(root, 'node_modules'), join(dir, 'node_modules'), 'dir')
  git('init', '-q', '-b', 'main')
  git('config', 'user.name', 'Local rehearsal')
  git('config', 'user.email', 'trial@example.invalid')
  git('add', '--', 'apps', 'web', 'publisher')
  const base = commit('Trusted local fixture')
  const one = sample('project-handoff', 'maker-one', 91)
  const two = {
    ...sample('shift-brief', 'maker-two', 92),
    title: 'Shift brief',
    summary:
      'Check assumptions and the next task before the morning crew takes over.',
  }
  git('switch', '-c', 'first')
  add({ ...one, permissions: { ...one.permissions, network: ['external'] } })
  const bad = commit('Undeclared capability')
  add(one)
  const first = commit('Constrain to offline brief')
  writeFileSync(join(dir, 'extra.js'), 'throw Error()')
  git('add', '--', 'extra.js')
  const extra = commit('Disallowed script')
  git('switch', '-c', 'second', base)
  add(two)
  const second = commit('Independent shift brief')
  inspect(base, bad, one.owner, /no network/)
  inspect(base, extra, one.owner, /one app directory/)
  inspect(base, first, 'wrong-owner', /own this listing/)
  const a = inspect(base, first, one.owner)
  assert.deepEqual(inspect(base, first, one.owner), a)
  publish(a, first)
  publish(a, first)
  const previous = readFileSync(join(dir, 'live/examples/project-handoff.md'))
  inspect(base, second, two.owner)
  inspect(first, second, two.owner, /Update the branch|Command failed/)
  git('switch', '--detach', first)
  git('-c', 'commit.gpgsign=false', 'cherry-pick', second)
  const joined = git('rev-parse', 'HEAD')
  const b = inspect(first, joined, two.owner)
  publish(b, joined)
  assert(
    live().some((x) => x.id === one.id) && live().some((x) => x.id === two.id),
  )
  assert.throws(() => publish(a, joined), /Stale candidate/)
  git('switch', '--detach', joined)
  add({ ...one, version: '1.0.1', title: 'Updated project handoff' })
  const update = commit('Reviewed update fixture')
  const c = inspect(joined, update, one.owner)
  writeFileSync(join(dir, 'dist/index.html'), 'partial upload')
  assert.throws(() => publish(c, update))
  assert.equal(live().find((x) => x.id === one.id).version, '1.0.0')
  publish(inspect(joined, update, one.owner), update)
  assert.equal(live().find((x) => x.id === one.id).version, '1.0.1')
  git('switch', '--detach', update)
  add({ ...one, version: '1.0.2', status: 'withdrawn' })
  const withdraw = commit('Withdraw')
  publish(inspect(update, withdraw, one.owner), withdraw)
  assert(!live().some((x) => x.id === one.id))
  assert(!existsSync(join(dir, 'live/artifacts/project-handoff.html')))
  git('switch', '--detach', withdraw)
  add({ ...one, version: '1.0.3' })
  const rollback = commit('Restore prior content at a new version')
  const recovered = inspect(withdraw, rollback, one.owner)
  publish(recovered, rollback)
  assert(
    previous.equals(
      readFileSync(join(dir, 'live/examples/project-handoff.md')),
    ),
  )
  assert.equal(live().find((x) => x.id === one.id).title, one.title)
  assert(live().some((x) => x.id === two.id))
  console.log(
    'Local trial passed. Two concurrent changes, deterministic rebuild, stale refusal, failed deployment, update, withdrawal and restored output.',
  )
} finally {
  rmSync(dir, { recursive: true, force: true })
}
