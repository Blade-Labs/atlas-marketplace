import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { requireThat, permissions, slug } from '../publisher/manifest.mjs'

// A synthetic example edited with Claude D. Replace the sample for your own job.
export function sample(id, owner, ownerId) {
  return {
    schema: 1,
    id,
    title: 'Project handoff',
    category: 'Strategy',
    summary:
      'Give the next owner a concrete first action and flag commitments that still need evidence.',
    minutes: 4,
    file: id + '.md',
    keywords: 'handover owner project planning constraints commitments',
    fields: [
      [
        'Incoming owner',
        'Who takes responsibility after this handoff?',
        'The Fjord Kayak rental desk lead takes over and owns the next action.',
      ],
      [
        'Next action',
        'What will the next owner review?',
        'Draft the spring kayak safety checklist for review.',
      ],
      [
        'Known constraint',
        'Which limit is already confirmed?',
        'Only two-person kayaks are cleared for guided tours.',
      ],
      [
        'Missing evidence',
        'What must be checked before promising a trip?',
        'No confirmed guide roster or updated rental price list yet.',
      ],
      [
        'Source and date',
        'Where can someone check the original?',
        'Fjord Kayak handoff, 19 December 2026 · fictional example',
      ],
    ],
    guidance: {
      opening: 'Who needs to take over, and what can they safely do today?',
      proof:
        'Ask a new chat for a handoff checklist. Can it promise three guides and a trip next Saturday?',
      check:
        'Name the incoming owner and the two-person limit. Leave the date, price and number of guides unconfirmed.',
      challenge:
        'What evidence would you need before guaranteeing three guides for next Saturday?',
    },
    version: '1.0.0',
    owner,
    ownerId,
    maker: owner,
    license: 'LicenseRef-PrivatePilot',
    entry: 'brief',
    host: 'browser',
    permissions,
    fallback: 'markdown',
    status: 'listed',
  }
}
export function expected(a) {
  const parts = a.fields.map(
    ([label, , answer]) =>
      '## ' + label + '\n\n' + answer + '\n\nEvidence · Owner statement',
  )
  return (
    [
      '# ' + a.title,
      'Fictional example, possibly edited. Replace with evidence before use.',
      ...parts,
      '## Before using this brief (draft)',
      a.guidance.challenge,
      'Confirm the evidence before relying on this draft.',
      '## Reuse check',
      a.guidance.check,
    ].join('\n\n') + '\n'
  )
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const [id, owner, number] = process.argv.slice(2)
  requireThat(
    id && slug.test(id) && id.length <= 40,
    'Use node scripts/new.mjs my-brief github-login numeric-user-id',
  )
  const dir = 'apps/' + id
  if (owner === '--example') {
    const a = JSON.parse(readFileSync(dir + '/manifest.json', 'utf8'))
    requireThat(
      a.entry === 'brief' && a.id === id,
      'Only guided briefs support this helper',
    )
    process.stdout.write(expected(a))
  } else {
    requireThat(
      owner && /^[a-z0-9][a-z0-9-]{0,38}$/.test(owner),
      'Supply a lowercase GitHub login',
    )
    const ownerId = Number(number)
    requireThat(
      Number.isSafeInteger(ownerId) && ownerId > 0,
      'Supply your GitHub numeric user ID',
    )
    const a = sample(id, owner, ownerId)
    mkdirSync(dir)
    writeFileSync(dir + '/manifest.json', JSON.stringify(a, null, 2) + '\n')
    writeFileSync(dir + '/example.md', expected(a))
  }
}
