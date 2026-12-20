# Verification

Run the five commands in README.md on Windows with Edge and Python. The controller test creates an isolated loopback relay. Set GAMESBOARD_PHONES to 4, 6 or 12 to vary independent contexts. Set GAMESBOARD_CAPTURES to a local directory to save phone screenshots.

The smoke suite restores each game after a move and compares the available controls. Controller checks verify that a correct guess removes the target, hidden clues stay hidden through a refresh, and only the clue giver sees the danger list.

For active-room recovery and two-controller smoke testing run node smoke.cjs with the full private TV URL as its quoted argument in a disposable room. This replaces the active match.

Manually verify HDMI overscan, physical remote focus, USB, phone camera scans, network loss, TV browser memory and touch orientation before release.
