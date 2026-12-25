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
- Photos: Wikimedia Commons, listed in [`public/photos/CREDITS.md`](public/photos/CREDITS.md)
- Music: public-domain carols, arranged and synthesised in the app
- Fonts: LXGW WenKai and Alegreya, SIL Open Font License (texts in [`src/fonts`](src/fonts))
- Unicorn, girl and night sky: cut out of the family’s own story pictures (originals not in this repository). The other illustrations are made for this game and painted to match by [`scripts/draw.mjs`](scripts/draw.mjs) and [`scripts/paint.py`](scripts/paint.py)
- Symbols in the questions: painted from Noto Color Emoji, SIL Open Font License

## Online party for two families

Create Game, Join Game and Local Game are on the welcome screen. Without a Firebase configuration the online buttons explain that rooms are not switched on yet; Local Game always works.

### Switch it on (Firebase Spark plan, free)

1. [Firebase console](https://console.firebase.google.com): create a project just for this game. Google Analytics is not needed. Stay on the Spark plan.
2. **Authentication > Get started > Sign-in method > Anonymous > Enable.**
3. **Realtime Database > Create database**, choose Belgium (europe-west1), start in **locked mode**. (Not Firestore.)
4. **Realtime Database > Rules**: replace everything with [`database.rules.json`](database.rules.json), then Publish. Publish it again whenever the file changes, before deploying the new version.
5. **Project settings > Your apps > Web (`</>`)**: register an app without Hosting and copy the `firebaseConfig` snippet. It must contain `databaseURL`; if not, copy the URL shown at the top of the Realtime Database page into it.
6. Put the snippet on one line in [`.env.production`](.env.production) and push to `main`. The site deploys by itself.

The web configuration is public by design; the rules protect the data. Never add a service account key.

### How it works

- Every phone signs in anonymously and listens to one room. The host's phone runs the game (`src/online/net.ts`): it closes each question once every phone has answered or time is up, scores it once in a transaction and publishes the result. If it disappears, another connected phone takes over in about 15 seconds, and the organiser's phone takes the role back when it returns.
- An adult and a child answer together on one phone and each earn the points. All five games work the same way: every phone answers for its own people. In Unicorn Says and Treasure Hunt that means a yes or no for each person; an adult also chooses for the child.
- Most Likely To: one secret vote per phone, 100 points for each person on a phone that matched the top choice. A family's score is always the sum of its people. Categories (everyone, adults, kids, kids decide) are skipped when there are not enough people for them.
- Every right answer is worth 100 points per person. The only extra is 50 for the most creative treasure, and that vote can be switched off.
- A phone that drops out for less than 13 seconds is still waited for. Only the host can end a question early, in the room menu and after a confirmation.
- Points are a ledger with one row per question, so nothing can be paid twice. Rules are generated by `scripts/rules.mjs`: one answer per phone, only while the question is open, visible only to its author and the host's phone.
- China oder Deutschland? has 40 questions in [`china-questions.ts`](src/online/china-questions.ts) (Chinese and German, with sources). Photos and licences are in [`china-photos.ts`](src/online/china-photos.ts) and [`public/photos/CREDITS.md`](public/photos/CREDITS.md); a question without a photo shows its emoji. The choices are shown for three seconds before the answer. The host can stay ten seconds longer with an answer.
- Was hörst du? uses [`soundbank.ts`](src/online/soundbank.ts). It is a draft made from the recordings already in the game, until the approved list is put in. Sound files have neutral names, so they do not give the answer away.
- The host taps the games on and off in the lobby. Order, number of questions and time are in the room menu under Settings.
- **Duel for Two** is the same room with two phones, one person each. It has four games: Most Likely To is left out because a secret vote of two always ties, and so is the creativity vote. `npm run e2e:duel` plays one against the emulators.
- The lobby shows for each village whether its sound works yet.
- One device per village plays the mystery sounds: a big screen with sound switched on, otherwise a phone. Any phone of the village can take over, and each village has two extra replays per question.
- Big Screen on the welcome screen shows a room on a television. It takes no place, sees no answers and is optional.
- Avatars can be a photo, cropped to 160 x 160 on the phone and stored only in the room. Anybody who knows the six-digit code can see them until the room is deleted or expires.
- Anybody can name their own village in the lobby; the name is fixed when the game starts.
- Rooms expire after 24 hours and are then unreadable. They are deleted when the next room is created, or at once with Delete room.

### Develop and test

```
npm run emulators      # Auth and Realtime Database emulators, needs Java 25 or newer
npm run rules:check    # what the security rules must allow and refuse
npm run e2e:online     # six phones, ten people, a complete party with two big screens
```
