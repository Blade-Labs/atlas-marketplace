// Writes the marketplace page into page/site/: cards.json, index.html and the pictures.
// What is shown, in which order and how, is decided in page/marketplace.json.
//
//   node page/build.mjs           write
//   node page/build.mjs --check   say whether what is in the repository is up to date
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { cardsOf, problemsOfCard } from './site/cards.js'

const here = dirname(fileURLToPath(import.meta.url))
const appsFolder = join(here, '../claude-apps')
const site = join(here, 'site')

const readJson = (file, name) => {
  try {
    return JSON.parse(readFileSync(file, 'utf8'))
  } catch (error) {
    throw new Error(`${name}: ${error.code === 'ENOENT' ? 'does not exist' : error.message}`, { cause: error })
  }
}

/** The cards to show: each line of marketplace.json, with an app's own app.json filled in. */
export function readCards(list = readJson(join(here, 'marketplace.json'), 'page/marketplace.json')) {
  const problems = []
  const cards = list
    .filter((line) => !line.hidden)
    .map((line) => {
      if (!line.app) return line
      const name = `claude-apps/${line.app}/app.json`
      const app = readJson(join(appsFolder, line.app, 'app.json'), name)
      if (app.id !== line.app) problems.push(`${name}, id: must be the name of the folder`)
      for (const picture of app.pictures ?? [])
        if (!existsSync(join(appsFolder, line.app, picture))) problems.push(`${name}, pictures: ${picture} does not exist`)
      // Permissions are for reviewers. The page does not show them.
      const { permissions: _, ...shown } = app
      return { ...shown, size: line.size ?? 'wide', colour: line.colour ?? 'lime' }
    })
  for (const card of cards)
    problems.push(...problemsOfCard(card).map((problem) => `${card.id ?? card.soon ?? 'a card'}, ${problem}`))
  if (problems.length) throw new Error(problems.join('\n'))
  return cards
}

/** The generated files of the page, as text by file name. */
export function render(cards) {
  const html = cardsOf(cards, (app, picture) => `apps/${app.id}/${picture}`)
  const list = JSON.stringify(cards).replaceAll('<', '\\u003c')
  return {
    'cards.json': `[\n${cards.map((card) => `  ${JSON.stringify(card)}`).join(',\n')}\n]\n`,
    'index.html': readFileSync(join(here, 'template.html'), 'utf8')
      .replace('<!-- cards -->', () => html)
      .replace('<!-- list -->', () => list),
  }
}

const picturesOf = (cards) =>
  cards.flatMap((card) =>
    (card.pictures ?? []).map((picture) => ({
      from: join(appsFolder, card.id, picture),
      to: join(site, 'apps', card.id, picture),
    })),
  )

function write(cards) {
  rmSync(join(site, 'apps'), { recursive: true, force: true })
  for (const { from, to } of picturesOf(cards)) {
    mkdirSync(dirname(to), { recursive: true })
    copyFileSync(from, to)
  }
  for (const [name, text] of Object.entries(render(cards))) writeFileSync(join(site, name), text)
}

/** Files in page/site that differ from what the build would write. */
export function outdated(cards) {
  const texts = Object.entries(render(cards))
    .filter(([name, text]) => !existsSync(join(site, name)) || readFileSync(join(site, name), 'utf8') !== text)
    .map(([name]) => name)
  const pictures = picturesOf(cards)
    .filter(({ from, to }) => !existsSync(to) || !readFileSync(to).equals(readFileSync(from)))
    .map(({ to }) => to.slice(site.length + 1))
  return [...texts, ...pictures]
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const cards = readCards()
    if (process.argv[2] !== '--check') write(cards)
    const old = outdated(cards)
    if (old.length) throw new Error(`Run "node page/build.mjs" and commit page/site. Out of date: ${old.join(', ')}`)
    console.log(`${cards.length} cards on the page`)
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
