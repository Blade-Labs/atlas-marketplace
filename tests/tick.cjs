// Customer profile still asks for a tick before its file can leave. The other apps do not.
module.exports = async (view) => {
  const tick = view.locator('#approve')
  if (await tick.count()) await tick.check()
}
