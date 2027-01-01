# Trains · Age of Steam

[Play now](https://vasyabaev.github.io/trains/) · [По-русски](README.ru.md) · [Player’s guide](docs/gameplay.md) · [Contribute](CONTRIBUTING.md)

Two whistles, one switch. A freight train needs Bay 2. The passenger train right behind it needs Bay 1. Can you switch the line back in time?

❄️ [Winter Express](https://vasyabaev.github.io/trains/?lang=en&event=winter) adds three shifts at Lantern Pass. Send the last train to Platform ¾ before midnight. The snowflake on the map opens the station year-round. The 33 historical shifts keep their own progress.

<p align="center"><a href="https://vasyabaev.github.io/trains/?lang=en"><img src="docs/media/play-en.svg" width="308" alt="Play in your browser"></a></p>
<p align="center"><a href="https://vasyabaev.github.io/trains/?lang=en"><img src="assets/cover.webp" width="860" alt="Play in your browser"></a></p>

[English](https://vasyabaev.github.io/trains/?lang=en) · [Русский](https://vasyabaev.github.io/trains/?lang=ru) · [Deutsch](https://vasyabaev.github.io/trains/?lang=de) · [Español](https://vasyabaev.github.io/trains/?lang=es) · [Français](https://vasyabaev.github.io/trains/?lang=fr) · [Português](https://vasyabaev.github.io/trains/?lang=pt)

[Tiếng Việt](https://vasyabaev.github.io/trains/?lang=vi) · [ไทย](https://vasyabaev.github.io/trains/?lang=th) · [हिन्दी](https://vasyabaev.github.io/trains/?lang=hi) · [Türkçe](https://vasyabaev.github.io/trains/?lang=tr) · [العربية](https://vasyabaev.github.io/trains/?lang=ar)

[简体中文](https://vasyabaev.github.io/trains/?lang=zh) · [한국어](https://vasyabaev.github.io/trains/?lang=ko) · [日本語](https://vasyabaev.github.io/trains/?lang=ja) · [Bahasa Melayu](https://vasyabaev.github.io/trains/?lang=ms) · [Bahasa Indonesia](https://vasyabaev.github.io/trains/?lang=id)

**Best on a tablet** in landscape at 1024 × 768 or portrait at 768 × 1024. You can also play with a mouse or on a phone. No account or installation needed. The game remembers your progress, sound and language in this browser when storage is available.

## Your first shift

Open the **Timetable** to pause time and check each route. Tap the lettered switch to change the gold line. The train brakes on its own. When the last car clears the switch, set it for the next train.

![Two trains approach the switch at Ellicott’s Mills](docs/media/first-shift.gif)

Across **33 shifts**, you’ll meet **eight steam locomotives** and **nine types of cars**. Follow the whistle, tap a train’s row to find its next switch, then set up through routes and dispatch departures. The local newspaper explains missed stops and collisions. The [player’s guide](docs/gameplay.md) walks through the first 35 seconds.

## Ten American stations

Travel from an 1835 stone depot to New York in 1910. Each miniature takes a detail from a historic station. Track layouts and timetables are designed for play.

<table>
  <tr><td width="50%"><img src="docs/media/station-0.jpg" alt="Ellicott’s Mills"><br><b>Ellicott’s Mills</b> · 1835</td><td width="50%"><img src="docs/media/station-1.jpg" alt="Hanover Junction"><br><b>Hanover Junction</b> · 1863</td></tr>
  <tr><td width="50%"><img src="docs/media/station-2.jpg" alt="Point of Rocks"><br><b>Point of Rocks</b> · 1875</td><td width="50%"><img src="docs/media/station-3.jpg" alt="Sacramento"><br><b>Sacramento</b> · 1876</td></tr>
  <tr><td width="50%"><img src="docs/media/station-4.jpg" alt="Durango"><br><b>Durango</b> · 1883</td><td width="50%"><img src="docs/media/station-5.jpg" alt="Holly"><br><b>Holly</b> · 1886</td></tr>
  <tr><td width="50%"><img src="docs/media/station-6.jpg" alt="St. Louis"><br><b>St. Louis</b> · 1894</td><td width="50%"><img src="docs/media/station-7.jpg" alt="Boston"><br><b>Boston</b> · 1899</td></tr>
  <tr><td width="50%"><img src="docs/media/station-8.jpg" alt="Richmond"><br><b>Richmond</b> · 1901</td><td width="50%"><img src="docs/media/station-9.jpg" alt="New York"><br><b>New York</b> · 1910</td></tr>
</table>

## Run and improve the game

The game uses Canvas 2D, sprite sheets, native JavaScript modules and Web Audio. Use Node.js 22 or newer. No dependency installation is required.

```sh
npm start
npm test
npm run build
```

Open the address printed by the first command. Use a second terminal for tests and the static build in `dist/`. Contributions to animation, accessibility, translations, controls and station layouts are welcome. See [how to contribute](CONTRIBUTING.md).

## Get in touch

Follow the game's creator on [LinkedIn](https://www.linkedin.com/in/vasiliibaev/) or [X (Twitter)](https://twitter.com/Vasya_Baev). Have an idea for a station or spotted a bug? [Open an issue](https://github.com/VasyaBaev/trains/issues) so other players and contributors can join the discussion.

## License

The [MIT License](LICENSE) covers the code, documentation and original game content. You can build your own stations, host a fork and distribute modified versions, including commercially. Keep the copyright and permission notices with all copies or substantial portions of the game. Third-party audio and the font retain [their own licenses](CREDITS.md).
