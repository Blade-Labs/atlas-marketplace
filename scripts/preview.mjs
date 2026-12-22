// Static, loopback-only preview of the last successful build. Never serves repo sources.
import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { extname } from 'node:path'
import { sha } from '../publisher/manifest.mjs'
const receipt = readFileSync('dist/release.json')
const { files, digest } = JSON.parse(receipt)
if (sha(JSON.stringify(files)) !== digest)
  throw Error('Invalid release receipt')
const assets = new Map([['/release.json', receipt]])
for (const [path, hash] of Object.entries(files)) {
  if (!/^[a-zA-Z0-9._/-]+$/.test(path) || path.includes('..'))
    throw Error('Bad release path')
  const data = readFileSync('dist/' + path)
  if (sha(data) !== hash) throw Error('Rebuild before previewing ' + path)
  assets.set('/' + path, data)
}
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.md': 'text/plain; charset=utf-8',
  '.zip': 'application/zip',
  '.png': 'image/png',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8',
}
const port = Number(process.env.PORT || 43319)
createServer((req, res) => {
  const path = req.url.split('?')[0]
  const file = path.endsWith('/') ? path + 'index.html' : path
  const data = assets.get(file)
  if (
    !data ||
    req.method !== 'GET' ||
    !['127.0.0.1:' + port, 'localhost:' + port].includes(req.headers.host)
  )
    return res.writeHead(404).end()
  res.writeHead(200, {
    'Content-Type': types[extname(file)] || 'text/plain',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store',
    'Referrer-Policy': 'no-referrer',
    'Content-Security-Policy':
      "default-src 'self'; connect-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data:; form-action 'none'; base-uri 'none'; frame-ancestors 'self'",
  })
  res.end(data)
}).listen(port, '127.0.0.1', () =>
  console.log('Loopback preview on port', port, 'for', digest),
)
