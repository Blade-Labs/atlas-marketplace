# Atlas Marketplace

Free apps that run in your own Claude. Each one leaves you with finished work and a skill or file you keep.

By [Blade Labs](https://bladelabs.io). The marketplace is new: the first app is Design, and more are on the way.

| App | What you leave with |
| --- | --- |
| [Design](claude-apps/design-skill/) | A website, deck or one-page PDF, and a design skill made from your taste |

## How it works

1. **Make something real.** You choose, Claude does the work.
2. **Keep what it learned.** Download it, or save it to a "My Atlas" folder in your Google Drive or OneDrive.
3. **Add the next one.** Every app adds to the same folder.

[Atlas](https://console.bladelabs.io/atlas) is our desktop app that lets your AI apps use what is in that folder. You do not need it to use these apps.

## Add your app

Anyone may propose one. Start with [the guide](claude-apps/README.md).

## What is in this repository

- `claude-apps/`: the apps that run in Claude.
- `marketplace-page/`: the page that lists them. `python3 build.py` writes `index.html`.
- `apps/`, `publisher/`, `web/` and `tests/`: an older kind of app that runs in the browser without Claude. See [the older browser apps](docs/older-apps.md).

## Licence

The code is under the [Apache License 2.0](LICENSE). Names, logos and fonts are not part of that: see [NOTICE](NOTICE). To report a security problem, see [SECURITY.md](SECURITY.md).
