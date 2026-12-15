#!/usr/bin/env bash
# Writes the manifest.json that is live in the bucket now to <file>, or an empty <file> when there is none yet
# (first build). Any other error (wrong secret, bucket missing) fails the job.
# Usage: scripts/fetch-previous.sh <file>
set -euo pipefail
file="$1"
for v in R2_ACCOUNT_ID R2_ACCESS_KEY_ID R2_SECRET_ACCESS_KEY R2_BUCKET; do
  [ -n "${!v:-}" ] || { echo "ERROR: secret $v is not set (repository Settings > Secrets and variables > Actions)" >&2; exit 1; }
done
export AWS_ACCESS_KEY_ID="$R2_ACCESS_KEY_ID" AWS_SECRET_ACCESS_KEY="$R2_SECRET_ACCESS_KEY" AWS_DEFAULT_REGION=auto
export AWS_REQUEST_CHECKSUM_CALCULATION=WHEN_REQUIRED AWS_RESPONSE_CHECKSUM_VALIDATION=WHEN_REQUIRED
s3=(aws --endpoint-url "https://$R2_ACCOUNT_ID.r2.cloudflarestorage.com")

keys="$("${s3[@]}" s3api list-objects-v2 --bucket "$R2_BUCKET" --prefix manifest.json --query 'Contents[].Key' --output text)"
if printf '%s\n' "$keys" | grep -qx 'manifest.json'; then
  "${s3[@]}" s3 cp "s3://$R2_BUCKET/manifest.json" "$file" --no-progress
  echo "Current manifest fetched."
else
  : > "$file"
  echo "No manifest in the bucket yet: this is the first build."
fi
