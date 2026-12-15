#!/bin/sh
# Packs each Actor into dist/<slug>.zip: the files Apify needs to build it (no node_modules, tests or storage).
# Jarne downloads it from the dashboard (Datawinkel), unzips it and runs `apify push` in the folder (docs/apify-store/STEPS-JARNE.md).
# Run after every change to an Actor, from anywhere: sh productions/apify/pack.sh
set -e
cd "$(dirname "$0")"
mkdir -p dist
for dir in */; do
  slug="${dir%/}"
  [ -f "$slug/.actor/actor.json" ] || continue
  tmp="$(mktemp -d)"
  mkdir -p "$tmp/$slug"
  cp -r "$slug/.actor" "$slug/src" "$slug/Dockerfile" "$slug/.dockerignore" "$slug/package.json" "$slug/package-lock.json" "$slug/README.md" "$tmp/$slug/"
  # fixed timestamps, so an unchanged Actor gives the same zip
  find "$tmp/$slug" -exec touch -d "2026-12-15 00:00:00" {} +
  rm -f "dist/$slug.zip"
  (cd "$tmp/$slug" && zip -qrX "$OLDPWD/dist/$slug.zip" .)
  rm -rf "$tmp"
  echo "dist/$slug.zip"
done
