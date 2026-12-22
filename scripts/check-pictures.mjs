// Says which committed pictures no longer match the words they were made from. The site stays
// correct without them, so this reports and never fails a contribution.
import { loadDirectory } from '../publisher/manifest.mjs'
import {
  cardHash,
  pictured,
  recordedCards,
  resultIsCurrent,
  sharePicture,
} from '../publisher/pictures.mjs'
import { generalPicture } from '../publisher/pages.mjs'

const listed = loadDirectory('.').filter(({ app }) => app.status === 'listed')
const results = listed.filter(
  ({ app, example }) => !resultIsCurrent(app, example),
)
const cards = listed.filter(
  ({ app }) =>
    pictured.includes(app.id) && sharePicture(app) === generalPicture,
)
const report = (names, script) =>
  names.length &&
  console.log(
    'Out of date: ' +
      names.join(', ') +
      '. A maintainer runs node ' +
      script +
      ', looks at the pictures and commits them.',
  )
report(
  results.map(({ app }) => 'the result of ' + app.id),
  'scripts/app-pictures.mjs',
)
report(
  [
    ...(recordedCards().general === cardHash() ? [] : ['general']),
    ...cards.map(({ app }) => app.id),
  ].map((name) => 'share/' + name + '.png'),
  'scripts/share-pictures.mjs',
)
console.log('Pictures checked.')
