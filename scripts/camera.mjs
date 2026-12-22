// Opens one page in the shared browser when CDP_URL names it, or in a browser of its own.
import { chromium } from 'playwright-core'

export async function onPage(options, work) {
  const shared = process.env.CDP_URL
  const browser = shared
    ? await chromium.connectOverCDP(shared)
    : await chromium.launch({
        executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
      })
  const context = await browser.newContext({ colorScheme: 'light', ...options })
  const page = await context.newPage()
  await work(page).finally(() => context.close())
  // The shared browser belongs to everyone on the machine, so only this script stops.
  if (shared) process.exit(0)
  await browser.close()
}
