# Asset origins

OpenAI image generation produced three original illustration sheets for GamesBoard. The project ships only cropped or resized WebP derivatives encoded with Sharp.

- harbour, isles, route and orbit use the first landscape sheet.
- sparks, odd, sonar and world use the second. Each scene includes a small variant.
- portraits.webp uses a 4×4 grid. Columns encode hats and glasses. Rows encode smiles and beards. All 16 combinations were visually checked.
- Interface CSS, vector property symbols and synthesized audio were developed for the project.

No third-party game art or recorded music is included. src/vendor/qrcode.js is qrcode-generator 2.0.4 by Kazuhiko Arase under MIT. See src/vendor/LICENSE.txt.

The gameplay generator in src/vendor/doot-random.js adapts the Mulberry32 portion of makeRng from [Doot Games at 3aa132a](https://raw.githubusercontent.com/virgilvox/doot-games/3aa132adbfdd808a9ff0510b5e5d49fee125f7b3/packages/games/src/games/quiz-or-die/logic.ts). It stores the cursor directly on the save payload. Copyright 2026 the Doot contributors, MIT. The full notice is in src/vendor/doot-LICENSE.txt.
