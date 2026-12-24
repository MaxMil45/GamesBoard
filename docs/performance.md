# GamesBoard on a TV browser

**These are slowed-down laptop estimates. No physical TV has passed yet.** At 4× all nine games kept median frames below 17 ms and had no main-thread tasks over 200 ms during play. Opening a board can still block input. Start with Automatic. Use Flat board if the GPU struggles or WebGL 2 is unavailable.

## Browser target

Use Chromium 85 as the minimum tested engine. That covers 2022 Samsung and LG engine generations and supports the logical assignment syntax used here. Older engines can fail while parsing, before a polyfill runs. Chromium 85 desktop checks exposed missing JS methods and CSS layout support. The compatibility helpers and CSS fallbacks let all nine open without a build step.

Year | Samsung Tizen / Chromium | LG webOS / Chromium
---|---|---
2020 | 5.5 / 69 | 5 / 68
2021 | 6 / 76 | 6 / 79
2022 | 6.5 / 85 | 22 / 87
2023 | 7 / 94 | 23 / 94
2024 | 8 / 108 | 24 / 108
2025 | 9 / 120 | 25 / 120
2026 | 10 / 130 | 26 / 132

[Samsung specifications](https://developer.samsung.com/smarttv/develop/specifications/web-engine-specifications.html) list WebGL for all these years without identifying version 2. [LG engine versions](https://webostv.developer.lge.com/develop/specifications/web-api-and-web-engine) give no model-year WebGL 2 guarantee either. These are platform engine guides. Firmware, standalone browsers and GPU drivers vary. For every year above, **WebGL 2 requires a device check**. Google TV and Android TV have no single browser version per model year. The installed browser matters and [Google documents independent WebView updates](https://developer.chrome.com/docs/webview). Check its engine and actually open a 3D board. If context creation fails use flat play.

## Acceptance budgets

Engineering goals for 1080p at 4×, with 6× as a stress test. Home focus within 2 s, setup within 500 ms, board within 3 s, no opening task over 500 ms. Aim for 30 fps (median ≤33.3 ms), ≤5% of intervals above 50 ms, no gap or main-thread task above 200 ms in play, and idle main-thread time below 1%. Allow 300 calls and 160,000 triangles per frame including shadows, 32 MiB JS heap, 256 MiB combined estimated graphics and canvas storage. Allow 600 KiB gzip to first focus and 1 MiB raw additional assets per selected game. These leave room for browser overhead but do not measure total process memory.

At 4× Oligopoly exceeds the opening time goal and Risky Isles has a 217 ms frame. Codewords, Oligopoly, Guess Which and You Know exceed the opening task goal. At 6× setup also exceeds 500 ms in seven games. Oligopoly and Road of Life exceed 3 s. Only Mafia meets the opening task goal. Risky Isles, Guess Which and You Know have tasks over 200 ms in play. Battlefleet has a 233 ms gap. Codewords and Risky Isles exceed 5% slow frames. The CPU throttle leaves the laptop GPU and RAM intact.

## Measurements

Run `npm run tv-benchmark -- --repeat 3 --shots screenshots --out results.json` on an otherwise idle machine. Use `--root DIR` against a saved copy. The [original](benchmarks/before.json) and [updated](benchmarks/after.json) data come from the pre-edit snapshot and completed Automatic run on Edge 159, Intel Iris Xe, 1920×1080, file URLs. Three trials per screen, retaining the middle by median frame time then worst gap. Worst means worst in that trial. No network delay is simulated. The shelf loads Three.js after controls appear and desktop fetches sharper covers. First-focus transfer is a timing-dependent snapshot, including estimated per-file gzip. It fell from 1,618 to 571 KiB at 4×. It excludes later background traffic.

The script scrolls the shelf, zooms cameras and exercises a Codewords reveal, six-team quiz roll, developed city roll, career spin, 24 versus 18 battle, face elimination, late fleet hit, card turns and Mafia phases. These are scripted stress samples. Dynamic outcomes vary. Median uses intervals following WebGL draws when enough exist, otherwise animation callbacks including quiet intervals. Worst covers all callbacks. The archived after run included screenshot capture during timing. Future runs capture after recording stops and separate rates to avoid overwriting laptop images.

Each cell compares **before → after** in milliseconds except counts. Start means navigation to focus on Home and Start to board for games. Pick is separate in JSON. Block is the longest opening task. Freezes count play tasks over 200 ms. Calls and triangles are frame maxima.

### 1× CPU

Screen | Start | Block | Median | Worst | Freezes | Calls | Triangles
---|---:|---:|---:|---:|---:|---:|---:
Home | 908 → 763 | - | 4.2 → 4.2 | 36 → 119 | 0 → 0 | 109 → 109 | 5402 → 5402
Codewords | 459 → 663 | 248 → 284 | 8.4 → 12.4 | 75 → 54 | 0 → 0 | 199 → 95 | 42232 → 42232
Trivial Chase | 473 → 496 | 270 → 208 | 8.4 → 8.4 | 62 → 104 | 0 → 0 | 485 → 139 | 60714 → 60714
Oligopoly | 2085 → 3402 | 1550 → 1534 | 24.8 → 8.4 | 379 → 150 | 0 → 0 | 1583 → 336 | 383140 → 384550
The Road of Life | 987 → 1008 | 632 → 270 | 8.3 → 8.4 | 71 → 79 | 0 → 0 | 349 → 61 | 238958 → 238958
Risky Isles | 785 → 1198 | 644 → 622 | 8.3 → 8.4 | 88 → 133 | 0 → 0 | 670 → 155 | 87276 → 80046
Guess Which | 247 → 283 | 219 → 261 | 4.2 → 4.2 | 33 → 37 | 0 → 0 | 0 → 0 | 0 → 0
Battlefleet | 256 → 420 | 127 → 89 | 8.2 → 8.2 | 75 → 54 | 0 → 0 | 540 → 212 | 32592 → 32208
You Know | 366 → 319 | 197 → 168 | 4.2 → 8.3 | 50 → 63 | 0 → 0 | 83 → 19 | 2478 → 2514
Mafia | 21 → 21 | 0 → 0 | 4.2 → 4.2 | 21 → 63 | 0 → 0 | 0 → 0 | 0 → 0

### 4× CPU

Screen | Start | Block | Median | Worst | Freezes | Calls | Triangles
---|---:|---:|---:|---:|---:|---:|---:
Home | 3328 → 1455 | - | 4.3 → 4.3 | 96 → 67 | 0 → 0 | 109 → 109 | 5402 → 1946
Codewords | 1829 → 1698 | 1033 → 651 | 16.7 → 8.4 | 108 → 54 | 0 → 0 | 199 → 95 | 42232 → 15928
Trivial Chase | 1005 → 1166 | 713 → 360 | 25 → 8.5 | 113 → 104 | 0 → 0 | 485 → 135 | 60714 → 23370
Oligopoly | 4312 → 3962 | 2578 → 774 | 29.2 → 8.4 | 233 → 171 | 0 → 0 | 1584 → 291 | 383140 → 157812
The Road of Life | 4578 → 2738 | 2420 → 336 | 16.6 → 8.3 | 150 → 83 | 0 → 0 | 349 → 61 | 238958 → 116798
Risky Isles | 1354 → 1052 | 910 → 443 | 12.5 → 8.3 | 271 → 217 | 1 → 0 | 670 → 154 | 87276 → 73134
Guess Which | 919 → 1158 | 824 → 1039 | 4.2 → 4.2 | 196 → 171 | 0 → 0 | 0 → 0 | 0 → 0
Battlefleet | 991 → 610 | 561 → 355 | 16.7 → 8.3 | 283 → 137 | 1 → 0 | 540 → 212 | 32592 → 24912
You Know | 1216 → 1089 | 716 → 727 | 8.5 → 16.7 | 129 → 129 | 0 → 0 | 83 → 19 | 2478 → 2514
Mafia | 187 → 148 | 173 → 133 | 4.2 → 4.2 | 142 → 71 | 0 → 0 | 0 → 0 | 0 → 0

### 6× CPU

Screen | Start | Block | Median | Worst | Freezes | Calls | Triangles
---|---:|---:|---:|---:|---:|---:|---:
Home | 8298 → 1311 | - | 12.6 → 8.3 | 213 → 104 | 0 → 0 | 109 → 109 | 5402 → 1946
Codewords | 3201 → 2849 | 1749 → 1347 | 20.9 → 20.8 | 229 → 117 | 0 → 0 | 199 → 95 | 42232 → 15928
Trivial Chase | 2313 → 1918 | 1355 → 710 | 4.2 → 16.7 | 437 → 154 | 4 → 0 | 485 → 135 | 60714 → 23370
Oligopoly | 12750 → 4891 | 8595 → 904 | 66.6 → 25 | 267 → 163 | 1 → 0 | 1583 → 287 | 383140 → 157332
The Road of Life | 6437 → 5408 | 3677 → 857 | 20.9 → 12.4 | 175 → 96 | 0 → 0 | 349 → 61 | 238958 → 116798
Risky Isles | 2310 → 1721 | 1471 → 788 | 20.9 → 16.5 | 675 → 408 | 4 → 1 | 670 → 154 | 87276 → 74670
Guess Which | 1801 → 1926 | 1622 → 1684 | 4.2 → 4.2 | 342 → 296 | 1 → 1 | 0 → 0 | 0 → 0
Battlefleet | 1227 → 877 | 953 → 530 | 41.6 → 20.8 | 229 → 233 | 0 → 0 | 540 → 212 | 32592 → 24912
You Know | 1380 → 1503 | 915 → 1011 | 12.6 → 8.3 | 237 → 375 | 0 → 2 | 83 → 25 | 2478 → 2502
Mafia | 249 → 261 | 230 → 222 | 4.2 → 4.2 | 254 → 179 | 1 → 0 | 0 → 0 | 0 → 0

## Memory and idle time

Two forced collections before sampling. Graphics estimates count observed WebGL allocations and assume a multisampled drawing buffer. Driver allocations, other processes and compositor memory are unknown. Idle CPU is main-thread task duration over two seconds. See JSON for all rates and requested frame counts. You Know requested 159 callbacks at 4× despite low CPU use.

4× screen | Heap MiB | Graphics + canvas MiB | Idle % | 1× canvas MiB after closing
---|---:|---:|---:|---:
Home | 6 → 6.8 | 218.5 → 100.5 | 0 → 0 | 28.7 → 24.7
Codewords | 7.3 → 6.3 | 283.7 → 123.4 | 0 → 0 | 73.4 → 24.7
Trivial Chase | 8 → 6.9 | 247.2 → 107.9 | 0 → 0 | 53.7 → 24.7
Oligopoly | 13.3 → 20.4 | 619.5 → 210.8 | 0.01 → 0 | 241.3 → 24.7
The Road of Life | 15.7 → 14.6 | 311.9 → 116.1 | 0 → 0 | 76.8 → 24.7
Risky Isles | 8.2 → 7.7 | 362.2 → 111.0 | 0.91 → 0.7 | 129.7 → 24.7
Guess Which | 5.7 → 4.1 | 0 → 0 | 0.23 → 0.16 | 28.7 → 24.7
Battlefleet | 7.7 → 6.4 | 139.4 → 65.8 | 0.05 → 0.04 | 41.3 → 24.7
You Know | 6.4 → 5.1 | 177.3 → 77.3 | 0 → 0.32 | 46.7 → 24.7
Mafia | 5.5 → 3.9 | 0 → 0 | 0.07 → 0.05 | 28.7 → 24.7

In one continuous 1× session, each return left one shelf context, 180.8–189.8 MiB estimated graphics and 24.7 MiB canvases. Heap grew from 3.8 to 9.5 MiB as code loaded. The two DOM games allocate no WebGL board, so returning to the shelf can increase usage. This demonstrates board cleanup, not complete heap recovery or a long-term leak test.

## Laptop trade-offs

The normal-speed result is mixed. Oligopoly improved from 24.8 to 8.4 ms median but its Start step grew from 2.09 to 3.40 s. Its new 36.9 MiB heap and 566.3 MiB graphics estimates are higher, while canvas storage fell from 212.6 to 0.7 MiB. Risky Isles and several smaller games also take longer to open. Codewords and You Know showed higher frame medians. Skipping advance shader and texture preparation in a separate trial left Oligopoly at 3.40 s with a 2.65 s blocking task, so that change was discarded. The laptop no-slowdown goal remains open.

I reviewed paired 1920 by 1080 Edge screenshots of Home and all nine opening boards using normal graphics. No obvious loss of detail, lighting or layout was visible. Card deals, words, player roles and animation timing varied. This was a visual review, not a pixel match.

## Which games to try

These verdicts cover a mid-range set approximated by 4x CPU slowdown. Ready means suitable for a real-TV trial, including the delays noted above. No game requires flat play on the measured GPU.

Game | Verdict | What to watch
---|---|---
Codewords | Ready for a TV | First reveal and 651 ms opening block
Trivial Chase | Ready for a TV | Six teams and the wheel
Oligopoly | Needs the flat board on memory-limited sets | Highest graphics cost and nearly four seconds to open
The Road of Life | Ready for a TV | Opening rises to 5.4 s at 6x
Risky Isles | Ready for a TV | Battle stutter, 217 ms worst at 4x
Guess Which | Ready for a TV | Face wall blocks for a second on opening. Already uses DOM
Battlefleet | Ready for a TV | Late-game shots and turn handoff
You Know | Ready for a TV | Opening and rapid computer turns
Mafia | Ready for a TV | Lowest opening cost. Already uses DOM

A [single follow-up run](benchmarks/flat.json) forced Flat board at 6x while other browser checks ran. Use this only as a fallback check. All five sampled games issued zero WebGL calls. Oligopoly opened in 1.27 s with 9 MiB of canvas, but its worst interval was 1.24 s. Road of Life took 5.56 s to open with a 4.00 s block. Risky Isles, You Know and Codewords also had long tasks. Flat play removes GPU work but cannot guarantee responsive CPU painting. The flat setting can still download shared table scripts.

## Ten minutes on the actual TV

- **0-1 min** Run `python server.py` on a laptop on the same trusted LAN. Open the full private TV link in the TV browser. Time until focus appears.
- **1-2 min** Sit three metres away. Move across all nine boxes. Check focus, corners, contrast, Settings, OK and Back.
- **2-4 min** Join two phones. Start Codewords. Check the key stays on the correct phone and reveal a word.
- **4-6 min** Roll in Oligopoly. Try Close up and Overview. Return to the library, select Flat board and Continue. Verify money and turn.
- **6-7 min** Restore Automatic and try a Risky Isles battle. Watch for missed presses and freezes.
- **7-8 min** Disable one phone's Wi-Fi, reconnect and check its seat and private information.
- **8-9 min** Sleep and wake the TV. Reopen the private link if the browser closed. Check Continue and reconnect phones.
- **9-10 min** Return to Home several times and reopen a board. Record TV model, firmware, browser, delays and any lost focus, clipping or reloads.

Use a laptop for the first night. A Raspberry Pi running Python 3.10+ on Ethernet is a good permanent relay. Run the browser on the TV. Keep the host awake and the private URL off shared screens. Opening index.html locally still supports offline shared-screen play without phone relay.
