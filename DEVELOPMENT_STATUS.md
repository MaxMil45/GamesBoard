# Development status

## 3D tabletop edition

All seven games now run on a shared Three.js tabletop (src/core/table3d) with classic rules. Each game keeps its editable names and numbers in its own board-data.js. Games without WebGL 2 fall back to a flat board. Display names are unchanged: Codewords, Trivial Chase, Oligopoly, The Road of Life, Risky Isles, Guess Which and Battlefleet.

| Game | Table | Modes | Computer |
|---|---|---|---|
| Oligopoly | 40-space capital-city board, dice, houses and hotels, card decks | 2–4 teams, multi-deed trades, last solvent or 12/24 rounds | 4 levels |
| Trivial Chase | Six-spoke wheel, gem movers, rising question cards | 1–6 teams, optional timer | — |
| Risky Isles | Natural Earth world map, 42 territories, dice tray | 2–4 teams plus a neutral army for two teams | 4 levels |
| Codewords | 5×5 word cards, key stand, flip reveals | Two teams, optional co-op | — |
| The Road of Life | 111-space winding road, spinner, peg cars, follow camera | 2–4 teams | 1 level |
| Guess Which | Two hinged face trays | Solo or two teams, best of 1/3/5 | 3 levels |
| Battlefleet | Upright shot board and flat fleet board, ships and pegs | Solo or two teams, optional salvo | 3 levels |

Every game saves at version 2. Saves from the earlier flat versions show a "previous version" message instead of loading. Phones receive private information (Codewords key, Guess Which mystery face, Battlefleet fleet) through the existing relay and can hide it.

## Verification

At the time of the main-branch merge, 102 rule tests and 10 relay tests passed. The Edge browser checks passed: smoke across all seven games, six phone controllers, and one 3D check per tabletop game (WebGL, resume, previous-version save and flat fallback).

Nothing has been tried on a physical TV or phone yet. Desktop Edge at 1920×1080 is the only verified display.

## Oligopoly landmarks

Branch oligopoly-landmarks. All 22 cities have 3D landmarks that grow in six stages (bare, 1–4 houses, hotel). Each stands on its own plot just inside its space, with house pips on the space's colour band. Landing on one, by dice or card, takes over the screen with the landmark, the set, the price or rent, and the decision. Building on one shows the growth step. The board is 30 units across (pieces and dice keep their size), with wide, clean printed spaces that read upright from outside like a real board. Each city's plot has its own ground and scene (Rome's pizza table and Vespa, Paris's café, Riga's amber stall, Quito's volcano and llamas, Bangkok's tuk-tuk and long-tail boat, Vienna's carriage, Canberra's kangaroos and more). Scenes get busier as houses go up. The four hubs have their own landmarks and scenes too (London's wheel, Oslo's sloping opera roofs, Dublin's footbridge, Doha's stepped museum), each with a train at the platform. A hub grows with the hubs its owner holds, its pips count them, and buying one plays the growth in the takeover. A low follow camera stands outside the active space's side and looks in across it to its city, turning at the corners; Overview shows the whole board. Spaces without a landmark have small parks, as do the four inner corners. Next: utility and special-space scenes, a livelier board centre and the painted Colab backdrops. Design: docs/superpowers/specs/2026-12-21-oligopoly-landmarks-design.md.

## Known limitations

- Guess Which has 16 portraits rather than the classic 24. More faces need new art in the same style.
- Codewords and Battlefleet use one phone seat per team, so a team's clue-giver and guessers share a phone.
- Codewords only rejects clues that exactly match a face-up word. Plurals and other forms are left to the table.
- The Road of Life computer opponent has a single fixed strategy.
- Battlefleet team placement is sequential. Salvo results show shot by shot.
- Old shared sonar hunt and 7×7 duel modes were removed with the Battlefleet rebuild.
