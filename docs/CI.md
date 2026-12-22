# Marketplace CI and recovery

The repository starts offline. No hosted job runs without the repository variable
`CI_ALLOWANCE_VERIFIED=true`. No release runs without `PUBLISH_PAGES=true` as
well. Both are administrator assertions. They do not measure quota or grant
permission to publish. Never merge with CI disabled. A skipped required check
can appear green.

## Bootstrap by a repository administrator

1. Keep Actions, merges and Pages off while establishing the trusted baseline.
   Review the entire publisher, dependency lock, renderers, tests and workflows
   separately from any listing. Start main from the approved baseline. Restrict
   changes to workflows, policy and publisher code to trusted maintainers using
   repository rules. Before enabling Actions, enforce a push ruleset blocking
   changes to `.github/**` on all branches and across the fork network. Verify
   the rule blocks additions, edits and deletions. A pull_request workflow can
   itself be edited on a PR. The gate checks the .github tree on both runs,
   but only an external rule can prevent a modified workflow from running.
   Keep Actions disabled if that protection is unavailable.
   Allow only trusted writers on repository branches, require approval for every
   external fork run, inspect workflow changes before permitting any run, and
   reject changes outside content paths on the contribution route. Keep secrets
   and self-hosted runners unavailable. Use read-only default token permissions.
   Never auto-approve workflow changes. Maintenance needs separate owner review
   with publication paused and a fresh baseline audit before resuming.
2. Require PRs into protected main, code owner review, dismissal of stale
   approvals, approval after the latest push by someone else, an up-to-date
   branch, and the GitHub Actions check **Marketplace preview**. Require merge
   commits only. Forbid bypasses, force pushes, deletions and direct pushes.
   Configure `MARKETPLACE_REVIEWER_IDS` as a comma-separated list of trusted
   human code owners' numeric GitHub IDs. The gate excludes the PR author.
   Set `MARKETPLACE_BASELINE` to the independently audited starting main commit
   (full SHA). Each subsequent base needs a successful Release rebuild. Wait
   for each rebuild before merging the next listing. If run history expires
   or a gate failed, independently re-audit the complete current base before
   designating any new baseline. Never bless a rejected change.
3. Before enabling Actions, verify included Linux minutes and artifact storage,
   disable paid overage and confirm authority for the private trial. Only then
   set `CI_ALLOWANCE_VERIFIED=true`. Clear it and freeze merges if uncertain.
   Exercise a rejected fixture and a corrected listing in an authorized PR.
   Register the required check after its first run if necessary. Confirm the
   actual successful run and download before allowing any merge.
4. Only with explicit public hosting, audience, content and licensing approval,
   configure Pages for Actions and restrict the protected `github-pages`
   environment to main. Allow only the reviewed release workflow to deploy.
   Require environment reviewers and prevent self-review if a separate release
   approval is needed. Otherwise the independent PR approval gates automatic
   publication. The private pilot's `publisher/rights.mjs` grants no publication
   rights. A separate owner-reviewed platform change must record approval for
   the dedicated domain, publisher assets and eligible licenses. Pilot-only
   licenses cannot ship. Set `MARKETPLACE_ORIGIN` to the canonical dedicated HTTPS
   origin without a trailing slash or path. The same value goes into the
   canonical links. Set `MARKETPLACE_VISIBILITY=public` only when search
   engines may list the site. Both workflows read both variables, so a change
   between preview and release fails the digest check. Do not use shared github.io hosts.
   Configure the same custom domain with enforced HTTPS in Pages. Confirm
   publication rights for every active listing. Set `PUBLISH_PAGES=true` last. If any protection is unavailable,
   leave publication off. Private repository visibility does not protect a
   public Pages site.

## Review and release

Run `node --test tests/gate.test.mjs` on Node 22 for local gate tests. On
the shared development host prefix test and build commands with `capbuild`.
The Actions jobs use clean GitHub-hosted Linux runners.

The preview checks out the exact base, fetches PR objects without checkout,
checks ancestry and reads the author login and immutable numeric ID from GitHub. Dependencies come from
the trusted lock with install scripts disabled. The job summary links to a
seven-day artifact containing the report and generated site. Extract into
a fresh directory. Inspect only the generated site in an isolated browser
profile on a disposable origin without logins or drafts. Review permissions,
rights, ownership, synthetic behavior, accessibility and output manually.
Wait for the preview run to finish successfully and compare its digest before
approving the exact head. Approval must be strictly after the latest successful
preview and strictly before merge. Equal timestamps fail closed. Rerunning the
preview requires a fresh approval. A green check alone
confers no endorsement. Refresh from main and repeat review after any change.

A push must be one merge commit with the previous main tip as first parent
and exactly the reviewed head's tree. The read-only job runs the previous
main publisher, checks the merged PR and reviews, repeats validation and browser
tests, and compares revision and digest with the successful pre-merge preview
artifact name bound to PR number, author login and ID, base and head. Both
workflows run `npm test` before browser tests. Release also runs
`node publisher/rights.mjs` to reject unapproved licenses and origins before
uploading Pages bytes. It never deploys the
downloaded preview. Missing, paginated, expired or ambiguous evidence blocks
release. Merge within seven days. Only the serialized environment job has
Pages write and OIDC permissions. It checks main and the approved Pages URL
again, deploys the rebuilt artifact, checks the returned URL against that same
origin, then polls release.json and checks every published file hash. Record run URL, PR, revision,
digest and verified site URL. Check the listing deep link and export in a
fresh profile too.

## Failure and rollback

A failed gate leaves Pages untouched. Freeze merges during incident response.
For transient errors rerun Release on the current main push while evidence
is valid. Superseded pushes fail closed. If a submission merged without valid
evidence, halt publication and audit all intervening changes before resuming.
Never approve retroactively or promote a preview ZIP. A post-deploy mismatch
can leave bad content live. There is no automatic traffic reversal.

Restore the last known good listing through a new PR against current main,
using its prior content with a new permitted version, or the documented
withdrawal procedure. Review, merge, and verify through the same pipeline.
Confirm existing downloaded exports still open. Keep the prior run and digest
for comparison. Do not rewind main or rerun a stale deployment.

## Ownership setup

Before enabling hosted checks create .github/CODEOWNERS on the trusted base. Use the actual authorized team or two accountable maintainers with repository write access. Assign default ownership, apps/, the .github tree, web/, publisher/ and tests/. Check that GitHub resolves the IDs and requests an independent reviewer. No team or reviewer is assigned by the pilot. Do not copy placeholder handles into an active policy. Keep the public support route and license notices in the same human-reviewed bootstrap.

The private pilot repository contains internal verification material. Prepare a clean public baseline only after rights review. Do not make the local Git history or internal evidence public. Confirm the deployment domain matches the approved custom domain and does not share browser storage with other projects. The catalog is for free non-transactional artifacts. Review hosting terms before adding commercial services or changing that scope.
