import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { requireThat } from './manifest.mjs'

// Empty by design for the private pilot. Changing policy requires platform review,
// including rights to website code, templates, branding, fonts and submitted text.
const policy = { origin: null, approvedLicenses: [] }
export function checkRights(listings, requested, grant = policy) {
  requireThat(
    typeof requested === 'string' &&
      /^https:\/\/[a-z0-9.-]+\.[a-z]+\/?$/.test(requested),
    'A dedicated HTTPS origin is required',
  )
  const url = new URL(requested)
  requireThat(
    url.origin === requested.replace(/\/$/, '') &&
      !url.hostname.endsWith('.github.io'),
    'Use a dedicated origin, not shared GitHub Pages storage',
  )
  requireThat(
    url.origin === grant.origin,
    'The domain and publisher assets require owner clearance',
  )
  for (const app of listings) {
    requireThat(
      app.license !== 'LicenseRef-PrivatePilot' &&
        grant.approvedLicenses.includes(app.license),
      'Listing lacks publication rights: ' + app.id,
    )
  }
  return url.origin
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  checkRights(
    JSON.parse(readFileSync('dist/catalog.json', 'utf8')),
    process.env.MARKETPLACE_ORIGIN,
  )
}
