# Oligopoly Follow Camera and Bigger Board Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Make the Oligopoly spaces about twice as big on screen. A close, tilted camera follows the active piece by default, with the full board one press away (Overview), and slimmer side panels give the board more width.

**Architecture:**
- `createScene.view(point)` gains an optional zoom and exposes the camera state for tests.
- `createBoard` (used only by Oligopoly) starts in close-up when `options.close` is set. During a roll it frames the dice, then rides along with each hop, the same pattern as `scenic-route/table.js`. When the move ends it settles on the landing space, or on the overview if the viewer chose Overview.
- CSS slims the side panels.

**Tech Stack:** plain browser JS, Three.js 0.180, Playwright + Edge.

**Spec:** `docs/superpowers/specs/2026-12-21-oligopoly-landmarks-design.md` (Goal 4, "Bigger spaces while moving", and delivery step 2), extended by the owner's request on 2026-12-21: "spaces ~100% bigger".

## Global Constraints

- No rule, engine or save changes. The camera is never saved.
- Honour `reduced-motion` and `low-power`. `animate` already snaps tweens; the camera must still end on the right framing.
- The Overview and Close up buttons keep working. Overview sets the board back to the full overview framing (`framing.zoom` 1).
- Close-up zoom is 2.1, roughly twice the size on screen. The dice framing zoom is 1.35, aimed between the dice and the moving piece.

## Review Focus

1. **Doubles and card moves:** the camera ends on the piece's final space, not an intermediate one. Test in Task 1.
2. **The viewer picked Overview:** a roll still follows the piece during the move, then returns to the overview. Test in Task 1.
3. **Takeover open:** the camera state doesn't matter while the overlay covers the board, and it must not throw. Covered by the existing takeover test.

---

### Task 1: Follow camera

**Files:**
- Modify: `src/core/table3d/scene.js` (`view(point, zoomTo = 2)`; return `cameraState() -> {zoom, elevation, x, z}`)
- Modify: `src/core/table3d/board.js` (`close = !!options.close`; dice framing and hop following in `play`; settle at the end; return `cameraState`)
- Modify: `src/games/harbour-street/table.js` (pass `close:true`)
- Test: `tests/oligopoly-takeover.cjs` (new block "Camera")

**Interfaces:**
- `kit.view(point?: {x,z}, zoomTo?: number)`: no point means the overview.
- `board.cameraState() -> {zoom:number, elevation:number, x:number, z:number}`: values after any running tween ends.

- [ ] **Step 1: Write the failing test block "Camera"** (debug key set via `addInitScript`):
  - At match start, `__oligopolyTable.cameraState().zoom` is within 0.05 of 2.1, and its x/z are within 0.5 of `GamesBoardTable.squareLoop(40)[0]`.
  - Roll from 0 with dice 1 + 2. After "End turn" appears and 500 ms pass, the camera x/z are within 0.5 of square 3.
  - Click "Overview" and wait 600 ms: the zoom is within 0.05 of 1.
  - Roll again (dice 2 + 3). After the move, the zoom is within 0.05 of 1 again (the Overview choice is kept).
- [ ] **Step 2: Run `node tests/oligopoly-takeover.cjs`.** Expected: FAIL at "Camera" (no `cameraState`).
- [ ] **Step 3: Implement** per Architecture. Keep the hop timing. The dice framing runs at the dice event, and each hop calls `view(to, 2.1)`.
- [ ] **Step 4: Run the takeover test, `node tests/oligopoly.cjs` (then restore its screenshot), `npm test` and `node smoke.cjs`.** Expected: all PASS.
- [ ] **Step 5: Commit.** "Follow the moving Oligopoly piece with a close camera"

### Task 2: Slimmer panels and review screenshots

**Files:**
- Modify: `src/games/harbour-street/table.css` (`.op-left`/`.op-right` width 19.8% → 16.5%; panel padding .8em)

- [ ] **Step 1: Apply the CSS.** Then screenshot the start, mid-move and Overview views at 1920×1080 and 1366×768 into the scratchpad. Check that the panel text doesn't overflow at 1366×768.
- [ ] **Step 2: Run `node tests/oligopoly-takeover.cjs` and `node smoke.cjs`.** Expected: PASS.
- [ ] **Step 3: Commit.** "Give the Oligopoly board more of the screen"
