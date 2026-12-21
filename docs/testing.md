# Verification

Run the five commands in README.md on Windows with Edge and Python. The controller test creates an isolated loopback relay. Set GAMESBOARD_PHONES to 4, 6 or 12 to vary independent contexts. Set GAMESBOARD_CAPTURES to a local directory to save phone screenshots.

Run node tests/oligopoly-takeover.cjs for the Oligopoly city takeover (buy, rent, card landing, doubles, resume, build growth and no-WebGL). With GAMESBOARD_CAPTURES set it also saves each pilot landmark at 0, 2 and 5 houses. node tests/oligopoly-table.cjs checks the board layout, trade table, auctions, matches against three computers and the result screen. npm run oligopoly runs all three Oligopoly browser checks. node tests/oligopoly.cjs checks that every city has a landmark and that each city's hotel stays under 3,000 triangles.

The smoke suite restores each game after a move and compares the available controls. Controller checks verify that a correct guess removes the target, hidden clues stay hidden through a refresh, and only the clue giver sees the danger list.

For active-room recovery and two-controller smoke testing run node smoke.cjs with the full private TV URL as its quoted argument in a disposable room. This replaces the active match.

Manually verify HDMI overscan, physical remote focus, USB, phone camera scans, network loss, TV browser memory and touch orientation before release.
