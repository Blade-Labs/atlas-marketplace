// The page an app runs on. The app fills the page inside a frame. It can only hand this page
// the finished text, and the user reads that text here before anything is saved.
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
  review(app, text, {
    expected: known[appId],
    backLabel: 'Back to the app',
    back: () => modal.close(),
  })
})
$('#folder').onclick = (e) => {
  e.preventDefault()
  showFolder()
}
counts()
