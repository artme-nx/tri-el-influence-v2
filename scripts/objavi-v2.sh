#!/usr/bin/env bash
# Objava verzije 2 u zaseban javni repo artme-nx/tri-el-influence-v2 (remote v2-origin), BEZ lokalne git povijesti.
#
# 1. Iz HEAD-a se uzme samo ono što treba za build i objavu (POPIS ispod) i zapiše kao jedan commit na main repoa v2
#    (roditelj je dosadašnji v2-origin/main, ako postoji). Interni dokumenti (ZADATAK*.md, ODLUKE.md, DESIGN.md,
#    LINK.txt), materijali/, snimke i out/ nisu na popisu, a lokalna povijest (u njoj su interni dokumenti iz v1)
#    nikad ne ide u taj repo. Zato NIKAD: `git push v2-origin v2` ni `git push v2-origin --all`.
# 2. scripts/deploy.sh izgradi out/ (basePath /tri-el-influence-v2) i pošalje ga na gh-pages repoa v2.
#
# Verzija 1 (remote origin, https://artme-nx.github.io/tri-el-influence/) se ovdje ne dira.
set -euo pipefail

cd "$(dirname "$0")/.."

REMOTE=v2-origin
POPIS=(
  .gitignore
  app
  components
  design
  lib
  public
  scripts/deploy.sh
  scripts/objavi-v2.sh
  scripts/generate-icon.mjs
  scripts/generate-tokens.cjs
  scripts/validate-tokens.cjs
  next.config.ts
  package.json
  package-lock.json
  postcss.config.mjs
  tsconfig.json
)

case "$(git remote get-url "$REMOTE")" in
  *artme-nx/tri-el-influence-v2.git | *artme-nx/tri-el-influence-v2) ;;
  *) echo "objavi-v2: $REMOTE nije repo verzije 2; prekid." >&2 && exit 1 ;;
esac
git diff --quiet HEAD -- "${POPIS[@]}" || { echo "objavi-v2: necommitane izmjene u datotekama za objavu; prvo commit." >&2; exit 1; }

# stablo samo s datotekama s popisa (privremeni indeks; radni direktorij i pravi indeks se ne diraju)
INDEX=$(mktemp)
trap 'rm -f "$INDEX"' EXIT
rm -f "$INDEX"
GIT_INDEX_FILE="$INDEX" git read-tree --empty
git ls-tree -r HEAD -- "${POPIS[@]}" | GIT_INDEX_FILE="$INDEX" git update-index --index-info
TREE=$(GIT_INDEX_FILE="$INDEX" git write-tree)

# provjera: ništa izvan popisa
if git ls-tree -r --name-only "$TREE" | grep -E '^(ZADATAK|ODLUKE|DESIGN|LINK)|^materijali/|^out/|snimke' ; then
  echo "objavi-v2: u stablu je interni dokument ili materijal; prekid." >&2
  exit 1
fi

PARENT=()
if git ls-remote --exit-code "$REMOTE" refs/heads/main >/dev/null 2>&1; then
  git fetch -q "$REMOTE" main
  PARENT=(-p "$(git rev-parse FETCH_HEAD)")
  if [ "$(git rev-parse FETCH_HEAD^{tree})" = "$TREE" ]; then
    echo "objavi-v2: izvorni kod na $REMOTE/main je već isti."
  fi
fi

if [ ${#PARENT[@]} -eq 0 ] || [ "$(git rev-parse FETCH_HEAD^{tree})" != "$TREE" ]; then
  # ${PARENT[@]+…}: prazan niz uz set -u (bash 3.2 na macOS-u)
  COMMIT=$(git commit-tree "$TREE" ${PARENT[@]+"${PARENT[@]}"} -m "TRI EL INFLUENCE v2 (lokalni commit $(git rev-parse --short HEAD))")
  git push "$REMOTE" "$COMMIT:refs/heads/main"
  git fetch -q "$REMOTE" main
fi

bash scripts/deploy.sh
