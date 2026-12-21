# 3D sources for the Three.js table (research)

Scope: permissive licences only (MIT, BSD, Apache-2.0, CC0). Licences checked via the GitHub API / npm registry unless marked "secondary". "Last activity" = last push / last npm publish seen on 2026-12-21.

## 1. Dice physics

| Name | URL | Licence | Last activity | What to take | Caveats |
|---|---|---|---|---|---|
| cannon-es | https://github.com/pmndrs/cannon-es · https://www.npmjs.com/package/cannon-es | MIT | repo pushed 2024-01; npm 0.20.0 (2022) | Physics engine for dice and token drops | Effectively unmaintained. Physics only: you must copy body position/quaternion onto meshes each frame. |
| @3d-dice/dice-box-threejs | https://github.com/3d-dice/dice-box-threejs | MIT | repo pushed 2023-11; npm 0.0.12 (2022) | Reference for a dice tray with cannon-es (d4–d20, result read from landed face) | Stale. Its dice are asset-based; check how it forces results before relying on it. |
| @lambersond/3d-dice-engine | npm listing (vendored fork of the above) | MIT (© 2022 Frank Ali) | 2022 | Same idea, d4–d20 + d100 | Secondary: licence taken from npm listing, not a repo LICENSE file I opened. |
| threejs-dice (byWulf) and forks: BreadMoirai/threejs-dice, eipporko/threejs-dice | https://github.com/BreadMoirai/threejs-dice (cannon-es fork) · https://github.com/eipporko/threejs-dice | MIT (per GitHub API) | 2021–2022 | Dice geometry and face-detection code | Old. Fork in use is BreadMoirai's cannon-es variant. |
| Codrops tutorial "Crafting a Dice Roller with Three.js and Cannon-es" | https://tympanus.net/codrops/2023/01/25/crafting-a-dice-roller-with-three-js-and-cannon-es/ | Tutorial code; check repo licence before copying | 2023 | Pattern: BoxGeometry-based dice, cannon-es roll, detect top face | Tutorial, not a library. Licence of code not verified. |
| Nim/3DDiceRoller | https://github.com/Nim/3DDiceRoller | Unlicense (public domain) | 2022 | Uses cannon.js (old) | Old API. Unlicense is fine but the code is old. |

**Forcing a result (no source found for this).** Nothing in the results shows a built-in "force this face" feature. Practical approach: run physics, then if the landed face differs from the requested value, either (a) pre-set the initial rotation/velocity so the die settles on the target face, or (b) skip physics and tween the die to the target orientation with a scripted easing. Option (b) is simpler and fully deterministic; use (a) only if the physics look matters.

## 2. Tabletop / board-game scenes

- **three.js OrbitControls** (examples/jsm, MIT) — camera orbit/zoom for the table. Use the classic-script build (see section 4).
- **Raycasting click-to-select** — built into three.js (`Raycaster`); no extra library needed for tokens.
- **Token/card movement** — no suitable permissive repo found in this search. Recommend writing it yourself: a `Map` of grid cell → world position, and a tween (lerp) per token. Cards: a `PlaneGeometry` with a canvas texture drawn at runtime avoids any asset licence issue.
- The dice-box repos above include a table/tray scene that can be read for layout ideas only.

No full board-game table project under a permissive licence was found. Do not copy Monopoly/Risk-style boards (excluded by brief).

## 3. CC0 models and textures

| Name | URL | Licence | What to take | Caveats |
|---|---|---|---|---|
| Kenney Watercraft Kit (3D boats/ships) | https://www.kenney.nl/assets/watercraft-kit | CC0 | Ships for the fleet pieces | Low-poly, stylised. Check the file's license.txt after download. |
| Kenney Pirate Kit (3D, boat/ship/island tags) | https://kenney.nl/assets/pirate-kit | CC0 | Islands, ships | Stylised; may not match the rest of the look. |
| Kenney Board Game Pack | https://kenney.nl/assets/boardgame-pack | CC0 | 2D pieces/icons only | Not 3D — use as textures or 2D sprites if wanted. |
| Poly Haven | https://polyhaven.com/license · https://polyhaven.com/a/wood_planks | CC0 (site FAQ) | Wood planks / worn wood tables for the board surface | Felt not confirmed; search the site for "fabric" or "felt" and check each asset's licence tag. |
| ambientCG | https://ambientcg.com | CC0 (secondary sources only) | Felt/fabric and wood PBR textures | I did not open ambientCG's own licence page; verify on the site before use. |

Recommended: use Kenney for ships/islands/buildings (stylised, consistent) and Poly Haven or ambientCG for the wood and felt surfaces. Keep a `CREDITS` note even though CC0 needs none.

## 4. Shipping Three.js as a classic script (file://)

- **Modern Three.js has no UMD build.** Per Three.js forum discussion, `build/three.js` and `build/three.min.js` were removed at r161; the official build is ES modules. Browsers block module scripts on `file://` (CORS), so a plain `<script type="module">` will not work offline.
- **Recommended: bundle to an IIFE.** Use esbuild (MIT) to make one global script:
  `npx esbuild entry.js --bundle --format=iife --global-name=GB3D --minify --outfile=vendor/gb3d.min.js`
  where `entry.js` does `import * as THREE from 'three'; import * as CANNON from 'cannon-es'; import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'; window.THREE = Object.assign({}, THREE, {OrbitControls}); window.CANNON = CANNON;`. Then load it with a normal `<script src>` tag. Commit the output file so no build is needed at runtime.
- **Alternative: community UMD package.** `@vladkrutenyuk/three-umd` (MIT, last push 2024-08, v0.0.10) exposes `THREE` globally via a plain script tag. Not verified against a recent Three.js version — pin and check the version you get.
- **Alternative: pin an old release** that still ships `three.min.js` (pre-r161). Simplest, but old and frozen.
- Do not rely on `file://` with `fetch`/texture loading: textures and GLTF loaders need a server or data URIs. Embed small textures as base64 or use canvas-generated textures.

## Excluded
Nothing excluded for licence reasons in this pass beyond what was not verified. Not included: any dice/board repo without a readable LICENSE (Nim/3DDiceRoller is Unlicense and kept only as a reference).

## Open items
- Verify the LICENSE file in each repo you actually copy from (I checked the GitHub API licence field, not each file).
- Find a felt texture on Poly Haven or ambientCG and confirm its page licence.
- Confirm Kenney Watercraft/Pirate licence text in the zip (site says CC0).
