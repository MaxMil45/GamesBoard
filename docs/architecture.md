# Runtime

The TV owns rules, snapshots and rendering. Classic local scripts support file URLs. The shared shell in index.html manages actions, keyboard navigation, lifecycle and relay communication. src/core/home.js and src/core/box-art/ handle the 3D box shelf and game setup, src/core/settings.js handles display/audio/save settings, src/core/party.js handles rules overlays, callouts, table talk and tonight's scoreboard, and src/core/console.js handles QR joining, save validation and procedural sound. Each game under src/games has an engine and either a play script or a combined engine and presenter.

The Python relay binds a private host key to a single ephemeral room. The host publishes a numbered control view. Phones claim seats using reconnect tokens. The relay filters private views and validates the active seat, enabled action and revision. The TV consumes moves by long polling. The launcher atomically persists one live snapshot under the host home directory. New launches issue fresh credentials. Host-only seat management uses a claim ID to prevent stale releases. Browser storage persists across process restarts on the same origin.

Use only on a trusted home network. HTTP traffic is unencrypted. The server validates controls and sessions while game rules run on the TV. Spectators receive no private dashboard. Readiness is advisory.

# Loading, quality and TVs

There is still no build step. Everything is written for Chromium 85 (2022 Samsung TVs), the oldest target. src/core/compat.js supplies the few missing functions, and stylesheets avoid :has(), :is(), inset, individual transforms and color-mix() without a fallback.

src/core/loader.js adds plain script tags when a game is picked, which also works from a folder. A game has two parts: what its setup page needs, and its table with three.js. Add a new file to the list there, not to index.html. Resting on a game for half a second fetches it early. Tests that call a game's code directly await GamesBoardLoader.all() first.

src/core/quality.js picks the graphics level. Automatic times a short sum at the start. A table that stays slow at its softest picture asks for the next level down: first TV, then the flat board, which carries on with the same match. Settings can fix any level. body.tv-level turns on src/core/tv.css (larger small print, safe edges, no filters).

src/core/table3d/scene.js sets a table out in short steps behind the scenes and fades it in when its shaders are ready. While it does, the canvas has data-warming. print() paints its sheet in that phase unless it is live or now is set, and later(fn) queues scenery. Either may be a generator that yields between parts. Each time the table changes, gather() draws every shape used three times or more once for all its places. The pieces stay in the scene on layer 1, so games treat them as before. fuse() joins parts that never move.

A remote needs only arrows, OK and Back. index.html handles the Back codes of Samsung (10009) and LG (461), and keeps one spare step in the page history so that a browser's own Back goes to the menu instead of leaving.
