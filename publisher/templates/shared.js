// Shared by every template: how a file leaves an app, how user text enters a file, how unsaved
// answers are protected, and how an app fits into its page in the Marketplace.

// How a finished file leaves an app. Every template uses this and nothing else.
// In the browser it asks for a download. In the Claude edition the page runs inside Claude,
// where ordinary downloads are blocked, so it uses Claude's own save prompt instead.
// `ok` means the file was handed over. It never means a folder has synced.
const atlasSave = (() => {
  const claude = 'HOST_EDITION' === 'claude'
  const ready = claude
    ? Promise.resolve(window.claude?.use('downloads')).catch(() => null)
    : null
  async function download(name, text) {
    if (claude) {
      const host = await ready
      if (!host)
        return { ok: false, message: 'This view cannot save files. Copy the text instead.' }
      try {
        await host.save({ filename: name, data: text })
        return { ok: true, message: name + ' was handed to your device.' }
      } catch (error) {
        return {
          ok: false,
          message:
            error?.code === 'declined'
              ? 'Nothing was saved. Your text is still here.'
              : 'Claude could not save the file here. Copy the text instead.',
        }
      }
    }
    try {
      const link = document.createElement('a')
      link.href = URL.createObjectURL(
        new Blob([text], { type: 'text/markdown;charset=utf-8' }),
      )
      link.download = name
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 30000)
      return { ok: true, message: 'Download requested. Look for ' + name + ' in your downloads.' }
    } catch {
      return { ok: false, message: 'Your browser blocked the download. Copy the text instead.' }
    }
  }
  return { edition: claude ? 'claude' : 'browser', download }
})()

// Text from a user may span lines, but it must stay inside its own answer. A line that Markdown
// would read as a heading, a rule or a code fence is escaped, so it cannot start a new section.
const atlasText = {
  inside: (text) =>
    String(text).replace(/^([ \t]*)(?=#{1,6}(?:\s|$)|```|~~~|=+[ \t]*$|-{2,}[ \t]*$)/gm, '$1\\'),
}

// Answers live only in this page. Ask before they are lost to a reload, a closed tab or a link.
const atlasUnsaved = {
  warnWhile: (hasUnsaved) =>
    addEventListener('beforeunload', (event) => {
      if (hasUnsaved()) event.preventDefault()
    }),
}

// In the Marketplace an app runs in a frame. The page around it has a header of its own.
const atlasInside = (() => {
  if (window.parent === window || window.name !== 'atlas-marketplace-local') return false
  try {
    return /^https?:$/.test(location.protocol) && parent.location.origin === location.origin
  } catch {
    return false
  }
})()
if (atlasInside) {
  document.querySelector('header').remove()
  document.body.style.paddingTop = '1rem'
}

// Shows the button that saves the finished text to My Atlas. The page around the app does the
// saving, and asks the user first when a different file is there. `kept` runs once it is saved.
function atlasKeep(button, text, kept) {
  if (!atlasInside) return
  button.hidden = false
  button.onclick = () =>
    parent.postMessage({ kind: 'atlas-review', id: app.id, text: text() }, location.origin)
  addEventListener('message', (event) => {
    if (event.source === parent && event.origin === location.origin && event.data?.kind === 'atlas-kept') kept()
  })
}

// Copies a field or a passage, and says so on the button that was pressed.
async function atlasCopy(source, button) {
  const label = (button.dataset.label ??= button.textContent)
  try {
    await navigator.clipboard.writeText(source.value ?? source.innerText)
    button.textContent = 'Copied'
  } catch {
    if (source.select) source.select()
    else getSelection().selectAllChildren(source)
    button.textContent = 'Selected, now copy it'
  }
  setTimeout(() => (button.textContent = label), 2500)
}
