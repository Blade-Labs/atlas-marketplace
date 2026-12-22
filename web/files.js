// The files a user chose to keep in this browser, by app.
let folder = Object.create(null)
// The same files as this page last knew them. Only this page's own saves change it, so an
// edit made in another tab is noticed instead of being replaced.
let known = folder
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
function saveFile(id, body, expected) {
  let fresh = currentFiles()
  if (!fresh) return 'unavailable'
  if (fresh[id] !== expected) return 'stale'
  const next = Object.assign(Object.create(null), fresh)
  if (body == null) delete next[id]
  else next[id] = body
  try {
    localStorage.atlasFiles = JSON.stringify(next)
    if (currentFiles()?.[id] !== next[id]) return 'stale'
    folder = next
    known = next
    return 'saved'
  } catch {
    return 'unavailable'
  }
}
folder = currentFiles() || Object.create(null)
known = folder
