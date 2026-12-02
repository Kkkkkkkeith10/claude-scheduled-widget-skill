#!/bin/bash
# Post one card (a JSON file) to your board. Used by the scheduled tasks.
#   ~/.config/claude-daily-brief/post.sh /path/to/card.json
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
# shellcheck disable=SC1091
source "$DIR/keys.env"
[ -f "${1:-}" ] || { echo "usage: post.sh card.json" >&2; exit 2; }
curl -fsS --max-time 20 -X POST "$BOARD_URL/api/run" \
  -H "Authorization: Bearer $WRITE_KEY" -H "Content-Type: application/json" \
  --data-binary @"$1"
echo
