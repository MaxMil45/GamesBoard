# Development status

## 3D tabletop edition

Seven of the nine games run on a shared Three.js tabletop (src/core/table3d) with classic rules, Guess Which uses a CSS 3D wall of 24 flip-up cards, and Mafia an SVG town. Games without WebGL 2 fall back to a flat board. Display names are unchanged: Codewords, Trivial Chase, Oligopoly, The Road of Life, Risky Isles, Guess Which, Battlefleet, You Know and Mafia.

| Game | Table | Modes | Computer |
|---|---|---|---|
| Oligopoly | 40-space capital-city board, dice, houses and hotels, card decks | 2–4 teams, multi-deed trades, last solvent or 6/12/24 rounds, adjustable starting cash and landing rewards | 1–3 opponents, 4 levels |
| Trivial Chase | Quiz show on the big screen (show.js), or the six-spoke gem wheel board | 1–6 players, short or long show, or three or six gems on the board | — |
| Risky Isles | Natural Earth world map with 42 territories and optional extra sea routes, the Lost Isles with 48 lands or Starfall with 24 docks, dice tray, optional surprise events | 2–4 teams plus a neutral army for two teams | 4 levels |
| Codewords | 5×5 word cards, key stand, spies behind the cards, 13 themes | Two teams, optional co-op, mixed boards, own words | — |
| The Road of Life | 111-space road through eleven themed places, spinner, peg cars, follow camera | 2–4 teams | 4 levels |
| Guess Which | A wall of 24 flip-up faces and a question box | Questions answered by the other player, wacky or classic faces, own photos, solo or two teams, best of 1/3/5 | 3 levels |
| Battlefleet | Upright shot board and flat fleet board, ships and pegs | Solo or two teams, optional salvo and special bombs | 3 levels |
| You Know | Card table with a hand at every seat, deck, pile and direction ring | 2–6 people and computers, one round or first to 200/500, optional house rules with 16-card Mischief and 8-card Carnival packs | 3 levels |
| Mafia | A town with a house for every player, lights, arrows and graves | 5–10 people and computers, optional Jester, extra and home-made roles, clock and narrator | 1 level |

Every game saves at version 2, except Oligopoly and Guess Which at 3 and You Know and Mafia, which are on their first. Saves from the earlier flat versions show a "previous version" message instead of loading. Phones receive private information (Codewords key, Guess Which mystery face, Battlefleet fleet) through the existing relay and can hide it.

## Phones and live play

- A game sets `companion` (index.html) to give each phone its own data and let several seats act at once. The relay carries those actions on `acts`, separate from `moves`, which still mirrors the TV's buttons one seat at a time. All nine games use it. Risky Isles, Guess Which, You Know, Codewords, The Road of Life and Mafia have their own phone.js, which loads only when a match starts (`screens` in phone.html). Menus and results still mirror buttons.
- In Codewords several phones share a team, so its companion also sets `seats` (how many phones may act) and `members(team)`. While it runs, no buttons are mirrored. Only the clue-giver's own view carries the key, and `s.givers` remembers who that is.
- The auction clock and the computers' thinking time live in play.js (`runSale`). The engine only knows bids and the hammer, so saves and tests stay deterministic.
- Dropped-phone seat covering (`src/core/cover.js`, `COVER_DELAY_MS = 20000`) covers silent or host-selected seats using the existing computer players in Oligopoly, The Road of Life, Risky Isles, Battlefleet, You Know and Mafia. `server.py` reports `away` seconds on `/seats`, forwards `covered` on `/state`, and blocks covered seats from submitting moves or non-cheer actions. Hand-over and return wait until `busy` clears so no half-made move is interrupted, and hidden cards, roles and fleets stay private. Codewords, Trivial Chase and Guess Which are excluded because they do not have a complete computer player for all seat actions.
- For TV browsers and a future TV app: the TV page is plain web code for Chromium 85 and up that works with arrow keys, OK and Back, loads each game when it is picked, and chooses its own graphics level (docs/architecture.md, docs/performance.md). server.py would need a home on the TV or on another device, because phones connect through it.

## Verification

The rule suite (263 tests) and relay suite (39 tests) pass alongside the Edge browser checks: smoke across all nine games, phone controllers, Mafia on seven phones, four phones pressing random buttons in every game, game-night drama checks, Oligopoly takeover/table checks, per-game 3D checks (WebGL, resume, previous-version save and flat fallback), and monkey testing.

Nothing has been tried on a physical TV or phone yet. Desktop Edge at 1920×1080 is the only verified display.

## Oligopoly

- **Board.** 33 units across. A space's printed slab and the plot behind it are together as deep as a corner, so corners are large squares and no two plots share ground. Every space has a 3D scene: the 22 cities and four hubs have landmarks that grow (bare, 1–4 houses, hotel, or hubs held), and the corners, utilities, taxes and card spaces have fixed scenes. All are part lists in landmarks.js. Each growth stage is baked into one mesh, which keeps the whole board at roughly 350–500 draw calls.
- **Reading the board.** The owner's colour runs along a space's outer edge, houses and hotels stand on the colour band, and mortgaged deeds are greyed with a sash. Teams play a biplane, a sailboat, a steam engine or a balloon. The follow camera, Overview and Close up work as before.
- **Auctions.** Open to all teams at once, with a running clock. See Phones and live play.
- **Turns.** The camera shows the dice, then follows the piece. Drawn cards are shown large. Cash and the log change when the piece lands, not when the dice are thrown. Landing on any deed opens the takeover with its full rent card. Auctions and trades have their own screens.
- **Computers.** One to three opponents (Quick skips their takeovers). They value deeds by the sets they complete and by what a deal hands the other side. Over 600 two-team matches per pairing, Casual beat Beginner 74%, Experienced beat Casual 56%, Expert beat Experienced 63% and Expert beat Beginner 79%.
- **Result.** Placings, net worth by round and the best-earning deed. Matches save earned, history and snubs at version 3 (earlier version 2 saves show a "previous version" message).

Next: the painted Colab backdrops (src/art/oligopoly/<index>.webp appear behind a takeover when present). Original landmark design: docs/superpowers/specs/2026-12-21-oligopoly-landmarks-design.md.

## Pace

`src/core/beat.js` holds the match after a move while the TV and phones say what happened. Each game calls `GamesBoardBeat.play` before it draws and checks `GamesBoardBeat.holding(s)` before it accepts a move or starts a timer. Races stay open: You Know's jump in, call and catch, and trade offers in Oligopoly. The quiz show has its own rests. Browser tests turn the pauses off through `tests/browser.cjs`; `npm run beat` tests them in all nine games.

## Known limitations

- Guess Which understands questions with word rules, not a language model. That only matters when playing alone, where a question it does not know gets a hint. Between two teams the other player answers.
- Codewords teams follow the seat numbers. To change team, change seat with Edit. A team with one phone passes it round, so its clue-giver taps for everyone.
- Codewords rejects clues matching any visible word, hyphenated/punctuated word part, diacritic variant, or simple singular/plural form; trickier morphological variations are left to the table.
- Battlefleet teams place at the same time on phones, and one after the other on a shared screen. Salvo results show shot by shot.
- Old shared sonar hunt and 7×7 duel modes were removed with the Battlefleet rebuild.
