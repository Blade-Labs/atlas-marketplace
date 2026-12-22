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
