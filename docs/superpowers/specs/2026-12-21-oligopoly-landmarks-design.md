# Oligopoly: landmarks and city takeovers

Date: 2026-12-21 · Status: awaiting approval

## Why

Oligopoly plays correctly but looks generic. The tiles are text on coloured card and the cities have no identity, so the game feels like "an AI bit of mess" next to a real boxed game. The owner wants Hasbro-level personality: every capital city should feel like itself, landing on one should feel like an event, and building up a city should be visible at a glance. Oligopoly goes first because the same pattern (a landing takeover, a growing landmark) will be reused for The Road of Life.

Success means a game night where landing on Paris makes people react, and the board shows whose cities are built up without reading any numbers.

## Goals

1. **Every city has a landmark.** All 22 cities get their own 3D landmark model. The same model is used on the board tile and in the takeover.
2. **Landmarks grow with houses.** Each city's landmark has visible stages: unbuilt, 1, 2, 3 and 4 houses, then hotel. Growth shows **both** on the board tile and in the takeover (owner decision).
3. **Landing takes over the screen.** Landing on a city replaces the board with that city: a painted backdrop, the landmark rising into view, the city name, its colour set, and the price or rent. The buy, auction or pay choice happens inside this scene. Other spaces get their own takeover too (see below).
4. **Bigger spaces while moving.** While a piece moves, the camera follows it closely, as The Road of Life already does, so the spaces read large, like a real board. My reading of "spaces need to be bigger like the actual properties"; to be confirmed when the owner sees it.
5. **A livelier board centre.** The centre stops being a static logo and skyline and gains gentle motion.
6. **Painted backdrops come from Colab.** Each city gets one painted backdrop in the home-screen cover style, generated on the owner's Colab GPU from a notebook in this repo.

## Non-goals

- No rule changes. The engine, rents, prices, decks and save format stay as they are. Saved matches still load.
- No changes to the other six games in this project.
- No new phone UI. Phones keep their current buttons, which must keep working during a takeover.

## Anti-goals: this fails even if it works when…

- it copies Hasbro or any other product's art, layout, text or look. Real-world landmarks are fine; another game's assets are not.
- a long game drags. A takeover that can't be skipped, or that replays at full length for every rent payment, wears thin by round 10.
- it stutters on the laptop driving the TV over HDMI (integrated graphics).
- it breaks offline play. The game must still run from `index.html` with no network.

## Constraints

- Runs on the existing Three.js 0.180 table kit (`src/core/table3d`) with no new runtime dependencies or build step.
- Assets ship as local WebP files under `src/art/`, recorded in `ASSET_MANIFEST.md`.
- The existing Reduced motion, Low power and High contrast settings must be honoured.
- Browsers without WebGL 2 keep the flat board: there the takeover shows the backdrop and a drawn title, with no 3D model.
- Display names stay editable in `board-data.js`. A landmark is tied to the city's board position, so renaming a city keeps its landmark.

## Approaches considered

| Approach | Gives | Costs |
|---|---|---|
| A. 3D landmarks only | Growth is natural. One model serves board and takeover. Light and offline. | Toy-model look, no painted richness. |
| B. Painted illustrations only (Colab) | Richest detail per city. | About 110 images (22 cities × 5 stages). The same landmark is hard to keep consistent across paintings. Flat on the 3D board. |
| **C. 3D landmarks + painted backdrops (chosen)** | Painted city mood behind a 3D landmark that grows. One model in both views. Matches the home-screen art. | Most work: 22 models plus a Colab run by the owner. |

The owner chose C. The backdrops don't block anything: until they exist, each city uses a gradient sky in its set colour.

## Design

### Landmark list

Board order, from `board-data.js`. These are stylised, low-poly models built in code from the kit's primitives.

| # | City | Landmark | # | City | Landmark |
|---|---|---|---|---|---|
| 1 | Riga | St Peter's Church spire | 21 | Lisbon | Belém Tower |
| 2 | Sofia | Alexander Nevsky Cathedral | 23 | Vienna | Giant Ferris wheel (Riesenrad) |
| 5 | Lima | Cathedral of Lima | 24 | Prague | Charles Bridge tower |
| 7 | Quito | Basílica del Voto Nacional | 26 | Ottawa | Peace Tower |
| 9 | Bogotá | Monserrate sanctuary on its hill | 27 | Canberra | Parliament House flag mast |
| 11 | Cairo | Pyramids of Giza | 29 | Seoul | N Seoul Tower |
| 13 | Tunis | Zitouna Mosque minaret | 31 | Madrid | Puerta de Alcalá |
| 15 | Rabat | Hassan Tower | 33 | Rome | Colosseum |
| 16 | Hanoi | One Pillar Pagoda | 34 | Berlin | Brandenburg Gate |
| 18 | Bangkok | Wat Arun | 37 | Tokyo | Tokyo Tower |
| 19 | Manila | Manila Cathedral | 39 | Paris | Eiffel Tower |

The four hubs each get a scene with a station or terminal and a signature landmark: London Hub shows the London Eye, Oslo Hub the Opera House roof, Dublin Hub the Ha'penny Bridge and Doha Hub the Museum of Islamic Art. Power Grid and Water Network get a power station and a water tower.

### Growth stages

Each landmark is defined once, as a list of parts tagged with the stage at which they appear:

- **Unbuilt** (no houses, owned or not): the foundation and lower structure. Recognisable, but plainly unfinished.
- **1–4 houses:** each house adds height and parts and brightens the colours.
- **Hotel:** the complete landmark with warm lights and a set-colour flag or banner. Fireworks play once in the takeover when the hotel is built.

The board must still show the exact house count, because rent depends on it. Small pips in the owner's colour, one per house, sit beside the landmark on the tile. The current box houses and hotel are replaced by the landmark and its pips. The owner marker and mortgage band stay. A mortgaged city's landmark is greyed out.

### The board

- **Tiles:** the city tiles are reprinted with a bolder colour band and a clearer name and price. The landmark stands on the tile's inner edge, facing the camera.
- **Moving:** during a move the camera eases in behind the moving piece and follows it, then pulls back to the overview when the move ends. This reuses the follow-camera approach from The Road of Life.
- **Centre:** a gently animated diorama. The current town gets twinkling windows and a slow day-to-dusk light cycle, and a small tram circles it. My proposal, open to change after the first review.

### The takeover

```
┌──────────────────────────────────────────────┐
│     ✦  P A R I S  ✦        Ruby set (1/2)     │
│                /\                            │
│               /  \   landmark at its current │
│              /_||_\  stage, slow camera arc  │
│   ▓▓ ▓▓  ▓▓  |    |  painted Paris backdrop  │
│   £420 · Rent £52      [ Buy ]  [ Auction ]  │
└──────────────────────────────────────────────┘
```

- **Trigger:** the piece finishes moving onto a city, hub, utility, tax, card or corner space.
- **Sequence:** the board fades out, the backdrop fades in, the landmark rises at its current stage, then the title and figures appear. This takes about 1.5 seconds.
- **Unowned city:** shows the price, the base rent and a faint outline of the fully built hotel landmark, then the Buy and Auction buttons.
- **Owned by another team:** shows the owner's colour, the landmark at its current stage and "Pay £X rent". It continues after about 3 seconds, or straight away on OK.
- **Your own city:** a short 1.5-second visit, then play continues.
- **Building:** when houses are bought, the takeover briefly opens on that city and plays the growth step.
- **Other spaces:** Fortune and Treasury cards flip large into the centre of the screen. Lock-up, Rest Stop, Start and the taxes get short themed scenes.
- **Speed:** OK, Enter or a tap skips straight to the decision. A takeover never plays twice in a row for the same space in the same turn. Reduced motion shows the final frame with no animation.

### Painted backdrops

- **Notebook:** `docs/colab/oligopoly-backdrops.ipynb` runs on a Colab GPU with an openly licensed model such as FLUX.1-schnell (Apache 2.0). It renders one 1920×1080 backdrop per city and hub in a shared painted style matching the home covers. The landmark area stays clear because the 3D model stands there.
- **Output:** WebP files at `src/art/oligopoly/<board index>.webp`, about 150–250 KB each, downloaded as a zip.
- **Fallback:** a missing file falls back to the set-colour gradient sky.
- **Records:** origin and licence go in `ASSET_MANIFEST.md`.

### Performance

Landmarks share materials and merge their static parts, aiming for under about 3,000 triangles per landmark at hotel stage. Target 60 fps at 1080p in Edge on integrated graphics, checked with the existing performance notes. Low power mode keeps the static landmarks on the board but drops the centre animation.

## Delivery order and checkpoints

1. **Pilot:** the landmark kit with growth stages, four landmarks (Paris, Rome, Cairo, Tokyo) and the takeover with gradient skies. **The owner reviews the look before the other 18 are built.**
2. The follow camera while moving, the tile reprint and the board centre.
3. The remaining 18 landmarks plus the hub, utility and special-space scenes.
4. The Colab notebook. The owner runs it, then the backdrops are dropped in.

## Verification

- The existing 102 rule tests and the smoke suite still pass.
- New smoke checks cover:
  - a takeover appears on landing and OK skips it
  - Buy and Auction work from both TV and phone
  - a match resumes correctly mid-takeover
  - every city has a landmark and every growth stage renders
  - the flat fallback still works
- Screenshots of each landmark at unbuilt, 2 houses and hotel are checked by eye.

## Left to the builder

- How the takeover is rendered: a second scene on the same renderer, or an overlay canvas.
- Exact model proportions, colours and the part breakdown of each landmark.
- Camera paths and timing curves within the durations above.

## Addendum, 2026-12-21: bigger spaces and city scenes (owner request)

The owner asked for every space to be much bigger and for each city to have its own environment, for example Rome with a pizza table.

- **Board:** 13 units across with spaces 2.2 deep, up from 10.8 and 1.48. There are still nine spaces per side.
- **Camera:** the follow camera is at 4×, and stays over the board with its edge against the side panels.
- **Space layout:** each space is split across its depth. The outer part holds the name and price, then comes the colour band (where the pieces stand), then an inner part with the city's ground and scene.
  - Special spaces show their symbol large in the inner part.
  - House pips sit along the inner edge.
- **City scenes:** each landmark city has scenery tagged by growth stage, so the scene gets busier with houses.
  - Rome: cypress trees, a pizza table, a Vespa, a fountain.
  - Paris: a café, a lamp post, flower boxes, baguettes.
  - Tokyo: cherry blossom, a torii gate, lanterns, a koi pond.
  - Cairo: a camel, a spice stall, an obelisk.
- **Takeover:** shows the same scene.
- **Other cities:** the other 18 get a landmark and a scene together.

## Addendum, 2026-12-21: city beside the track (owner request)

The owner asked for spaces with room to breathe, made really bigger rather than just zoomed in, and chose "city beside the track" over keeping scenes on the spaces.

- The board is 30 units across with 3.6-deep spaces and a 3.2-deep plot ring just inside them. Pieces, dice and cards keep their real size, so the spaces and cities are larger compared with everything on them.
- A space is a clean printed slab that reads upright from outside its side: the colour band on the inner edge, the name, then the price by the outer edge. House pips (or hubs held) sit on the band.
- Each city and hub stands on its own raised plot with its ground and scene, turned to face out. Other spaces and the four inner corners get small parks.
- The close camera stands low outside the active space's side and looks in across it to the plot, turning by a quarter at each corner. Overview is unchanged.
