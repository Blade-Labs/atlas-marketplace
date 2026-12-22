const scheme = matchMedia('(prefers-color-scheme:dark)')
function theme() {
  document.documentElement.classList.toggle('dark', scheme.matches)
}
theme()
scheme.onchange = theme
