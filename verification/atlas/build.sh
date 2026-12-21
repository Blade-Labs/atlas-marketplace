set -eu
deps=$1
cd src
export PATH="$deps/node_modules/.bin:$PATH"
mkdir -p node_modules/@bladelabs
for pkg in packages/{mcp-door,atlas-{auth,contracts,core,clients,segmented-log,source-text,source-index,library,mcp}} apps/atlas-service; do
  ln -sfn "$PWD/$pkg" "node_modules/@bladelabs/${pkg##*/}"
  for dep in $(jq -r '.dependencies // {} | keys[] | select(startswith("@bladelabs/")|not)' "$pkg/package.json"); do
    mkdir -p "$(dirname "$pkg/node_modules/$dep")"
    target="$deps/$pkg/node_modules/$dep"
    if ! test -d "$target"; then echo missing "$target"; exit 1; fi
    ln -sfn "$target" "$pkg/node_modules/$dep"
  done
  cmd=$(jq -r '.targets.build.options.command' "$pkg/project.json")
  if [ "$pkg" = apps/atlas-service ]; then
    bash -ec "$cmd"
  else
    (cd "$pkg"; bash -ec "${cmd/--dts/--no-dts}")
  fi
done
cp packages/atlas-contracts/desktop-contract.json .
cp "$2/atlas-app.json" .
mkdir -p desktop; cp -a "$2/engine" desktop/
mkdir -p desktop; ln -sfn ../apps ../atlas-app.json ../desktop-contract.json desktop/
