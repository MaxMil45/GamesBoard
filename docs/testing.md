# Verification

Run the test commands in README.md (`npm test`, `npm run test:relay`, `npm run smoke`, `npm run controllers`, `npm run mafia`, `npm run reconnect`, `npm run game-night`, and `npm run oligopoly`) on Windows with Edge and Python. The controller test creates an isolated loopback relay. It uses six phones. Set GAMESBOARD_CAPTURES to a local directory to save phone screenshots.

Run node tests/oligopoly-takeover.cjs for the Oligopoly city takeover (buy, rent, card landing, doubles, resume, build growth and no-WebGL). With GAMESBOARD_CAPTURES set it also saves each pilot landmark at 0, 2 and 5 houses. node tests/oligopoly-table.cjs checks the board layout, trade table, auctions, matches against three computers and the result screen. npm run oligopoly runs all three Oligopoly browser checks. node tests/oligopoly.cjs checks that every city has a landmark and that each city's hotel stays under 3,000 triangles.

npm run game-night checks that Battlefleet and Codewords keep a result secret until it lands, the big calls, Play again and the evening's score.

The smoke suite restores each game after a move and compares the available controls. Controller checks verify that only a Codewords clue-giver's phone is sent the key, that either guesser can turn a card, that late or out-of-turn orders do nothing, and that every member of the winning team is told they won.

For active-room recovery and two-controller smoke testing run node smoke.cjs with the full private TV URL as its quoted argument in a disposable room. This replaces the active match.

npm run tv-remote follows every arrow on every screen at 1920×1080 and the TV level: each button must be reachable and show its focus, words must be big enough, and nothing may sit at the very edge. npm run tv-night plays through a lost network on the TV and on a phone, a sleeping TV, a restarted TV, and the switch to the flat board in all seven 3D games. npm run tv-benchmark measures every game at normal speed and with the CPU slowed 4x and 6x (see performance.md). Run it with nothing else open.

Manually verify HDMI overscan, physical remote focus, USB, phone camera scans, network loss, TV browser memory and touch orientation before release.
