# Contributing to Trains

[Overview](README.md) · [Об игре](README.ru.md) · [Player’s guide](docs/gameplay.md) · [Как играть](docs/gameplay.ru.md)

A clearer station sign, a better wheel animation or a more natural translation can make a whole shift easier to read. By submitting original work, you agree to share it under the project's [MIT License](LICENSE). For third-party material, include its source, license and required notices in [CREDITS.md](CREDITS.md).

## Run a local game

Use Node.js 22 or newer with npm. From the project root, run `npm start` and open the address printed in the terminal. Run checks in a second terminal.

```sh
npm test
npm run build
```

The tests use Node’s built-in runner. To work on a single part of the game, try `node --test tests/campaign.test.mjs`. This suite plays through the campaign, allowing time to move between switches.

## Where to start

| Change | Code | Useful check |
| --- | --- | --- |
| Train order, route or departure | [Campaign](game/campaign.mjs) and [simulation](game/simulation.mjs) | [Successful shifts](tests/campaign.test.mjs) and [incidents](tests/incidents.test.mjs) |
| Track geometry or platform clearance | [Railway](game/railway.mjs) and [platforms](game/platforms.mjs) | [Clearance](tests/clearance.test.mjs) |
| Wheel motion, steam or an object hidden behind the wrong sprite | [Rolling stock](game/rolling.mjs), [steam](game/steam.mjs) and [draw order](game/depth.mjs) | [Train positions](tests/consist.test.mjs) and [overlaps](tests/depth.test.mjs) |
| Touch controls, labels or layout | [Page](index.html), [screens](game/app.mjs) and [styles](style.css) | Try the switch buttons and timetable in both orientations |
| Translations or locomotive cards | [Languages](game/locale.mjs), [translations](game/locales/), [album](game/album.mjs) and [engine facts](game/engine-facts.mjs) | [Language checks](tests/languages.test.mjs), [album](tests/album.test.mjs) and the same shift in each affected language |

### A small example

The first shift’s script is `200 101`. Each group describes a train. The first digit selects the bay. The next two select the engine and car, counted from zero. So `200` sends Atlantic with a flatcar to Bay 2. In `101`, the same model brings a stagecoach to Bay 1.

When changing a shift, check that its tip still matches the route. Keep station, shift, engine and car entries in the same order across translations. The game uses Russian switch letters А, Б, В, Г, Д internally and displays A, B, C, D, E in the other languages.

## Share a change

1. Fork the repository and make a branch for one improvement. For a bug, describe how to reproduce it and add a test where practical.
2. Play the affected shift. For visual changes, try **1024 × 768** and **768 × 1024** in CSS pixels. Check that a finger can reach the controls and that the longest label fits. Append `?lang=fr` to the game address or use the [language links](README.md). For Arabic, check route arrows and times as well as text alignment. The map and camera still follow the tracks.
3. Run the tests and build. Open a pull request with the shift number, what changed and what you tested. A before-and-after screenshot or short clip helps reviewers judge motion and spacing.

For a larger idea, start with a concrete example. Which station would change? What decision would the player make? How much time would they have to find and set the switch?
