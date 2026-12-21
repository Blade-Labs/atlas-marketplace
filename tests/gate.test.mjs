import test from 'node:test'
import assert from 'node:assert/strict'
import {
  approved,
  trustedBase,
  mergedCandidate,
  previewName,
  successfulPreview,
} from '../publisher/gate.mjs'

const base = 'a'.repeat(40),
  head = 'b'.repeat(40),
  merge = 'c'.repeat(40)
const input = { base, head, number: 42, author: 'maker', authorId: 1 }
const pr = {
  number: 42,
  user: { login: 'maker', type: 'User', id: 1 },
  base: { ref: 'main' },
  head: { sha: head },
  merged: true,
  merge_commit_sha: merge,
  merged_at: '2026-12-02T00:00:00Z',
}
const approval = {
  user: { type: 'User', id: 2 },
  state: 'APPROVED',
  commit_id: head,
  submitted_at: '2026-12-01T22:00:00Z',
}
const previewTime = '2026-12-01T21:59:59Z'
const permit = (reviews, ids = '1,2', change = {}) =>
  approved({ ...pr, ...change }, reviews, ids, merge, base, head, previewTime)

test('requires a current independent human approval for this exact merged PR', () => {
  assert.deepEqual(
    permit([approval, { ...approval, state: 'COMMENTED' }]),
    input,
  )
  for (const change of [
    { user: pr.user },
    { user: { type: 'Bot', id: 2 } },
    { commit_id: base },
    { submitted_at: previewTime },
    { submitted_at: '2026-12-01T21:58:00Z' },
    { submitted_at: pr.merged_at },
    { submitted_at: '2026-12-03T00:00:00Z' },
    { state: 'DISMISSED' },
  ])
    assert.throws(() => permit([{ ...approval, ...change }]))
  for (const state of ['DISMISSED', 'CHANGES_REQUESTED'])
    assert.throws(() => permit([approval, { ...approval, state }]))
  for (const ids of ['', '3', '1,*'])
    assert.throws(() => permit([approval], ids))
  for (const change of [
    { merged: false },
    { merge_commit_sha: head },
    { head: { sha: base } },
  ])
    assert.throws(() => permit([approval], '2', change))
})

test('requires the precise green preview and unexpired matching digest', () => {
  const run = {
    event: 'pull_request',
    path: '.github/workflows/preview.yml',
    head_sha: head,
    conclusion: 'success',
    updated_at: approval.submitted_at,
  }
  const release = { revision: head, digest: 'd'.repeat(64) }
  const artifact = { name: previewName(input, release), expired: false }
  const verify = (r = {}, a = {}, i = {}, m = {}) =>
    successfulPreview(
      { ...run, ...r },
      [{ ...artifact, ...a }],
      { ...input, ...i },
      { ...release, ...m },
      pr.merged_at,
    )
  verify()
  for (const change of [
    { event: 'push' },
    { path: 'other' },
    { head_sha: base },
    { conclusion: 'failure' },
    { updated_at: '2026-12-03T00:00:00Z' },
  ])
    assert.throws(() => verify(change))
  assert.throws(() => verify({}, { expired: true }))
  for (const change of [
    { base: merge },
    { number: 4 },
    { author: 'someone' },
    { authorId: 3 },
  ])
    assert.throws(() => verify({}, {}, change))
  for (const change of [{ digest: 'e'.repeat(64) }, { revision: base }])
    assert.throws(() => verify({}, {}, {}, change))
})

test('rejects direct pushes, stale bases, superseded runs and merge-time edits', () => {
  const event = { before: base, after: merge, ref: 'refs/heads/main' }
  const expected = {
    'rev-parse HEAD': base,
    [`rev-parse ${base}:.github`]: 'trusted',
    [`rev-parse ${head}:.github`]: 'trusted',
    [`show -s --format=%P ${merge}`]: `${base} ${head}`,
    [`merge-base ${base} ${head}`]: base,
    [`rev-parse ${merge}^{tree}`]: 'tree',
    [`rev-parse ${head}^{tree}`]: 'tree',
  }
  const check = (overrides = {}, tip = merge, changes = {}) =>
    mergedCandidate({ ...event, ...changes }, tip, (...args) => {
      const key = args.join(' ')
      assert(key in expected)
      return overrides[key] ?? expected[key]
    })
  assert.deepEqual(check(), { base, head, after: merge })
  assert.throws(() => check({}, base))
  assert.throws(() => check({}, merge, { forced: true }))
  for (const key of Object.keys(expected))
    assert.throws(() => check({ [key]: 'other' }))
})

test('later releases cannot inherit a previously rejected merge', async () => {
  const request = (conclusion) => async (path) =>
    path.includes('/jobs?')
      ? { jobs: [{ name: 'rebuild', conclusion }] }
      : {
          workflow_runs: [
            {
              id: 5,
              event: 'push',
              head_sha: base,
              head_branch: 'main',
              path: '.github/workflows/release.yml',
            },
          ],
        }
  await trustedBase(base, base)
  await trustedBase(base, merge, request('success'))
  for (const result of ['skipped', 'failure', null])
    await assert.rejects(trustedBase(base, merge, request(result)))
  await assert.rejects(
    trustedBase(base, merge, async () => ({ workflow_runs: [] })),
  )
})

test('rejects missing or malformed immutable author IDs and disguised self-approval', () => {
  for (const id of [null, undefined, '1', 0, -4, 1.1, 2 ** 55])
    assert.throws(() => permit([approval], '2', { user: { ...pr.user, id } }))
  assert.throws(() =>
    permit([{ ...approval, user: { ...pr.user, login: 'renamed' } }]),
  )
  assert.throws(() =>
    permit([{ ...approval, user: { type: 'User', id: '1' } }]),
  )
})
