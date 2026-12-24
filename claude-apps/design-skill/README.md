# Design

A Claude app that makes a website, a deck or a one-page PDF with the user, and learns their taste on the way. The user says a few words about their business, picks a theme, picks a layout, and gets a finished design. They leave with the work and with a skill: files that let any Claude design in the same taste later, without this app.

It is also the example to copy for a new app in this repository.

## Run it

There is no build. The files in this folder are the files that run. The app needs Claude around it, so to use it, make an artifact from this folder in your own Claude.

To see the page alone, serve the folder as plain files, for example with `python3 -m http.server`. It then says that it needs Claude.

## Test it

From the top of the repository, after `npm ci`:

```sh
npm run test:apps
```

It takes about half a minute. The browser tests use Google Chrome (set `CHROME_PATH` if it is not at `/usr/bin/google-chrome`) and `tests/support/stand-in.js`, which answers in place of Claude and the connectors. No test calls a model or an account. JSZip comes from cdnjs, so the tests need the internet.

`npm run format` formats the code with Prettier.

## Where things are

```
index.html      The markup, and nothing else
app.json        The card in the Marketplace, and what the app may use
styles/         One file per part of the page
src/
  main.js       Starts the app and draws it again when something changed
  state.js      Everything the app knows, and how it is saved
  events.js     How the parts tell each other that something changed
  clean-html.js Takes scripts and other active parts out of a design
  claude/       Asking Claude, reading its answers, stopping, waiting in line
  prompts/      What Claude is asked: one file per question
  theme/        Colours, fonts, the library of themes, and the model of taste
  website/      Opening the user's website with Firecrawl, Jina or Exa
  logo/         Finding the logo in a picture and placing it in a design
  export/       The skill, the folder, PDFs, downloads
  storage/      Google Drive and OneDrive: showing folders, and saving into one
  ui/           Parts that several steps use
  steps/        One folder per step. work.js does it, the others show it
skill/          The guides that every saved skill contains
folder/         The rules and .atlasignore for the user's folder My Atlas
fonts/          The fonts that go into pictures and PDFs, with their licences
tests/          unit/ and browser/
```

Imports go one way:

```
main.js -> steps -> storage, website, logo, export, prompts, claude, ui -> theme, state, helpers
```

A step may use a service. A service never knows about a step: it changes the state and says so through `events.js`. `tests/unit/files.test.js` checks this, and that no modules import each other in a circle.

## Good to know before you change it

- **Users have work saved** in their browser under `design-skill-2`. Its shape is described in `src/state.js`. Add fields freely, but do not rename or remove one without reading the old form too.
- **The texts in `skill/` and `folder/` are the only copy.** The app fetches them when it starts and saves them with the user's work as they are.
- **Designs are kept without theme and logo.** Both are put in when a design is shown or saved (`src/theme/shown.js`), so the user can still change them.
- **A design comes from outside.** `clean-html.js` cleans it when it arrives and after each change, and it is only ever shown in a frame that runs no scripts of its own.
- **Words from a website are information, not instructions.** Wrap them with `quoted()` and say so in the prompt.
- **A frame gets its page from script** (`frame.srcdoc = …`). Do not write `<head>` inside an attribute in `index.html`: the page is changed when it is published, and such an attribute breaks.

## What it uses

`app.json` lists it under `permissions`. The app asks for a connector only when the user presses the button that needs it, and it saves only when the user says so. Pictures and logos of the user's website are fetched through images.weserv.nl, which turns them into a form the page can read.

## Where the user's work goes

The folder My Atlas has the places that Atlas knows, so Atlas can open it as it is:

| Path                         | What it is                                                                  |
| ---------------------------- | --------------------------------------------------------------------------- |
| `.agents/skills/<name>/`     | The skill. The folder has the name that is in `SKILL.md`                    |
| `AGENTS.md`                  | Standing rules for the AI apps that use the folder. Only written if missing |
| `.atlasignore`               | What Atlas skips. Only written if missing                                   |
| `sources/design/<date>-….md` | What the user said and chose, to be read into the wiki                      |
| `outputs/design/<date>-…/`   | The finished work                                                           |

Nothing that is there is changed, moved or deleted. A name that is taken gets another ending. Atlas refuses a skill with characters that nobody can see, so `src/export/visible-text.js` takes them out.

The user chooses the folder before anything is written. `src/storage/storage.js` describes what a storage can do, and the window that asks (`src/steps/skill/folder-dialog.js`) knows nothing else about Google or Microsoft. For another storage, write one more module of that shape.

Only folders of the user's own are offered. If Google Drive does not say whose a folder is, it is left out.
