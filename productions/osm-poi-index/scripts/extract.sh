#!/usr/bin/env bash
# Downloads this shard's Geofabrik extracts one at a time and turns each into compact rows:
#   download .osm.pbf -> osmium tags-filter (our categories) -> osmium export (GeoJSON-seq) | node reduce -> delete PBFs
# Only one extract is on disk at a time (largest: France, ~5 GB), so a standard GitHub runner (14 GB SSD) is enough.
#
# Usage: scripts/extract.sh <shard> <shards> <rows-dir> <region-file>...
#   shard/shards: this job handles every line i of the region list with i % shards == shard.
# Env:  DOWNLOAD_BASE (default https://download.geofabrik.de), PACE_SECONDS (pause between downloads, default 30),
#       USER_AGENT (identifies us to Geofabrik, as their etiquette asks).
set -euo pipefail

shard="$1"; shards="$2"; rows_dir="$3"; shift 3
base="${DOWNLOAD_BASE:-https://download.geofabrik.de}"
pace="${PACE_SECONDS:-30}"
ua="${USER_AGENT:-osm-poi-index/1.0 (+https://github.com/JJ33MG/osm-poi-index; weekly build, one download per extract per week)}"
here="$(cd "$(dirname "$0")/.." && pwd)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
mkdir -p "$rows_dir"

mapfile -t filters < <(node "$here/src/cli.js" filter-args)
mapfile -t regions < <(cat "$@" | sed 's/#.*//; s/[[:space:]]//g' | grep -v '^$')
[ "${#regions[@]}" -gt 0 ] || { echo "ERROR: no regions in $*" >&2; exit 1; }

n=0
first=1
for i in "${!regions[@]}"; do
  [ $((i % shards)) -eq "$shard" ] || continue
  region="${regions[$i]}"
  slug="${region//\//__}"
  pbf="$work/$slug.osm.pbf"
  [ "$first" -eq 1 ] || sleep "$pace"
  first=0
  echo "::group::$region"
  # --retry also covers HTTP 429 and honours Retry-After; a 404 (renamed extract) fails at once.
  curl --fail --location --silent --show-error --retry 6 --retry-delay 120 --retry-max-time 5400 \
    --user-agent "$ua" --output "$pbf" "$base/$region-latest.osm.pbf"
  echo "$region: $(du -h "$pbf" | cut -f1) downloaded"
  stamp="$(osmium fileinfo -g header.option.osmosis_replication_timestamp "$pbf" || true)"
  bbox="$(osmium fileinfo -g header.boxes "$pbf" || true)"
  osmium tags-filter --overwrite --output "$work/$slug.filtered.osm.pbf" "$pbf" "${filters[@]}"
  rm -f "$pbf"
  osmium export "$work/$slug.filtered.osm.pbf" --output-format geojsonseq --add-unique-id=type_id \
      --format-option print_record_separator=false --output - \
    | node "$here/src/cli.js" reduce --region "$region" --out "$rows_dir/$slug.ndjson.gz" \
        ${stamp:+--data-as-of "$stamp"} ${bbox:+--bbox "$bbox"}
  rm -f "$work/$slug.filtered.osm.pbf"
  n=$((n + 1))
  echo "::endgroup::"
done
echo "Shard $shard/$shards: $n extracts done."
