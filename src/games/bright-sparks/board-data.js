// Edit category names, colours, symbols, source-category mappings and wheel layout below.
// Keep space order and the six-category count consistent for saved matches.
// Source question categories from the built-in bank (or imported packs) map onto these six
// board categories via `sources` and `aliases`.
globalThis.TrivialChaseData = (() => {
  const sectors = 6, between = 5, spokeLen = 4;
  const teamColors = ["#42d8dc", "#ff8059", "#ce95ff", "#ffda4c", "#5be29c", "#ff82b8"];

  // Six original gem-themed trivia categories (distinct names, symbols and colours).
  const categories = [
    {
      id: 0,
      name: "World & Food",
      short: "World",
      gem: "Coral",
      color: "#e8634a",
      ink: "#fff8f4",
      symbol: "◈",
      icon: "🌍",
      sources: ["Geography", "Food", "World & Food"],
    },
    {
      id: 1,
      name: "Screen & Sound",
      short: "Screen",
      gem: "Teal",
      color: "#19b5a6",
      ink: "#072022",
      symbol: "♪",
      icon: "🎬",
      sources: ["Film", "Television", "Music", "Screen & Sound"],
    },
    {
      id: 2,
      name: "History & Lore",
      short: "History",
      gem: "Amethyst",
      color: "#9a68f0",
      ink: "#fbf8ff",
      symbol: "⚑",
      icon: "🏛️",
      sources: ["History", "General", "History & Lore"],
    },
    {
      id: 3,
      name: "Arts & Words",
      short: "Arts",
      gem: "Marigold",
      color: "#e8ad26",
      ink: "#1c1403",
      symbol: "✦",
      icon: "🎨",
      sources: ["Art", "Books", "Words", "Arts & Words"],
    },
    {
      id: 4,
      name: "Science & Nature",
      short: "Science",
      gem: "Sapphire",
      color: "#3b86eb",
      ink: "#f4f9ff",
      symbol: "❖",
      icon: "🔬",
      sources: ["Science", "Nature", "Space", "Science & Nature"],
    },
    {
      id: 5,
      name: "Sport & Logic",
      short: "Sport",
      gem: "Jade",
      color: "#36b56c",
      ink: "#072112",
      symbol: "▲",
      icon: "🏆",
      sources: ["Sport", "Technology", "Numbers", "Sport & Logic"],
    },
  ];

  // Pattern for the five spaces between adjacent headquarters on the outer ring.
  // Numbers are category offsets relative to the sector's headquarters category; "roll" is Roll Again.
  const sectorPattern = [1, "roll", 3, "roll", 5];

  const ringCount = sectors * (between + 1);
  const spokeStart = 1 + ringCount;
  const board = [
    {
      index: 0,
      kind: "hub",
      name: "Central Hub",
      category: -1,
      sector: -1,
      step: 0,
      neighbors: Array.from({ length: sectors }, (_, s) => spokeStart + s * spokeLen),
    },
  ];

  // Outer ring: indices 1..36 clockwise from North.
  for (let k = 0; k < ringCount; k++) {
    const index = k + 1;
    const sector = Math.floor(k / (between + 1));
    const offset = k % (between + 1);
    const prev = k === 0 ? ringCount : k;
    const next = k === ringCount - 1 ? 1 : k + 2;
    const neighbors = [prev, next];
    if (offset === 0) {
      const cat = sector % categories.length;
      neighbors.push(spokeStart + sector * spokeLen + spokeLen - 1);
      board.push({
        index,
        kind: "hq",
        name: categories[cat].name + " HQ",
        category: cat,
        sector,
        step: 0,
        neighbors,
      });
    } else {
      const slot = sectorPattern[offset - 1];
      if (slot === "roll") {
        board.push({
          index,
          kind: "rollAgain",
          name: "Roll Again",
          category: -1,
          sector,
          step: offset,
          neighbors,
        });
      } else {
        const cat = (sector + slot) % categories.length;
        board.push({
          index,
          kind: "category",
          name: categories[cat].name,
          category: cat,
          sector,
          step: offset,
          neighbors,
        });
      }
    }
  }

  // Six spokes: indices 37..60, radiating outward from hub (step 1) to headquarters (step 4).
  for (let s = 0; s < sectors; s++) {
    const hqIndex = 1 + s * (between + 1);
    for (let step = 0; step < spokeLen; step++) {
      const index = spokeStart + s * spokeLen + step;
      const cat = (s + step + 1) % categories.length;
      const inward = step === 0 ? 0 : index - 1;
      const outward = step === spokeLen - 1 ? hqIndex : index + 1;
      board.push({
        index,
        kind: "category",
        name: categories[cat].name,
        category: cat,
        sector: s,
        step: step + 1,
        spoke: true,
        neighbors: [inward, outward],
      });
    }
  }

  const exactMap = new Map();
  for (const cat of categories) {
    exactMap.set(cat.name.toLowerCase(), cat.id);
    exactMap.set(cat.short.toLowerCase(), cat.id);
    for (const src of cat.sources) exactMap.set(src.toLowerCase(), cat.id);
  }
  const keywordRules = [
    [0, /geo|world|place|countr|city|capital|food|drink|cook|cuisine|travel/],
    [1, /film|movie|cinema|tv|tele|music|song|stage|screen|entertain|media|show/],
    [2, /hist|ancient|war|myth|lore|king|queen|general|politic|empire|culture/],
    [3, /art|paint|book|lit|novel|poet|word|lang|author|write|design/],
    [4, /sci|nature|animal|plant|bio|chem|phys|space|astro|planet|earth|med/],
    [5, /sport|game|tech|comput|math|number|logic|code|puzzle|olymp/],
  ];

  function mapCategory(raw) {
    const key = String(raw || "").trim().toLowerCase();
    if (!key) return 2;
    if (exactMap.has(key)) return exactMap.get(key);
    for (const [id, pattern] of keywordRules) {
      if (pattern.test(key)) return id;
    }
    let hash = 0;
    for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
    return hash % categories.length;
  }

  return { sectors, between, spokeLen, categories, teamColors, board, mapCategory };
})();
