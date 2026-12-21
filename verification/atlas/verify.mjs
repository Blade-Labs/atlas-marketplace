import {
  startBeamLibrary,
  listBeamTools,
  connectBeamReader,
} from './src/packages/atlas-library-engine/benchmark/beam-library.mjs'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { createHash, randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'
import { setTimeout as wait } from 'node:timers/promises'
const sha = (data) => createHash('sha256').update(data).digest('hex')
const output = process.argv[3]
const verified = new Map()
const signal = AbortSignal.timeout(240000)
const library = await startBeamLibrary({
  engine: 'src/dist/bin/engine',
  directory: process.cwd(),
  chunks: [
    [
      {
        role: 'user',
        content:
          'Synthetic Fjord Kayak reference: morning equipment reservation.',
      },
    ],
  ],
  mode: 'source',
  setupSignal: signal,
})
try {
  const { workspaceId, url, token } = library
  const names = (await listBeamTools(url, token, signal)).map((t) => t.name)
  const fresh = async () => {
    const c = await connectBeamReader(url, token, signal)
    return (name, args = {}) => c(name, { workspaceId, ...args })
  }
  const call = await fresh()
  const idx = await call('atlas_index')
  const fetchFile = (read, address) => read('atlas_fetch', { address })
  const seed = await fetchFile(call, 'sources/shard-1.md')
  assert.match(seed.content, /morning equipment/)
  const report = {
    revision: '092efaa7b05487287d6b847319b204e0c60c973a',
    transport: 'Desktop loopback HTTP MCP',
    names,
    indexHash: idx.indexHash,
    seed: seed.sha256,
    results: [],
  }
  const samples = [
    [
      'customer.md',
      'sources/customer.md',
      'paddler',
      '106f54aa1b3ba0742293083c59d1241a767f9768efba16d52f47bb7185b7fd33',
    ],
    [
      'product.md',
      'sources/product.md',
      'Kayak',
      '24991aad4d7551a62c2fe4cce24e279f6926f6281cd7ae857ccce520b78f4854',
    ],
    [
      'SKILL.md',
      '.agents/skills/brand-design/SKILL.md',
      null,
      'c56d269d5c5c8e8ba4e18a7f1e8505ce837f1b1910a2910c9833d3f2c9f6e181',
    ],
  ]
  if (process.argv[4] === '--journey')
    samples.push(
      [
        'company.md',
        'sources/company.md',
        'Bergen',
        '9b7c6a1a438ff93edf8b45fdde6f429739f2344c1b8e33dd9e39412041c534fa',
      ],
      [
        'decision.md',
        'sources/decision.md',
        'weekend',
        '9c1b24fde0313d9a5895a6e1b61ff9f4e972bf96e34c2f19aee01fc5bca3f389',
      ],
    )
  if (process.argv[4] === '--handoff')
    samples.push([
      'project-handoff.md',
      'sources/project-handoff.md',
      'roster',
      '93f66f2c9c34600ce6538e488f40707e25a7be3c69320b7fb0ae5426bb29e367',
    ])
  for (const [file, path, query, digest] of samples.reverse()) {
    const content = readFileSync(process.argv[2] + '/' + file, 'utf8')
    assert.equal(sha(content), digest)
    const tool = query ? 'atlas_write' : 'atlas_write_instructions'
    assert(names.includes(tool))
    const write = (session, body, expectedSha) =>
      session(tool, {
        message: 'Synthetic verification of ' + file,
        ...(query ? { operationId: randomUUID() } : {}),
        changes: [{ op: 'write', path, content: body, expectedSha }],
      })
    const saved = await write(call, content)
    assert.equal(saved.status, 'published')
    assert.equal(saved.changes[0].sha, digest)
    const other = await fresh()
    const read = await fetchFile(other, path)
    assert.equal(read.content, content)
    assert.equal(read.sha256, digest)
    verified.set(file, read.content)
    const row = {
      file,
      path,
      tool,
      digest,
      bytes: Buffer.byteLength(content),
      commit: saved.commit,
      freshRead: true,
    }
    console.log(row)
    if (query) {
      for (let i = 0; i < 30; i++) {
        const search = await other('atlas_search', { query })
        const hit = search.passages?.find((p) => p.path === path)
        if (hit) {
          row.version = hit.versionRef
          break
        }
        await wait(1000)
      }
      assert.match(row.version, /^sha256:[0-9a-f]{64}$/)
      const passage = await other('atlas_fetch', {
        path,
        versionRef: row.version,
        representation: 'source-text',
        start: 0,
      })
      assert.ok(passage.text.toLowerCase().includes(query.toLowerCase()))
    } else {
      const index = await other('atlas_index')
      row.inIndex = index.markdown.includes('brand-design')
      row.inInstructions = JSON.stringify(index.instructions).includes(
        'brand-design',
      )
      assert(row.inInstructions)
    }
    const revised = content + '\nSynthetic second revision.\n'
    const updated = await write(other, revised, read.sha256)
    assert.equal(updated.changes[0].sha, sha(revised))
    row.updated = updated.commit
    const normalFetch = globalThis.fetch
    let refusal
    globalThis.fetch = async (...args) => {
      const response = await normalFetch(...args)
      const data = await response.clone().text()
      if (data.includes('isError')) refusal = data
      return response
    }
    try {
      await assert.rejects(write(call, content + '\nStale draft.\n', digest))
    } finally {
      globalThis.fetch = normalFetch
    }
    row.code = refusal?.match(
      /library-write-conflict|atlas-instructions-conflict/,
    )?.[0]
    assert.equal(
      row.code,
      query ? 'library-write-conflict' : 'atlas-instructions-conflict',
    )
    assert.match(refusal, /conflict/i)
    const after = await fetchFile(call, path)
    assert.equal(after.content, revised)
    row.staleRefused = true
    row.reFetched = after.sha256
    report.results.push(row)
  }
  if (output) {
    mkdirSync(output, { mode: 0o700 })
    for (const [file, text] of verified)
      writeFileSync(output + '/' + file, text, { mode: 0o600, flag: 'wx' })
  }
  writeFileSync('evidence.json', JSON.stringify(report, null, 2) + '\n')
} finally {
  await library.close()
}
