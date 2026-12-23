# Apps that run in Claude

Each folder here is one app in the Atlas Marketplace. An app is a Claude artifact: it runs in the user's own Claude, on their own plan, and leaves them with finished work and a skill or file they keep.

Anyone may propose an app.

## Add an app

1. Open an issue first. Say who the app is for, what they leave with, and what they would do without it.
2. Make a branch and a folder: `claude-apps/<your-app>/`. Put `index.html` and everything the page needs in it. `claude-apps/design-skill/` is a finished example.
3. Add an `app.json`. It is your card on the website. Copy the one of the Design app and change it.
4. Try it as an artifact in your own Claude, from the first screen to the saved file.
5. Open a pull request with a picture of the first screen and one finished result.

### Your card

| In `app.json` | What it is |
| --- | --- |
| `id` | The name of your folder |
| `name`, `category` | Short: `Design` |
| `summary` | One or two short sentences, up to 110 characters |
| `keeps` | One to three things the user leaves with |
| `maker` | The name you want shown, and a link if you like |
| `pictures` | One picture fills the whole card, so you can design it as you like. Two or three are laid out for you |
| `address` | The artifact link. A maintainer fills it in after the review: until then use `https://claude.ai/artifact/not-yet` |
| `added` | The date |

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
