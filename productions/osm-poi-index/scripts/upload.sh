#!/usr/bin/env bash
# Publishes a finished build (<out>/tiles/..., <out>/manifest.json) to Cloudflare R2 through its S3 API.
#   1. new tiles only: keys are content-addressed, so an existing key already holds exactly these bytes (--size-only)
#   2. manifest.json last: the switch to the new build is one PUT; readers never see a half-uploaded build
#   3. delete tiles that neither the new nor the previous manifest uses (an Actor run that started on the previous
#      manifest a moment ago still finds its tiles)
# Usage: scripts/upload.sh <out-dir> <previous-manifest-or-empty-file>
# Env: R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET (GitHub secrets).
set -euo pipefail

out="$1"; prev="$2"
here="$(cd "$(dirname "$0")/.." && pwd)"
for v in R2_ACCOUNT_ID R2_ACCESS_KEY_ID R2_SECRET_ACCESS_KEY R2_BUCKET; do
  [ -n "${!v:-}" ] || { echo "ERROR: secret $v is not set (repository Settings > Secrets and variables > Actions)" >&2; exit 1; }
done
[ -s "$out/manifest.json" ] || { echo "ERROR: $out/manifest.json missing: refusing to upload a partial build" >&2; exit 1; }

export AWS_ACCESS_KEY_ID="$R2_ACCESS_KEY_ID" AWS_SECRET_ACCESS_KEY="$R2_SECRET_ACCESS_KEY" AWS_DEFAULT_REGION=auto
# Only send/check checksums when S3 requires them: avoids the aws-cli v2.23+ default checksum headers that R2 did not
# accept at first (harmless if R2 accepts them now)
export AWS_REQUEST_CHECKSUM_CALCULATION=WHEN_REQUIRED AWS_RESPONSE_CHECKSUM_VALIDATION=WHEN_REQUIRED
s3=(aws --endpoint-url "https://$R2_ACCOUNT_ID.r2.cloudflarestorage.com")
bucket="s3://$R2_BUCKET"

"${s3[@]}" s3 sync "$out/tiles" "$bucket/tiles" --size-only --no-progress \
  --content-type application/gzip --cache-control "public, max-age=31536000, immutable"
"${s3[@]}" s3 cp "$out/manifest.json" "$bucket/manifest.json" \
  --content-type application/json --cache-control "public, max-age=300"
echo "Manifest switched to the new build."

listing="$(mktemp)"; batches="$(mktemp -d)"
"${s3[@]}" s3api list-objects-v2 --bucket "$R2_BUCKET" --prefix tiles/ --query 'Contents[].Key' --output json > "$listing"
node "$here/src/cli.js" stale --listing "$listing" --next "$out/manifest.json" --previous "$prev" --out-dir "$batches"
for b in "$batches"/delete-*.json; do
  [ -e "$b" ] || continue
  "${s3[@]}" s3api delete-objects --bucket "$R2_BUCKET" --delete "file://$b" > /dev/null
done
echo "Upload done."
