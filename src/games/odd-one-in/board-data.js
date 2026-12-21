// Editable content for Guess Which: character roster, visible traits, trait groups,
// original tabletop tray colours and match options.
// Uses the existing 4x4 portrait sheet (src/art/portraits.webp — 16 characters).
globalThis.GuessWhichData = (() => {
  const sheet = "src/art/portraits.webp";
  const sheetCols = 4;
  const sheetRows = 4;
  const trayRows = 2;
  const trayCols = 8;

  // Original parlour-table palette (Emerald Jade vs Warm Ochre Amber — distinct from red/blue trade dress).
  const sides = [
    {
      id: 0,
      name: "Emerald",
      label: "Team 1",
      color: "#1b8072",
      dark: "#0e4940",
      tray: "#155f55",
      light: "#bef5ea",
      ink: "#f4fffc",
      symbol: "◆",
    },
    {
      id: 1,
      name: "Amber",
      label: "Team 2",
      color: "#c97b1e",
      dark: "#6d3e08",
      tray: "#8e5411",
      light: "#ffe5bd",
      ink: "#fffcf4",
      symbol: "▲",
    },
  ];

  // Grouped yes/no trait questions for the TV HUD picker and rules engine.
  const traitGroups = [
    {
      id: "face",
      label: "Expression & Beard",
      traits: [
        { id: "smiling", label: "Smiling?", question: "Are they smiling?", short: "Smiling" },
        { id: "beard", label: "Beard?", question: "Do they have a beard?", short: "Beard" },
      ],
    },
    {
      id: "accessories",
      label: "Hat & Accessories",
      traits: [
        { id: "hat", label: "Hat?", question: "Are they wearing a hat?", short: "Hat" },
        { id: "glasses", label: "Glasses?", question: "Are they wearing glasses?", short: "Glasses" },
        { id: "earrings", label: "Earrings?", question: "Are they wearing earrings?", short: "Earrings" },
      ],
    },
    {
      id: "hair",
      label: "Hair",
      traits: [
        { id: "hairDark", label: "Dark hair?", question: "Do they have dark hair?", short: "Dark hair" },
        { id: "hairGrey", label: "Grey hair?", question: "Do they have grey hair?", short: "Grey hair" },
        { id: "hairRed", label: "Red hair?", question: "Do they have red hair?", short: "Red hair" },
        { id: "hairBlonde", label: "Blonde hair?", question: "Do they have blonde hair?", short: "Blonde hair" },
        { id: "bald", label: "Bald?", question: "Are they bald?", short: "Bald" },
      ],
    },
    {
      id: "neckwear",
      label: "Neckwear",
      traits: [
        { id: "scarf", label: "Scarf?", question: "Are they wearing a scarf?", short: "Scarf" },
        { id: "bowtie", label: "Bow tie?", question: "Are they wearing a bow tie?", short: "Bow tie" },
        { id: "necklace", label: "Necklace?", question: "Are they wearing a necklace?", short: "Necklace" },
      ],
    },
  ];

  const traits = traitGroups.flatMap(group =>
    group.traits.map(trait => ({ ...trait, group: group.id, groupLabel: group.label }))
  );

  // All 16 portraits from src/art/portraits.webp (4x4 grid, row-major).
  // Core 4 bits (hat, glasses, smiling, beard) preserve the original bitmask exactly:
  // bit 1 = hat (turban counts as hat; hairband does not), bit 2 = glasses, bit 4 = smiling, bit 8 = beard.
  const characters = [
    {
      id: 0,
      name: "Ada",
      col: 0,
      row: 0,
      traits: {
        hat: false, glasses: false, smiling: false, beard: false, earrings: true,
        hairDark: false, hairGrey: false, hairRed: true, hairBlonde: false, bald: false,
        scarf: false, bowtie: false, necklace: false,
      },
    },
    {
      id: 1,
      name: "Mei",
      col: 1,
      row: 0,
      traits: {
        hat: true, glasses: false, smiling: false, beard: false, earrings: true,
        hairDark: true, hairGrey: false, hairRed: false, hairBlonde: false, bald: false,
        scarf: true, bowtie: false, necklace: false,
      },
    },
    {
      id: 2,
      name: "Iris",
      col: 2,
      row: 0,
      traits: {
        hat: false, glasses: true, smiling: false, beard: false, earrings: true,
        hairDark: false, hairGrey: true, hairRed: false, hairBlonde: false, bald: false,
        scarf: false, bowtie: false, necklace: true,
      },
    },
    {
      id: 3,
      name: "Noor",
      col: 3,
      row: 0,
      traits: {
        hat: true, glasses: true, smiling: false, beard: false, earrings: true,
        hairDark: true, hairGrey: false, hairRed: false, hairBlonde: false, bald: false,
        scarf: true, bowtie: false, necklace: false,
      },
    },
    {
      id: 4,
      name: "Zoe",
      col: 0,
      row: 1,
      traits: {
        hat: false, glasses: false, smiling: true, beard: false, earrings: true,
        hairDark: true, hairGrey: false, hairRed: false, hairBlonde: false, bald: false,
        scarf: false, bowtie: false, necklace: true,
      },
    },
    {
      id: 5,
      name: "Bea",
      col: 1,
      row: 1,
      traits: {
        hat: true, glasses: false, smiling: true, beard: false, earrings: true,
        hairDark: false, hairGrey: false, hairRed: false, hairBlonde: true, bald: false,
        scarf: false, bowtie: false, necklace: false,
      },
    },
    {
      id: 6,
      name: "Rose",
      col: 2,
      row: 1,
      traits: {
        hat: false, glasses: true, smiling: true, beard: false, earrings: true,
        hairDark: false, hairGrey: false, hairRed: true, hairBlonde: false, bald: false,
        scarf: false, bowtie: false, necklace: false,
      },
    },
    {
      id: 7,
      name: "June",
      col: 3,
      row: 1,
      traits: {
        hat: true, glasses: true, smiling: true, beard: false, earrings: true,
        hairDark: false, hairGrey: true, hairRed: false, hairBlonde: false, bald: false,
        scarf: false, bowtie: false, necklace: false,
      },
    },
    {
      id: 8,
      name: "Leo",
      col: 0,
      row: 2,
      traits: {
        hat: false, glasses: false, smiling: false, beard: true, earrings: false,
        hairDark: true, hairGrey: false, hairRed: false, hairBlonde: false, bald: false,
        scarf: true, bowtie: false, necklace: false,
      },
    },
    {
      id: 9,
      name: "Finn",
      col: 1,
      row: 2,
      traits: {
        hat: true, glasses: false, smiling: false, beard: true, earrings: false,
        hairDark: false, hairGrey: true, hairRed: false, hairBlonde: false, bald: false,
        scarf: false, bowtie: false, necklace: false,
      },
    },
    {
      id: 10,
      name: "Otis",
      col: 2,
      row: 2,
      traits: {
        hat: false, glasses: true, smiling: false, beard: true, earrings: false,
        hairDark: false, hairGrey: false, hairRed: false, hairBlonde: false, bald: true,
        scarf: false, bowtie: true, necklace: false,
      },
    },
    {
      id: 11,
      name: "Hugo",
      col: 3,
      row: 2,
      traits: {
        hat: true, glasses: true, smiling: false, beard: true, earrings: false,
        hairDark: false, hairGrey: true, hairRed: false, hairBlonde: false, bald: false,
        scarf: true, bowtie: false, necklace: false,
      },
    },
    {
      id: 12,
      name: "Felix",
      col: 0,
      row: 3,
      traits: {
        hat: false, glasses: false, smiling: true, beard: true, earrings: false,
        hairDark: false, hairGrey: false, hairRed: true, hairBlonde: false, bald: false,
        scarf: false, bowtie: true, necklace: false,
      },
    },
    {
      id: 13,
      name: "Raj",
      col: 1,
      row: 3,
      traits: {
        hat: true, glasses: false, smiling: true, beard: true, earrings: false,
        hairDark: true, hairGrey: false, hairRed: false, hairBlonde: false, bald: false,
        scarf: false, bowtie: false, necklace: false,
      },
    },
    {
      id: 14,
      name: "Ken",
      col: 2,
      row: 3,
      traits: {
        hat: false, glasses: true, smiling: true, beard: true, earrings: false,
        hairDark: false, hairGrey: true, hairRed: false, hairBlonde: false, bald: false,
        scarf: false, bowtie: false, necklace: false,
      },
    },
    {
      id: 15,
      name: "Amir",
      col: 3,
      row: 3,
      traits: {
        hat: true, glasses: true, smiling: true, beard: true, earrings: false,
        hairDark: true, hairGrey: false, hairRed: false, hairBlonde: false, bald: false,
        scarf: false, bowtie: true, necklace: false,
      },
    },
  ];

  const roundOptions = [
    { bestOf: 1, label: "Single round" },
    { bestOf: 3, label: "Best of 3" },
    { bestOf: 5, label: "Best of 5" },
  ];

  const difficulties = [
    { id: "easy", label: "Easy" },
    { id: "normal", label: "Normal" },
    { id: "hard", label: "Hard" },
  ];

  return {
    sheet,
    sheetCols,
    sheetRows,
    trayRows,
    trayCols,
    count: characters.length,
    sides,
    traitGroups,
    traits,
    characters,
    roundOptions,
    difficulties,
  };
})();
