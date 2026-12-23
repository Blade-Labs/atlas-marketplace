# The marketplace page

This is [bladelabs.io/atlas/marketplace](https://bladelabs.io/atlas/marketplace/).

## Change what is shown

`marketplace.json` decides which cards are shown, in which order and how. One line is one card.

| To | Do this |
| --- | --- |
| Move a card | Move its line |
| Hide an app, for example when it is offline | Add `"hidden": true` to its line |
| Make a card bigger or smaller | `"size"`: `large`, `wide` or `small` |
| Change its colour | `"colour"`: `lime`, `mint`, `sky`, `butter`, `lilac` or `coral` |
| Show a new app | Add `{ "app": "<folder name>", "size": "wide", "colour": "sky" }` |
| Announce an app | Copy a line that starts with `"soon"` |

The name, text, pictures and link of an app come from its own `claude-apps/<app>/app.json`.

Then run `node page/build.mjs` and commit the result. After the merge the website shows the change within about ten minutes. It reads the list from this repository, so no website release is needed.

## Change the design

The look is in `site/page.css`, the cards in `site/cards.js` and the rest in `template.html`. For safety the website uses these files from one fixed commit, so a new design goes live only when Blade Labs updates that commit.

`node page/build.mjs --check` and `node --test page/page.test.mjs` run on every pull request.
