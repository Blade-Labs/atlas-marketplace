// Where the site will live and whether search engines may list it.
// The address is a proposal and is not live yet.
import { requireThat } from './manifest.mjs'

const proposedOrigin = 'https://marketplace.bladelabs.io'

export function siteSettings(env = process.env) {
  // The same value that the release checks against the approved origin.
  const address = (env.MARKETPLACE_ORIGIN || proposedOrigin).replace(/\/$/, '')
  requireThat(
    /^https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(address),
    'MARKETPLACE_ORIGIN must be a plain HTTPS origin',
  )
  // Private unless the release says otherwise. Anything but the exact word stays private.
  return { address, listed: env.MARKETPLACE_VISIBILITY === 'public' }
}
