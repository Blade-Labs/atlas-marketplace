// The page an app runs on. The app fills the page inside a frame. It can only hand this page
// the finished text, which the user has just read there. This page keeps it in My files.
const { app: appId } = document.documentElement.dataset
const frame = $('iframe')
const app = byId(appId)
const longest = 300000
// The file that was saved last from this page.
let last
// Starting over in the app starts another file, however much its words are like the last one.
function watchForNewStart() {
  frame.contentDocument.addEventListener('click', (e) => {
    if (e.target.closest?.('#reset, #example')) last = undefined
  })
}
watchForNewStart()
frame.addEventListener('load', watchForNewStart)

window.addEventListener('message', (e) => {
  if (e.source !== frame.contentWindow || e.origin !== location.origin) return
  const { kind, id, text } = e.data ?? {}
  if (
    kind !== 'atlas-review' ||
    id !== appId ||
    typeof text !== 'string' ||
    !text.trim()
  )
    return
  if (text.length > longest) {
    dialog(
      'Too long to save here',
      '<p>This text is too long for My files. Download it instead.</p>',
    )
    return
  }
  const back = () => modal.close()
  // An edit of the file saved a moment ago goes to the same place. The user may also have
  // pasted something else over it, which is a file of its own.
  const same = last && isEditOf(app, last.text, text)
  const { key, text: opened } = same ? last : {}
  if (!keep(app, text, { key, opened, kept, back }))
    dialog('Not saved', `<p>${cannotKeep}</p>`)
})
function kept(key, text) {
  last = { key, text }
  if (modal.open) modal.close()
  counts()
  frame.contentWindow.postMessage({ kind: 'atlas-kept' }, location.origin)
  const note = $('#said')
  note.innerHTML = `<span>${esc(savedAs(app, key).file)} is in My files, in this browser only.</span><button id="openFolder">Open My files</button><button class="close" aria-label="Close this message">${icon('x')}</button>`
  $('#openFolder').onclick = showFolder
  $('#said .close').onclick = () => (note.innerHTML = '')
}
$('#folder').onclick = (e) => {
  e.preventDefault()
  showFolder()
}
counts()
