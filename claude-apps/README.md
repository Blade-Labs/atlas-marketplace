# Apps that run in Claude

Each folder here is one app in the Atlas Marketplace. An app is a Claude artifact: it runs in the user's own Claude, on their own plan, and leaves them with finished work and a skill or file they keep.

Anyone may propose an app.

## Add an app

1. Open an issue first. Say who the app is for, what they leave with, and what they would do without it.
2. Make a branch and a folder: `claude-apps/<your-app>/`. Put `index.html` and everything the page needs in it, in the structure below.
3. Add an `app.json`. It is your card on the website. Copy the one of the Design app and change it.
4. Try it as an artifact in your own Claude, from the first screen to the saved file.
5. Open a pull request with a picture of the first screen and one finished result.

### Your card

| In `app.json`      | What it is                                                                                                        |
| ------------------ | ----------------------------------------------------------------------------------------------------------------- |
| `id`               | The name of your folder                                                                                           |
| `name`, `category` | Short: `Design`                                                                                                   |
| `summary`          | One or two short sentences, up to 110 characters                                                                  |
| `keeps`            | One to three things the user leaves with                                                                          |
| `maker`            | The name you want shown, and a link if you like                                                                   |
| `pictures`         | One picture fills the whole card, so you can design it as you like. Two or three are laid out for you             |
| `address`          | The artifact link. A maintainer fills it in after the review: until then use `https://claude.ai/artifact/not-yet` |
| `added`            | The date                                                                                                          |

## Structure

[`design-skill/`](design-skill/) is the example to follow. Its [README](design-skill/README.md) says where things are and why. A small app needs fewer files, but the same rules hold:

- No build step. The files in the folder are the files that run: plain HTML, CSS and JavaScript modules, not bundled or minified.
- `index.html` holds the markup, `styles/` the looks and `src/` the code, with one job per file.
- `app.json` holds your card, and a list `permissions`: what the app uses, and why.
- Texts that are saved with the user's work are files of their own, not strings in the code.
- Libraries come from cdnjs, jsDelivr or unpkg in one fixed version, with an `integrity` hash. Fonts may come from Google Fonts.
- A `README.md` says what the app does, how to test it, and what to know before changing it.
- `tests/` holds a stand-in for Claude, so nobody needs an account to run them: `npm run test:apps`.
- Run `npm run format` before you open the pull request.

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

A maintainer reads the code, tries the app and creates the Marketplace's own artifact from the reviewed files, and adds your card to [the page](../page/README.md). It shows up on the website within minutes. Changes go through a new pull request.
