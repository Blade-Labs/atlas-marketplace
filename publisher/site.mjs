// Where the site will live and whether search engines may list it.
// The address is a proposal and is not live yet.
import { requireThat } from './manifest.mjs'

export const proposedAddress = 'https://marketplace.bladelabs.io'

export function siteSettings(env = process.env) {
  const address = (env.MARKETPLACE_URL || proposedAddress).replace(/\/+$/, '')
  requireThat(
    /^https?:\/\/[a-z0-9.-]+(?::\d+)?(?:\/[\w.-]+)*$/i.test(address),
    'MARKETPLACE_URL must be a plain web address',
  )
  // Private unless the release says otherwise. Anything but the exact word stays private.
  return { address, listed: env.MARKETPLACE_VISIBILITY === 'public' }
}
