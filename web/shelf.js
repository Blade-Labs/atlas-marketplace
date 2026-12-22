// My files: keeping a file, opening it and choosing between two. Used by the front page and by every start page.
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
    icon('folder') + 'My files' + (kept ? ' (' + kept + ')' : '')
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
  const close = modal.querySelector('.close')
  close.onclick = closeDialog
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
  close.focus({ preventScroll: true })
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

// Keeps a text in this browser. `key` and `opened` are the saved file the user was working on,
// which may change without a question. Any other file of the same app makes it ask.
// `kept` runs with the key, the text and the text it replaced, if any, once they are saved, and
// `back` when the user saves nothing.
function keep(a, text, { key, opened, kept, back }) {
  const stored = currentFiles()
  if (!stored) return false
  const own = ownKeys(a, stored)
  const target =
    key && stored[key] === opened
      ? key
      : own.length
        ? own.find((k) => stored[k] === withName(a, k, text))
        : a.id
  if (!target) {
    chooseFile(a, stored, own, text, { kept, back })
    return true
  }
  const body = withName(a, target, text)
  if (saveFile(target, body, stored[target], a.id) !== 'saved') return false
  kept(target, body, stored[target])
  return true
}
const ownKeys = (a, stored) =>
  Object.keys(stored).filter((key) => key === a.id || appOf(key) === a.id)
// Whether a new file of this app can have this word in its name.
function isFree(a, stored, name) {
  const { key, path } = savedAs(a, a.id + '-' + name)
  return !(key in stored) && !apps.some((x) => x.id === key || x.path === path)
}
const nameBeside = (a, stored, text) =>
  suggestName(
    a,
    text,
    ownKeys(a, stored).map((key) => stored[key]),
    (name) => isFree(a, stored, name),
  )
// Saves a text as one more file, under the suggested name. Returns its key, if it was saved.
function keepBeside(a, text) {
  const stored = currentFiles()
  if (!stored) return
  const key = a.id + '-' + nameBeside(a, stored, text)
  const body = withName(a, key, text)
  if (saveFile(key, body, undefined, a.id) === 'saved') return key
}
const cannotKeep =
  'This browser cannot keep files. Download your text before you close.'
// The new text beside the saved file that is most like it, with the lines that differ marked.
function chooseFile(a, stored, own, text, { kept, back }) {
  const likeness = (k) => shared(a, stored[k], text)
  const key = own.reduce((x, y) => (likeness(y) > likeness(x) ? y : x))
  const saved = savedAs(a, key)
  const name = nameBeside(a, stored, text)
  const skill = a.entry === 'design'
  const [start, end] = skill
    ? ['brand-design-', '']
    : [a.file.replace(/\.md$/, '-'), '.md']
  const marked = (body, other) => {
    const same = new Set(other.split('\n'))
    return body
      .split('\n')
      .map((x) => (same.has(x) ? esc(x) : `<mark>${esc(x)}</mark>`))
      .join('\n')
  }
  const side = (title, body, other) =>
    `<section><h3>${title}</h3><pre tabindex="0" aria-label="${title}">${marked(body, other)}</pre></section>`
  dialog(
    'You already have ' + saved.file,
    `<p>The new text is different, so you can keep both.</p>
    <form class="keep-both"><label for="newName">Name of the new ${skill ? 'skill' : 'file'}</label>
    <span class="name"><span>${esc(start)}</span><input id="newName" value="${esc(name)}" maxlength="40" autocomplete="off" spellcheck="false" aria-describedby="nameProblem">${end}</span>
    <button id="keepBoth" class="primary">Keep both</button><p id="nameProblem" role="alert"></p></form>
    ${skill ? '<p>The name inside the new file changes with it.</p>' : ''}
    <div class="two-files">${side('Saved before', stored[key], text)}${side('New', text, stored[key])}</div>
    <div class="row"><button id="replace">Replace the saved one</button><button id="keepStored">Do not save the new one</button></div>`,
  )
  // Starts each text at its first difference.
  modal.querySelectorAll('pre').forEach((pre) => {
    const first = pre.querySelector('mark')
    if (first) pre.scrollTop = first.offsetTop - pre.offsetTop - 40
  })
  // Text from an app is still in the app. Text from My files is only here.
  hasEdits = () => back === showFolder
  const save = (key, opened) => {
    if (!keep(a, text, { key, opened, kept, back })) status(cannotKeep)
  }
  $('.keep-both').onsubmit = (e) => {
    e.preventDefault()
    const chosen = slug($('#newName').value)
    if (chosen && isFree(a, stored, chosen)) save(a.id + '-' + chosen)
    else {
      $('#nameProblem').textContent = chosen
        ? start + chosen + end + ' is taken. Choose another name.'
        : 'Give it a name with letters or numbers.'
      $('#newName').focus()
    }
  }
  $('#replace').onclick = () => save(key, stored[key])
  $('#keepStored').onclick = back
}
// A file from My files or from the user's computer, to read, change and keep.
function openFile(a, text, opened) {
  dialog(
    'Your ' + a.file,
    '<label class="field">Change anything you like<textarea class="output" spellcheck="false"></textarea></label><div class="row"><button id="back">Back to My files</button><button id="copy">Copy</button><button id="dl">Download</button><button id="keep" class="primary">Save</button></div><details><summary>Keep it in Google Drive or OneDrive</summary><p>Choose a folder that your computer already syncs, or download the file and upload it yourself.</p><button id="picker">Choose a folder</button></details>' +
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
    const { key } = a
    if (!keep(byId(a.id), value(), { key, opened, kept, back: showFolder }))
      status(cannotKeep)
  }
}
function atlasHelp(a) {
  return `<details><summary>Save it to your Atlas Library</summary>
    <p>For a chat that is already connected to Atlas. Download the file, attach it there and paste this text. The text tells the chat to ask you before it saves anything.${a.entry === 'design' ? ' A design skill changes how your AI works from then on, so it asks separately.' : ''}</p>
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
  key: id,
  title: id + ' (no longer listed)',
  path: 'unlisted/' + id + '.md',
  file: id + '.md',
  fields: [],
})
const savedFile = (key) => {
  const a = byId(appOf(key))
  return a ? savedAs(a, key) : unlisted(key)
}
function savedOn(key) {
  const { at } = fileDetails()[key] ?? {}
  if (!Number.isFinite(at)) return ''
  const day = { day: 'numeric', month: 'short', year: 'numeric' }
  return ' · Saved ' + new Date(at).toLocaleDateString('en-GB', day)
}
function savedSheet(a) {
  const button = (name, label) =>
    `<button data-${name}="${esc(a.key)}">${label}<span class="sr-only"> ${esc(a.file)}</span></button>`
  return `<section class="paper" style="--tone:${tone(a.id)}">
    <span class="paper-tab">${esc(a.file)}</span>
    <div class="paper-body"><h3>${esc(firstAnswer(a, folder[a.key]))}</h3>
    <p>${esc(a.title + savedOn(a.key))}</p>
    ${a.entry === 'design' ? `<small data-path="${esc(a.key)}">${esc(zipPath(a))}</small>` : ''}
    <div class="row">${byId(a.id) ? button('edit', 'Open') : ''}${button('download', 'Download')}${button('remove', 'Remove')}</div></div></section>`
}
// One app to make next, picked by what is here already.
function nextFile(files) {
  const related = files.flatMap((a) => pointers[a.id]?.related ?? [])
  const next = [...related.map(byId), ...apps].find(
    (a) => a && !files.some(({ id }) => id === a.id),
  )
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
// A skill is packed as a draft until the user switches it on.
const switchedOn = (a) =>
  [...modal.querySelectorAll('[data-switch]')].some(
    (box) => box.dataset.switch === a.key && box.checked,
  )
const zipPath = (a) =>
  a.entry === 'design' && !switchedOn(a)
    ? a.path.replace('.agents/skills/', 'skill-drafts/')
    : a.path
const skillChoice = (skills) =>
  `<p>A design skill is packed as a draft, so nothing changes until you switch it on.</p>` +
  skills
    .map(
      (skill) =>
        `<label class="check"><input data-switch="${esc(skill.key)}" type="checkbox" autocomplete="off"><span>Switch it on for the folder I unzip into, at <code>${esc(skill.path)}</code>. I have read it.</span></label>`,
    )
    .join('')
const folderDownload =
  '<p><button id="zip" class="primary">Download folder (.zip)</button></p><p>Unzip it anywhere, then attach what you need to your next chat. <a href="' +
  frontPage +
  '#guide">When does Atlas help?</a></p>'

function showFolder() {
  counts()
  const files = Object.keys(folder).map(savedFile)
  const skills = files.filter((a) => a.entry === 'design')
  dialog(
    'My files',
    '<p>The files you saved here. They are only in this browser, and anyone who uses it can open them. Download a copy too, so clearing your browser cannot lose them.</p>' +
      (files.length
        ? '<div class="papers">' +
          files.map(savedSheet).join('') +
          '</div>' +
          (skills.length ? skillChoice(skills) : '') +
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
    const data = f.size > 300000 ? '' : await f.text()
    if (!modal.open || !e.target.isConnected) return
    const a = fileNamed(apps, f.name, data)
    if (!a || f.size > 300000) {
      status('Choose a file made by one of these apps, with its original name.')
      return
    }
    if (!data.trim()) {
      status('The file is empty.')
      return
    }
    openFile(a, data)
  }
  const onEach = (name, act) =>
    modal.querySelectorAll(`[data-${name}]`).forEach((button) => {
      const a = files.find(({ key }) => key === button.dataset[name])
      button.onclick = () => act(a, folder[a.key])
    })
  onEach('edit', (a, text) => openFile(a, text, text))
  onEach('download', (a, text) => download(a.file, text))
  onEach('remove', (a, text) => {
    if (!confirm('Remove ' + a.file + ' from this browser?')) return
    if (saveFile(a.key, null, text) === 'saved') showFolder()
    else status('That did not work. Open My files again and retry.')
  })
  modal.querySelectorAll('[data-switch]').forEach((box) => {
    const { key } = skills.find((a) => a.key === box.dataset.switch)
    box.onchange = () => {
      for (const line of modal.querySelectorAll('[data-path]'))
        if (line.dataset.path === key)
          line.textContent = zipPath(savedFile(key))
    }
  })
  if (files.length)
    $('#zip').onclick = () =>
      download(
        'My-files.zip',
        zip([
          ...files.map((a) => [zipPath(a), folder[a.key]]),
          [
            'README.md',
            '# My files\n\n' +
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
