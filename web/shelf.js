// My Atlas: keeping a file, opening it and choosing between two. Used by the front page and by every start page.
const $ = (s) => document.querySelector(s)
const modal = $('#modal')
const byId = (id) => apps.find((a) => a.id === id)
// Links work from the front page and from the pages under apps/.
const frontPage = document.documentElement.dataset.home ?? ''
const appPage = (id) =>
  frontPage.replace('index.html', '') + 'apps/' + id + '/index.html'

// Whether the open dialog holds text that the user changed and has not saved.
let hasEdits = () => false
const mayLeave = () =>
  !hasEdits() || confirm('Leave without your changes to this text?')
function closeDialog() {
  if (mayLeave()) modal.close()
}
modal.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || e.defaultPrevented) return
  e.preventDefault()
  closeDialog()
})
// The back gesture on a phone. A file picker inside the dialog sends the same event.
modal.addEventListener('cancel', (e) => {
  if (e.target === modal && !mayLeave()) e.preventDefault()
})
// This event comes late: by then the next dialog may be open, and that one keeps its warning.
modal.addEventListener('close', () => {
  if (!modal.open) hasEdits = () => false
})
window.addEventListener('beforeunload', (e) => {
  if (hasEdits()) e.preventDefault()
})

window.addEventListener('storage', (e) => {
  if (e.key === 'atlasFiles' || !e.key) {
    folder = currentFiles() || Object.create(null)
    counts()
    if (modal.open && $('#import')) showFolder()
  }
})
function counts() {
  const kept = Object.keys(folder).length
  $('#folder').innerHTML =
    icon('folder') + 'My Atlas' + (kept ? ' (' + kept + ')' : '')
}
function dialog(title, html) {
  hasEdits = () => false
  modal.innerHTML =
    '<div class="top row"><h2 id="modalTitle">' +
    esc(title) +
    '</h2><button class="close" aria-label="Close">' +
    icon('x') +
    '</button></div><div class="content">' +
    html +
    '<div role="status" class="feedback"></div></div>'
  $('.close').onclick = closeDialog
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
  $('.close').focus({ preventScroll: true })
}
function status(t) {
  if ($('.feedback')) $('.feedback').textContent = t
}
function download(file, body) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(
    body instanceof Blob
      ? body
      : new Blob([body], { type: 'text/markdown;charset=utf-8' }),
  )
  a.download = file
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
async function copy(t) {
  try {
    await navigator.clipboard.writeText(t)
    status('Copied.')
  } catch {
    status('Select the text and copy it yourself.')
  }
}

// Keeps a text in this browser. It asks only when that would replace a different file. `opened`
// is the saved text that the user was working on, which may be replaced without a question.
// `kept` runs once the text is saved and `back` when the user holds on to the saved file.
function keep(a, text, { opened, kept, back }) {
  const stored = currentFiles()?.[a.id]
  if (stored !== undefined && stored !== text && stored !== opened)
    chooseFile(a, stored, text, { kept, back })
  else if (saveFile(a.id, text, stored) === 'saved') kept()
  else return false
  return true
}
const cannotKeep =
  'This browser cannot keep files. Download your text before you close.'
// Both files, with the lines that only one of them has marked.
function chooseFile(a, stored, text, { kept, back }) {
  const marked = (body, other) => {
    const same = new Set(other.split('\n'))
    return body
      .split('\n')
      .map((x) => (same.has(x) ? esc(x) : `<mark>${esc(x)}</mark>`))
      .join('\n')
  }
  const side = (id, title, body, other, label, kind) =>
    `<section><h3>${title}</h3><pre tabindex="0" aria-label="${title}">${marked(body, other)}</pre><button id="${id}" class="${kind}">${label}</button></section>`
  dialog(
    'You already have ' + a.file,
    `<p>My Atlas holds one ${esc(a.file)}. Which one do you want to keep?</p><div class="two-files">
    ${side('keepStored', 'Saved before', stored, text, 'Keep the saved one', '')}
    ${side('keepNew', 'New', text, stored, 'Use the new one', 'primary')}</div>`,
  )
  // Starts each text at its first difference.
  modal.querySelectorAll('pre').forEach((pre) => {
    const first = pre.querySelector('mark')
    if (first) pre.scrollTop = first.offsetTop - pre.offsetTop - 40
  })
  // Text from an app is still in the app. Text from My Atlas is only here.
  hasEdits = () => back === showFolder
  $('#keepStored').onclick = back
  $('#keepNew').onclick = () => {
    if (!keep(a, text, { opened: stored, kept, back })) status(cannotKeep)
  }
}
// A file from My Atlas or from the user's computer, to read, change and keep.
function openFile(a, text, opened) {
  dialog(
    'Your ' + a.file,
    '<label class="field">Change anything you like<textarea class="output" spellcheck="false"></textarea></label><div class="row"><button id="back">Back to My Atlas</button><button id="copy">Copy</button><button id="dl">Download</button><button id="keep" class="primary">Save</button></div><details><summary>Keep it in Google Drive or OneDrive</summary><p>Choose a folder that your computer already syncs, or download the file and upload it yourself.</p><button id="picker">Choose a folder</button></details>' +
      atlasHelp(a) +
      reuseCheck(a),
  )
  $('.output').value = text
  bindPrompts()
  const value = () => $('.output').value
  hasEdits = () => value() !== text
  $('.output').oninput = () => {
    for (const id of ['keep', 'dl', 'picker', 'copy'])
      $('#' + id).disabled = !value().trim()
  }
  $('#back').onclick = () => {
    if (mayLeave()) showFolder()
  }
  $('#copy').onclick = () => copy(value())
  $('#dl').onclick = () => download(a.file, value())
  $('#picker').onclick = async () => {
    const control = $('#picker')
    control.disabled = true
    if (!window.showSaveFilePicker) {
      control.disabled = false
      status(
        'This browser cannot do that. Use Download and pick the folder there.',
      )
      return
    }
    try {
      const body = value(),
        handle = await showSaveFilePicker({ suggestedName: a.file })
      if ((await handle.getFile()).size) {
        status('This file already has content. Choose a new name.')
        return
      }
      const out = await handle.createWritable()
      await out.write(body)
      await out.close()
      status(
        (await (await handle.getFile()).text()) === body
          ? 'Saved in that folder. Check that your sync app has uploaded it.'
          : 'The saved file looks different. Open it and check.',
      )
    } catch (err) {
      status(
        err.name === 'AbortError'
          ? 'Nothing was saved.'
          : 'That folder could not be used. Use Download instead.',
      )
    } finally {
      control.disabled = false
    }
  }
  $('#keep').onclick = () => {
    const kept = () => {
      showFolder()
      status('Saved in this browser.')
    }
    if (!keep(a, value(), { opened, kept, back: showFolder }))
      status(cannotKeep)
  }
}
function atlasHelp(a) {
  return `<details><summary>Save it to your Atlas Library</summary>
    <p>For a chat that is already connected to Atlas. Download the file, attach it there and paste this text. The chat asks you before it saves anything.${a.entry === 'design' ? ' A design skill changes how your AI works from then on, so it asks separately.' : ''}</p>
    <pre>${esc(saveToAtlas(a))}</pre><button data-copy="before">Copy text</button></details>`
}
function reuseCheck(a) {
  return `<details class="reuse"><summary>Try the file in a new chat</summary>
    <p>Attach your file${a.id === 'decision' ? ' and the messages or notes it came from' : ''}, then paste this text.</p>
    <pre>${esc(reusePrompt(a))}</pre><button data-copy="before">Copy text</button>
    <p><b>A good answer</b> ${esc(a.guidance.check)}</p></details>`
}
function bindPrompts() {
  for (const button of modal.querySelectorAll('[data-copy]'))
    button.onclick = () => copy(button.previousElementSibling.textContent)
}
function firstFile() {
  const link = (id, label, kind) =>
    byId(id)
      ? '<a class="btn ' +
        kind +
        '" href="' +
        appPage(id) +
        '">' +
        label +
        '</a>'
      : ''
  return `<section class="note"><h3>Start with one file</h3>
    <p>Write down the one thing you keep repeating to your AI.</p>
    <p class="tabs">${link('company', 'Explain my company', 'primary')}
    ${link('decision', 'Record a decision', '')}</p></section>`
}
// A file can outlive its app. It stays here and can still be downloaded.
const unlisted = (id) => ({
  id,
  title: id + ' (no longer listed)',
  path: 'unlisted/' + id + '.md',
  file: id + '.md',
})
// The first words of a file, without its settings, headings and dates.
function glance(text) {
  const lines = text.replace(/^---\n[^]*?\n---\n/, '').split('\n')
  return lines
    .filter((x) => x.trim() && !/^(#|Evidence · |Fictional example)/.test(x))
    .join(' ')
    .slice(0, 180)
}
function savedSheet(a, path) {
  const button = (name, label) =>
    `<button data-${name}="${esc(a.id)}">${label}<span class="sr-only"> ${esc(a.file)}</span></button>`
  return `<section class="paper" style="--tone:${tone(a.id)}">
    <span class="paper-tab">${esc(a.file)}</span>
    <div class="paper-body"><h3>${esc(a.title)}</h3>
    ${a.entry === 'design' ? `<small id="skillPath">${esc(path)}</small>` : ''}
    <p>${esc(glance(folder[a.id]))}</p>
    <div class="row">${byId(a.id) ? button('edit', 'Open') : ''}${button('download', 'Download')}${button('remove', 'Remove')}</div></div></section>`
}
// One app to make next, picked by what is here already.
function nextFile(files) {
  const related = files.flatMap((a) => pointers[a.id]?.related ?? [])
  const next = [...related.map(byId), ...apps].find((a) => a && !folder[a.id])
  if (!next) return ''
  const { headline } = pointers[next.id]
  const words = headline === next.title ? next.summary : headline
  return `<a class="make-next" href="${appPage(next.id)}">${cover(next.id)}<span><b>Make next: ${esc(next.title)}</b>${esc(words)}</span></a>`
}
const driveFolder = `<details><summary>Use a folder you already have in Drive or OneDrive</summary>
    <p>This site cannot see your drive. If your chat is connected to it, paste this text there.</p>
    <pre>${esc(memoryFolder)}</pre><button id="setupMemory" data-copy="before">Copy text</button></details>`
const addFile = `<section class="add-file"><div><b>Add a file you downloaded here before</b><small>You can read it before it is saved.</small></div>
    <label class="btn">Choose a file<input type="file" id="import" accept=".md"></label></section>`
const skillChoice = (skill) =>
  `<p>Your design skill is packed as a draft, so nothing changes until you switch it on.</p>
  <label class="check"><input id="includeSkill" type="checkbox" autocomplete="off"><span>Switch it on for the folder I unzip into, at <code>${esc(skill.path)}</code>. I have read it.</span></label>`
const folderDownload =
  '<p><button id="zip" class="primary">Download folder (.zip)</button></p><p>Unzip it anywhere, then attach what you need to your next chat. <a href="' +
  frontPage +
  '#guide">When does Atlas help?</a></p>'

function showFolder() {
  counts()
  const files = Object.keys(folder).map((id) => byId(id) || unlisted(id))
  const skill = files.find((a) => a.entry === 'design')
  const zipPath = (a) =>
    a.entry === 'design' && !$('#includeSkill')?.checked
      ? 'skill-drafts/brand-design/SKILL.md'
      : a.path
  dialog(
    'My Atlas',
    '<p>The files you saved in this browser. Nobody else can see them. Download a copy too, so clearing your browser cannot lose them.</p>' +
      (files.length
        ? '<div class="papers">' +
          files.map((a) => savedSheet(a, zipPath(a))).join('') +
          '</div>' +
          (skill ? skillChoice(skill) : '') +
          folderDownload +
          nextFile(files)
        : firstFile()) +
      driveFolder +
      addFile,
  )
  bindPrompts()
  if (!currentFiles())
    status('This browser cannot keep files. Hold on to your downloads.')
  $('#import').onchange = async (e) => {
    const f = e.target.files[0]
    if (!f) return
    const a = apps.find((x) => x.file.toLowerCase() === f.name.toLowerCase())
    if (!a || f.size > 300000) {
      status('Choose a file made by one of these apps, with its original name.')
      return
    }
    const data = await f.text()
    if (!modal.open || !e.target.isConnected) return
    if (!data.trim()) {
      status('The file is empty.')
      return
    }
    openFile(a, data)
  }
  modal.querySelectorAll('[data-edit]').forEach((button) => {
    const id = button.dataset.edit
    button.onclick = () => openFile(byId(id), folder[id], folder[id])
  })
  modal.querySelectorAll('[data-download]').forEach((button) => {
    const { id, file } = files.find((a) => a.id === button.dataset.download)
    button.onclick = () => download(file, folder[id])
  })
  modal.querySelectorAll('[data-remove]').forEach((button) => {
    const id = button.dataset.remove
    button.onclick = () => {
      const { file } = files.find((a) => a.id === id)
      if (!confirm('Remove ' + file + ' from this browser?')) return
      if (saveFile(id, null, folder[id]) === 'saved') showFolder()
      else status('That did not work. Open My Atlas again and retry.')
    }
  })
  if (skill)
    $('#includeSkill').onchange = () => {
      $('#skillPath').textContent = zipPath(skill)
    }
  if (files.length)
    $('#zip').onclick = () =>
      download(
        'My-Atlas.zip',
        zip([
          ...files.map((a) => [zipPath(a), folder[a.id]]),
          [
            'README.md',
            '# My Atlas\n\n' +
              files.map((a) => '- ' + zipPath(a)).join('\n') +
              '\n\nRead only what is needed. Cite files and flag conflicts. Ask before changing anything. Review skills separately before use.\n',
          ],
        ]),
      )
}
// ZIP stored entries, UTF-8 filenames and contents.
function zip(files) {
  const enc = new TextEncoder(),
    parts = [],
    central = []
  const pack = (...nums) =>
    new Uint8Array(nums.flatMap((n) => [n & 255, (n >>> 8) & 255]))
  const wide = (n) => [n & 65535, n >>> 16]
  let pos = 0
  for (const [path, body] of files) {
    const name = enc.encode(path),
      data = enc.encode(body)
    let crc = -1
    for (const b of data) {
      crc ^= b
      for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)
    }
    const fields = [
      20,
      2048,
      0,
      0,
      33,
      ...wide(~crc),
      ...wide(data.length),
      ...wide(data.length),
      name.length,
      0,
    ]
    const header = pack(0x4b50, 0x0403, ...fields)
    parts.push(header, name, data)
    central.push(
      pack(0x4b50, 0x0201, 20, ...fields, 0, 0, 0, 0, 0, ...wide(pos)),
      name,
    )
    pos += header.length + name.length + data.length
  }
  return new Blob(
    [
      ...parts,
      ...central,
      pack(
        0x4b50,
        0x0605,
        0,
        0,
        files.length,
        files.length,
        ...wide(central.reduce((n, x) => n + x.length, 0)),
        ...wide(pos),
        0,
      ),
    ],
    { type: 'application/zip' },
  )
}
