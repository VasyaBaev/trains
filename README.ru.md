# Паровозы · Эпоха пара

[Играть](https://vasyabaev.github.io/trains/?lang=ru) · [English](README.md) · [Руководство стрелочника](docs/gameplay.ru.md) · [Как помочь игре](CONTRIBUTING.md)

Два гудка, одна стрелка. Грузовой должен попасть в тупик 2, а пассажирский следом за ним — в тупик 1. Успеете вернуть стрелку?

❄️ В [«Волшебном экспрессе»](https://vasyabaev.github.io/trains/?lang=ru&event=winter) вас ждут три смены на Фонарном перевале. Успейте доставить подарок на платформу ¾ до полуночи. Снежинка на карте открывает станцию круглый год. Прогресс 33 исторических смен сохраняется отдельно.

<p align="center"><a href="https://vasyabaev.github.io/trains/?lang=ru"><img src="docs/media/play-ru.svg" width="308" alt="Играть в браузере"></a></p>
<p align="center"><a href="https://vasyabaev.github.io/trains/?lang=ru"><img src="assets/cover.webp" width="860" alt="Играть в браузере"></a></p>

[English](https://vasyabaev.github.io/trains/?lang=en) · [Русский](https://vasyabaev.github.io/trains/?lang=ru) · [Deutsch](https://vasyabaev.github.io/trains/?lang=de) · [Español](https://vasyabaev.github.io/trains/?lang=es) · [Français](https://vasyabaev.github.io/trains/?lang=fr) · [Português](https://vasyabaev.github.io/trains/?lang=pt)

[Tiếng Việt](https://vasyabaev.github.io/trains/?lang=vi) · [ไทย](https://vasyabaev.github.io/trains/?lang=th) · [हिन्दी](https://vasyabaev.github.io/trains/?lang=hi) · [Türkçe](https://vasyabaev.github.io/trains/?lang=tr) · [العربية](https://vasyabaev.github.io/trains/?lang=ar)

[简体中文](https://vasyabaev.github.io/trains/?lang=zh) · [한국어](https://vasyabaev.github.io/trains/?lang=ko) · [日本語](https://vasyabaev.github.io/trains/?lang=ja) · [Bahasa Melayu](https://vasyabaev.github.io/trains/?lang=ms) · [Bahasa Indonesia](https://vasyabaev.github.io/trains/?lang=id)

**Удобнее всего играть на планшете** с экраном 1024 × 768 или 768 × 1024. Подойдут также телефон и компьютер с мышью. Устанавливать игру и создавать аккаунт не нужно. Игра запоминает пройденные смены, звук и язык в этом браузере, если доступно локальное хранилище.

## Первая смена

Откройте **расписание**. Пока оно открыто, часы стоят. Коснитесь стрелки с нужной буквой и проверьте, куда ведёт золотая линия. Поезд затормозит сам. Как только последний вагон пройдёт стрелку, переведите её для следующего поезда.

![Два поезда у стрелки в Элликотт-Миллс](docs/media/first-shift.gif)

Впереди **33 смены**, **восемь паровозов** и **девять типов вагонов**. Прислушивайтесь к гудкам, касайтесь строк расписания, чтобы найти следующую стрелку, пропускайте встречные составы и давайте сигнал к отправлению. Если что-то пойдёт не так, местная газета объяснит причину. В [руководстве](docs/gameplay.ru.md) разобраны первые 35 секунд игры.

## Десять станций Америки

От каменного депо 1835 года до Нью-Йорка 1910 года. У каждого макета есть деталь настоящего вокзала. Схемы путей и расписания придуманы для игры.

<table>
  <tr><td width="50%"><img src="docs/media/station-0.jpg" alt="Элликотт-Миллс"><br><b>Элликотт-Миллс</b> · 1835</td><td width="50%"><img src="docs/media/station-1.jpg" alt="Хановер-Джанкшен"><br><b>Хановер-Джанкшен</b> · 1863</td></tr>
  <tr><td width="50%"><img src="docs/media/station-2.jpg" alt="Пойнт-оф-Рокс"><br><b>Пойнт-оф-Рокс</b> · 1875</td><td width="50%"><img src="docs/media/station-3.jpg" alt="Сакраменто"><br><b>Сакраменто</b> · 1876</td></tr>
  <tr><td width="50%"><img src="docs/media/station-4.jpg" alt="Дуранго"><br><b>Дуранго</b> · 1883</td><td width="50%"><img src="docs/media/station-5.jpg" alt="Холли"><br><b>Холли</b> · 1886</td></tr>
  <tr><td width="50%"><img src="docs/media/station-6.jpg" alt="Сент-Луис"><br><b>Сент-Луис</b> · 1894</td><td width="50%"><img src="docs/media/station-7.jpg" alt="Бостон"><br><b>Бостон</b> · 1899</td></tr>
  <tr><td width="50%"><img src="docs/media/station-8.jpg" alt="Ричмонд"><br><b>Ричмонд</b> · 1901</td><td width="50%"><img src="docs/media/station-9.jpg" alt="Нью-Йорк"><br><b>Нью-Йорк</b> · 1910</td></tr>
</table>

## Запуск и участие

В основе игры Canvas 2D, спрайты, модули JavaScript и Web Audio. Для локального запуска нужен Node.js 22 или новее. Устанавливать зависимости не требуется.

```sh
npm start
npm test
npm run build
```

Откройте адрес, который напечатает первая команда. Во втором терминале можно запустить проверки и собрать сайт в `dist/`. Предлагайте улучшения анимации, переводов, управления, доступности и схем станций через [pull request](CONTRIBUTING.md).

## Связаться с автором

Подписывайтесь на автора игры в [LinkedIn](https://www.linkedin.com/in/vasiliibaev/) и [X (Twitter)](https://twitter.com/Vasya_Baev). Если придумали новую станцию или заметили ошибку, [напишите об этом на GitHub](https://github.com/VasyaBaev/trains/issues). Там к обсуждению смогут присоединиться другие игроки и разработчики.

## Лицензия

Код, документация и оригинальные материалы игры доступны по [лицензии MIT](LICENSE). Можно создавать свои станции, размещать форки на собственных сайтах и распространять изменённые версии, в том числе в коммерческих целях. Во всех копиях игры или её существенных частей сохраняйте уведомление об авторских правах и текст разрешения MIT. У сторонних звуков и шрифта [свои лицензии](CREDITS.md).
