#!/usr/bin/env bash
set -euo pipefail
run() {
  if command -v capbuild >/dev/null; then capbuild "$@"; else "$@"; fi
}
run npm test
run node scripts/check-pictures.mjs
run node scripts/rehearse.mjs
if [ "$#" -gt 0 ]; then
  test "$#" -eq 4 || { echo 'Expected BASE HEAD PR_AUTHOR AUTHOR_ID' >&2; exit 2; }
  run node publisher/review.mjs "$@"
else
  run node publisher/build.mjs
fi
bash scripts/browser.sh
