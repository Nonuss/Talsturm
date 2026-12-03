#!/usr/bin/env bash
# Baut main nach $OUT und, falls vorhanden, den Zweig neu nach $OUT/neu (Vorschau des Umbaus).
set -euo pipefail
OUT="${1:-site}"
ROOT="$(git rev-parse --show-toplevel)"
TMP="$(mktemp -d)"
trap 'git -C "$ROOT" worktree prune; rm -rf "$TMP"' EXIT
rm -rf "$OUT"; mkdir -p "$OUT"
OUT="$(cd "$OUT" && pwd)"

# Zweig finden: lokal (im CI der gerade gebaute), sonst vom Server
ref() { git -C "$ROOT" rev-parse --verify -q "refs/heads/$1" || git -C "$ROOT" rev-parse --verify -q "refs/remotes/origin/$1" || true; }

build() { # $1 Zweig, $2 Ziel
  local r; r="$(ref "$1")"
  [ -z "$r" ] && { echo "Zweig $1 fehlt, übersprungen"; return 0; }
  git -C "$ROOT" worktree add --detach "$TMP/$1" "$r" >/dev/null
  (cd "$TMP/$1" && npm ci --no-audit --no-fund >/dev/null && npm run build >/dev/null)
  mkdir -p "$2"; cp -R "$TMP/$1/dist/." "$2/"
  git -C "$ROOT" worktree remove --force "$TMP/$1"
  echo "Zweig $1 ($r) gebaut nach $2"
}

build main "$OUT"
build neu "$OUT/neu"
