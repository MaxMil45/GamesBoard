# Development checkpoint

The first integrated pass reached phase 18 review. Several phases remain partial. The last task was desktop integration testing and portable packaging. The clean starting point was development at 7d2e569.

All seven game loops are separate local scripts. The illustrated library, QR join, protected relay seats, controller recovery, strategy AI, expanded party rounds, life paths, deduction portraits and targeted sonar are integrated. ASSET_MANIFEST.md lists the runtime artwork. The TV remains authoritative with HTTP long polling and a single local autosave.

28 JavaScript tests and 8 Python tests passed. Desktop Edge completed all games, checked four TV viewport sizes and exercised two, four, six and twelve phone contexts across separate runs. Local load samples were 54–66 ms. See docs/performance.md for limits.

Known limitations include reserved seats after losing browser storage, a single ephemeral relay room, no physical device verification and incomplete advanced modes. Imported saves have envelope checks only. Bright Sparks is turn-based. Sonar uses generated fleets. Graphics selection uses device hints. AI is limited to the two strategy titles.

To resume, fetch origin, branch from origin/development, run the README checks, then follow ROADMAP.md in order. Keep the private TV URL out of logs and commits.
