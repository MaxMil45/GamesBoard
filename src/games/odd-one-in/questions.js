// Turns a typed yes-or-no question into an answer for every face in the crowd.
// understand("Do they have red hair or a hat?") → { yes:[ids] }, or null when the picture cannot tell.
globalThis.GuessWhichQuestions = (() => {
  const { people } = GuessWhichFaces;
  const words = text => new RegExp("\\b(?:" + text + ")\\b");
  // Everyday words for each colour. Hair has its own names for some of them.
  const colourList = [["red","red|scarlet|crimson"],["ginger","ginger|auburn"],["orange","orange"],["yellow","yellow|gold|golden"],["blonde","blonde?|fair"],["green","green"],["blue","blue"],
    ["purple","purple|violet|lilac"],["pink","pink"],["white","white"],["grey","gr[ea]y|silver"],["black","black"],["dark","dark"],["light","light"],["brown","brown|brunette"]];
  const colours = colourList.map(([name, text]) => [name, words(text)]);
  const colourWords = colourList.map(([, text]) => text).join("|");
  const hairNames = { red:["ginger"], orange:["ginger"], yellow:["blonde"], dark:["black","brown"], light:["blonde","white","grey"], grey:["grey"] };
  const alike = { ginger:["orange"], blonde:["yellow"], dark:["black","brown"], light:["white","yellow"] };

  const [hatKind, hatColour] = [p => p.hat?.split(/ (.*)/)[1], p => p.hat?.split(" ")[0]];
  const isHat = p => p.hat && !["headband","headscarf","crown","helmet"].includes(hatKind(p));
  const hairColour = p => p.hair?.split(" ")[0], beardColour = p => p.beardColour || hairColour(p);
  const glassesColour = p => p.glasses?.split(" ")[0];
  const style = p => p.hair?.split(" ")[1], glasses = kind => p => (p.glasses || "").includes(kind);
  const smiling = p => ["smile","grin","tongue"].includes(p.mouth);
  const wearing = p => [p.top, hatColour(p), glassesColour(p), p.scarf, p.tie, p.bowtie, p.earrings];
  const hairAdj = "(?:(?:" + colourWords + "|curly|curls|curled|frizzy|straight|spiky|long|short)\\s+)*";

  // Subjects are matched greedily in order (exact things before general ones), and all matches in a clause are ANDed.
  // Each has a test, and a colour getter when it makes sense to ask about one.
  // The wacky pack is asked about first: what somebody is, then the parts no ordinary face has.
  const tag = name => p => p.tags.split(" ").includes(name), eyeCount = p => p.eyeCount || 2;
  const oddities = [
    ...GuessWhichCreatures.people.map(one => ["(?:" + one.is + ")s?", p => p === one]),
    ["humans?|(?:a )?person|human being", tag("human")],
    ["animals?|creatures?|beast", tag("animal")],
    ["dead|undead|died|spooky|haunt(?:s|ed|ing)?", tag("dead")],
    ["alive|living", p => !tag("dead")(p)],
    ["magic(?:al)?|spells?", tag("magic")],
    ["(?:from |in )?(?:outer )?space", tag("space")],
    ["sea|ocean|water|swim|swims", tag("sea")],
    ["metal|metallic|armou?r|steel", tag("metal")],
    ["eat them|food|edible|tasty|eat", tag("food")],
    ["furry|fur|fluffy", tag("furry")],
    ["horns?|horned", p => !!p.horns],
    ["antennae?|antennas|aerials?", p => !!p.antennae],
    ["pointy ears|pointed ears", p => !!p.pointy],
    ["fangs?|(?:sharp|pointy) teeth", p => !!p.fangs],
    ["eye ?-?patch", p => !!p.patch],
    ["masks?|masked", p => !!p.mask],
    ["crowns?|tiara", p => hatKind(p) === "crown", hatColour],
    ["helmets?", p => hatKind(p) === "helmet", hatColour],
    ["(?:witch(?:'s)?|wizard(?:'s)?|pointy|pointed) hat", p => hatKind(p) === "wizard hat", hatColour],
    ["pirate(?:'s)? hat", p => hatKind(p) === "pirate hat", hatColour],
    ["red nose|clown nose", p => !!p.redNose],
    ["stitches|scars?", p => !!p.stitches],
    ["bandages?|bandaged", p => !!p.bandages],
    ["starfish", p => !!p.starfish],
    ["wart", p => !!p.mole],
    ["(?:one|1|a single|only one) eyes?|one-eyed", p => eyeCount(p) === 1],
    ["(?:two|2|both) eyes", p => eyeCount(p) === 2],
    ["(?:three|3|more than two) eyes", p => eyeCount(p) === 3],
    ["see (?:their|his|her|a|the) mouth", p => p.mouth !== "hidden"],
    ["skin|face|bod(?:y|ies)|coloured", () => true, p => p.skin],
  ];
  const subjects = [
    ...oddities.map(([text, test, ...rest]) => [text, test, rest[0], undefined, true]),
    ["wom[ae]n|girls?|lady|ladies|female", p => p.who === "woman"],
    ["m[ae]n|boys?|male|guy|bloke|gentlem[ae]n|fella", p => p.who === "man"],
    ["bald|baldy", p => !!p.bald],
    ["clean ?-?shaven", p => !p.beard],
    ["moustaches?|mustaches?|tache|stache", p => ["moustache","goatee","beard"].includes(p.beard), beardColour, hairNames],
    ["goatee", p => p.beard === "goatee", beardColour, hairNames],
    ["facial hair|whiskers", p => !!p.beard, beardColour, hairNames],
    ["beards?|bearded", p => ["beard","goatee"].includes(p.beard), beardColour, hairNames],
    ["bow ?-?ties?", p => !!p.bowtie, p => p.bowtie],
    ["ties?|necktie", p => !!p.tie, p => p.tie],
    ["head ?scar(?:f|ves)|hijab|veil", p => hatKind(p) === "headscarf", hatColour],
    ["scar(?:f|ves)", p => !!p.scarf, p => p.scarf],
    ["necklaces?|pearls|beads", p => !!p.necklace],
    ["ear ?-?rings?|studs?", p => !!p.earrings, p => p.earrings],
    ["jewell?ery", p => !!(p.earrings || p.necklace)],
    ["round (?:their|his|her|the) neck|neckwear", p => !!(p.scarf || p.tie || p.bowtie || p.necklace)],
    ["sun ?glasses|shades", glasses("sunglasses"), glassesColour],
    ["round (?:glasses|specs|spectacles)", glasses("round"), glassesColour],
    ["square (?:glasses|specs|spectacles)", glasses("square"), glassesColour],
    ["glasses|spectacles|specs|eyewear", p => !!p.glasses, glassesColour],
    ["head ?bands?|hair ?bands?", p => hatKind(p) === "headband", hatColour],
    ["beanie|bobble hat|wool(?:l?y|len) hat|pom ?-?pom", p => hatKind(p) === "beanie", hatColour],
    ["beret", p => hatKind(p) === "beret", hatColour],
    ["turban", p => hatKind(p) === "turban", hatColour],
    ["cowboy(?: hat)?|stetson", p => hatKind(p) === "cowboy hat", hatColour],
    ["top hat|magician", p => hatKind(p) === "top hat", hatColour],
    ["sun ?hat|straw hat", p => hatKind(p) === "sunhat", hatColour],
    ["flat cap", p => hatKind(p) === "flat cap", hatColour],
    ["caps?|baseball cap", p => ["cap","flat cap"].includes(hatKind(p)), hatColour],
    ["(?:on|covering) (?:their|his|her|the) head|head ?wear|head ?gear", p => !!p.hat, hatColour],
    ["hats?", isHat, hatColour],
    ["afro", p => style(p) === "afro", hairColour, hairNames],
    ["curly|curls|curled|frizzy", p => ["curls","afro"].includes(style(p)), hairColour, hairNames],
    ["pony ?-?tail", p => style(p) === "ponytail", hairColour, hairNames],
    ["plaits?|pig ?-?tails?|braids?|bunches", p => style(p) === "plaits", hairColour, hairNames],
    ["bun", p => style(p) === "bun", hairColour, hairNames],
    ["mohawk|mohican", p => style(p) === "mohawk", hairColour, hairNames],
    ["spiky|spikes|spikey", p => ["spiky","mohawk"].includes(style(p)), hairColour, hairNames],
    ["fringe|bangs|bob", p => style(p) === "bob", hairColour, hairNames],
    ["straight\\s+" + hairAdj + "hair(?:ed)?|hair (?:is )?straight", p => !!p.hair && !["curls","afro","wavy"].includes(style(p)), hairColour, hairNames],
    ["long\\s+" + hairAdj + "hair(?:ed)?|long-haired|hair (?:is )?long", p => ["long","ponytail","plaits"].includes(style(p)) || style(p) === "curls" && p.who === "woman", hairColour, hairNames],
    ["short\\s+" + hairAdj + "hair(?:ed)?|short-haired|hair (?:is )?short", p => ["short","spiky","quiff","mohawk"].includes(style(p)) || style(p) === "curls" && p.who === "man", hairColour, hairNames],
    ["redhead(?:ed)?", p => hairColour(p) === "ginger"],
    ["eye ?brows?", () => null],
    ["eyes?|eyed", () => true, p => p.glasses?.includes("sunglasses") ? null : p.eyes],
    ["hair(?:ed)?|brunette|blonde?|ginger", p => !!p.hair, hairColour, hairNames],
    ["freckles?|freckled|freckly", p => !!p.freckles],
    ["mole|beauty spot", p => !!p.mole],
    ["lip ?-?stick|make ?-?up|red lips", p => !!p.lipstick],
    ["old|older|elderly|wrinkles|wrinkly|pensioner|gran(?:d(?:ma|pa|dad))?(?:ny)?|retired", p => !!p.old],
    ["young|younger", p => !p.old],
    ["tongue", p => p.mouth === "tongue"],
    ["teeth", p => p.is ? p.mouth === "grin" || !!p.fangs : ["smile","grin"].includes(p.mouth)],
    ["smil(?:e|es|ing|ey)|happy|grin(?:ning)?|cheerful|laugh(?:ing)?|jolly", smiling],
    ["sad|frown(?:ing)?|unhappy|miserable|grumpy|upset|cross", p => p.mouth === "sad"],
    ["shocked|surprised|gasping|open mouth|mouth (?:is )?open", p => p.mouth === "shocked"],
    ["background|backdrop|behind (?:them|him|her)", () => true, p => p.back],
    ["top|shirt|t ?-?shirt|jumper|sweater|dress|clothes|clothing|jacket|outfit", () => true, p => p.top],
  ].map(([text, test, colour, names, wacky]) => ({ match:words(text), test, colour, names:names || alike, wacky }));
  const skinColour = subjects.find(subject => subject.wacky && subject.colour && subject.match.test("skin"));
  const wears = { match:words("wear(?:s|ing)?|dressed|got on|anything|something"), test:() => null, colour:null, clothes:true };
  const negPattern = /\b(?:no|not|without|never|lack|lacks|lacking|un-?covered)\b|n't\b/;
  const unrecognizedMod = words("big|large|huge|giant|tall|tiny|small|little|thin|thick|wide|narrow|slim|fat|heavy|bushy|pointy|pointed|messy|neat|wavy|oval|rectangular|triangular|flat|long|short|round|square|striped|spotted|checked|plaid|patterned|floral");

  const numbers = { three:3, four:4, five:5, six:6 };
  function aboutName(text) {
    if (!/\b(?:name|called|letters?)\b/.test(text)) return null;
    let found = text.match(/(?:start|starts|starting|begin|begins|beginning)s? with (?:(?:an? |the )?letter ([a-z])\b|(?:an? |the )?([a-z])(?=$| (?:in|at)\b))/);
    if (found) return p => p.name[0].toLowerCase() === (found[1] || found[2]);
    found = text.match(/(?:end|ends|ending) (?:with|in) (?:(?:an? |the )?letter ([a-z])\b|(?:an? |the )?([a-z])(?=$| (?:in|at)\b))/);
    if (found) return p => p.name.at(-1).toLowerCase() === (found[1] || found[2]);
    found = text.match(/\b(\d|three|four|five|six) letters?\b/);
    if (found) return p => p.name.length === (numbers[found[1]] || +found[1]);
    found = text.match(/(?:have|has|contain|contains|got|with|include|includes) (?:(?:an? |the )?letter ([a-z])\b|(?:an? |the )?([a-z])(?=$| in\b))/);
    return found ? p => p.name.toLowerCase().includes(found[1] || found[2]) : null;
  }

  const gap = (a, b) => a.end <= b.start ? b.start - a.end : b.end <= a.start ? a.start - b.end : 0;

  // One part of a question: all subjects matched in it, any colours, and any clause-local negation.
  function read(part) {
    const negMatch = part.match(negPattern);
    const neg = negMatch ? negMatch.index : -1;
    const named = aboutName(part);
    if (named) return { raw:part, test:named, neg, not:neg >= 0 };
    // "red lips" is a set phrase for lipstick, not a separate colour qualifier.
    const shadeText = part.replace(/\bred lips\b/g, "lipstick");
    const shades = [];
    for (const [name, match] of colours) {
      const m = shadeText.match(match);
      if (m) shades.push({ name, start:m.index, end:m.index + m[0].length });
    }
    let remaining = part;
    const found = [];
    for (const subject of subjects) {
      if (subject.wacky && GuessWhichFaces.pack !== "wacky") continue;
      const re = new RegExp(subject.match.source, "g");
      const m = re.exec(remaining);
      if (!m) continue;
      found.push({ subject, start:m.index, end:m.index + m[0].length });
      remaining = remaining.slice(0, m.index) + " ".repeat(m[0].length) + remaining.slice(m.index + m[0].length);
      // Clear any repeated occurrence of the same subject in this clause.
      remaining = remaining.replace(re, s => " ".repeat(s.length));
    }
    const invalid = unrecognizedMod.test(remaining);
    return { raw:part, found, shades, hasWears:wears.match.test(part), neg, not:neg >= 0, invalid };
  }

  function tester(part, applyNeg = true) {
    if (part.invalid) return null;
    if (part.test) return applyNeg && part.not ? p => !part.test(p) : part.test;
    const items = part.found;
    if (!items || !items.length) return null;
    const assigned = items.map(item => ({ ...item, shades:[] }));
    const coloured = assigned.filter(item => item.subject.colour || item.subject.clothes);
    if (part.shades.length) {
      if (!coloured.length) return null;
      for (const shade of part.shades) {
        let best = coloured[0], bestDist = gap(shade, best);
        for (let i = 1; i < coloured.length; i++) {
          const d = gap(shade, coloured[i]);
          if (d < bestDist || d === bestDist && coloured[i].start >= shade.end && best.start < shade.end) {
            best = coloured[i];
            bestDist = d;
          }
        }
        best.shades.push(shade.name);
      }
    }
    const checks = [];
    for (const item of assigned) {
      const { subject, shades } = item;
      let fn;
      if (!shades.length) {
        if (subject.clothes || subject.test === undefined || subject.test(people[0]) === null ||
            subject.colour && subject.test(people[0]) === true && people.every(p => subject.test(p) === true)) {
          return null;
        }
        fn = subject.test;
      } else {
        const wanted = shades.flatMap(shade => (subject.names || alike)[shade] || [shade]);
        if (subject.clothes) fn = p => wearing(p).some(colour => wanted.includes(colour));
        else if (!subject.colour) return null;
        else fn = p => !!subject.test(p) && wanted.includes(subject.colour(p));
      }
      checks.push({ fn, start:item.start });
    }
    const combine = list => list.length === 1 ? list[0] : p => list.every(fn => fn(p));
    if (!applyNeg || !part.not) return combine(checks.map(c => c.fn));
    // If a subject appears before the negation (e.g. "woman without glasses"), only negate what follows it.
    const before = checks.filter(c => c.start >= 0 && c.start < part.neg).map(c => c.fn);
    const after = checks.filter(c => c.start < 0 || c.start >= part.neg).map(c => c.fn);
    if (before.length && after.length) {
      const keep = combine(before), drop = combine(after);
      return p => keep(p) && !drop(p);
    }
    const whole = combine(checks.map(c => c.fn));
    return p => !whole(p);
  }

  function understand(question) {
    const text = String(question).toLowerCase().replace(/[’`]/g, "'").replace(/[^a-z0-9' -]/g, " ").replace(/\s+/g, " ").trim();
    if (!text) return null;
    // A name on its own is a guess at the face, not a question about it.
    const name = people.findIndex(p => new RegExp("^(?:is|it's|its|are)?(?: it| they| he| she| your person| the person)?(?: called)? ?" + p.name.toLowerCase() + "$").test(text));
    if (name >= 0) return { guess:name };
    const all = /\band\b|\bwith both\b/.test(text) && !/\bor\b/.test(text);
    const parts = text.split(/ or | and |, /).map(read);
    // "Red or blue hat": a colour on its own borrows the coloured subject that follows, or the one before.
    const borrowable = p => p.found?.filter(item => item.subject.colour);
    parts.forEach((part, i) => {
      if (part.test || part.found.length || !part.shades.length) return;
      const donor = parts.slice(i + 1).find(p => borrowable(p)?.length) || parts.slice(0, i).reverse().find(p => borrowable(p)?.length);
      if (donor) part.found = borrowable(donor).map(({ subject }) => ({ subject, start:-1, end:-1 }));
    });
    // Fallback for "wearing something red (or blue)" when no specific item was named.
    const anyWears = parts.some(p => p.hasWears);
    parts.forEach(part => {
      if (!part.test && !part.found.length && part.shades.length && (part.hasWears || anyWears)) {
        part.found = [{ subject:wears, start:-1, end:-1 }];
      }
    });
    // "Are they green?" means all over, in the wacky pack.
    if (GuessWhichFaces.pack === "wacky") parts.forEach(part => {
      if (!part.test && !part.found.length && part.shades.length && /^(?:(?:are|is) (?:they|it|he|she) )?(?:all |mostly |not )?\w+$/.test(part.raw)) part.found = [{ subject:skinColour, start:-1, end:-1 }];
    });
    // "Don't have blonde or ginger hair" / "aren't wearing a hat or glasses": a leading negation covers bare "or" items.
    const bareVerb = /\b(?:do|does|did|is|are|have|has|got|wear|wears|wearing)\b/;
    const sharedOrNeg = !all && parts.length > 1 && parts[0].not && parts.slice(1).every(p => !p.not && !bareVerb.test(p.raw));
    const tests = parts.map(part => tester(part, !sharedOrNeg));
    if (tests.some(test => !test)) return null;
    const says = p => all ? tests.every(test => test(p)) : tests.some(test => test(p));
    return { yes:people.map((p, i) => i).filter(i => sharedOrNeg ? !says(people[i]) : says(people[i])) };
  }

  // Ideas for anyone stuck, and everything the computer knows how to ask.
  const crowdIdeas = ["Are they a woman?", "Are they smiling?", "Are they wearing a hat?", "Do they wear glasses?", "Do they have a beard?", "Do they have facial hair?", "Are they bald?",
    "Is their hair black?", "Is their hair brown?", "Is their hair ginger or blonde?", "Do they have long hair?", "Is their hair curly?", "Do they have blue eyes?", "Do they have brown eyes?",
    "Do they have green eyes?", "Are they wearing earrings?", "Are they wearing something red?", "Is their top blue?", "Is their top purple?", "Do they have freckles?", "Are they sad?",
    "Are they wearing a bow tie?", "Is anything round their neck?", "Is their background yellow?", "Is their background pink or purple?", "Are they old?", "Can you see their teeth?",
    "Is there anything on their head?", "Is their name four letters long?", "Does their name start with R?", "Are they sticking their tongue out?", "Are they wearing sunglasses?"];
  // "Is it Zoë?" or just "Zoë" → her place in `labels`, or -1. A name may itself begin with "Is" or "It".
  const plain = text => String(text).toLowerCase().replace(/[’`]/g, "'").replace(/[^\p{L}\p{M}\p{N}' -]/gu, " ").replace(/\s+/g, " ").trim();
  function named(text, labels) {
    const said = plain(text), names = labels.map(plain);
    const whole = names.indexOf(said);
    if (whole >= 0 || !said) return said ? whole : -1;
    return names.indexOf(said.replace(/^(?:(?:is|it's|its|are)(?: |$))?(?:(?:it|they|he|she|your person|the person)(?: |$))?(?:called(?: |$))?/, ""));
  }
  // Answers in a player's own words: "Yeah, loads of it" is a yes, "Nope!" is a no, and "hmm" is neither yet.
  function meant(text) {
    const said = plain(text);
    if (/^(?:no|nope|nah|naw|never|not|negative|n|no way|absolutely not|definitely not|(?:they|he|she|it) (?:do not|don't|doesn't|does not|isn't|aren't|hasn't|haven't))(?: |$)/.test(said)) return false;
    if (/^(?:yes|yep|yeah|yeh|ye|yup|aye|sure|y|ok|correct|true|right|affirmative|of course|absolutely|definitely|indeed|(?:they|he|she|it) (?:do|does|is|are|has|have))(?: |$)/.test(said)) return /^(?:they|he|she|it) \w+ (?:not|no)\b/.test(said) ? false : true;
    return null;
  }
  const ALOUD = "Asked out loud"; // the player says their question across the room instead of typing it
  return { understand, get ideas() { return GuessWhichFaces.pack === "wacky" ? GuessWhichCreatures.ideas : crowdIdeas; }, named, meant, ALOUD };
})();
