# Runtime

The TV owns rules, snapshots and rendering. Classic local scripts support file URLs. The shared shell in index.html manages actions, keyboard navigation, lifecycle and relay communication. src/core/home.js and src/core/box-art.js handle the 3D box shelf and game setup, src/core/settings.js handles display/audio/save settings, src/core/party.js handles rules overlays, callouts, table talk and tonight's scoreboard, and src/core/console.js handles QR joining, save validation and procedural sound. Each game under src/games has an engine and either a play script or a combined engine and presenter.

The Python relay binds a private host key to a single ephemeral room. The host publishes a numbered control view. Phones claim seats using reconnect tokens. The relay filters private views and validates the active seat, enabled action and revision. The TV consumes moves by long polling. The launcher atomically persists one live snapshot under the host home directory. New launches issue fresh credentials. Host-only seat management uses a claim ID to prevent stale releases. Browser storage persists across process restarts on the same origin.

Use only on a trusted home network. HTTP traffic is unencrypted. The server validates controls and sessions while game rules run on the TV. Spectators receive no private dashboard. Readiness is advisory.
