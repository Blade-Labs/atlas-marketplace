// Writes HTML in which every value is escaped unless it was itself made here.
// Listing text comes from contributors, so no page builds markup by joining strings.
import { esc } from '../web/markup.js'

class Markup {
  constructor(text) {
    this.text = text
  }
  toString() {
    return this.text
  }
}
function write(value) {
  if (value instanceof Markup) return value.text
  if (Array.isArray(value)) return value.map(write).join('')
  if (value == null || value === false) return ''
  return esc(value)
}
// Only for markup from this repository: the drawings in web/art.js and web/markup.js.
export const trusted = (text) => new Markup(text)
export const html = (parts, ...values) =>
  new Markup(parts.reduce((all, part, i) => all + write(values[i - 1]) + part))
