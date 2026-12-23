// Light or dark. The page follows the computer until the user presses the button.
{
  const KEY = 'bl-theme'
  const root = document.documentElement
  const computer = matchMedia('(prefers-color-scheme: dark)')

  const chosen = () => {
    try {
      const theme = localStorage.getItem(KEY)
      return ['light', 'dark'].includes(theme) ? theme : null
    } catch {
      return null
    }
  }
  const show = (theme = chosen() ?? (computer.matches ? 'dark' : 'light')) => {
    root.dataset.theme = theme
    document.getElementById('theme')?.setAttribute('aria-pressed', String(theme === 'dark'))
  }

  show()
  computer.addEventListener('change', () => show())
  // Another tab of the website changed it.
  addEventListener('storage', () => show())
  addEventListener('DOMContentLoaded', () => {
    const button = document.getElementById('theme')
    button.hidden = false
    button.addEventListener('click', () => {
      const theme = root.dataset.theme === 'dark' ? 'light' : 'dark'
      try {
        localStorage.setItem(KEY, theme)
      } catch {
        // Without storage it holds for this visit.
      }
      show(theme)
    })
    show()
  })
}
