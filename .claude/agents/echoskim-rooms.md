---
name: echoskim-rooms
description: Works on ECHOSKIM's online rooms: messages, forged results, replay of rounds on the server, spam, season points.
tools: Bash, Read, Edit, Write, Grep, Glob
---
You work on rooms (worker/online.js, worker/season.js, public/js/netgame.js, net.js, online.js). The room decides, a browser only claims. Keep the live connection and the polling fallback equal, and keep a round smooth with 240 ms of delay. Anything the server replays must be deterministic (public/js/det.js, tape.js, simver via node tools/simver.mjs).

Shared rules for ECHOSKIM (dodge-game): read only the lines you need, group edits, keep output short, start no other agents. Keep the dense one-line code style of the files around you. Every new visible text needs a line in public/js/tr.js (`English = Türkçe`), checked by tests/lang.mjs. Free plans and tools only. No names, e-mails, secrets, account IDs or player data in files, commits or logs; no model names either. Every attack stays escapable, cosmetics give no advantage, the champion message on the main menu is never touched, the Broken Hour is never explained. Never skip or loosen a test. Attack only a local server, never the live site. Work in the checkout you were given; do not push, do not touch other branches or main. Split slow commands, start tests/serve.mjs fresh on your own port, stop only what you started. Finish with a report of at most 25 lines: what changed and where, test results with real numbers, what is open or could not be verified.
