# GamesBoard

A small collection of original living-room games. One browser displays the board. Use the arrow keys and Enter, a compatible TV remote, or phones on your local network.

## Play now

Open **index.html** in a modern browser. Everything is inside the file, including the illustrations and questions. No account, internet, server or installation is needed for this mode. Press F for full screen. HDMI works with a laptop. A USB copy works only if the TV browser can open local HTML.

## Play with phones or open the board directly in the TV browser

1. Connect the laptop, TV and phones to the same trusted home network. The laptop needs Python 3.10 or newer.
2. Double-click **Play.cmd** on Windows or run `python3 server.py`. Keep the window open. If prompted, allow Python on your private network only.
3. Open the printed **TV or laptop** URL ending in /tv in one browser. If several addresses appear, use the one on the same network as the phones. For HDMI, open the same URL on the laptop.
4. Open the shorter **Phones** address shown on the board in each phone browser. Choose a different team on each phone. Anyone can navigate the lobby. During competitive turns only the active team's controls appear.
5. Use Library on the shared screen to leave a match early. Refreshing the board loses the match. Stop the relay with Ctrl+C.

The relay uses HTTP on port 8765 with a fresh room path per launch. Team selection is on the honour system. Anyone with the address can choose any seat. Keep it on a trusted network, with no port forwarding. Guest Wi-Fi may isolate devices. If the TV browser is incompatible, use HDMI.

## Games

| Title | How to play |
| --- | --- |
| Word Orbit | Team 1 sees five secret words on their phone. Everyone else chooses Team 2 or higher. Give spoken clues and find all five before three misses. Without phones, look away while the clue giver checks the TV. |
| Bright Sparks | Take turns answering five rounds of trivia from a starter bank of 30 questions. |
| Harbour Street | Bid on waterfront businesses and collect income after each auction. |
| Scenic Route | Balance money and experiences over six life decisions. |
| Crown Isles | Claim islands and use neighbouring allies to improve your rolls. |
| Odd One In | Ask three questions to identify a hidden face. |
| Sonar Sweep | Work together to locate three ships in 22 shots. |

## Development

The TV owns game state. The Python standard-library relay forwards button choices and a small controller view. No build step or cloud service is required. The interface uses inline SVG and updates on moves.

For smoke tests, install Playwright for Node and Microsoft Edge. Run `node smoke.cjs` for offline game checks. With a fresh relay running, pass the printed phone URL including its trailing slash as an argument to also test two controllers. Use a separate test session since the test takes over the display.

## Development

The development branch contains shared engine helpers, central game metadata and implementation handover documents. Run dependency-free unit tests with `npm test`. Run `python -m compileall -q server.py` to compile-check the relay. The relay exposes `/<room>/health` as a JSON status endpoint.

See `HANDOVER.md` for the exact implementation status, `ROADMAP.md` for continuation priorities, `docs/architecture.md` for state and networking flow, and `CHANGELOG.md` for development changes.

See `docs/testing.md` for automated and manual test coverage, and `docs/performance.md` for the current browser measurements and required TV hardware benchmarks.
