# Changelog

## The Road of Life rebuild

- Rebuilt The Road of Life as a classic life-path board game: spinner, college or career start, Pay Days, wedding, house, family or risky fork, babies, lawsuits, career trades, bank loans and a two-way retirement choice.
- Added a 3D winding road with a physical spinner, peg-seat cars and team mats, a flat fallback, a computer opponent and phone controls. Earlier chapter-based saves show a previous-version message.

## Tabletop edition

- Renamed all seven games while keeping their save identifiers.
- Added a perimeter auction board, an illustrated archipelago with live routes, a quiz wheel, a six-stop road, celestial cards, folding portraits and naval charts.
- Added a Battlefleet duel with a computer captain and topic choices in Trivial Chase.
- Bundled local display fonts and Lucide symbols. Changed the test workflow to manual dispatch.

## Family play update

- Added team deduction, ship reports, combat previews, projected property returns and quiz summaries.
- Added private clue visibility controls, including remaining targets and danger words.
- Added keyboard navigation for imports, separate audio levels and cross-game save checks.

## Room recovery

- Restore an unfinished match after restarting the launcher.
- Release lost devices from the QR panel and verify saves for each game.
- Retry failed phone registration sooner and wait for connections in browser tests.

## Illustrated console

- Added seven cover scenes, portrait deduction, local QR joining and seat-bound phone sessions.
- Expanded both strategy games, party rules, Scenic Route and Sonar Sweep.
- Fixed empty shuffles, duplicate settings overlays and stale imported save precedence.
- Added independent controller tests and browser checks to Windows CI.

## Earlier development

- Created a dedicated development branch.
- Added a shared game-engine utility module and central game configuration.
- Added persistent favourites, recent games and television display settings.
- Added spectator seating and 12-seat controller support.
- Added relay health reporting and stricter state/move validation.
- Added architecture and continuation documentation.
- Added offline-safe Scenic Route, Crown Isles and Oligopoly rule engines.
- Added local and same-room relay snapshot recovery with refresh/resume smoke coverage.
- Added live TV roster and ready indicators while stripping reconnect tokens from public lobby data.
- Added Word Orbit danger-word loss behavior and Crown Isles regional bonuses.
- Fixed the Windows GitHub Actions test command so Node receives an explicit test path.
