# Asset origins

OpenAI image generation produced three original illustration sheets for GamesBoard. The project ships only cropped or resized WebP derivatives encoded with Sharp.

- harbour, isles, route and orbit use the first landscape sheet.
- sparks, odd, sonar and world use the second. Each scene includes a small variant.
- portraits.webp uses a 4×4 grid. Columns encode hats and glasses. Rows encode smiles and beards. All 16 combinations were visually checked.
- The start screen no longer uses the painted covers. src/core/box-art.js holds photographs of the real 3D boards, made by `node tools/box-art.cjs`. Run it again after changing how a board looks.
- Interface CSS, vector property symbols and synthesized audio were developed for the project.

No third-party game art or recorded music is included. src/vendor/qrcode.js is qrcode-generator 2.0.4 by Kazuhiko Arase under MIT. See src/vendor/LICENSE.txt.

The gameplay generator in src/vendor/doot-random.js adapts the Mulberry32 portion of makeRng from [Doot Games at 3aa132a](https://raw.githubusercontent.com/virgilvox/doot-games/3aa132adbfdd808a9ff0510b5e5d49fee125f7b3/packages/games/src/games/quiz-or-die/logic.ts). It stores the cursor directly on the save payload. Copyright 2026 the Doot contributors, MIT. The full notice is in src/vendor/doot-LICENSE.txt.

## Tabletop edition

- The nine miniature island sprites in islands.webp were generated for the territory map and compressed into one transparent atlas. The chart, cosmos, studio and valley WebP illustrations are original OpenAI image generation outputs from a single four-part sheet, cropped and encoded with Sharp.
- The interface uses 15 inline SVG symbols selected from lucide-static 1.94.0. The upstream notice is in src/vendor/lucide-LICENSE.txt.
- Offline Latin font subsets from Fontsource include Archivo Black, Barlow Condensed, Fraunces and Lilita One. Their SIL Open Font License notices are bundled in src/fonts.
- The chart overlays, ships, stage dial, van and road markers are local SVG drawings. Interactive geometry is separate from the painted scenes.

## 3D table

- Risky Isles uses [Natural Earth 1:110m Admin 0 countries](https://www.naturalearthdata.com/downloads/110m-cultural-vectors/110m-admin-0-countries/), [public domain](https://www.naturalearthdata.com/about/terms-of-use/). The local `src/vendor/naturalearth/countries.geojson` retains ADM0_A3 IDs and geometry rounded to 0.001°, omitting Antarctica and the French Southern and Antarctic Lands. To regenerate the projected territory meshes and continent outlines after editing `src/games/crown-isles/board-data.js`, use Node and Python with Shapely 2.1+ and run `python src/games/crown-isles/build-map.py`. No build tools or network access are required to play.

- [Three.js 0.180.0](https://www.npmjs.com/package/three/v/0.180.0) and its RoundedBoxGeometry addon are MIT licensed, copyright 2010–2025 three.js authors. The offline bundle is `src/vendor/three/table-three.min.js`. The upstream notice is in `src/vendor/three/LICENSE`.
- The felt, wood, tokens, dice, cards, Oligopoly city tiles and miniature town are drawn or modelled locally.
- Oligopoly city and hub landmarks (src/games/harbour-street/landmarks.js) are original stylised models built in code from simple shapes. They depict real public landmarks and copy no game's or product's art. Painted city backdrops (src/art/oligopoly/) are pending; until they exist the takeover uses a gradient sky in the city's set colour.

To reproduce the classic script, install `three@0.180.0` and `esbuild@0.25.10` in a temporary directory. Pipe the following entry into `npx esbuild --bundle --minify --supported:template-literal=false --format=iife --global-name=TableThree --outfile=table-three.min.js` from that directory.

```js
export {WebGLRenderer, Scene, Group, Mesh, MeshStandardMaterial, BoxGeometry, PlaneGeometry, CylinderGeometry, DodecahedronGeometry, CanvasTexture, SRGBColorSpace, RepeatWrapping, DirectionalLight, HemisphereLight, OrthographicCamera, Raycaster, Vector3, PCFSoftShadowMap, PerspectiveCamera, SpotLight, PMREMGenerator, ACESFilmicToneMapping, NeutralToneMapping, Color} from "three";
export {RoundedBoxGeometry} from "three/addons/geometries/RoundedBoxGeometry.js";
export {RoomEnvironment} from "three/addons/environments/RoomEnvironment.js";
```
