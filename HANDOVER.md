# HANDOVER

## Current project status

The repository has a working prototype and a development branch. The television page contains seven playable, local-only game loops. The Python relay serves the TV and phone interfaces and forwards validated controller moves. Development improvements now include favourites, recent games, accessibility display settings, spectator/12-seat controller support, strict relay payload checks and shared engine/configuration files.

## Completed features

- Seven existing game screens and playable rule loops
- Offline TV launch
- Local multiplayer relay
- Shared TV and phone controls
- Keyboard and remote-style navigation
- Recently played and favourite game persistence
- High contrast, larger text, reduced-motion and low-power display modes
- 12 team seats plus spectator selection
- Mobile reconnection state retained in local storage
- Relay health endpoint
- Basic state and move validation
- Seat lobby presence, player names, ready-up and reconnect tokens
- Browser and relay match snapshot storage
- JSON snapshot export/import controls
- Resume control for TV-owned snapshot state
- Television join-page link and mobile lobby status
- Bright Sparks question-history persistence and local text/JSON pack import
- Word Orbit difficulty selection, cooperative mode and dangerous-word board setup
- Word Orbit danger words now immediately end the guessing round
- Scenic Route now uses a shared offline-safe rule engine for education, career, housing, investing, family, travel and retirement decisions
- Crown Isles now uses a shared offline-safe rule engine for edge-safe adjacency and regional control bonuses
- Persistent cross-game match history
- Random game selection from the television library
- Testable Harbour Street, Scenic Route, Crown Isles, Odd One In and Sonar Sweep rule engines
- Odd One In now includes 16 illustrated characters, four feature questions and a shared rules engine wired into gameplay
- Persistent match achievements and group-night progression
- Sonar Sweep difficulty shot budgets
- Local player profile editing
- Exportable match history and achievement data
- Automated relay integration tests for health, lobby, ready-up, snapshots, static assets and path traversal
- All seven current game loops persist local snapshots and can be resumed after a refresh from Game night settings
- A fresh TV browser on the same live relay room restores the newest server-side snapshot when it is newer than local storage
- TV live roster shows player names and ready indicators; public lobby data excludes reconnect tokens
- Harbour Street auctions now use the tested shared engine in the TV game loop
- Sonar pulse and Crown Isles regional bonus
- Shared engine utilities and game configuration
- Node engine tests
- Browser smoke test
- GitHub Actions workflow for compile and Node tests

## Incomplete features

- All seven TV renderers still live in `index.html`; Harbour Street, Scenic Route and Crown Isles use standalone engines wired into the live loops.
- Deep rule sets requested for all seven games are not complete.
- Word Orbit, trivia, economics and deduction need larger verified databases and difficulty modes.
- Harbour Street lacks complete ownership, mortgages, loans, trading and AI.
- Scenic Route still lacks richer career tracks, relationships and multiple retirement endings.
- Crown Isles lacks full maps, diplomacy, alliances and private objectives.
- Odd One In lacks alternate character collections and team/AI modes.
- Sonar Sweep lacks per-phone fleet placement, fleet effects and team/AI modes.
- Relay snapshots are memory-only and are lost when the Python relay process stops.
- QR rendering is not implemented; the TV provides an openable local join link.
- Cross-session game history is incomplete.
- Achievements are rudimentary; tournament, sound and tutorial systems are not complete.
- Physical TV compatibility requires manual verification.

## Architecture decisions

- Keep the TV page authoritative.
- Keep Python as a dependency-free local relay.
- Keep networking event-oriented and avoid polling cloud services.
- Use vanilla JavaScript and CSS for television compatibility.
- Keep private state in the TV payload only and strip it in relay responses.

## Known bugs and limitations

- Same-room TV browsers can restore local or relay snapshots; transfer across separate relay hosts is not supported.
- The relay remains on a single ephemeral room and does not persist rooms.
- Same-room controller seat selection is based on a team number and is suitable only for trusted networks.
- Sonar Sweep uses its tested fleet placement and sonar rules in the TV loop but lacks per-phone fleet placement.
- Sonar Sweep generation prevents ship-cell overlap.
- No copyrighted or external assets are included.
- Browser compatibility for older smart TVs is not guaranteed.

## Performance measurements

No representative TV or 720p/1080p/4K physical-device measurements have been collected. Browser smoke testing remains the only automated measurement.

## Testing results

Run `npm test` for 13 game-engine tests, `npm run test:relay` for 5 relay integration tests, and `npm run smoke` for the offline browser suite. The browser suite checks all seven games, refresh/resume for Scenic Route, Bright Sparks, Odd One In and Word Orbit, and the Word Orbit danger-word outcome. With a fresh relay running, run `node smoke.cjs <phone-url>` to test TV static assets, cross-browser snapshot recovery, lobby presence/readiness and two controllers. `python -m compileall -q server.py` checks Python syntax.

## Running the project

Offline:

1. Open `index.html` in a modern browser.
2. Press F for fullscreen.

Local network:

1. Run `python server.py` or double-click `Play.cmd`.
2. Open the TV/laptop URL ending in `/tv`.
3. Open the Phones URL on phones.
4. Use `/health` on the room URL for relay status.

## Recommended next development steps

1. Extract the remaining five inline game implementations into `src/games/<game-id>/`.
2. Add per-player private controller state, not just team-state filtering.
3. Add an in-app QR join card using a local SVG QR implementation.
4. Expand question content and the remaining game-rule coverage.
5. Persist relay snapshots across process restarts and support explicit host recovery.
6. Run browser tests at 720p, 1080p and common portrait controller sizes.
