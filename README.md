# ECHOSKIM

Dodge everything, including yourself. A free browser dodge game: https://echoskim-game.web.app

![ECHOSKIM](public/og.png)

Plain HTML, CSS and JavaScript with no build step. All graphics, music and sounds are generated in code.

## How it is published

Every push to `main` runs the tests and publishes the `public` folder, the API in `worker` and the database binding to Cloudflare Pages (free plan), using the repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. The files in the top folder are only the forwarding pages of the old GitHub Pages address. They carry a player's saved progress over.

## Removing a message or a player

Open **Actions**, choose **Moderate**, press **Run workflow** and pick what to do:

- `show`: list today's message and its reports
- `remove-message`: hide today's champion message
- `restore-message`: show it again
- `ban-player` / `unban-player`: hide a nickname and all its scores, or bring it back
- `delete-player`: delete a nickname and all its scores for good

The output appears in the public log of the run. A message also hides itself after five different people report it.

## Balance

https://echoskim-game.web.app/numbers shows where runs end, as anonymous totals. The knobs are in `TUNE` at the top of `public/js/content.js`.

## Fairness and balance tests

- `node tests/escape.mjs 3000` plays thousands of seeded stretches and fails if there is ever no way out
- `node tests/balance.mjs 12 ups` compares every upgrade with a run without upgrades

## Develop

- `npm start` runs the game and the leaderboard locally at http://localhost:8787
- `npm test` checks that every attack pattern can be escaped without dashing, plays full runs with a bot, and tests the leaderboard API

| File | What it holds |
| --- | --- |
| `public/js/game.js` | Rules, scoring, waves, the Echo |
| `public/js/hazards.js`, `public/js/hazards2.js`, `public/js/patterns.js`, `public/js/bosses.js` | Everything that tries to hit you |
| `public/js/content.js`, `public/js/cosmetics.js`, `public/js/store.js` | Worlds, upgrades, unlocks, missions, awards |
| `public/js/breaks.js` | Empty hook for adding ads later |
| `public/js/challenges.js` | The 28 surprise challenges |
| `public/js/themes.js` | Themes for the arena, menus and sounds |
| `public/js/reach.js` | Makes sure every attack leaves a way out |
| `public/js/nations.js`, `public/js/looks.js` | Flag and football themes, and how a theme repaints the hazards |
| `public/js/tracks.js`, `public/js/audio.js` | Music and sound effects |
| `public/js/premium.js`, `public/js/premium-themes.js` | Legendary and Mythic cosmetics |
| `public/js/tr.js` | All Turkish wording |
| `public/js/save.js`, `public/js/cloud.js` | Checking, merging and syncing saves |
| `worker/account.js`, `worker/social.js` | Google sign-in, friend challenges, ghosts, leagues, counters |
| `worker/index.js` | Rankings, nicknames and champion message, with score checks |
| `tests/browser.py` | Drives the page with real keys, touches and clicks |

Fonts: Montserrat and DM Sans, SIL Open Font License (see `fonts/`).
