// The cards are already in the page. If GitHub has a newer list, show that one: a new app, another
// order or a hidden app needs no new version of the website. Without GitHub the page stays as it is.
import { cardsOf, problemsOfCard } from './cards.js'

const REPOSITORY = 'https://raw.githubusercontent.com/Blade-Labs/atlas-marketplace/main'

async function showNewerList() {
  const shown = JSON.parse(document.getElementById('list').textContent)
  const answer = await fetch(`${REPOSITORY}/page/site/cards.json`, { signal: AbortSignal.timeout(6000) })
  if (!answer.ok) return
  const list = await answer.json()
  if (!Array.isArray(list) || JSON.stringify(list) === JSON.stringify(shown)) return
  const cards = list.filter((card) => problemsOfCard(card).length === 0)
  if (cards.length === 0) return
  document.getElementById('cards').innerHTML = cardsOf(
    cards,
    (app, picture) => `${REPOSITORY}/claude-apps/${app.id}/${picture}`,
  )
}

showNewerList().catch(() => {})
