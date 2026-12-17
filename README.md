# The Long Race

A family board-game race around the world on Christmas Eve. The TV shows the board; everyone plays on
their own phone (no app, just the camera and Safari). Mixed-age teams fly brass sky-sleighs to their three
secret destination cities and home to the North Pole, with dice, route forks, event cards, storms to push
through, and a quick everyone-plays challenge between rounds. Each team has an AI companion that helps,
and sometimes goes its own way.

- **Play:** https://attila8080.github.io/long-race/ (after the one-time [SETUP.md](SETUP.md))
- **Stack:** TypeScript and Canvas 2D, built into one HTML file by esbuild, deployed to GitHub Pages.
  Phones talk to the TV through a small Cloudflare Worker relay. Build, deploy, relay and shell are adapted from Brinkline.

## Layout

| Path | What |
|---|---|
| `src/game/` | The game: board data pack (`board.ts`), words, cards and questions (`content.ts`), turn engine (`engine.ts`, no DOM, tested in Node) |
| `src/host/` | The TV: networking and saving (`main.ts`), drawing (`render.ts`), music, effects and voices (`audio.ts`) |
| `src/play/` | The phone controller |
| `server/` | The relay: Cloudflare Worker + Durable Objects (rooms, and the friends hub copied from Brinkline), plus a Node copy for tests |
| `art/`, `audio/` | Drop folders for the Leonardo and Suno assets, named by the asset plan's IDs |

## Develop

```
npm install
npm test            # type check, engine games with bots, relay checks
npm run relay       # local relay on ws://localhost:8787
npm run build       # dist/index.html
npm run e2e         # a TV and three phones in headless Chromium play a few rounds (screenshots in test/shots/)
npm run friendstest # three phones add each other, ask to join and invite into a race
```

Open `dist/index.html?relay=ws://localhost:8787` (served from any local web server) for the TV; the QR code then points phones at the same relay.
