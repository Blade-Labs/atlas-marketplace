// The files a user chose to keep in this browser. The key of an app's first file is the app's
// id. Another one has more after it, such as decision-stripe.
let folder = Object.create(null)
function currentFiles() {
  try {
    const files = JSON.parse(localStorage.atlasFiles || '{}')
    if (
      !files ||
      Array.isArray(files) ||
      typeof files !== 'object' ||
      Object.entries(files).some(
        ([key, val]) => typeof val !== 'string' || !/^[a-z0-9-]+$/.test(key),
      )
    )
      return null
    return Object.assign(Object.create(null), files)
  } catch {
    return null
  }
}
// Which app made a file and when it was saved. Files from before this record have none: their
// key is the app's id, and nobody knows their date.
function fileDetails() {
  try {
    const all = JSON.parse(localStorage.atlasDetails || '{}')
    return Object.assign(Object.create(null), all)
  } catch {
    return Object.create(null)
  }
}
const appOf = (key) => {
  const app = fileDetails()[key]?.app
  return typeof app == 'string' ? app : key
}
// Saves a text, or removes the file when there is no text. `expected` is what the caller
// believes is stored now.
function saveFile(key, body, expected, app = appOf(key)) {
  const files = currentFiles()
  if (!files) return 'unavailable'
  if (files[key] !== expected) return 'stale'
  const details = fileDetails()
  const before = localStorage.atlasDetails
  if (body == null) {
    delete files[key]
    delete details[key]
  } else {
    files[key] = body
    details[key] = { app, at: Date.now() }
  }
  try {
    localStorage.atlasDetails = JSON.stringify(details)
    localStorage.atlasFiles = JSON.stringify(files)
    if (currentFiles()?.[key] !== files[key]) return 'stale'
    folder = files
    return 'saved'
  } catch {
    if (before !== undefined) localStorage.atlasDetails = before
    return 'unavailable'
  }
}
folder = currentFiles() || Object.create(null)
