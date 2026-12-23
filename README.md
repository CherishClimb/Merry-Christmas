# 🦄 Unicorn Christmas Party · 独角兽圣诞派对

*A little magic, a lot of laughter. · 一点魔法，满屋欢笑。*

A bilingual (简体中文 + English) Christmas party game for 2–12 players on one phone or tablet. One person hosts, everyone plays. It installs as an app, works offline, and keeps all data on the device.

**Play:** https://cherishclimb.github.io/Merry-Christmas/

## The games

| Game | Stars |
|---|---|
| Guess the Sound · 魔法声音猜猜猜 (36 sounds) | 2 |
| Christmas Riddles · 圣诞脑筋急转弯 (67 riddles) | 3 |
| Unicorn Says · 独角兽说 (44 actions) | 1 |
| Christmas Treasure Hunt · 圣诞寻宝 (44 challenges) | 2 |
| Who's Most Likely To · 谁最有可能 (52 questions) | 2 |

**Christmas Adventure** plays all five in order, one gemstone each, and ends with an award ceremony and a memory card to save. **Quick Play** lets you pick any game.

## Install it on a phone

- **iPhone or iPad:** open the link in Safari, tap Share, then *Add to Home Screen*.
- **Android:** open the link in Chrome, tap the menu, then *Install app*.

Open it once while online and wait for "Ready to play offline". On iPhone, turn silent mode off to hear the sounds.

## Change the questions

All content is in [`src/data`](src/data), one file per game. Each text is a `[Chinese, English]` pair. After adding Chinese text, run `scripts/subset-fonts.py` to refresh the display font.

## Develop

```sh
npm install
npm run dev        # local server
npm test           # content and scoring rules
npm run build      # type check and production build
npm run e2e        # plays the built game in Chrome, including offline
```

Every star is an entry in a ledger with a fixed id ([`src/engine/state.ts`](src/engine/state.ts)). Totals are always calculated from it, so a double tap or a reload cannot count twice. Pushing to `main` tests and deploys the site.

## Credits

- Sounds: public domain and CC0 recordings, listed in [`public/sounds/CREDITS.md`](public/sounds/CREDITS.md)
- Music: public-domain carols, arranged and synthesised in the app
- Fonts: ZCOOL KuaiLe and Fredoka, SIL Open Font License (texts in [`src/fonts`](src/fonts))
- All illustrations are original vector art made for this game
