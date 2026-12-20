# GamesBoard

A small collection of original living-room games. One browser displays the board. Use the arrow keys and Enter, a compatible TV remote, or phones on your local network.

## Play now

Open **index.html** in a modern browser. Keep the `src` folder beside it because the offline-safe rule engines are separate local scripts. No account, internet, server or installation is needed for standalone play. Press F for full screen. HDMI works with a laptop. A USB copy works only if the TV browser can open local HTML and the full folder is copied.

## Play with phones or open the board directly in the TV browser

1. Connect the laptop, TV and phones to the same trusted home network. The laptop needs Python 3.10 or newer.
2. Double-click **Play.cmd** on Windows or run `python3 server.py`. Keep the window open. If prompted, allow Python on your private network only.
3. Open the printed **TV or laptop** URL ending in /tv in one browser. If several addresses appear, use the one on the same network as the phones. For HDMI, open the same URL on the laptop.
4. Open the shorter **Phones** address shown on the board in each phone browser. Set a player name, choose a team, and tap Ready when prepared. The TV displays connected seats and readiness. During competitive turns only the active team's controls appear.
5. Use Library on the shared screen to leave a match early. Refreshing the board preserves a local snapshot; use Game night settings → Resume snapshot to continue. In a live room, a fresh TV browser can also restore the newest relay snapshot. Stop the relay with Ctrl+C.

The relay uses HTTP on port 8765 with a fresh room path per launch. Team selection is on the honour system. Anyone with the address can choose any seat. Keep it on a trusted network, with no port forwarding. Guest Wi-Fi may isolate devices. If the TV browser is incompatible, use HDMI.

## Games

| Title | How to play |
| --- | --- |
| Word Orbit | Team 1 sees five secret words on their phone. Give spoken clues and find all five before three misses; choosing a hidden danger word ends the round. |
| Bright Sparks | Take turns answering five rounds of trivia from a starter bank of 30 questions. |
| Harbour Street | Bid on waterfront businesses and collect income after each auction. |
| Scenic Route | Make six branching choices across education, careers, housing, family, investing and retirement. |
| Crown Isles | Claim islands and use adjacent allies or regional control to improve attack rolls. |
| Odd One In | Ask four questions to identify one of 16 illustrated faces. |
| Sonar Sweep | Find three hidden ships; select easy (30), standard (22) or expert (16) shots and use one sonar pulse. |

## How it works

The TV owns game state. The Python standard-library relay forwards button choices and a small controller view. No build step or cloud service is required. The interface uses inline SVG and updates on moves.

## Development

The development branch contains shared engine helpers, central game metadata and implementation handover documents. Run rule tests with `npm test`, relay integration tests with `npm run test:relay`, and the browser suite with `npm run smoke`. Run `python -m compileall -q server.py` to compile-check the relay. The relay exposes `/<room>/health` as a JSON status endpoint.

See `HANDOVER.md` for the exact implementation status, `ROADMAP.md` for continuation priorities, `docs/architecture.md` for state and networking flow, and `CHANGELOG.md` for development changes.

See `docs/testing.md` for automated and manual test coverage, and `docs/performance.md` for the current browser measurements and required TV hardware benchmarks.
