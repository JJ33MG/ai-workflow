#!/usr/bin/env bash
# GitHub turns off scheduled workflows in a public repository after 60 days without repository activity. When the
# last commit is older than 40 days, this commits LAST-BUILD.md (date and counts of the build just published), which
# keeps the weekly schedule alive and leaves a public record of the build.
# Usage (in the publish job, after the upload): scripts/keepalive.sh out/manifest.json
set -euo pipefail
manifest="$1"
last="$(git log -1 --format=%ct)"
age_days=$(( ($(date +%s) - last) / 86400 ))
if [ "$age_days" -lt 40 ]; then
  echo "Last commit $age_days days ago: no keep-alive commit needed."
  exit 0
fi
node scripts/summary.mjs "$manifest" > LAST-BUILD.md
git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
git add LAST-BUILD.md
git commit -m "Record build $(node -e 'console.log(require(process.argv[1]).dataAsOf)' "$(realpath "$manifest")") (keeps the weekly schedule active)"
git push
