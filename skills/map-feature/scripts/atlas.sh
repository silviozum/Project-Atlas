#!/bin/sh
# Runs Project Atlas from any folder. Usage: sh atlas.sh schema | publish [file.json]
set -eu

# -P follows the symlink in ~/.claude/skills back to the Project Atlas repository.
root=$(cd -P "$(dirname "$0")/../../.." && pwd)

fail() { echo "$1" >&2; exit 1; }

[ -f "$root/packages/schema/src/index.ts" ] ||
  fail "Project Atlas not found at $root. Install the skill as a symlink, not as a copy."

case "${1:-}" in
  schema)
    cat "$root/packages/schema/src/index.ts"
    ;;
  publish)
    shift
    # The repository being mapped may pin an older Node version.
    major=$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)
    [ "$major" -ge 22 ] || fail "Project Atlas needs Node 22 or newer (found: $(node -v 2>/dev/null || echo none)). Try: nvm use 22"
    [ -x "$root/node_modules/.bin/tsx" ] || fail "Dependencies are missing. Run: cd \"$root\" && pnpm install"

    # Publish relative to the current folder, even if a package manager set INIT_CWD.
    INIT_CWD=$PWD "$root/node_modules/.bin/tsx" "$root/packages/server/src/publish.ts" "$@"

    # 404 for an unknown code means both the front end and the server are up.
    status=$(curl -s -o /dev/null -m 3 -w '%{http_code}' --noproxy localhost http://localhost:5173/api/designs/00000000 || true)
    [ "$status" = 404 ] ||
      echo "The link will not open yet. In \"$root\", run \"pnpm dev\" and \"pnpm dev:server\" in two terminals." >&2
    ;;
  *)
    fail "Usage: sh atlas.sh schema | publish [file.json]"
    ;;
esac
