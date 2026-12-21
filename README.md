# GamesBoard

Every game is played on a 3D tabletop built with Three.js. It is vendored in src/vendor/three, so the games also work offline. Browsers without WebGL 2 fall back to a flat board automatically. Drag to orbit, scroll to zoom, and use Overview or Close up to frame the table.

Open index.html with the src folder beside it for offline play. Use the arrows and Enter, Escape for the library and F for full screen. For USB, extract the entire portable ZIP onto a computer that supports local HTML and scripts. The simplest TV setup is a laptop connected by HDMI.

## Connect phones

1. Connect the laptop, TV and phones to the same trusted Wi-Fi. Run Play.cmd on Windows with Python 3.10 or newer, or run python server.py --open.
2. Use the laptop directly or open the complete private TV link printed by the launcher on one TV. Keep the part after the hash private.
3. Choose Scan to join on the library screen. Scan the code or enter the phone URL. Pick an unoccupied team seat, set a name and tap Ready. A spectator can follow along. The host can start without waiting for all seats.
4. Use Library to pause. Continue restores the most recent match. Export important saves in Game night settings before starting another match. Only import trusted saves and packs. Ctrl+C closes the room.

The server uses HTTP on port 8765. Keep it on a private network without port forwarding. A returning phone must use the same browser storage. Release a seat by switching to spectator. If a phone is lost, open Scan to join on the TV, select Release beside the seat and confirm. The old phone cannot rejoin that seat until the room restarts.

The launcher keeps the latest unfinished network match in ~/.gamesboard/match.json on the host computer. Restart the server, open the new private TV URL and choose Continue. Reconnect phones using the new QR code. Completing a match clears the relay save. Keep the file private because it includes hidden game information.

## Choose a game

- Codewords is the classic two-team word-spy game on a 5×5 grid: 9 cards for the starting team, 8 for the other, 7 bystanders and 1 Blackout card that loses instantly. The clue-giver gives one word and a number, and the team may guess up to that number plus one. Each team's phone shows the secret key privately (Hide clues hides it again). For TV-only play, Show key briefly reveals it after a confirmation. A clue cannot match a face-up board word. An optional cooperative mode is available. Edit the word list in src/games/word-orbit/board-data.js.
- Trivial Chase is a roll-and-move trivia race on a six-spoke wheel for 1–6 teams. Answer correctly to keep rolling. A correct answer on a headquarters space earns that category's gem. With all six gems, reach the hub and answer a final question in a category chosen by the opponents. An optional 20-second timer is available. Import text packs with one category|question|answer|wrong1|wrong2|wrong3 per line. Edit categories and the board in src/games/bright-sparks/board-data.js.
- Oligopoly takes 2–4 teams around the world to buy capital cities, rail hubs and utilities. Play to the last solvent team or choose 12 or 24 rounds. Net worth counts cash, deed prices (half for mortgaged deeds) and building costs. Drag to orbit, scroll to zoom and select a space to inspect it. Browsers without WebGL 2 use the flat board. Earlier auction-only saves cannot be resumed.
- Risky Isles is played on a real world map drawn from Natural Earth public-domain data. 42 territories across six continents are dealt to 2–4 teams, and a two-team match adds a grey neutral army that holds a third of the world, always defends with every die it can and never takes a turn. Place starting armies manually or automatically. Reinforce with one army per three territories (minimum three), plus continent bonuses. Attack across borders or dashed sea lanes. Compare the highest dice in pairs, with ties going to the defender. Conquest moves at least the attacking dice count. Finish attacking to draw one card if you conquered anything, then fortify once along a friendly route. Trade three matching symbols or one of each, including wilds. Five cards require a trade at turn start. Eliminate a team to take its cards. Control the world (neutral land may remain) or lead after 6 or 15 rounds. Four AI levels are available. Regroup territories in src/games/crown-isles/board-data.js and run src/games/crown-isles/build-map.py to redraw the map.
- The Road of Life takes 2–4 teams (or one team against the computer) along a single winding road of 111 spaces. Spin 1–10 to move. Start at college with a tuition loan or pick a career today. Collect your salary on every Pay Day you pass or land on, stop at graduation, the wedding and the house, choose the family or risky road, and retire to Meadow Cottage (safe) or Summit Estate (a spin). Unpaid bills become £20,000 bank loans repaid at £25,000. The final tally is cash, house sale value, £30,000 per child and retirement bonuses minus loan repayments. Edit spaces, careers, houses and cards in src/games/scenic-route/board-data.js. Earlier life-path saves cannot be resumed.
- Guess Which is the classic face-guessing duel with 16 characters. Each side has a secret mystery face. Ask yes/no trait questions (answers are always truthful), flip down the ruled-out faces automatically or by hand, then name the face. A right guess wins the round and a wrong one loses it. Play solo against an Easy, Normal or Hard computer, or two teams, with each phone privately showing its own mystery face. Single, best of 3 or best of 5. Edit traits and the roster in src/games/odd-one-in/board-data.js. If src/art/portraits.webp changes, regenerate src/games/odd-one-in/portraits-data.js so offline 3D play keeps working.
- Battlefleet is the classic naval battle: a 10×10 grid (rows A–J, columns 1–10) and five ships of length 5, 4, 3, 3 and 2. Place them yourself (pick a ship, Rotate, tap a square) or Shuffle, then take turns firing single shots. White pegs are misses, red pegs are hits, and sinking a ship is announced by name. Sink the whole enemy fleet to win. Play the Computer (Easy fires at random, Normal hunts then finishes ships it finds, Hard works out the likeliest squares) or two teams, where each team places and checks its fleet on its own phone and the TV shows only the shot boards. The optional Salvo setting gives each turn one shot per ship you still have afloat. Tap the 3D grid, use the coordinate pad, or use arrow keys and Enter.

Game night settings includes separate master, navigation, effects and finale volumes. Press Enter to cycle levels and Escape to return to the library.

## Oligopoly rules

Roll two dice. Collect £200 on passing or landing on Start. Doubles give another roll. Three consecutive doubles send you to Lock-up. Pay £50 or use a release card before rolling, or try for doubles. A successful escape uses that roll without a bonus. After three misses you pay and move on the third roll.

Buy an available deed or let everyone bid, including you. Pass to leave the auction. An undeveloped city in a complete set earns double rent. Rail hubs earn £25, £50, £100 or £200. Utilities earn the dice total times four or ten. Mortgaged deeds earn nothing.

Build evenly on a complete, mortgage-free set. A hotel returns four houses to the bank. Sell evenly for half cost. If the bank lacks houses for a hotel downgrade, sell the whole set's buildings together. Mortgage undeveloped deeds for half price and redeem for the loan plus 10%. Trade any number of unencumbered deeds in one offer, with or without cash. Raise funds to settle debts or declare bankruptcy when no sales or mortgages remain. The creditor takes your cash, deeds and release cards. The bank auctions repossessed deeds.

Edit [the board catalogue](src/games/harbour-street/board-data.js) to rename spaces or adjust colour sets, prices, rents and card texts. Keep spaces in the same order to preserve saved matches.

## Development

GitHub Actions is manual. Run `npm test` for the rules and `npm run test:relay` for the relay. The browser checks use Playwright and Microsoft Edge. Run `npm run smoke` for all seven games and `npm run controllers` for the phone relay. Each 3D game also has its own check that refreshes its screenshot in docs/screens: `node tests/oligopoly.cjs`, `trivial-chase.cjs`, `codewords.cjs`, `guess-which.cjs`, `road-of-life.cjs` and `battlefleet.cjs`.

Each game folder in src/games follows the same layout. board-data.js holds editable names, cards and numbers. engine.js holds the pure rules (tested in tests/*.test.mjs), play.js the controls and phone dashboards, and table.js the 3D scene. The shared tabletop (scene, camera, dice and layout helpers) lives in src/core/table3d.
