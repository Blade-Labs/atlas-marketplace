#!/usr/bin/env bash
# The shared development host owns Chromium. Never close its process or any existing tabs.
set -euo pipefail
if command -v xchrome >/dev/null; then
  xchrome up
  sid="atlas-marketplace-${BASHPID}"
  xchrome-session acquire --owner-pid "$$" --sid "$sid" --ttl 300
  (while sleep 90; do xchrome-session renew --owner-pid "$$" --sid "$sid" --ttl 300 || exit 1; done) &
  renew=$!
  cleanup() {
    kill "$renew" 2>/dev/null || true
    xchrome-session release --owner-pid "$$" --sid "$sid"
  }
  trap cleanup EXIT
  capbuild env CDP_URL=http://127.0.0.1:9222 node tests/browser.mjs "$@"
else
  node tests/browser.mjs "$@"
fi
