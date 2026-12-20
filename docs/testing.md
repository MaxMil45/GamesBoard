# Testing and Compatibility

## Automated tests

Run:

```sh
npm test
npm run smoke
python -m compileall -q server.py
```

`npm test` checks shared and extracted game-rule engines with Node's built-in test runner.
`npm run smoke` runs the Playwright offline TV smoke flow. It requires Playwright and Microsoft Edge.
The smoke test checks the library, all seven game starts, footer fit at 1280x720, and that no page errors are emitted.

## Relay integration

Start `python server.py`, pass the printed phone URL to the smoke runner, and use a separate test browser session:

```sh
node smoke.cjs http://<laptop-ip>:8765/<room>/
```

The relay should be tested with:

- Two or more phone controllers
- An active-team seat
- A spectator seat
- Repeated state polling
- Invalid move IDs
- Invalid disabled buttons
- Reconnection after a temporary browser disconnect

## Manual verification

No physical television, remote, portrait-phone, or 4K compatibility result is claimed until it is manually verified on the target device.

Record manual results for:

- 720p, 1080p, 1440p and 4K layouts
- Overscan and safe-area behavior
- TV remote Enter, Back and directional keys
- Landscape and portrait phones
- HDMI laptop fullscreen
- Offline file launch
- USB copy launch
- Network guest isolation
