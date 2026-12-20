# Development checkpoint

The first integrated pass reached phase 18 review. Several phases remain partial. Scenic Route now has 17 branching events and tested choice previews. Saved matches keep the next random draw using an adapted Doot Games helper. Recent work adds seat release, atomic relay saves, per-game save validation and more reliable controller startup. The clean starting point was development at 7d2e569.

All seven game loops are separate local scripts. The illustrated library, QR join, protected relay seats, controller recovery, strategy AI, expanded party rounds, life paths, deduction portraits and targeted sonar are integrated. ASSET_MANIFEST.md lists the runtime artwork. The TV remains authoritative with HTTP long polling and a single local autosave.

35 JavaScript tests and 10 Python tests passed. Desktop Edge completed all games, checked four TV viewport sizes and exercised two, four, six and twelve phone contexts across separate runs. Local load samples were 54–66 ms. See docs/performance.md for limits.

Known limitations include one active room per server, no physical device verification and incomplete advanced modes. Imported saves have structural checks for all seven games. Only load trusted files. Bright Sparks is turn-based. Sonar uses generated fleets. Graphics selection uses device hints. AI is limited to the two strategy titles.

To resume, fetch origin, branch from origin/development, run the README checks, then follow ROADMAP.md in order. Keep the private TV URL out of logs and commits.
