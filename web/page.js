// Small helps on an app's page. The page is complete without them.
const canonical = document.querySelector('link[rel=canonical]').href
// Links between pages name index.html so that they work anywhere. The live site hides it.
if (location.href.split('#')[0] === canonical + 'index.html')
  history.replaceState(null, '', canonical + location.hash)

const said = document.querySelector('#said')
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
    said.textContent = 'Copied.'
  } catch {
    said.textContent = 'Select the text and copy it yourself.'
  }
}
for (const button of document.querySelectorAll('[data-copy]')) {
  button.hidden = false
  button.onclick = () =>
    copyText(
      button.dataset.copy === 'link'
        ? location.href.split('#')[0]
        : button.previousElementSibling.textContent,
    )
}
const { app: pageApp } = document.documentElement.dataset
if (Object.keys(folder).some((key) => appOf(key) === pageApp))
  document.querySelector('#kept').hidden = false
