import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { appendFileSync, readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const sha = /^[0-9a-f]{40}$/
const user = /^[a-z0-9-]{1,39}$/i

export function candidate({ base, head, author, authorId, number }) {
  assert(
    sha.test(base) && sha.test(head) && base !== head,
    'Invalid commit pair',
  )
  assert(typeof author === 'string' && user.test(author), 'Invalid PR author')
  assert(
    Number.isSafeInteger(authorId) && authorId > 0,
    'Invalid GitHub author ID',
  )
  assert(Number.isSafeInteger(number) && number > 0, 'Invalid PR number')
  return { base, head, author, authorId, number }
}

export function previewName(input, release) {
  const { base, head, author, authorId, number } = candidate(input)
  assert.equal(release.revision, head)
  assert(/^[0-9a-f]{64}$/.test(release.digest), 'Expected a SHA-256 digest')
  return `preview-${number}-${authorId}-${author}-${base}-${head}-${release.digest}`
}

export function approved(pr, reviews, ids, merge, before, head, previewTime) {
  assert(
    pr.merged &&
      pr.merge_commit_sha === merge &&
      pr.base.ref === 'main' &&
      pr.head.sha === head &&
      pr.user.type === 'User',
    'Expected the merged PR on main',
  )
  const input = candidate({
    base: before,
    head,
    author: pr.user.login,
    authorId: pr.user.id,
    number: pr.number,
  })
  const allowed = ids.split(',').map((s) => s.trim())
  assert(
    allowed.every((id) => /^[1-9]\d*$/.test(id)),
    'Configure MARKETPLACE_REVIEWER_IDS',
  )
  const latest = new Map()
  for (const review of reviews) {
    if (review.state === 'COMMENTED' || review.state === 'PENDING') continue
    if (
      review.user?.type !== 'User' ||
      !Number.isSafeInteger(review.user.id) ||
      review.user.id === pr.user.id ||
      !allowed.includes(String(review.user.id))
    )
      continue
    latest.set(review.user.id, review)
  }
  const decisions = [...latest.values()]
  assert(
    !decisions.some((r) => r.state === 'CHANGES_REQUESTED'),
    'Outstanding review request',
  )
  assert(
    decisions.some(
      (r) =>
        r.state === 'APPROVED' &&
        r.commit_id === head &&
        Date.parse(previewTime) < Date.parse(r.submitted_at) &&
        Date.parse(r.submitted_at) < Date.parse(pr.merged_at),
    ),
    'Missing independent approval on exact head after preview and before merge',
  )
  return input
}

function checkRun(run, head, mergedAt) {
  assert(
    run.event === 'pull_request' &&
      run.path === '.github/workflows/preview.yml' &&
      run.head_sha === head &&
      run.conclusion === 'success' &&
      Date.parse(run.updated_at) <= Date.parse(mergedAt),
    'Expected a successful preview before merge',
  )
}

export function successfulPreview(run, artifacts, input, release, mergedAt) {
  checkRun(run, input.head, mergedAt)
  const name = previewName(input, release)
  assert(
    artifacts.some((a) => a.expired === false && a.name === name),
    'Missing matching preview artifact',
  )
}

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
const output = (values) => {
  for (const [key, value] of Object.entries(values))
    appendFileSync(process.env.GITHUB_OUTPUT, `${key}=${value}\n`)
}
const release = () => JSON.parse(readFileSync('dist/release.json', 'utf8'))

async function api(path) {
  const response = await fetch(
    `https://api.github.com/repos/${process.env.GITHUB_REPOSITORY}/${path}`,
    {
      headers: { Authorization: `Bearer ${process.env.GH_TOKEN}` },
      redirect: 'error',
    },
  )
  assert(response.ok, `GitHub returned ${response.status} for ${path}`)
  assert(
    !response.headers.get('link')?.includes('rel="next"'),
    'Ambiguous results, too many pages',
  )
  return response.json()
}

export function unchangedWorkflows(base, head, readGit) {
  assert.equal(
    readGit('rev-parse', base + ':.github'),
    readGit('rev-parse', head + ':.github'),
    'Contribution must preserve all trusted GitHub configuration',
  )
}

export function mergedCandidate(event, tip, readGit) {
  const { before, after } = event
  assert(
    sha.test(before) &&
      sha.test(after) &&
      !event.forced &&
      event.ref === 'refs/heads/main',
  )
  assert.equal(readGit('rev-parse', 'HEAD'), before)
  const parents = readGit('show', '-s', '--format=%P', after).split(' ')
  assert.equal(parents.length, 2, 'Require a single PR merge commit')
  const [base, head] = parents
  assert.equal(base, before)
  assert.equal(readGit('merge-base', base, head), base, 'Stale base')
  assert.equal(
    readGit('rev-parse', after + '^{tree}'),
    readGit('rev-parse', head + '^{tree}'),
    'Unexpected merge edits',
  )
  unchangedWorkflows(base, head, readGit)
  assert.equal(tip, after, 'Superseded release')
  return { base, head, after }
}

// A valid later PR must not carry a previously rejected merge into production.
export async function trustedBase(base, baseline, request) {
  if (base === baseline) return
  const path = `actions/workflows/release.yml/runs?event=push&branch=main&head_sha=${base}&per_page=100`
  const [run] = (await request(path)).workflow_runs
  assert(
    run &&
      run.head_sha === base &&
      run.head_branch === 'main' &&
      run.event === 'push' &&
      run.path === '.github/workflows/release.yml',
    'Missing trusted predecessor',
  )
  const { jobs } = await request(`actions/runs/${run.id}/jobs?per_page=100`)
  assert(
    jobs.some((j) => j.name === 'rebuild' && j.conclusion === 'success'),
    'Previous merge did not pass the release gate',
  )
}

async function main(mode) {
  const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'))
  if (mode === 'preview') {
    const pr = event.pull_request
    const input = candidate({
      base: pr.base.sha,
      head: pr.head.sha,
      author: pr.user.login,
      authorId: pr.user.id,
      number: event.number,
    })
    assert.equal(git('rev-parse', 'HEAD'), input.base)
    assert.equal(
      git('rev-parse', 'FETCH_HEAD'),
      input.head,
      'PR changed during fetch',
    )
    assert.equal(
      git('merge-base', input.base, input.head),
      input.base,
      'Update branch from main',
    )
    unchangedWorkflows(input.base, input.head, git)
    output(input)
    return
  }
  if (mode === 'name') {
    const pr = event.pull_request
    output({
      name: previewName(
        {
          base: pr.base.sha,
          head: pr.head.sha,
          author: pr.user.login,
          authorId: pr.user.id,
          number: event.number,
        },
        release(),
      ),
    })
    return
  }
  assert(['authorize', 'verify'].includes(mode))
  const { base, head, after } = mergedCandidate(
    event,
    (await api('git/ref/heads/main')).object.sha,
    git,
  )
  await trustedBase(base, process.env.MARKETPLACE_BASELINE, api)
  const prs = (await api(`commits/${after}/pulls?per_page=100`)).filter(
    (p) => p.merge_commit_sha === after,
  )
  assert.equal(prs.length, 1, 'Expected one merged PR')
  const path = `pulls/${prs[0].number}`
  const pr = await api(path)
  const reviews = await api(path + '/reviews?per_page=100')
  const runs = await api(
    `actions/workflows/preview.yml/runs?event=pull_request&head_sha=${head}&per_page=100`,
  )
  const run = runs.workflow_runs[0]
  assert(run, 'No PR preview')
  checkRun(run, head, pr.merged_at)
  const input = approved(
    pr,
    reviews,
    process.env.MARKETPLACE_REVIEWER_IDS || '',
    after,
    base,
    head,
    run.updated_at,
  )
  if (mode === 'authorize') return output(input)
  const artifacts = await api(`actions/runs/${run.id}/artifacts?per_page=100`)
  const manifest = release()
  successfulPreview(run, artifacts.artifacts, input, manifest, pr.merged_at)
  output({ revision: head, digest: manifest.digest })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await main(process.argv[2])
