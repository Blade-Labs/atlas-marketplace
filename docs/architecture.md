# Publish one reviewed directory through a trusted static renderer

Pilot decision · proposed for production review · 21 December 2026

## Context

The contribution is an untrusted data change. A founder needs an interactive result without opening a new account. A maintainer needs one route from review to a versioned website and a way to undo a bad release. A new trust and distribution boundary warrants an ADR. The browser test runner, Git fixture and layout choices are reversible details of this decision.

## Previous decisions

ZeroH decisions dated 5 and 7 December 2026 split Library writes and instruction changes. This pilot preserves both through the existing Atlas MCP interface. It adds no new server method, identity, persistence service or installation system. The internal review Site stays private.

## Decision and cost

Use an independent contribution repo and GitHub Pages from protected GitHub Actions on a dedicated custom domain. Propose **marketplace.bladelabs.io**. This name is reserved in the proposal only. The site has no dynamic backend. A separate origin isolates device-local browser storage from unrelated Pages projects. A static catalog cannot directly verify a viewer's chat connection, so show the exact manual handoff and preserve a download.

The pipeline and the public catalog have different trust levels. Templates and release policy change only through separately reviewed platform work. A content PR contributes two regular files. The trusted publisher renders only the reviewed starter formats and computes reproducible digests. The trade-off is that an arbitrary executable artifact cannot be accepted by this contribution route. New interactive capabilities require separate host and platform review.

## Engineering challenges before implementation and after review

| Question | Existing precedent and choice | Evidence or open issue after implementation |
| --- | --- | --- |
| Reuse | Preserve the existing guided HTML, Blade seal and Atlas assets. Adapt the maker checker’s Git-blob review and the plugin repository’s pinned steps and release audit. | publisher/review.mjs reads Git blobs, publisher/build.mjs uses trusted templates. The earlier VM-loaded catalog is gone. fflate supplies the build ZIP. Browser ZIP retention and manifest tests cover the separate user export. |
| Purpose | Existing plugin repositories package plugins. Existing Atlas reads and writes already cover the task. | Content stays in apps/, rendering in web/ and publisher/templates/, authorization in Atlas and release gates in publisher/gate.mjs. No change to the plugin repositories, ZeroH runtime or private Site. |
| Simplicity | Start with Design, then Customer and Product. Expand to ten only after that build works. | Two files per listing and one build generate the static catalog. No database or manual registry. The optional CLI draft is checked against an actual browser download. |
| Debt | Avoid shipping the private plan, old catalogs or synthetic server modules. Review rollback, identity and rights at the publisher. | Explicit allowlist, expiry, immutable numeric author checks, review after green preview, withdrawal tombstones, inactive skill exports and fail-closed rights checks. Live end-to-end deployment and post-activation reversal remain to be tested. |
| Parallel work | Keep content changes independent of shared code and other app IDs. | scripts/rehearse.mjs lands two contributions in a temporary Git repository after refreshing the second base. It checks both listings, a stale attempt, a damaged build, removal and restoration. New approval is required after rebase. |

The independent technical review identified mutable owner names, approval timing, reserved filenames, inactive skill export, origin isolation and rights as risks. They have explicit controls. This review grants no human publication approval.

## Pages, the frame and the switch

Every listed app has two static pages. `/apps/<id>/` is its shop window and is complete without JavaScript. `/apps/<id>/start/` is where the app runs. publisher/pages.mjs writes both from the manifest and the example. Hand-written words for the ten first-party apps live in publisher/pitches.mjs. Any other app is presented from its manifest alone, with a colour chosen from its ID.

**The app runs in a frame that fills the start page.** Opening the app file directly would be simpler, but then the app would have to write to My files itself. In a frame it can only offer finished text to the page around it. That page accepts a message only from its own frame, on its own origin, and for its own app. The user reads the file in the app, so the page saves the text at once, says so and offers to open My files. My files can hold several files of one app. An edit of the file that was just saved replaces it without a question: it counts as an edit when more than half of the words in the earlier answers are still there and the user has not started over in the app. The page sees that from a click on the app's `#reset` or `#example` button. The message after an update offers to keep the earlier text too, as a file of its own. The page remembers every text it replaced until the user closes the message or leaves the page. Any other text makes the page ask. It shows both files and offers to keep both, under a name suggested from the new file, or to replace the saved one. It tells the app when the text is saved, so the app stops warning about unsaved work. Text over 300,000 characters is refused with a message. A file opened from My files asks before changed text is lost, whichever way the user closes it. Inside the frame the app hides its own header, because the page has one. An app that warns about unsaved answers from inside its frame also holds back links, reload and Back on the page around it. The frame has the same origin as the page, so it is a boundary for reviewed templates, not a sandbox for unknown code. Contributors still supply data only.

**Text is escaped in one place.** publisher/html.mjs escapes every value put in a page. Only drawings from this repository pass through `trusted`. The example's colours reach a style attribute only as six-digit hex values.

**Shared scripts.** web/markup.js, web/art.js and web/prompts.js are used by the publisher and by browsers. The build drops the word `export` so that browsers get ordinary scripts and the front page still opens straight from a folder.

**Addresses.** Links between pages are relative and name `index.html`, so the site works under any path. The canonical address, the sitemap and the share pictures use one origin, set in publisher/site.mjs to `https://marketplace.bladelabs.io`. It is a proposal and is not live. On the live address the page tidies `index.html` out of the address bar.

| Build setting | Default | Effect |
| --- | --- | --- |
| `MARKETPLACE_ORIGIN` | the proposed address | The origin in canonical links, share tags and the sitemap. The release also checks it against the approved origin. |
| `MARKETPLACE_VISIBILITY` | private | Only the exact word `public` lets search engines list the site |

Both workflows read the two settings from repository variables of the same names. Change them only between releases: a release built with other values than its preview has another digest and is refused.

**Private means unlisted, not secret.** A private build puts noindex on every HTML file. A public build lists the front page and the app pages only. Start pages and the plain app files under artifacts/ and claude/ stay noindex in both, and the build adds that line, not the templates. robots.txt lets crawlers open every page, because a crawler that is turned away never sees the noindex and may still list the bare address. It closes only files that cannot carry a noindex: the examples, catalog.json, release.json and the ZIP. All of this is a request to search engines. Anyone with the address can open the site. Only access control in front of the site keeps it private.

**Pictures from the apps.** `node scripts/app-pictures.mjs` takes pictures of the built apps. The scenes of Customer profile and Decision record go into publisher/scenes as plain SVG shapes, for the opening. The finished example of nine apps goes into web/results, in a wide and a tall version for all but Design skill builder. Customer profile is drawn by publisher/results.mjs, and a contributed app shows its answers as text. The page shows pictures and not a live frame, so it is complete without JavaScript and no picture is cut down to fit.

**Saved files.** `atlasFiles` in the browser's storage maps a key to a text, as it always has. The key of an app's first file is the app's id, and a copy has more after it, such as `decision-stripe`. `atlasDetails` holds the app and the day of each file. A file without details is an older one: it opens as before, without a date. web/names.js names the copies. A copied skill gets a folder of its own, and the `name` line inside it changes to match.

**Finding an app.** The front page searches the title, the manifest and, for first-party apps, everyday words from publisher/pitches.mjs. When nothing matches every word, it shows the nearest three. A word that no app has may have one wrong letter, or two when it is long. My files suggests the next app from the related apps in the same file.

**Share pictures.** Social sites do not take SVG, so `node scripts/share-pictures.mjs` photographs a card for each first-party app into web/share. Another app gets the general picture.

**Old pictures.** Both scripts record a hash of the words each picture was made from. When a contribution changes those words, the build uses the general share picture, or lays the example out as text, and the contribution goes ahead. `node scripts/check-pictures.mjs`, part of scripts/check.sh, names the pictures to make again. publisher/pictures.mjs holds the rule. It does not notice a change to the page styles or to an app's look.

**Tests and the catalog.** Both workflows run the unit tests on the live catalog. Those tests use fixtures whose IDs and titles the manifest rules refuse, so no listing can break them by being added, renamed or withdrawn.

## Ownership and migration

The ten imported records use the pilot account as a provisional maintainer and 1.0.0 as their first manifest versions. Confirm rights and permanent ownership before publishing. Customer, Decision and Design each have a renderer of their own. The other seven share publisher/templates/studio.html, and publisher/templates/shared.js holds what every app has in common: saving, guarding user text and the warning about unsaved answers. Existing bookmarks and local files keep their keys. Old `#app/<id>` and `#app/<id>/sample` links lead to the new pages. An origin change requires user export and import. Never transfer browser storage silently.

Use the protected baseline procedure in CI.md for changes to templates, licenses, workflow files or the site itself. An owner-approved production revision must resolve the domain, terms, independent code owners and support contact. GitHub enforces branch and environment rules outside the codebase. Report unavailable or unverified protections before enabling automation.
