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

## Ownership and migration

The ten imported records use the pilot account as a provisional maintainer and 1.0.0 as their first manifest versions. Confirm rights and permanent ownership before publishing. The Design quick form uses the listing's questions. Its specialized interactive renderer has its own six design controls and compositions. Existing bookmarks and local files keep their keys. An origin change requires user export and import. Never transfer browser storage silently.

Use the protected baseline procedure in CI.md for changes to templates, licenses, workflow files or the site itself. An owner-approved production revision must resolve the domain, terms, independent code owners and support contact. GitHub enforces branch and environment rules outside the codebase. Report unavailable or unverified protections before enabling automation.
