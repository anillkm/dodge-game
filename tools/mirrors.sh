#!/usr/bin/env bash
# Publishes the same built game to every other address whose key is present. Usage: tools/mirrors.sh <built site> <source folder> <folder with node_modules>
# Keys: FIREBASE_SERVICE_ACCOUNT (web.app), DENO_DEPLOY_TOKEN (deno.net), RELAY_KEY (both ways through to the server), WORKERS_NAME=1 once the free workers.dev name is neutral.
# An address without a key is skipped; an address whose key fails makes this script fail.
set -uo pipefail
SITE=$(realpath "$1"); SRC=$(realpath "$2"); BIN="$(realpath "$3")/node_modules/.bin"; T=$(mktemp -d); bad=0
say() { grep -viE "token|secret|account|@" "$1" | tail -6; }
if [ -n "${FIREBASE_SERVICE_ACCOUNT:-}" ]; then
  umask 077; printf %s "$FIREBASE_SERVICE_ACCOUNT" > "$T/key.json"
  P=$(node -p 'JSON.parse(require("fs").readFileSync(process.argv[1])).project_id' "$T/key.json")
  (cd "$SRC" && node tools/firebase.mjs "$SITE" "$T/fire" "$P")
  if (cd "$T/fire" && GOOGLE_APPLICATION_CREDENTIALS="$T/key.json" npx --yes firebase-tools@14 deploy --only hosting --project "$P" --non-interactive > "$T/fire.log" 2>&1); then echo "published $P.web.app"; else echo "::error::web.app was not published"; say "$T/fire.log"; bad=1; fi
fi
if [ -n "${DENO_DEPLOY_TOKEN:-}" ]; then
  A="$T/deno"; mkdir -p "$A/tools" "$A/public/js"; cp -r "$SITE" "$A/site"; rm -f "$A/site/_worker.js"; cp -r "$SRC/tools/relay" "$A/tools/relay"; cp "$SRC/public/js/config.js" "$A/public/js/"; ORG=${DENO_ORG:-echoskim}; APP=${DENO_APP:-echoskim}; O=(--org "$ORG" --app "$APP" --json --non-interactive)
  # Creating it again only fails because it exists; the publishing below is what counts.
  (cd "$A" && "$BIN/deno" deploy create --org "$ORG" --app "$APP" --source local --do-not-use-detected-build-config --runtime-mode dynamic --entrypoint tools/relay/deno.js --region eu --json --non-interactive > "$T/create.log" 2>&1) && echo "created the Deno app"
  (cd "$A" && { "$BIN/deno" deploy env add RELAY_KEY "$RELAY_KEY" --secret "${O[@]}" || "$BIN/deno" deploy env update-value RELAY_KEY "$RELAY_KEY" "${O[@]}"; } > "$T/env.log" 2>&1) || echo "::warning::The relay key was not saved on Deno"
  if (cd "$A" && "$BIN/deno" deploy --prod "${O[@]}" > "$T/deno.log" 2>&1); then echo "published $APP.$ORG.deno.net"; else echo "::error::deno.net was not published"; say "$T/create.log"; say "$T/deno.log"; bad=1; fi
fi
if [ -n "${WORKERS_NAME:-}" ]; then
  A="$T/cf"; mkdir -p "$A/tools" "$A/public/js"; cp -r "$SITE" "$A/site"; rm -f "$A/site/_worker.js"; cp -r "$SRC/tools/relay" "$A/tools/relay"; cp "$SRC/public/js/config.js" "$A/public/js/"; cp "$SRC/tools/relay.wrangler.json" "$A/wrangler.json"
  if (cd "$A" && "$BIN/wrangler" deploy > "$T/cf.log" 2>&1 && printf %s "$RELAY_KEY" | "$BIN/wrangler" secret put RELAY_KEY >> "$T/cf.log" 2>&1); then echo "published workers.dev"; else echo "::error::workers.dev was not published"; say "$T/cf.log"; bad=1; fi
fi
rm -rf "$T"; exit $bad
