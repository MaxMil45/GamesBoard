# Changelog

## Oligopoly table upgrade

- Fixed computer opponents accepting any trade that cost them no cash, however valuable the deeds they gave up.
- Fixed the four AI levels playing at the same strength, and added matches against two or three computers with a Quick pace.
- Fixed eight cities next to the corners standing on top of each other, shadows missing from the outer board, and drawn cards turning over out of the camera's view.
- Added scenes for the corners, utilities, taxes and card spaces, a different piece for each team, owner-coloured edges, and houses and hotels on the colour band.
- Mortgaged deeds can now be traded. The new owner pays the bank 10% of the loan, as in the classic rules.
- Added deed cards, a trade table, an auction room, cash changes on the ledger, table sounds and a result screen with net worth by round.

## The Road of Life rebuild

- Rebuilt The Road of Life as a classic life-path board game: spinner, college or career start, Pay Days, wedding, house, family or risky fork, babies, lawsuits, career trades, bank loans and a two-way retirement choice.
- Added a 3D winding road with a physical spinner, peg-seat cars and team mats, a flat fallback, a computer opponent and phone controls. Earlier chapter-based saves show a previous-version message.

## Battlefleet rebuild

- Rebuilt Battlefleet as the classic two-player naval battle: five ships on a 10×10 grid, single alternating shots, hit/miss/sunk results, optional Salvo, and a Computer at three levels.
- Added a two-team mode with private fleets on each team's phone, a 3D table with an upright shot board, a flat fleet board, miniature ships, pegs, splash, hit flash and a sinking animation, and a flat fallback.
- Removed the shared sonar hunt and the 7×7 duel. Saves from the previous version now show a "previous version" message.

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
