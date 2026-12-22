# Atlas Marketplace

Local private pilot. Build a guided file in a browser and keep the Markdown. A connected AI host can optionally read selected evidence and save an approved version through existing Atlas tools. No model or Atlas account is required for the browser workflow.

## Start here

Use Node 22.23 or later in the Node 22 series and Chrome. From the repository root on the shared Linux host run

```sh
npm ci --ignore-scripts --no-audit --no-fund
capbuild node publisher/build.mjs
slot --name atlas-catalog --port 43319 node scripts/preview.mjs
```

Open the loopback preview on port 43319 on the same host, or use a private port forward to that port. The server reads only verified files and holds an immutable snapshot. Stop this slot with `slot stop atlas-catalog` and start it again after rebuilding. On another machine without the shared wrappers, run the Node commands directly. Opening a standalone file from dist/artifacts also works offline. Embedded transfers require HTTP.

Run `bash scripts/check.sh` for unit tests, a report on outdated pictures, a two-contributor Git rehearsal, the static build and the complete local browser suite. The script uses the shared browser lease where present. Optional focused checks are `bash scripts/browser.sh design` and `bash scripts/browser.sh --regressions`. The latter runs source, stale-edit, skill and recovery regression cases. All test inputs are fictional.

## Add a listing

Follow [CONTRIBUTING.md](CONTRIBUTING.md). Every listing occupies one directory. A trusted build emits the website, catalog, file digests, standalone HTML, ZIP and examples. There is no shared index for contributors to edit. The main branch contains ten migrated listings. The separate local branch `demo/project-handoff` is the proposed eleventh listing.

To review that branch from a clean main checkout, use the actual local object IDs.

```sh
capbuild node publisher/review.mjs "$(git rev-parse HEAD)" "$(git rev-parse demo/project-handoff)" kolesarp1 22074084
bash scripts/browser.sh project-handoff
```

Read report.md and open the preview at `/apps/project-handoff/`. Rebuild main with `capbuild node publisher/build.mjs` afterwards. Local arguments model the authenticated GitHub event. They grant no approval. Do not copy the repository or the private Site to a public host.

## Delivery

The delivery target is GitHub Pages with a dedicated Blade Labs origin. The proposed address is `marketplace.bladelabs.io`. Domain control, approval, DNS and publication are pending. Nothing here assumes the domain is provisioned. [CI and recovery](docs/CI.md) covers trust bootstrap, Actions, the seven-day preview and deployment. The owner-private planning Site is separate.

Read the [engineering review](docs/architecture.md) and [reporting policy](SECURITY.md). The [verification notes](verification/README.md) and [Atlas reproduction](verification/atlas/README.md) are evidence for the older revision b628c24, not for the current apps. Only dist/ is a candidate for publication after review. Project source, internal docs, tests, fixtures for review, credentials and execution records stay off the website.
