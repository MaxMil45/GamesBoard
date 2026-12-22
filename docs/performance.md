# Desktop measurements

Turning the camera at 1920×1080 in desktop Edge on Intel Iris Xe, draw calls per frame before and after shadows were cached: Oligopoly 496 → 248, Risky Isles 575 → 307, The Road of Life 181 → 101, Codewords 181 → 130, Battlefleet 112 → 64, You Know 60 → 32. Shadows are redrawn only when a game calls invalidate(), something other than the camera is animated, or the light moves. A table that has been still for 220 ms is drawn once more at up to 1.5 times the resolution (at most a 4K frame), unless graphics are set to Low or Standard, Low power is enabled, or the machine has already been slowed down. Under Low graphics or Low power, Risky Isles and The Road of Life also halve their canvas texture resolution to save VRAM.

Start screen box covers live inline in `src/core/box-art.js` (~1.05 MB) so the 3D shelf works over `file://` URLs without CORS restrictions. Legacy 2D WebP art under `src/art/` has been removed.

The library and initial setup and gameplay states fitted 1280×720, 1920×1080, 2560×1440 and 3840×2160 in desktop Edge. These observations do not establish TV performance. Measure frame times, idle CPU, heap, LAN latency and sustained play under throttling and on hardware before setting budgets.
