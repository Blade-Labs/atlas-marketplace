# Apps that run in Claude

Each folder here is one app in the Atlas Marketplace. An app is a Claude artifact: it runs in the user's own Claude, on their own plan, and leaves them with finished work and a skill or file they keep.

Anyone may propose an app. The repository is private for now, so outside contributions open when it becomes public.

## Add an app

1. Open an issue first. Say who the app is for, what they leave with, and what they would do without it.
2. Make a branch and a folder: `claude-apps/<your-app>/`. Put `index.html` and everything the page needs in it. `claude-apps/design-skill/` is a finished example.
3. Try it as an artifact in your own Claude, from the first screen to the saved file.
4. Open a pull request. Add a picture of the first screen, one finished result, and the name you want shown as the maker.

## What we look for

- The first screen says what the user gets.
- The user can steer at each step and leaves with something finished.
- The skill or file also works in a new chat, without the app.
- The app asks for a connector only when the user needs it, and saves only when the user says so.
- Example companies, names and numbers are invented and labelled as examples.
- You have the right to share every picture, font and text.
- No keys, no private data and no tracking.

## Licence

By opening a pull request you offer your app under the [Apache License 2.0](../LICENSE). See [NOTICE](../NOTICE) for what the licence leaves out.

## After review

A maintainer reads the code, tries the app and creates the Marketplace's own artifact from the reviewed files. The card then shows your name. Changes go through a new pull request.

The apps in `apps/` are an older kind and follow [CONTRIBUTING.md](../CONTRIBUTING.md).
