// The opening picture of an app's page. Two apps draw a scene of their own, taken from the
// app by scripts/app-pictures.mjs. The others get the drawing in web/art.js.
import { readFileSync } from 'node:fs'
import { opening, tone } from '../web/art.js'

const read = (id) => readFileSync('publisher/scenes/' + id + '.svg', 'utf8')
// Each crop names the part of the scene to show, and which part stays when space is short.
const scenes = {
  customer: {
    drawing: read('customer'),
    sky: '#cfe8df',
    cardGround: '#cfe8df',
    page: ['0 50 960 300', 'xMidYMax'],
    card: ['-22 60 552 290', 'xMaxYMax'],
    buyer: ['190 84 200 250', 'xMidYMin'],
  },
  decision: {
    drawing: read('decision'),
    sky: '#fbe9c8',
    cardGround: '#dde3bf',
    page: ['0 0 1200 510', 'xMidYMid'],
    card: ['-420 122 1000 460', 'xMaxYMid'],
  },
}
export function scene(id, crop) {
  const {
    drawing,
    [crop]: [box, align],
  } = scenes[id]
  return `<svg viewBox="${box}" preserveAspectRatio="${align} slice" aria-hidden="true">${drawing}</svg>`
}
const hasScene = (id) => Object.hasOwn(scenes, id)
export const pagePicture = (id, side) =>
  hasScene(id) ? scene(id, 'page') : opening(id, side)
export const cardPicture = (id) =>
  hasScene(id) ? scene(id, 'card') : opening(id, 'right')
// What each picture fades into behind the words.
export const sky = (id) => (hasScene(id) ? scenes[id].sky : tone(id))
export const cardGround = (id) =>
  hasScene(id) ? scenes[id].cardGround : tone(id)
