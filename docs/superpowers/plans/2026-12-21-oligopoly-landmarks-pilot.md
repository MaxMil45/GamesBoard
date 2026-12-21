# Oligopoly Landmarks Pilot Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the pilot from step 1 of the design's delivery order: a landmark kit with growth stages, landmarks for Paris, Rome, Cairo and Tokyo on the board tiles, and a full-screen city takeover with gradient skies.

**Architecture:**
- **Landmark data:** each landmark is plain data in a new `landmarks.js`: a list of primitive parts, each tagged with the growth stage (0–5) at which it appears. A builder turns that list into Three.js meshes using the existing scene kit.
- **Shared model:** the same builder is used on the board tiles (`table.js`) and on a small separate WebGL stage for the takeover (`takeover.js`).
- **Takeover state:** `play.js` owns the takeover as local, unsaved UI state. It renders the takeover overlay instead of the right-hand action panel, so phone controls are never duplicated.

**Tech Stack:** plain browser JS globals (no modules, no build), Three.js 0.180 via `src/vendor/three/table-three.min.js`, node:test for data tests, Playwright with Edge for browser checks.

**Spec:** `docs/superpowers/specs/2026-12-21-oligopoly-landmarks-design.md`

## Global Constraints

- No rule, engine or save-format changes. `engine.js` and `board-data.js` are untouched, and saved matches still load.
- No new runtime dependencies. Offline play from `index.html` must still work.
- Honour the `reduced-motion`, `low-power` and `high-contrast` body classes. `createScene.animate` already skips tweens for the first two.
- Without WebGL 2 the game keeps the flat board, and the takeover shows text over the sky with no model.
- Landmarks are keyed by board index (Cairo 11, Rome 33, Tokyo 37, Paris 39), so renaming a city keeps its landmark.
- Budget: under 3,000 triangles per landmark at hotel stage.
- Takeover timing:
  - intro reveal about 1.5 s
  - another team's city: auto-continue after 3 s
  - your own city, and the build growth step: 1.5 s
  - computer turns: 2.5 s
  - OK, Enter or a tap always acts at once
- No copied art from any product. Real landmarks are drawn as original stylised models.

## Review Focus

1. **Phones during a takeover:** every decision button must reach the phone exactly once (for example "Buy £420" once, not twice). Test in Task 4.
2. **Landing by card:** a Fortune card that moves you to Paris must trigger the takeover just like a dice landing. Test in Task 4.
3. **Resuming mid-takeover:** a reload, then Continue, must show the normal board with Buy and Auction still available and no stuck overlay. Test in Task 4.
4. **Doubles:** after the takeover closes on a doubles roll, "Next roll" must be offered and must not reopen the takeover for the same space. Test in Task 4.
5. **No WebGL 2:** the takeover still appears with the city name and decisions, and with no canvas. Test in Task 4.

---

### Task 1: Landmark kit and the Eiffel Tower

**Files:**
- Create: `src/games/harbour-street/landmarks.js`
- Create: `tests/oligopoly-landmarks.test.mjs`
- Modify: `index.html` (add `<script src="src/games/harbour-street/landmarks.js"></script>` directly before `harbour-street/table.js`)
- Modify: `package.json` (append `tests/oligopoly-landmarks.test.mjs` to the `test` script)

**Interfaces:**
- Produces `globalThis.GamesBoardLandmarks` with:
  - `has(index: number) -> boolean`
  - `parts(index: number) -> Part[]`. A Part is `{ stage: 0..5, shape: "box"|"disc"|"glow", color: string, size: number[], at: [x,y,z], turn?: [rx,ry,rz] }`. For a box, `size` is `[w,h,d]`. For a disc or glow, `size` is `[r, h, top = r, sides = 16]`. Units: footprint within x,z ∈ [-0.55, 0.55], base at y = 0, hotel height ≤ 2.4.
  - `stage(level: number) -> 0..5`: level 0 gives 0, 1–4 gives the same number, 5 (hotel) gives 5.
  - `build(kit, parent: THREE.Object3D, index: number) -> { root: THREE.Group, set(level: number, mortgaged: boolean): void }`. It creates every part once, and `set` toggles visibility for parts with `stage <= stage(level)`. A mortgaged landmark swaps every part to `#8a8f96` (keep the original materials to restore them). `glow` parts use a MeshStandardMaterial with `emissive` equal to their colour and `emissiveIntensity` 1.4, and are only ever shown at stage 5.

- [ ] **Step 1: Write the failing tests** in `tests/oligopoly-landmarks.test.mjs`, importing `board-data.js` then `landmarks.js`:
  - `"pilot landmarks exist only for Paris"`: `[39].every(has)` is true, and `has(1)` and `has(0)` are false. Task 2 widens this list.
  - `"stage maps house levels"`: `[0,1,2,3,4,5].map(stage)` deep-equals `[0,1,2,3,4,5]`.
  - `"every stage adds parts and height"`: for each landmark index, every stage 0–5 has at least one part with that exact stage. Here `top(n)` means the maximum of `at[1] + size[1]/2` over parts with stage ≤ n. Require `top(n) >= top(n-1)` for every n, and `top(5) >= 1.6 * top(0)`.
  - `"parts are well formed"`: every shape is in the allowed set, every colour matches `/^#[0-9a-f]{6}$/i`, every size is positive, the footprint and height are within the bounds above, and there are at most 220 parts per landmark.

- [ ] **Step 2: Run `npm test` and confirm the new file fails** with "GamesBoardLandmarks is not defined".

- [ ] **Step 3: Implement `landmarks.js`** with the Eiffel Tower at index 39, broken into stages:
  - stage 0: four splayed legs to the first platform
  - stage 1: first platform deck
  - stage 2: second leg section and platform
  - stage 3: the upper shaft
  - stage 4: the top platform
  - stage 5: the antenna, a set-colour (Ruby `#a22f47`) pennant and `glow` lamps on each platform

  Use small local helpers (for example `lattice(stage, x0, x1, y0, y1)`) so the data stays short. The colour palette is warm wrought iron, `#6b4a35` and `#8a6142`.

- [ ] **Step 4: Run `npm test`.** Expected: all tests pass, 102 + 4 new.

- [ ] **Step 5: Commit.** `git commit -m "Add the Oligopoly landmark kit with the Eiffel Tower"`

### Task 2: Rome, Cairo and Tokyo

**Files:**
- Modify: `src/games/harbour-street/landmarks.js`
- Modify: `tests/oligopoly-landmarks.test.mjs` (the existence test becomes `[11,33,37,39]`, and `has(1)` is still false)

**Interfaces:** consumes the Part format and stage rules from Task 1. Adds no new exports.

- [ ] **Step 1: Update the existence test** to `[11,33,37,39]` and run `npm test`. Expected: FAIL for 11, 33 and 37.

- [ ] **Step 2: Add the three landmarks**, each following the same stage idea (foundation, then rising tiers, then hotel extras):
  - **Cairo (11), Pyramids of Giza.** One large stepped pyramid and two smaller ones. Each house adds stepped courses. Hotel adds a gold capstone `glow` and an Amethyst `#9670d6` banner on a pole. Sandstone `#d9b26f` and `#c29a58`.
  - **Rome (33), Colosseum.** A ring of arch bays on four storeys. Stage 0 is a broken ruin arc. Each house completes more of the ring and adds height. Hotel adds a velarium mast ring, a Sapphire `#397bcd` flag and `glow` torches. Travertine `#e3d3b4` and `#c9b48f`.
  - **Tokyo (37), Tokyo Tower.** A lattice tower in international orange `#e8562a` and white `#f2efe8` bands. Each house adds a band section, with the main deck at stage 3. Hotel adds the antenna and `glow` aviation lights.

- [ ] **Step 3: Run `npm test`.** Expected: PASS, including the height and footprint rules for all four.

- [ ] **Step 4: Commit.** `git commit -m "Add Rome, Cairo and Tokyo landmarks"`

### Task 3: Landmarks on the board tiles

**Files:**
- Modify: `src/games/harbour-street/table.js:126-177` (the `tile()` function)
- Modify: `tests/oligopoly.cjs` (add assertions after the board loads)

**Interfaces:**
- Consumes: `GamesBoardLandmarks.has`, `GamesBoardLandmarks.build`.
- Produces: no new exports. The tile renderer signature `(state, current) => void` is unchanged.

- [ ] **Step 1: Write the failing browser assertions** in `tests/oligopoly.cjs`, after the first screenshot:
  - Expose a debug hook. `harbourTable` returns `landmarks: Map<index, {root, set}>`, and play keeps the table reachable as `globalThis.__oligopolyTable` only when `localStorage["gamesboard:debug"] === "1"`. Set that key before `goto`.
  - Assert that `__oligopolyTable.landmarks` has exactly the keys `11,33,37,39`.
  - Set Paris's deed to owner 0 and level 2, call `render()` (the in-game re-render, via `intro`/resume as the file already does, or by triggering any action), and assert that two pips are visible beside the Paris landmark (`landmark.root.parent.userData.pips === 2`).
  - Count triangles under the Paris root at level 5 (sum of `geometry.index.count / 3`, or `position.count / 3` for non-indexed geometry) and assert it is under 3000.

- [ ] **Step 2: Run `node tests/oligopoly.cjs`.** Expected: FAIL on the landmarks map.

- [ ] **Step 3: Implement.** In `tile()`, when `GamesBoardLandmarks.has(i)`:
  - Build the landmark on a group at the tile's inner edge, scaled to `0.42` and facing the board centre (rotate by the tile's side).
  - Replace the house and hotel boxes with pips: up to four small discs in the owner's colour, or one gold disc for a hotel. Store the count in `root.userData.pips`.
  - Call `set(level, mortgaged)` on every render.

  Tiles without a landmark keep today's houses. Return `landmarks` from `harbourTable`'s object, alongside `canvas`, `dispose`, `preset`, `update` and `play`. Spread the board object to add it.

- [ ] **Step 4: Run `node tests/oligopoly.cjs` and `npm test`.** Expected: both PASS.

- [ ] **Step 5: Commit.** `git commit -m "Stand growing landmarks on the Oligopoly city tiles"`

### Task 4: The city takeover

**Files:**
- Create: `src/games/harbour-street/takeover.js`
- Modify: `src/games/harbour-street/play.js` (`act`, `render`, `panelContent`)
- Modify: `src/games/harbour-street/table.css` (the `.op-takeover` styles)
- Modify: `index.html` (load `takeover.js` after `landmarks.js`)
- Create: `tests/oligopoly-takeover.cjs`

**Interfaces:**
- Produces: `oligopolyLandmarkStage(onLost) -> { canvas, show(index: number, level: number, mortgaged: boolean, opts: {outline: boolean, grow: boolean}), dispose() } | null`. It is built on `GamesBoardTable.createScene(onLost, framing)` with a transparent clear colour so the CSS sky shows through. `show` builds or reuses the landmark:
  - The model rises from y = -2.4 to 0 over 1500 ms.
  - The camera arcs slowly in yaw.
  - With `grow`, the model starts at `level - 1` and switches to `level` halfway through.
  - With `outline`, a second copy at hotel stage sits behind the model with all parts at 25% opacity.

  It returns null when WebGL 2 is missing.
- In `play.js`, add local takeover state `takeover = { index, kind: "buy"|"rent"|"own"|"grow"|"ai", from }` (or null) that is never written to `s` or the save.

**Behaviour to implement in `play.js`:**
- **Opening, landing:** in `act`, record the mover's position before `H.apply`. After the move animation finishes (inside the `table.play` callback, or immediately when there is no table), if the action was `roll` and the mover's final `pos` is a landmark index that differs from where they started, open the takeover. Pick the kind in this order:
  - `ai` when `automated()` was true for the mover
  - `buy` when `g.phase === "buy"`
  - `own` when the deed owner is the mover
  - `rent` otherwise
- **Opening, building:** after a `build` action on a landmark index, open `{kind:"grow"}`.
- **Showing:** while the takeover is open, `render()` adds `<section class="op-takeover" style="--band:SETCOLOUR">` to the `.op-scene` markup. It contains:
  - the backdrop `<img src="src/art/oligopoly/INDEX.webp" alt="" onerror="this.remove()">` over a CSS gradient sky from `--band` to `#0b1e2a`
  - the stage canvas
  - `<h2>` with the city name in spaced capitals, and a set line: "Ruby set · 1 of 2 owned by Team 1" (or "Available")
  - the prompt from `describe(b)`, or for `rent` the latest log line
  - the controls
- **Controls:**
  - `buy`: the same Buy and Auction commands `panelContent` makes today, with Buy as the primary button.
  - Every other kind: one primary "Continue" button that closes the takeover and calls `render()`.
  - The right panel's `op-controls` stays empty while the takeover is open, so each decision is broadcast once.
  - Focus moves to the takeover's primary button.
- **Closing:** any `act()` call closes it. Timers auto-close it per the Global Constraints (`rent` 3000 ms, `own` and `grow` 1500 ms, `ai` 2500 ms), cleared through the existing `timeout`. The automated-AI `setTimeout` must not run while a takeover is open; it is scheduled after it closes. Closing never reopens a takeover for the same index in the same turn.
- **Resuming:** the takeover isn't saved, so a resumed match shows the normal panel.
- **CSS:** the overlay covers `.op-scene` (`position:absolute; inset:0; z-index` above the panels). The title, set line and controls fade up over 1.5 s with `animation`, and that animation is disabled under `.reduced-motion`.

- [ ] **Step 1: Write the failing browser test** `tests/oligopoly-takeover.cjs`, in the style of `tests/oligopoly.cjs`, with Edge and `--enable-unsafe-swiftshader`. Each block sets up a match with `resumeMatchSnapshot` and stubs `rand` to return a chosen sequence. Assertions:
  - **Buy:** Team 1 is at 36 with rand giving 0 then 1, so a 1 + 2 lands on Paris unowned. `.op-takeover h2` contains "PARIS". "Buy £420" and "Auction" are inside `.op-takeover`, and `.op-action .op-controls button` count is 0. Click "Buy £420", then `.op-takeover` is gone and `s.match.deeds[39].owner === 0`.
  - **Phone once:** with the same Paris buy state, the broadcast controls (call `broadcast` through a stubbed `hostRequest`, or read the `controls` built by the same selector) contain exactly one label "Buy £420".
  - **Rent:** Paris is owned by Team 2 at level 1, and Team 1 lands on it. The takeover text matches `/rent/i`, then wait 3500 ms and the takeover is gone.
  - **Card:** Team 1 is at 33 with the Fortune deck ordered so card 2 ("Visit the art fair in Paris") is on top and rand gives 1 then 1, so a 2 + 2 reaches Fortune at 36 and then travels to 39. Assert a takeover for Paris, after waiting up to 12 s for the card flip.
  - **Doubles:** a doubles roll onto Paris. After Continue (or Buy), "Next roll" is present and `.op-takeover` is absent.
  - **Resume:** in the buy takeover, reload and click "Continue · Oligopoly". `.op-takeover` is absent and "Buy £420" is in `.op-action`.
  - **Grow:** Team 1 owns both Ruby cities (37 and 39) with enough cash. Click "Build", then "Paris · House 1 £200". `.op-takeover` appears and is gone within 2000 ms.
  - **No WebGL:** stub `getContext("webgl2")` to null (as `tests/oligopoly.cjs` does), land on Paris, and assert `.op-takeover h2` contains "PARIS" and `.op-takeover canvas` count is 0.
  - **Review captures:** when `GAMESBOARD_CAPTURES` is set, save a screenshot of the takeover for each of 11, 33, 37 and 39 at levels 0, 2 and 5, using `grow` or debug `show` calls through a debug-only `globalThis.__oligopolyStage`.

- [ ] **Step 2: Run `node tests/oligopoly-takeover.cjs`.** Expected: FAIL on the first assertion (no `.op-takeover`).

- [ ] **Step 3: Implement `takeover.js`, the play.js changes and the CSS** per the behaviour above.

- [ ] **Step 4: Run the new test, `node tests/oligopoly.cjs`, `npm test` and `node smoke.cjs`.** Expected: all PASS. The smoke suite clicks through Oligopoly for 400 moves, so the Continue buttons must keep it moving.

- [ ] **Step 5: Commit.** `git commit -m "Take over the screen when a piece lands on a landmark city"`

### Task 5: Pilot review pack and records

**Files:**
- Modify: `ASSET_MANIFEST.md` (the landmarks are original code-built models; backdrops are pending)
- Modify: `DEVELOPMENT_STATUS.md` (pilot status; the other 18 cities are pending owner review)
- Modify: `docs/testing.md` (add `node tests/oligopoly-takeover.cjs`)

- [ ] **Step 1: Run `GAMESBOARD_CAPTURES=<scratchpad>/landmarks node tests/oligopoly-takeover.cjs`** and check all 12 captures by eye. Each landmark must be recognisable at stage 0 and must grow visibly by stage 5.
- [ ] **Step 2: Take one in-game screenshot of the board with Paris at hotel stage and Rome at 2 houses**, and refresh `docs/screens/oligopoly.png` with `node tests/oligopoly.cjs`.
- [ ] **Step 3: Update the three docs** as listed. Run `npm test`. Expected: PASS.
- [ ] **Step 4: Commit.** `git commit -m "Record the Oligopoly landmark pilot"`. Then show the owner the captures for the look review before any of the other 18 landmarks are built.
