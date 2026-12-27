# ECHOSKIM

Dodge everything, including yourself. A free browser dodge game: https://anillkm.github.io/dodge-game/

![ECHOSKIM](og.png)

Plain HTML, CSS and JavaScript with no build step. All graphics, music and sounds are generated in code.

## Global leaderboard

GitHub Pages can only serve files, so on that address scores stay on each player's device. The Cloudflare version adds the worldwide board (Worker + D1, free plan):

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/anillkm/dodge-game)

The Worker serves the whole game and creates its own tables on first use. To make the GitHub Pages copy use the same board, put the Worker address in `API_BASE` in `js/config.js`.

## Develop

- `npm start` runs the game and the leaderboard locally at http://localhost:8787
- `npm test` checks that every attack pattern can be escaped without dashing, plays full runs with a bot, and tests the leaderboard API

| File | What it holds |
| --- | --- |
| `js/game.js` | Rules, scoring, waves, the Echo |
| `js/hazards.js`, `js/patterns.js`, `js/bosses.js` | Everything that tries to hit you |
| `js/content.js`, `js/cosmetics.js`, `js/store.js` | Worlds, upgrades, unlocks, missions, awards |
| `js/ads.js` | Empty hook for adding ads later |
| `worker/index.js` | Leaderboard API with score checks |

Fonts: Montserrat and DM Sans, SIL Open Font License (see `fonts/`).
