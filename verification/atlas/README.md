# Atlas desktop verification

> **Evidence for revision b628c24, not for the current apps.** The apps, their examples and their digests have changed since. Nothing here has been repeated on a later revision. To reproduce it, check out b628c24 and take the examples from there.

Run privately. This is a local HTTP MCP integration test. The test starts its own desktop process with a new Library, random port on loopback, disposable reader grants, disabled model route and automatic reading off. Never point it at a live Library. The BEAM source harness supplies one synthetic message as an initial fixture and cleans up on exit. The test pins three reviewed synthetic exports by name, SHA-256, destination and operation. It permits synthetic revisions and stale negative probes in that same disposable Library. This is test authorization only. It cannot certify a person's interactive approval, a hosted connector, model reasoning in a fresh chat, actual skill activation or disconnected browser behavior.

Reproduce with Node 22.23.2, jq and a Linux ZeroH dependency installation. Use a fresh private directory containing build.sh and verify.mjs. Set REPO to ZeroH, DEPS to an absolute ZeroH checkout with installed dependencies, STAGED to a trusted staged desktop directory with atlas-app.json and installed engine, and EXAMPLES to the synthetic Markdown directory. In this run the staged engine was 0.10.0, archive SHA-256 4e4a984796977bafb76fc253dc29c50cd0926f1648fff109e24f6ef750e5ab5e, app metadata 0.0.7. The service and MCP code were built from the revision below. The staged engine and external dependencies were reused locally. No signed release build was attempted.

```bash
set -eo pipefail
mkdir src
git -C "$REPO" archive 092efaa7b05487287d6b847319b204e0c60c973a apps/atlas-service 'packages/atlas-*' packages/mcp-door tools/atlas tsconfig.base.json | tar -xC src
capbuild bash build.sh "$DEPS" "$STAGED"
capbuild node verify.mjs "$EXAMPLES" readback
for file in customer.md product.md SKILL.md; do
  cmp "$EXAMPLES/$file" "readback/$file"
done
sha256sum readback/*.md evidence.json
```

build.sh executes the archived Nx build commands directly because this partial archive lacks a complete Nx workspace. It omits package declarations. The locally built runtime uses the archived desktop contract. The tests use tools/list, atlas_index, atlas_search, atlas_fetch, atlas_write and atlas_write_instructions. Raw file SHA-256 from atlas_fetch by address is the overwrite precondition. Treat passage versionRef as opaque for source-text retrieval. A fresh MCP connection proves tool-level reuse only. Indexing for the wiki and human approval remain separate.

Observed in evidence.json on 2026-12-21: all three files published and read back byte-for-byte over a new MCP connection. Both Markdown sources were searchable, with version-bound text retrieval. The skill appeared under atlas_index.instructions. The inIndex field checks only index.markdown, which omitted it. For each file a second session used the original SHA to publish a changed revision. A stale conditional write then returned the documented conflict code, and re-fetch confirmed the second revision remained intact. The harness stops there without retrying. The conflict probes observe the actual HTTP response by cloning it because the upstream BEAM reader collapses MCP errors. No responses were stubbed. Commit IDs refer to the discarded test repository. They cannot be reopened after cleanup.

The ZeroH path checker refuses absolute external paths. Checks on the corresponding relative names returned open. No repository files changed. Share only this README, build.sh, verify.mjs and evidence.json with authorized internal reviewers. The src directory contains private runtime source.

The second argument to verify.mjs is optional. Give a new directory under the private run directory, outside any agent skill folders. After all checks pass, the test creates it with mode 0700 and writes each original fresh-session fetch result with mode 0600. It refuses to overwrite an existing directory. The directory contains synthetic data only. Keep the skill as data unless a person explicitly approves installation. Compare the three SHA-256 values with results[].digest in evidence.json. Reruns create different test commit IDs.

### Local candidate rerun

The current evidence.json additionally includes Project handoff. To reproduce all four from the main checkout, stage synthetic examples in a new private directory with no existing files. Set MARKET to the pilot root. Prepare the archive and engine as above. In the clean reproduction directory run

```bash
mkdir exports
cp "$MARKET/apps/design/example.md" exports/SKILL.md
cp "$MARKET/apps/customer/example.md" exports/customer.md
cp "$MARKET/apps/product/example.md" exports/product.md
git -C "$MARKET" show demo/project-handoff:apps/project-handoff/example.md > exports/project-handoff.md
capbuild node verify.mjs exports four-readbacks --handoff
for file in customer.md product.md SKILL.md project-handoff.md; do
  cmp "exports/$file" "four-readbacks/$file" || exit 1
done
```

All four original exports are pinned in the test. The fourth example also returned a matching search passage and refused a stale update. The three-file mode remains available for the base catalog.

## Company and Decision reuse trial

Use the same disposable harness and isolated directory as above with the ten-app pilot built. In this mode the original three exports are joined by company.md and decision.md. No caller-supplied path, query or hash can add an arbitrary write. Keep the synthetic inputs unchanged. Re-review before updating a pinned digest.

```bash
mkdir journey-exports
for id in design customer product company decision; do
  file=$(jq -r '.file' "$MARKET/apps/$id/manifest.json")
  cp "$MARKET/dist/examples/$id.md" "journey-exports/$file"
done
capbuild node verify.mjs journey-exports journey-readback --journey
for file in journey-exports/*.md; do
  cmp "$file" "journey-readback/$(basename "$file")" || exit 1
done
```

For a separate comprehension check, give a new reader only the returned decision.md. Ask which commitments the client accepted, which source supports each claim and who needs to follow up. The reader should distinguish a confirmed date from a proposed support term and identify the absent approval. An answer from the note alone does not verify the original documents.
