// Which committed pictures may still be shown. Each was made from an app's words, and a file of
// hashes beside the pictures records which words. When the words have changed, the page does
// without the picture until a maintainer makes it again. A contribution never has to wait for it.
import { readFileSync } from 'node:fs'
import { sha } from './manifest.mjs'
import { generalPicture, shareCard } from './pages.mjs'
import { twoWidths } from './results.mjs'

const recorded = (folder) =>
  JSON.parse(readFileSync('web/' + folder + '/sources.json', 'utf8'))
export const recordedCards = () => recorded('share')
export const recordedResults = () => recorded('results')

// The apps that have a share picture of their own.
export const pictured =
  'company customer decision design interview jobs offer problem product voice'.split(
    ' ',
  )
export const cardHash = (app) => sha(shareCard(app))
export const sharePicture = (app, cards = recordedCards()) =>
  Object.hasOwn(cards, app.id) && cards[app.id] === cardHash(app)
    ? 'share/' + app.id + '.png'
    : generalPicture

// The apps whose finished example is shown as a picture taken from the app.
export const photographed = ['design', ...twoWidths]
export const resultHash = (app, example) =>
  sha(JSON.stringify([app.fields, example]))
export const resultIsCurrent = (app, example, results = recordedResults()) =>
  !photographed.includes(app.id) || results[app.id] === resultHash(app, example)
