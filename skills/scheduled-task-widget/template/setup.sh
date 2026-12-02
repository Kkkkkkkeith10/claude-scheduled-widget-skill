#!/bin/bash
# One-time setup (safe to run again): signs in to Cloudflare, creates storage, deploys the
# board, sets the keys and prints the link for your iPhone.
#   ./setup.sh          set up or update
#   ./setup.sh --demo   also post two example cards
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$DIR/worker"
command -v npx >/dev/null || { echo "Needs Node.js (npx). Install it from https://nodejs.org and run this again."; exit 1; }
W() { npx -y wrangler@4 "$@"; }
say() { printf '\n\033[1m%s\033[0m\n' "$*"; }

touch "$DIR/keys.env"; chmod 600 "$DIR/keys.env"
# shellcheck disable=SC1091
source "$DIR/keys.env"

say "1/6  Cloudflare sign-in"
if W whoami 2>&1 | grep -qi "not authenticated"; then
  echo "A browser window will open: click Allow."
  W login
fi
W whoami | grep -iE "email|account" | head -3 || true

say "2/6  Storage (KV namespace)"
if [ -z "${KV_ID:-}" ]; then
  find_kv() { W kv namespace list 2>/dev/null | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{const a=JSON.parse(s.slice(s.indexOf("[")));const n=a.find(x=>x.title==="claude-daily-brief-BOARD");if(n)console.log(n.id)}catch(e){}})'; }
  KV_ID="$(find_kv)"
  if [ -z "$KV_ID" ]; then W kv namespace create claude-daily-brief-BOARD >/dev/null; KV_ID="$(find_kv)"; fi
  [ -n "$KV_ID" ] || { echo "Could not create the KV namespace."; exit 1; }
  echo "KV_ID=$KV_ID" >> "$DIR/keys.env"
fi
echo "KV namespace: $KV_ID"
cat > wrangler.toml <<TOML
name = "claude-daily-brief"
main = "src/index.js"
compatibility_date = "2025-06-01"
workers_dev = true
rules = [{ type = "Text", globs = ["**/*.html", "**/*.txt"], fallthrough = true }]

[[kv_namespaces]]
binding = "BOARD"
id = "$KV_ID"
TOML

say "3/6  Deploy"
script -q "$DIR/deploy.log" npx -y wrangler@4 deploy
BOARD_URL="$(grep -Eo 'https://claude-daily-brief\.[a-z0-9-]+\.workers\.dev' "$DIR/deploy.log" | head -1)"
[ -n "$BOARD_URL" ] || { echo "Deployed, but no workers.dev URL found in deploy.log."; exit 1; }
grep -q '^BOARD_URL=' "$DIR/keys.env" && sed -i '' "s#^BOARD_URL=.*#BOARD_URL=$BOARD_URL#" "$DIR/keys.env" || echo "BOARD_URL=$BOARD_URL" >> "$DIR/keys.env"
echo "$BOARD_URL"

say "4/6  Keys"
if [ -z "${WRITE_KEY:-}" ]; then
  WRITE_KEY="$(openssl rand -hex 24)"; READ_KEY="$(openssl rand -hex 16)"
  printf 'WRITE_KEY=%s\nREAD_KEY=%s\n' "$WRITE_KEY" "$READ_KEY" >> "$DIR/keys.env"
fi
umask 077; TMP="$(mktemp)"
printf '{"WRITE_KEY":"%s","READ_KEY":"%s"}' "$WRITE_KEY" "$READ_KEY" > "$TMP"
W secret bulk "$TMP" >/dev/null; rm -f "$TMP"
echo "Keys saved in $DIR/keys.env (only on this Mac)."

say "5/6  Demo cards"
if [ "${1:-}" = "--demo" ]; then
  sleep 3
  TODAY="$(date +%F)"; NOW="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
  for f in "$DIR"/examples/cards/*.json; do
    TMPC="$(mktemp)"
    sed -e "s/__TODAY__/$TODAY/g" -e "s/__NOW__/$NOW/g" "$f" > "$TMPC"
    for try in 1 2 3 4 5; do "$DIR/post.sh" "$TMPC" && break; sleep 4; done
    rm -f "$TMPC"
  done
else
  echo "Skipped. Run ./setup.sh --demo to load two example cards."
fi

say "6/6  Your iPhone"
INSTALL="$BOARD_URL/install?k=$READ_KEY"
SC="$HOME/Library/Mobile Documents/iCloud~dk~simonbs~Scriptable/Documents"
if [ -d "$SC" ]; then
  curl -fsS "$BOARD_URL/widget.js?k=$READ_KEY" -o "$SC/Daily brief.js" && echo "Copied the widget into Scriptable's iCloud folder."
fi
echo "Scan this with your iPhone camera, or AirDrop the link to it:"
npx -y qrcode-terminal@0.12.0 "$INSTALL" 2>/dev/null || true
echo "$INSTALL"
printf '%s' "$INSTALL" | pbcopy && echo "(link copied to the clipboard)"
say "Done."
