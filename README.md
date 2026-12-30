# GamesBoard

Nine board and party games for one big screen, with everyone's phone as their controller.
The laptop or TV shows the table. Hidden cards, roles and fleets stay on the phones.

**[Play it in your browser](https://gamesboard.vercel.app)** on one screen. To use phones as controllers, [run it on your own computer](#play-with-phones).

![The GamesBoard shelf with nine game boxes, and a button to play the chosen one](docs/screens/home.png)

| | | |
| --- | --- | --- |
| ![Oligopoly](docs/screens/oligopoly.png) **Oligopoly**: buy cities, build, bankrupt your friends. 2-4 teams | ![Risky Isles](docs/screens/risky-isles.png) **Risky Isles**: take over a map of the world. 2-4 teams | ![The Road of Life](docs/screens/road-of-life.png) **The Road of Life**: spin, work, marry, retire. 2-4 teams |
| ![Codewords](docs/screens/codewords.png) **Codewords**: one-word clues for a team of guessers. 2 teams | ![Trivial Chase](docs/screens/trivial-chase.png) **Trivial Chase**: a quiz show with over 1,500 questions. 1-6 players | ![Guess Which](docs/screens/guess-which.png) **Guess Which**: ask questions to find the hidden face. 1-2 players |
| ![Battlefleet](docs/screens/battlefleet-teams.png) **Battlefleet**: find and sink the other fleet. 1-2 players | ![Mafia](docs/screens/mafia.png) **Mafia**: secret roles, accusations and votes. 5-10 players | ![You Know](docs/screens/you-know.png) **You Know**: match colours and numbers, empty your hand. 2-6 players |

You can play against the computer in Oligopoly, Risky Isles, The Road of Life, Guess Which, Battlefleet and You Know. Mafia fills empty places with computers.

## Play on one screen

[Download the project](https://github.com/MaxMil45/GamesBoard/archive/refs/heads/main.zip), unzip all of it, and open `index.html`. Nothing to install, and no internet needed after that. A laptop plugged into a TV works best.

Use the mouse, or the arrow keys and Enter. Escape goes back to the shelf and F fills the screen. On a 3D table, drag to look round and scroll to zoom.

## Play with phones

You need Python 3.10 or newer on the computer. Players need only a phone browser.

Hosting for a group? Use the [host checklist](docs/host-checklist.md).

1. Put the computer and the phones on the same Wi-Fi.
2. On Windows, open `Play.cmd`. GamesBoard fills the screen and puts an icon on the desktop for next time. Elsewhere, run `python server.py --open`.
3. Scan the code on the screen, type your name and tap Join.
4. Pick a game. You don't have to wait for every seat to fill.

If a phone goes quiet, the screen says who dropped out. In six of the games a computer plays for them until they are back. If the computer is restarted in the middle of a match, open GamesBoard again and choose Continue.

Only use this on Wi-Fi you trust, and don't open its port (8765) to the internet. The TV link printed at the start is private: it can see everything.

[Rules, options and how to change each game](docs/games.md)

## Limits

- Phones must be on the same Wi-Fi. There is no online play.
- Codewords, Trivial Chase and team games of Guess Which have no computer to stand in for a missing player, so they wait.
- The 3D tables need a browser with WebGL 2. Older ones get a flat board.
- Checked mostly on Windows with Microsoft Edge and simulated phones. Real TVs and phones have had much less testing.

## Development

GitHub Actions runs the rules and relay suites on pull requests and on pushes to `main`. Pull requests also run the Mafia and Battlefleet reconnect checks in a browser. The other browser checks are started by hand: `gh workflow run tests.yml` runs them all, and adding `-f suites="seats mafia"` runs only the ones named, which is much quicker after a fix. Run `npm test` for the rules and `npm run test:relay` for the relay. The browser checks use Playwright and Microsoft Edge. Run `npm run smoke` for all nine games, `npm run controllers` for the phone relay, `npm run quiz-show` for a whole Trivial Chase show, `npm run music` for the music, `npm run reconnect` for two whole matches in which a phone drops out mid-move, `npm run mafia` for Mafia on seven phones, `npm run phone-monkey` for four phones pressing random buttons in every game, `npm run tv-remote`, `npm run tv-night` and `npm run tv-benchmark` for TVs (docs/testing.md), `npm run game-night` for reveal drama/table talk/scoring, and `npm run oligopoly` for Oligopoly's takeover and table suites. Individual 3D game checks refresh their screenshots in docs/screens: `node tests/oligopoly.cjs`, `quiz-show.cjs`, `codewords.cjs`, `guess-which.cjs`, `road-of-life.cjs`, `battlefleet.cjs` and `you-know.cjs`.

Each game folder in src/games follows a consistent layout: `engine.js` holds the pure rules (tested in `tests/*.test.mjs`), `play.js` handles controls and phone dashboards, `table.js` builds the 3D scene (except Guess Which, which uses CSS 3D cards), and editable data lives in `board-data.js` (or `faces.js`/`questions.js` for Guess Which and `cards.js` for You Know). The shared tabletop (scene, camera, dice and layout helpers) lives in `src/core/table3d`.

[Every test and what it covers](docs/testing.md) · [How the room works](docs/architecture.md) · [Where the art, sounds and code came from](ASSET_MANIFEST.md)
