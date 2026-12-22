// The page an app runs on. The app fills the page inside a frame. It can only hand this page
// the finished text, which the user has just read there. This page keeps it in My Atlas.
const { app: appId } = document.documentElement.dataset
const frame = $('iframe')
const app = byId(appId)
const longest = 300000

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
      '<p>This text is too long for My Atlas. Download it instead.</p>',
    )
    return
  }
  const back = () => modal.close()
  if (!keep(app, text, { kept, back }))
    dialog('Not saved', `<p>${cannotKeep}</p>`)
})
function kept() {
  if (modal.open) modal.close()
  counts()
  frame.contentWindow.postMessage({ kind: 'atlas-kept' }, location.origin)
  const note = $('#said')
  note.innerHTML = `<span>${esc(app.file)} is in My Atlas, in this browser only.</span><button id="openFolder">Open My Atlas</button><button class="close" aria-label="Close this message">${icon('x')}</button>`
  $('#openFolder').onclick = showFolder
  $('#said .close').onclick = () => (note.innerHTML = '')
}
$('#folder').onclick = (e) => {
  e.preventDefault()
  showFolder()
}
counts()
