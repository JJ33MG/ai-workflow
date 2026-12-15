#!/usr/bin/env bash
# One-time vendoring (not a build step of the page): installs exact versions into a temp dir and writes minified
# ES modules to ../vendor. The page itself loads them through its import map; nothing comes from a CDN at runtime.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; OUT="$HERE/../vendor"
THREE=0.187.0; GSAP=3.15.1; LENIS=1.3.30; ESBUILD=0.28.2
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
cp "$HERE"/vendor-entries/*.js "$TMP"/
(cd "$TMP" && npm init -y >/dev/null && npm install --no-audit --no-fund --ignore-scripts "three@$THREE" "gsap@$GSAP" "lenis@$LENIS" "esbuild@$ESBUILD" >/dev/null)
B="$TMP/node_modules/.bin/esbuild"
for m in three gsap lenis; do
  "$B" "$TMP/$m.js" --bundle --format=esm --minify --target=es2020 --legal-comments=eof --outfile="$OUT/$m.min.js"
done
cp "$TMP/node_modules/three/LICENSE" "$OUT/LICENSE-three.txt"
cp "$TMP/node_modules/lenis/LICENSE" "$OUT/LICENSE-lenis.txt"
printf 'GSAP %s is distributed under the GSAP Standard "no charge" license: https://gsap.com/standard-license\n(free for commercial use; not allowed in no-code visual animation builders that compete with Webflow).\n' "$GSAP" > "$OUT/LICENSE-gsap.txt"
printf 'three %s (MIT)\ngsap %s with ScrollTrigger (GSAP Standard license)\nlenis %s (MIT)\nbuilt with esbuild %s from tools/vendor-entries by tools/build-vendor.sh\n' "$THREE" "$GSAP" "$LENIS" "$ESBUILD" > "$OUT/VERSIONS.txt"
ls -la "$OUT"
