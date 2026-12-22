# A file worth using twice

## Release plan

A visitor should recognize their problem, inspect a finished result and leave with a usable file before needing any account. A second chat should be able to answer a concrete question from that file, cite its source and say when evidence is missing. This is the success test for the first release.

1. **Find a job.** The front page features Design skill builder, Customer profile and Decision record. Search, exact file names, categories and bookmarks stay. At phone size the first useful action shows before scrolling. Missing or withdrawn apps disappear from recommendations.
2. **See it first.** Every app has its own page at `/apps/<id>/`. It opens with the user's problem and a picture, then shows the finished example, a glance at the file and something to ask a new chat. One button starts the app. The page works without JavaScript and can be shared, found and previewed.
3. **Make and check.** The app fills its own page at `/apps/<id>/start/`. The user can try an example or start with their own words, read the exact file, then download it or save it to My files. Saving keeps the user in the app with every answer still there, and a short message leads to My files. When a different file is already saved, the user can keep both under two names or replace the saved one. A decision keeps a proposal apart from an agreement, and says which name, date or reason is missing. A fresh chat should do the same.
4. **Build memory gradually.** Let users start with company context or a decision and choose a local folder or their existing synced folder. Keep My files on this browser, Saved apps for bookmarks and exported skills inactive by default. Allow approved chat handoff only through the existing Atlas contract. Never assume a cloud write happened.
5. **Verify and release locally.** Run the contribution rehearsal, full browser matrix, accessibility scans and an independent architecture review. Inspect real mobile and desktop screens. Keep the prior revision available. The updated Decision renderer and example must land together. Keep publishing and merges paused and independently review this entire private pilot baseline under docs/CI.md. Resume the one-listing contribution policy only from an approved baseline. A rollback must retain browser files and exports. Withdraw a listing only via a reviewed higher version.

## Missing Links integration

The website owner can use the existing decision form at https://missinglinks.ai/#try/memory immediately. Once a Marketplace origin is authorized, link to the following addresses on that origin. Keep the links free of answers, filenames from visitors and account data. The older `#app/<id>` links still lead to the same pages.

| Starting point | Destination | What to verify |
| --- | --- | --- |
| A design walkthrough | `/apps/design/#example` | See the fictional page and exact skill, then start with a clean brief. |
| A messy thread about a price | `/apps/decision/#example` | See the kayak company's price decision as a road, with the reason on it and the paths not taken. |
| Start AI memory | `/#folder` | Explain local storage, use an existing folder and verify a single file in a new chat. |
| A founder explaining their business | `/apps/company/` | Author company.md and identify one constraint that should survive a new chat. |

On the Missing Links site, feature the free quote calculator. Show both horizons from the same fields, keep purchase and recovery inside tester access and remove the public paid filter while all offers are private. Ten seats at 25 USD monthly plus 1,000 setup must yield 4,000 and 10,000 without retyping. List individual jobs within each package, derive counts from the published contents and use one install guide with the actual Claude chooser label. Provide task and setup links with Back, reload and focus restoration. Keep prompts, plugin installation and connecting storage distinct. Do not copy third-party source or administer a site through its public UI.

## Evidence before promotion

Run a design walkthrough and a decision exercise with consenting participants, each with a message thread of their own. For each, count sample opens, reviewed exports, successful source-backed answers in a second chat and unsupported claims. Do not infer completion from clicks. No telemetry or account is required. Start with a blank app link in the relevant field note. Only offer a comparison with Atlas when repeated retrieval, conflicting versions or source verification cause friction. Compare the same questions and evidence on both systems, including failures. Keep the folder when it works.

Public launch, new auth, billing, social features, new runtime installs and outbound promotion remain outside this local release. No change to deployment, data ownership, permissions, schema or storage is needed.

## Independent engineering review

- **Reuse.** The publisher emits reviewed example bytes to the offline catalog. The app pages draw their examples from the same manifest answers. Tests compare downloaded samples to the approved examples.
- **Purpose.** An example cannot approve an export, submit customer data or initiate a connection. The file on the finish page is the review: it follows every edit, and it is exactly what is saved. Customer profile still asks for a tick first. Check both edited answers and changes to the final Markdown.
- **Simplicity.** Static pages, a small front page script and browser storage cover this release. Introduce no new framework, account or provider.
- **Debt.** The pictures on the pages of the first ten apps are taken from the apps, except the finished Customer profile. A change to one app's look or example needs `scripts/app-pictures.mjs` and then `scripts/share-pictures.mjs` run again, and the results looked at. `scripts/check-pictures.mjs` reports pictures whose words have changed, but not a change of look alone. Downloaded Markdown remains portable.
- **Parallel work.** A separate contribution can match an existing search term. Exact output names must remain unique. Preserve the existing one-app gate, including refresh after a competing merge.

## Private trial and rollback

Use the existing installation and run `bash scripts/check.sh` from the standalone repository. The command wraps the local test tiers, including the isolated Git release rehearsal and leased Chromium. Run the separate synthetic [MCP verification](../verification/atlas/README.md) only against its disposable desktop process. Keep a copy of the current ZIP before testing recovery. To inspect the previous pilot use a clean checkout of `b520877` with its corresponding build, without changing browser storage or overriding a protected branch. The current review branch is for private verification only.
