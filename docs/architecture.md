# GamesBoard Architecture

## Runtime

The television or laptop is the authoritative game client. It owns the match state and executes all current game rules. The Python relay is a local transport and session boundary; it does not implement game rules.

## Files

- `index.html`: television interface and all current game implementations.
- `phone.html`: mobile controller and seat selection.
- `server.py`: standard-library HTTP relay for the TV and phone clients.
- `src/core/`: shared configuration and framework-independent engine helpers.
- `src/games/`: isolated rules engines; Harbour Street, Scenic Route, Crown Isles and Odd One In are loaded as classic local scripts for file:// compatibility, with test coverage. Sonar Sweep's placement helper is tested but is not yet connected to its TV loop.
- `tests/`: automated rule and integration tests.
- `docs/`: implementation and operating documentation.

## State flow

1. The TV renders a view and posts its complete button/control view to `/state`.
2. The relay verifies basic state shapes and stores the latest view.
3. Phones poll `/state?seat=N&last=ID`.
4. Private fields are removed unless seat 1 is requesting state.
5. Phones submit moves to `/moves`.
6. The relay verifies the action against the latest active seat and enabled controls.
7. The TV polls `/moves`, validates the move ID and button index, and activates the button.

The relay serves only `.js` and `.json` files below the repository's `src/` directory. Resolved paths are checked to remain beneath the repository root before serving.

## Adding a game

1. Add its metadata and assets to `src/core/games.json`.
2. Add a game implementation to `index.html` or migrate it to `src/games/<id>/`.
3. Keep rule state on the TV client.
4. Return a flat list of enabled/disabled controls for every view.
5. Add unit and browser tests before shipping.

## Security and privacy

The relay assumes a trusted home network. It is not an internet service and must not be port-forwarded. Seat selection is visible only to the relay, and private state is stripped from all non-clue-giver seats by the current implementation.
