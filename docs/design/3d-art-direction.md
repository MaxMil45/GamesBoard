# GamesBoard — 3D Tabletop Art Direction

## 1. Mood, Palette & Table Foundations

**Mood:** Warm, tactile modern living-room tabletop—handcrafted walnut, brushed brass, matte baize, and glazed ceramics under a pendant lamp. Legible from a sofa 3 m away, snappy for TV and phone turns.

### Palette
- **Backdrop & Table:** Void `#0B1224`, walnut rail `#3B261A`, default felt `#153A36`, brushed brass `#D8B26E`, parchment `#FAF3E3`
- **Brand & HUD:** Gold focus/CTA `#FFDB82`, HUD glass `#0E1A30E0` (`1px #FFFFFF24` border)
- **Teams 1–4:** `#4FDBE2` (cyan), `#FF9576` (coral), `#D6ADFF` (lavender), `#ECDB60` (sunflower)
- **States:** Hit `#F58B3B`, Miss `#4A6578`, Danger `#C93B52`

### Table Materials
- **Walnut Rail (`MeshStandardMaterial`):** `#3B261A`, `roughness: 0.48`, `metalness: 0.04`, wood-grain normal (`normalScale: 0.25`), bevelled inner chamfer (`r = 0.06`u) with `0.02`u brass inlay (`metalness: 0.85`, `roughness: 0.28`).
- **Baize Felt (`MeshPhysicalMaterial`):** Per-game tint (default `#153A36`), `roughness: 0.92`, `metalness: 0`, `sheen: 0.55`, `sheenRoughness: 0.78`, `sheenColor: #9BC7BE`, micro-weave bump (`bumpScale: 0.012`).
- **Glazed Ceramic / Lacquered Wood:** `roughness: 0.24`, `metalness: 0.05`, `clearcoat: 0.6`, `clearcoatRoughness: 0.18`.

### Lighting Rig & Renderer
- **Renderer:** `ACESFilmicToneMapping`, `toneMappingExposure: 1.08`, `SRGBColorSpace`, `antialias: true`, `dpr: Math.min(devicePixelRatio, 2)`.
- **Key (`DirectionalLight`):** Warm `#FFF1D6`, `intensity: 2.1`, pos `(4.5, 9.0, 5.5)`, `castShadow: true`.
- **Fill (`HemisphereLight`):** Sky `#B9D4F5`, ground `#2A1E17`, `intensity: 0.72`.
- **Rim (`DirectionalLight`):** Cool `#8FC5E8`, `intensity: 0.65`, pos `(-6.0, 5.5, -5.0)`, no shadows (separates silhouettes from dark felt).
- **Shadows:** `PCFSoftShadowMap`, `mapSize: 2048` (`1024` in `low-power`), orthographic frustum `±8`u, `bias: -0.0004`, `normalBias: 0.025`.

### Camera Presets (`PerspectiveCamera`, `fov: 38`, `near: 0.1`, `far: 60`)
Table centre `(0, 0, 0)`, board footprint `~10 × 6.5`u:
- **`overview`:** pos `(0, 8.8, 7.6)`, target `(0, 0, 0.3)` (~49° pitch, full board + HUD margins).
- **`focus`:** pos `(tx, 4.6, tz + 4.0)`, target `(tx, 0.15, tz)` (1.6× zoom on active tile).
- **`action`:** pos `(0, 6.2, 6.8)`, target `(0, 0.3, 0.2)` (42° dramatic angle for auctions/rolls/salvos).
- **`duel`:** pos `(0, 9.6, 5.8)`, target `(0, 0, 0.2)` (58° steep angle for split boards).
- **`reveal`:** slow orbit `r = 9.5`, `y = 6.5`, `0.12 rad/s` (static in `reduced-motion`).

---

## 2. Game-Specific 3D Designs

Fonts from `src/fonts/`: **Harbour** (`archivo-black.woff2`), **Atlas** (`fraunces.woff2`), **Signal** (`barlow-condensed.woff2`), **Picnic** (`lilita-one.woff2`), plus system sans for body copy.

### Harbour Street (Property Trading)
- **Board:** Chamfered **octagonal quay-ring** (8 canted timber-and-slate wharf segments) around a sunken brass-rimmed harbour basin with a calm water plane over `#12323D` felt. Districts read by **miniature roofline profiles and canvas awning trim**, not flat colour bars.
- **Tokens & Props:** Turned-brass harbour seals on team-enamel bases (finials: lantern, buoy, compass, anchor). Centre basin holds a walnut **auction gavel** and brass block; fanned linen **deed folios** float above the lot up for bid.
- **Ownership & State:** Claimed wharves raise a team-coloured **glazed storefront** stacking 1–3 storeys as upgraded; mortgaged lots lower slatted shutters and dim their lantern.
- **Animations:** Gavel strikes block (`180 ms`, `0.04`u micro-shake) on sale; storeys telescope up with spring overshoot; visitor coins arc from basin to wharf.
- **HUD:** Top bar (`6%` height): **Harbour** title left, net-worth pills right (**Signal**). Bottom-right card (`30% × 24%`): forecast and bid/upgrade buttons.

### Crown Isles (Territory Conquest)
- **Board:** Sculpted **archipelago relief slab** in a driftwood frame over `#0E293D` felt—tiered cork-and-plaster mesas linked by **inlaid brass-wire sea lanes**. Capitals have stone-and-gilt beacon towers; ports have curved timber jetties.
- **Tokens & Props:** Stacked **ceramic garrison discs** (`h = 0.14`u) topped with a team crest finial (shield, kite, crescent, star). Faceted **8-sided ivory/slate battle prisms** roll in a recessed leather tray at the lower-left bezel.
- **Ownership & State:** Mesa rims take team ceramic glaze and rim-light; regional bonuses pulse warm light along connecting brass lanes; forts add a crenellated stone collar.
- **Animations:** Garrisons arc along sea lanes (`420 ms`); battle prisms tumble with bounce (`650 ms`); conquered mesas ripple-flip their glaze rim.
- **HUD:** Top bar (`6%`): **Atlas** title + territory counts. Right floating ledger (`24%` width, centred): island odds, supply preview, confirm/cancel in **Signal**.

### Bright Sparks (Trivia Race)
- **Board:** Curved **slate-and-brass amphitheatre plinth** over `#1D1736` felt—a 5-milestone **constellation arc** climbing to a glass-domed **Finale Beacon**.
- **Tokens & Props:** Weighted walnut bases with **frosted-glass filament bulbs** that brighten as teams score. Three fanned foil **topic cards** sit on a brass easel beside a **split-flap countdown dial** and stacked **brass wager discs**.
- **Ownership & State:** Correct answers snap a glowing **brass-and-enamel spark collar** onto the team's vertical light-meter column behind the arc, stepping emissive intensity (`0.2 → 1.4`).
- **Animations:** Topic cards fan out (`300 ms`); right answers arc a gold spark into the team's bulb; wrong answers briefly flicker the filament dim.
- **HUD:** Top bar (`6%`): **Atlas** title + score chips. Bottom-centre frosted card (`62% × 30%`, `2px #FFDB82` trim): question in **Atlas**, 2×2 answer pills in **Signal**.

### Scenic Route (Life Path)
- **Board:** **Stepped birchwood valley diorama** over `#263B2F` felt—an S-curved timber ribbon climbing **6 carved chapter plateaus** (coastal meadow to highland overlook) with laminated-wood trees and arches.
- **Tokens & Props:** Sculpted **beechwood lantern cairns** with team enamel bands. Linen **chapter choice cards** rest on a wooden lectern; a **5-rail brass-and-wood abacus** along the front lip tracks cash, happiness, experience, career, and legacy.
- **Ownership & State:** Completed chapters slot an **engraved brass milestone plaque** into the plateau; front abacus beads slide per choice.
- **Animations:** Cairns hop along the spline (`500 ms` parabolic arc); focused cards tilt forward (`160 ms`); abacus beads clack in `40 ms` ripples.
- **HUD:** Top bar (`6%`): **Picnic** title + chapter badges. Bottom parchment strip (`84% × 24%`, `#FAF3E3` / `#3D231C` ink): heading in **Atlas**, 2–3 wide choice buttons in **Picnic**.

### Word Orbit (Word Clue Grid)
- **Board:** Circular **dark-slate orrery tray** over `#101833` felt, inlaid with concentric brass orbital rings framing recessed **chamfered ivory-ceramic tiles** in brass sockets.
- **Tokens & Props:** Suspended **brass astrolabe pointer** tracking focus; **3-pip amber glass miss counter** at upper-left; hinged brass **compass-rose key plaque** for local peek mode.
- **Ownership & State:** Selection triggers a **180° weighted ceramic flip** revealing inlaid undersides: teal-gold star enamel (target), matte slate pebble (miss), or recessed obsidian eclipse disc (danger).
- **Animations:** Pointer glides (`220 ms`); tile lifts `0.35`u, flips `180°`, settles with `90 ms` damped bounce; danger briefly dims fill light to `#26111B`.
- **HUD:** Top bar (`6%`): **Atlas** title + target/miss counters (**Signal**). Slim bottom pill (`42% × 7%`) keeps >80% of the view on the grid. Tile words use supersampled canvas textures in **Atlas** bold (`>= 48px` eq. at 1080p).

### Odd One In (Face Deduction)
- **Board:** **Three-tier curved mahogany gallery stand** over `#0D4A43` felt holding 16 upright **arched porcelain-and-birch portrait medallions** (`portraits.webp`) on weighted brass rocker bases.
- **Tokens & Props:** Four **engraved brass trait medallions** (Hat, Glasses, Smile, Beard) along the front apron; a **velvet-draped brass mystery cloche** at centre-rear hiding the secret portrait.
- **Ownership & State:** Eliminated suspects **pivot 78° backward** into recessed felt wells with desaturated sheen; active candidates stay upright. In Duel mode, a brass turn-lantern shifts to the active side.
- **Animations:** Trait medallion glides forward (`200 ms`), triggering a `35 ms` domino wave of portraits rocking back; mystery cloche lifts `1.8`u on reveal.
- **HUD:** Top bar (`6%`): **Picnic** title + questions left and score. Bottom bar (`76% × 14%`): trait buttons and "Guess face" toggle in **Picnic**.

### Sonar Sweep (Fleet Battle)
- **Board:** Angled **dark-teak plotting desk** over `#072430` felt with a recessed **7×7 backlit smoked-glass grid** over low-poly seabed relief. Duel mode places two angled charts across a brass divider.
- **Tokens & Props:** Low-poly **brushed-steel & teal-enamel hulls** sit beneath the home glass; **brass vernier sliders** along A–G and 1–7 rails track focus.
- **Ownership & State:** Hits ignite an **amber-coral backlit beacon ring** and raise a **brass buoy**; misses drop a **frosted-slate depth disc** stamped with the echo distance; row scans sweep a **volumetric cyan light bar**.
- **Animations:** Verniers glide (`160 ms`); salvo arcs a tracer (`320 ms`) into an expanding ripple; sunk hulls surface (`400 ms` buoyant rise).
- **HUD:** Top bar (`6%`): uppercase **Signal** title + shot/fleet status. Right tactical card (`24%` width in hunt) or slim bottom bar (`10%` height in duel) in **Signal**.

---

## 3. Motion Guide

- **Focus / vernier / pointer:** `160–220 ms`, `cubic-bezier(0.22, 1, 0.36, 1)` (easeOutQuint).
- **Token hop / slide:** `400–520 ms`, `easeInOutCubic` + `+0.9`u parabolic arc; never block input >`550 ms`.
- **Tile / card flip:** `320 ms`, `easeInOutBack` (`1.1` overshoot); lift `0.3`u before rotating.
- **Camera blend:** `550–700 ms`, `easeInOutQuart` lerping `position` and `lookAt`.
- **Reveal flourish:** `650–900 ms`, `easeOutExpo`, skippable on Enter.

---

## 4. Accessibility & 3 m TV Readability

- **3 m TV Legibility:** Enforce a `4%` title-safe margin and cap HUD coverage at `<= 28%` of viewport area. Minimum HUD body text `22px` at 1080p (`clamp(18px, 1.55vw, 44px)`), headings `>= 36px`; supersample board canvas text `>= 2×`.
- **Contrast & `high-contrast`:** Meet WCAG AA (`>= 4.5:1`; `>= 7:1` for scores/prompts). Under `body.high-contrast`, use `#000000` HUD panels with `2px #FFFFFF` borders, `3px #FFF584` focus rings, and `#0B1A18` felt.
- **Colourblind Safety:** Pair team colours with unique finial silhouettes and `T1–T4` badges; pair state colours with geometry (upright vs. folded portraits, buoy vs. disc, lit vs. unlit collar).
- **Reduced Motion & Low Power:** Under `body.reduced-motion` / `prefers-reduced-motion: reduce`, snap cameras, use `100 ms` fades instead of flips/hops, and freeze water/orbit motion. Under `body.low-power`, halve shadows to `1024`, cap `dpr: 1`, and disable clearcoat/sheen.
