# Contribute

To add an app that runs in Claude, follow [this guide](claude-apps/README.md). The rest of this page is for the older browser apps in `apps/`, which take no new contributions at the moment.

## The older browser apps

The private pilot accepts local trials only. Publication and external submissions require approved terms. Use original fictional material you are entitled to share. Never put customer information, tokens, private notes, live URLs or real interview excerpts in examples, screenshots, pull requests or logs.

## From idea to review

1. Pick one task with an observable result in a fresh conversation. Check the existing apps. Use a short lowercase ID with dashes and start from current main. Create your own branch.
2. Run `node scripts/new.mjs my-brief your-github-login 12345` with your own lowercase login and numeric GitHub user ID. On a connected authorized machine, `gh api user --jq '[.login,.id]'` shows these values. The scaffold refuses existing directories. The two files under apps/my-brief are the entire change.
3. Edit manifest.json. Replace the example project with your job, searchable title, summary, category, four question triples, a fifth Source and date triple, and a fresh-chat exercise. Each triple is a label, a question and a fictional answer. Explain what good output looks like and include a question that exposes an unsupported assumption. Use the existing field names, two-space JSON, UTF-8, LF and one final newline.
4. Write the expected Markdown in example.md. `node scripts/new.mjs my-brief --example` prints a draft. Inspect every line before saving it. The browser test checks the actual exported bytes. Never refresh the fixture just to silence an unexpected difference.
5. Run `bash scripts/check.sh`. Try an empty start, a correction, conflicting sources, a paused session, a denied save, an unrelated question and a fresh-chat reuse. Test narrow and wide layouts in both themes with keyboard, zoom and a screen reader. State which checks you performed and any gaps.
6. Stage only those two files. After submission opens, submit a PR using the template. CI reads regular Git blobs through the trusted publisher, validates one listing, renders the preview, tests browser behavior and produces report.md plus an expiring download. Open the unzipped dist/index.html in an isolated profile or serve the verified preview on loopback. Download the standalone HTML to check the example. For a transfer test, use HTTP. Do not grant the preview any external connection.
7. A registered independent human reviewer verifies the successful preview, permissions, rights and evidence on that exact head before merge. Rebase after any intervening merge, regenerate the preview and obtain new approval. Maintainers review changes to platform code separately.

## Format and limits

The executable contract is [publisher/manifest.mjs](publisher/manifest.mjs). Schema 1 accepts only manifest.json up to 16 KiB plus example.md up to 32 KiB. No executable files, nested paths, dependencies, hidden controls or remote assets are accepted. New listings use the trusted brief renderer. The original studio and design renderers support the existing specialized layouts. Extending those capabilities requires platform review.

The owner and numeric ID must match the PR user and stay stable. New public maker names use the verified login. A rename or ownership transfer needs owner review of the trusted baseline. Allowed categories are Brand, Product, Customers and Strategy. Only provided text, local file downloads and Markdown fallback are declared. The shell can separately keep a reviewed file locally when requested. An Atlas prompt is an optional manual handoff to an authorized chat. Never represent it as a connected host test.

## Reviews, updates and removal

Identify the job, author, permissions, support contact, changelog, evidence, limitations, licensing and third-party credits in the PR. Score reuse out of 25, evidence handling out of 20, visual proof out of 20, usability and accessibility out of 15, privacy and export out of 15 and listing accuracy out of 5. Require 90/100 overall, at least 3/5 on every dimension and all mandatory evidence before a quality badge. A reviewer checks the ten-person launch pilot separately from each app's five-person usability gate. Require four of five first-time users to export and reuse unaided and median time below 90 seconds to their first personalized result. No badge is awarded automatically.

Bump major.minor.patch on every change. Withdraw by setting status to withdrawn and increasing the version. Keep the directory so ownership stays reserved. Restore through another reviewed version. Do not erase existing browser files. See [CI](docs/CI.md) for stale branches, release recovery and rights review.
