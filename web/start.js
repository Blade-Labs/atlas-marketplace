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
// The texts that were replaced since the message was last closed, the newest at the end.
let replaced = []
function kept(key, text, before) {
  last = { key, text }
  const isUpdate = before !== undefined && before !== text
  if (isUpdate) replaced.push({ key, text: before })
  if (modal.open) modal.close()
  frame.contentWindow.postMessage({ kind: 'atlas-kept' }, location.origin)
  const { file } = savedAs(app, key)
  tell(
    isUpdate
      ? file + ' is updated in My files.'
      : file + ' is in My files, in this browser only.',
  )
}
// The message stays until the user closes it. While it holds a replaced text, that text can
// still be brought back as a file of its own.
function tell(message) {
  counts()
  const note = $('#said')
  const earlier = replaced.at(-1)
  note.innerHTML = `<span>${esc(message)}</span>${earlier ? `<button id="keepEarlier">Keep the earlier ${esc(savedAs(app, earlier.key).file)} too</button>` : ''}<button id="openFolder">Open My files</button><button class="close" aria-label="Close this message">${icon('x')}</button>`
  $('#openFolder').onclick = showFolder
  $('#said .close').onclick = () => {
    replaced = []
    note.innerHTML = ''
  }
  if (earlier) $('#keepEarlier').onclick = () => bringBack(earlier)
}
function bringBack({ key, text }) {
  const copy = keepBeside(app, text)
  if (copy) {
    replaced.pop()
    const { file, path } = savedAs(app, copy)
    const name = app.entry === 'design' ? path : file
    tell('The earlier one is in My files too, as ' + name + '.')
  } else {
    download(savedAs(app, key).file, text)
    tell('This browser could not keep the earlier one, so it was downloaded.')
  }
  $('#openFolder').focus()
}
$('#folder').onclick = (e) => {
  e.preventDefault()
  showFolder()
}
counts()
