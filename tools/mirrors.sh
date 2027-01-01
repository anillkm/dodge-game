#!/usr/bin/env bash
# Publishes the same built game to every other address whose key is present. Usage: tools/mirrors.sh <built site> <source folder> <folder with node_modules>
# Keys: FIREBASE_SERVICE_ACCOUNT (web.app), VERCEL_TOKEN (vercel.app), RELAY_KEY (both ways through to the server), WORKERS_NAME=1 once the free workers.dev name is neutral.
# An address without a key is skipped; an address whose key fails makes this script fail.
set -uo pipefail
SITE=$(realpath "$1"); SRC=$(realpath "$2"); BIN="$(realpath "$3")/node_modules/.bin"; T=$(mktemp -d); bad=0
say() { grep -viE "token|secret|account|@" "$1" | tail -6; }
# workers.dev goes first: the main address takes the big files from there.
if [ -n "${WORKERS_NAME:-}" ]; then
  A="$T/cf"; mkdir -p "$A/tools" "$A/public/js"; cp -r "$SITE" "$A/site"; rm -f "$A/site/_worker.js"; cp -r "$SRC/tools/relay" "$A/tools/relay"; cp "$SRC"/public/js/*.js "$A/public/js/"; cp -r "$SRC/worker" "$A/worker"; cp "$SRC/tools/relay.wrangler.json" "$A/wrangler.json"
  # With the database and the rooms at hand this address answers by itself; without them it passes questions on.
  if [ -n "${DB_ID:-}" ]; then node -e 'const f=process.argv[1],fs=require("fs"),j=JSON.parse(fs.readFileSync(f));j.d1_databases=[{binding:"DB",database_name:"echoskim-scores",database_id:process.env.DB_ID}];if(process.env.ROOMS)j.durable_objects={bindings:[["ROOMS","Room"],["HUB","Hub"]].map(([name,class_name])=>({name,class_name,script_name:"echoskim-online"}))};fs.writeFileSync(f,JSON.stringify(j))' "$A/wrangler.json"; fi
  if (cd "$A" && "$BIN/wrangler" deploy > "$T/cf.log" 2>&1 && printf %s "$RELAY_KEY" | "$BIN/wrangler" secret put RELAY_KEY >> "$T/cf.log" 2>&1); then echo "published workers.dev"; else echo "::error::workers.dev was not published"; say "$T/cf.log"; bad=1; fi
fi
if [ -n "${FIREBASE_SERVICE_ACCOUNT:-}" ]; then
  umask 077; printf %s "$FIREBASE_SERVICE_ACCOUNT" > "$T/key.json"
  P=$(node -p 'JSON.parse(require("fs").readFileSync(process.argv[1])).project_id' "$T/key.json")
  (cd "$SRC" && node tools/firebase.mjs "$SITE" "$T/fire" "$P")
  if (cd "$T/fire" && GOOGLE_APPLICATION_CREDENTIALS="$T/key.json" npx --yes firebase-tools@14.27.0 deploy --only hosting --project "$P" --non-interactive > "$T/fire.log" 2>&1); then echo "published $P.web.app"; else echo "::error::web.app was not published"; say "$T/fire.log"; bad=1; fi
fi
if [ -n "${VERCEL_TOKEN:-}" ]; then
  A="$T/vercel"; N=${VERCEL_NAME:-echoskim}; mkdir -p "$A"; V=(npx --yes vercel@69.12.0 --token "$VERCEL_TOKEN" --cwd "$A")
  if (cd "$SRC" && node tools/vercel.mjs "$SITE" "$A" "$BIN/esbuild") && "${V[@]}" link --yes --project "$N" > "$T/v.log" 2>&1 && "${V[@]}" deploy --prebuilt --prod --yes >> "$T/v.log" 2>&1; then echo "published on Vercel as $N"; grep -oE "https://$N[a-z0-9-]*\.vercel\.app" "$T/v.log" | sort -u | head -3; else echo "::error::Vercel was not published"; say "$T/v.log"; bad=1; fi
fi
rm -rf "$T"; exit $bad
