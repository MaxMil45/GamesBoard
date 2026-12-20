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
- Persistent cross-game match history
- Random game selection from the television library
- Testable Harbour Street, Scenic Route, Crown Isles, Odd One In and Sonar Sweep rule engines
- Odd One In now includes 16 illustrated characters and four feature questions
- Persistent match achievements and group-night progression
- Sonar Sweep difficulty shot budgets
- Local player profile editing
- Exportable match history and achievement data
- Automated relay integration tests for health, lobby, ready-up and snapshots
- Resume state is serialized for Life, Harbour, Crown Isles, Odd One In and Sonar
- Sonar pulse and Crown Isles regional bonus
- Shared engine utilities and game configuration
- Node engine tests
- Browser smoke test
- GitHub Actions workflow for compile and Node tests

## Incomplete features

- The seven game implementations remain mostly within `index.html` and need module extraction.
- Deep rule sets requested for all seven games are not complete.
- Word Orbit, trivia, economics and deduction need larger verified databases and difficulty modes.
- Harbour Street lacks complete ownership, mortgages, loans, trading and AI.
- Scenic Route lacks long-term career, housing, family and retirement systems.
- Crown Isles lacks full maps, diplomacy, alliances and private objectives.
- Odd One In lacks large character collections and team/AI modes.
- Sonar Sweep lacks per-phone fleet placement, fleet effects and team/AI modes.
- Full match resume from closure-owned game variables is not implemented.
- QR rendering is not implemented; the TV provides an openable local join link.
- Cross-session game history is incomplete.
- Sound, tournament, achievements and tutorial subsystems are not complete.
- Physical TV compatibility requires manual verification.

## Architecture decisions

- Keep the TV page authoritative.
- Keep Python as a dependency-free local relay.
- Keep networking event-oriented and avoid polling cloud services.
- Use vanilla JavaScript and CSS for television compatibility.
- Keep private state in the TV payload only and strip it in relay responses.

## Known bugs and limitations

- Refreshing the TV page loses closure-owned in-progress game state unless the snapshot work is extended to reconstruct each game.
- The relay remains on a single ephemeral room and does not persist rooms.
- Same-room controller seat selection is based on a team number and is suitable only for trusted networks.
- The existing inline implementation makes isolated rule testing difficult.
- Sonar Sweep ship generation can overlap? It deliberately rejects overlap against existing ship cells.
- No copyrighted or external assets are included.
- Browser compatibility for older smart TVs is not guaranteed.

## Performance measurements

No representative TV or 720p/1080p/4K physical-device measurements have been collected. Browser smoke testing remains the only automated measurement.

## Testing results

Run `npm test` for shared engine tests. Run `python -m compileall -q server.py` for Python syntax validation. Run the existing Playwright smoke test with `node smoke.cjs` after installing Playwright and Microsoft Edge. Relay integration is also covered by passing the printed phone URL to `node smoke.cjs <phone-url>`.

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

1. Extract each game implementation into `src/games/<game-id>/`.
2. Add a serialisable match schema and local save/resume.
3. Implement lobby presence and reconnection tokens.
4. Build per-player private controller state, not just team-state filtering.
5. Add an in-app QR join card using a local SVG QR implementation.
6. Expand database and rule coverage, then add isolated unit tests.
7. Run browser tests at 720p, 1080p and common portrait controller sizes.
