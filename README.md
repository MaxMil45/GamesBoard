# GamesBoard

Open index.html with the src folder beside it for offline play. Use the arrows and Enter, Escape for the library and F for full screen. For USB, extract the entire portable ZIP onto a computer that supports local HTML and scripts. Use HDMI if the TV browser blocks local files.

## Connect phones

1. Connect the laptop, TV and phones to the same trusted Wi-Fi. Run Play.cmd on Windows with Python 3.10 or newer, or run python server.py --open.
2. Use the laptop directly or open the complete private TV link printed by the launcher on one TV. Keep the part after the hash private.
3. Choose Scan to join on the library screen. Scan the code or enter the phone URL. Pick an unoccupied team seat, set a name and tap Ready. A spectator can follow along. The host can start without waiting for all seats.
4. Use Library to pause. Continue restores the most recent match. Export important saves in Game night settings before starting another match. Only import trusted saves and packs. Ctrl+C closes the room.

The server uses HTTP on port 8765. Keep it on a private network without port forwarding. A returning phone must use the same browser storage. Release a seat by switching to spectator. If a phone is lost, open Scan to join on the TV, select Release beside the seat and confirm. The old phone cannot rejoin that seat until the room restarts.

The launcher keeps the latest unfinished network match in ~/.gamesboard/match.json on the host computer. Restart the server, open the new private TV URL and choose Continue. Reconnect phones using the new QR code. Completing a match clears the relay save. Keep the file private because it includes hidden game information.

## Choose a game

- Codewords supports cooperative and competitive clue rounds. The active team's phone lists remaining targets and danger words. Hide clues before passing the phone around. This choice survives refresh. For offline play, briefly reveal targets on the TV.
- Trivial Chase offers topic selection or Quick draw across five rounds of turn-based trivia with a final wager, optional timer and category results. Import text packs with one category|question|answer|wrong1|wrong2|wrong3 per line.
- Harbour Street combines auctions, district earnings, development, mortgages and trades. Drag to orbit, scroll to zoom, or pick a lot to check rent and ownership. The buoys follow the auction. Tap the loose dice for a practice roll with no effect on bids. Browsers without WebGL 2 use the flat board.
- Risky Isles uses supplies, forts, capitals and regional control. Select an island to preview support and odds, then confirm or cancel. Both strategy games offer three lengths and four AI levels.
- The Road of Life scores six chapters of career, experiences, happiness, wealth and legacy.
- Guess Which rewards early identification. Choose 2-Team Duel for two alternating rounds with separate secret faces. A turban counts as a hat and a hairband does not.
- Battlefleet offers a duel against the Captain and a shared fleet hunt. In a duel, choose Place ships to deploy each vessel or Shuffle to randomise your fleet before your first shot, then trade salvos until one fleet sinks. In the shared hunt, choose your shot budget. Scan one row for west and east signals. Misses show distance to the nearest remaining ship cell.

Game night settings includes separate master, navigation, effects and finale volumes. Press Enter to cycle levels and Escape to return to the library.

## Development

GitHub Actions is currently manual only. Earlier browser scripts use the previous game titles and flows. Browser checks use Microsoft Edge. See DEVELOPMENT_STATUS.md for scope and remaining work.
