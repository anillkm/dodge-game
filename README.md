# ECHOSKIM

Dodge everything, including yourself. A free browser dodge game: https://anillkm.github.io/dodge-game/

![ECHOSKIM](og.png)

Plain HTML, CSS and JavaScript with no build step. All graphics, music and sounds are generated in code.

## How it is published

- The site itself: GitHub Pages, from the `main` branch.
- The worldwide rankings and the champion message: a Cloudflare Worker with a D1 database (free plan). Every push to `main` deploys it through GitHub Actions, using the repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.

## Removing a message or a player

Open **Actions**, choose **Moderate**, press **Run workflow** and pick what to do:

- `show`: list today's message and its reports
- `remove-message`: hide today's champion message
- `restore-message`: show it again
- `ban-player` / `unban-player`: hide a nickname and all its scores, or bring it back
- `delete-player`: delete a nickname and all its scores for good

The output appears in the public log of the run. A message also hides itself after five different people report it.

## Develop

- `npm start` runs the game and the leaderboard locally at http://localhost:8787
- `npm test` checks that every attack pattern can be escaped without dashing, plays full runs with a bot, and tests the leaderboard API

| File | What it holds |
| --- | --- |
| `js/game.js` | Rules, scoring, waves, the Echo |
| `js/hazards.js`, `js/patterns.js`, `js/bosses.js` | Everything that tries to hit you |
| `js/content.js`, `js/cosmetics.js`, `js/store.js` | Worlds, upgrades, unlocks, missions, awards |
| `js/ads.js` | Empty hook for adding ads later |
| `js/challenges.js` | The 18 surprise challenges |
| `js/themes.js` | Themes for the arena, menus and sounds |
| `js/tracks.js`, `js/audio.js` | Music and sound effects |
| `worker/index.js` | Rankings, nicknames and champion message, with score checks |
| `tests/browser.py` | Drives the page with real keys, touches and clicks |

Fonts: Montserrat and DM Sans, SIL Open Font License (see `fonts/`).
