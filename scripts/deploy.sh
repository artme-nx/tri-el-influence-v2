#!/usr/bin/env bash
# Build the static export and publish it to the gh-pages branch (GitHub Pages) of the v2 repo.
# Verzija 2: remote v2-origin = artme-nx/tri-el-influence-v2 → https://artme-nx.github.io/tri-el-influence-v2/
# Verzija 1 (remote origin, artme-nx/tri-el-influence) se odavde NE objavljuje.
set -euo pipefail

cd "$(dirname "$0")/.."

REMOTE="${DEPLOY_REMOTE:-v2-origin}"
REMOTE_URL=$(git remote get-url "$REMOTE")
case "$REMOTE_URL" in
  *artme-nx/tri-el-influence-v2.git|*artme-nx/tri-el-influence-v2) ;;
  *) echo "deploy: $REMOTE ($REMOTE_URL) nije repo verzije 2; prekid (v1 se ne dira)." >&2; exit 1 ;;
esac

npm run build
touch out/.nojekyll

cd out
rm -rf .git
git init -q
git checkout -q -b gh-pages
git add -A
git commit -q -m "Deploy static export"
git push -f "$REMOTE_URL" gh-pages
rm -rf .git

echo "Deployed: https://artme-nx.github.io/tri-el-influence-v2/"
