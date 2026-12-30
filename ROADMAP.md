# Remaining work in priority order

1. Test on real hardware: a laptop on a TV over HDMI, phones joining through Play.cmd, and 3 m readability for every table. Tune the low-power path for weaker machines.
2. Add painted city backdrops (`src/art/oligopoly/<index>.webp`) for Oligopoly city takeovers.
3. Decide on packaging (TV app or a lighter 2D app) once the browser checks are stable on CI (GitHub Actions now runs on push).

## Readiness review · 30 December 2026

**7.5/10** across core usefulness (3/3), reliability evidence (2/3), ease of use (1.5/2) and release readiness (1/2).

Nine games share a phone controller system. The manual workflow and unverified living-room setup leave gaps around reconnects and private information.

- [ ] Add a seat handover to the hardware pass. Disconnect a phone with a move pending, transfer its seat, then reconnect the old phone during the next turn. Use a hidden-role game and a fleet game.
- [ ] Confirm the stale move never applies, the old phone receives no new private state and the TV stays public. Run the automated version ten times without retries before enabling it on pushes.

### Phone privacy checks

Pull requests run one disconnected turn in each of Mafia and Battlefleet.
Both passed locally in headless Edge with the real relay and simulated phones.
The interrupted action arrived once, private data stayed with its seat and the
final results agreed. These runs did not exercise a physical Wi-Fi outage,
an HDMI display or a transfer to a different owner.

## What would earn 10/10

A household can start a game, recover from a dropped connection and finish without exposing hidden information.

- [ ] **Core usefulness (3 points)** — Take each of the nine games from joining through final score and rematch. Note which state belongs on the TV, each controller and a spectator view. Check rematches clear previous roles.
- [ ] **Reliability evidence (3 points)** — Run the seat handover above plus a host refresh and two simultaneous rejoins. Compare turn order and scores before and after recovery. Save only synthetic game state with failures.
- [ ] **Ease of use (2 points)** — Read the smallest essential text from three metres on an HDMI TV. On two phone sizes verify joining, orientation changes and error recovery without zooming. Repeat on the low-power setting.
- [ ] **Release readiness (2 points)** — Separate deterministic rules tests from hardware checks. Restore push checks after repeated stable browser runs. Extract the portable archive into a clean path with spaces and complete a phone game using Play.cmd.

Reassess from 7.5/10 against the four categories above. Keep credit for existing evidence. For each completed check, record the build, environment, expected and observed result, and a link to the test or anonymised notes. Reserve full marks for demonstrated results with no unresolved critical failures in the supported workflow.

## Critical review · 30 December 2026

QR join, the hosted demo, and host seat release/re-allow (`server.py:579-593`) already exist. GitHub Actions now runs on push (stale docs updated in `ROADMAP.md`, `README.md`, and `DEVELOPMENT_STATUS.md`).

- **ADD (`new`):** One concise Host Setup Checklist for TV readability at 3 m.
- **Follow-up task:** Add a 10x retry-free CI relay stress test covering handover, host refresh, and concurrent rejoins.
- **CUT:** Pause Oligopoly painted city backdrops (`src/art/oligopoly/`) until real HDMI living-room playtesting completes. Feature 2 flagship games without shelving the rest yet.
- **Real-world run:** One real TV-and-phones evening over HDMI and Wi-Fi with two games.
- **Owner decision:** Any shelving of games after real human playtesting.
