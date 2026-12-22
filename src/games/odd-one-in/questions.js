// Turns a typed yes-or-no question into an answer for every face in the crowd.
// understand("Do they have red hair or a hat?") → { yes:[ids] }, or null when the picture cannot tell.
globalThis.GuessWhichQuestions = (() => {
  const { people } = GuessWhichFaces;
  const words = text => new RegExp("\\b(?:" + text + ")\\b");
  // Everyday words for each colour. Hair has its own names for some of them.
  const colours = [["red","red|scarlet|crimson"],["ginger","ginger|auburn"],["orange","orange"],["yellow","yellow|gold|golden"],["blonde","blonde?|fair"],["green","green"],["blue","blue"],
    ["purple","purple|violet|lilac"],["pink","pink"],["white","white"],["grey","gr[ea]y|silver"],["black","black"],["dark","dark"],["light","light"],["brown","brown|brunette"]].map(([name, text]) => [name, words(text)]);
  const hairNames = { red:["ginger"], orange:["ginger"], yellow:["blonde"], dark:["black","brown"], light:["blonde","white","grey"], grey:["grey"] };
  const alike = { ginger:["orange"], blonde:["yellow"], dark:["black","brown"], light:["white","yellow"] };

  const [hatKind, hatColour] = [p => p.hat?.split(/ (.*)/)[1], p => p.hat?.split(" ")[0]];
  const isHat = p => p.hat && !["headband","headscarf"].includes(hatKind(p));
  const style = p => p.hair?.split(" ")[1], glasses = kind => p => (p.glasses || "").includes(kind);
  const smiling = p => ["smile","grin","tongue"].includes(p.mouth);
  const wearing = p => [p.top, hatColour(p), p.glasses?.split(" ")[0], p.scarf, p.tie, p.bowtie, p.earrings];

  // The first line that matches is the subject of the question, so exact things come before general ones.
  // Each has a test, and a colour when it makes sense to ask about one.
  const subjects = [
    ["wom[ae]n|girls?|lady|ladies|female", p => p.who === "woman"],
    ["m[ae]n|boys?|male|guy|bloke|gentlem[ae]n|fella", p => p.who === "man"],
    ["bald|baldy", p => !!p.bald],
    ["clean ?-?shaven", p => !p.beard],
    ["moustaches?|mustaches?|tache|stache", p => ["moustache","goatee","beard"].includes(p.beard)],
    ["goatee", p => p.beard === "goatee"],
    ["facial hair|whiskers", p => !!p.beard, p => p.beardColour || p.hair?.split(" ")[0], hairNames],
    ["beards?|bearded", p => ["beard","goatee"].includes(p.beard), p => p.beardColour || p.hair?.split(" ")[0], hairNames],
    ["bow ?-?ties?", p => !!p.bowtie, p => p.bowtie],
    ["ties?|necktie", p => !!p.tie, p => p.tie],
    ["head ?scar(?:f|ves)|hijab|veil", p => hatKind(p) === "headscarf", hatColour],
    ["scar(?:f|ves)", p => !!p.scarf, p => p.scarf],
    ["necklaces?|pearls|beads", p => !!p.necklace],
    ["ear ?-?rings?|studs?", p => !!p.earrings, p => p.earrings],
    ["jewell?ery", p => !!(p.earrings || p.necklace)],
    ["round (?:their|his|her|the) neck|neckwear", p => !!(p.scarf || p.tie || p.bowtie || p.necklace)],
    ["sun ?glasses|shades", glasses("sunglasses")],
    ["round (?:glasses|specs|spectacles)", glasses("round"), p => p.glasses?.split(" ")[0]],
    ["square (?:glasses|specs|spectacles)", glasses("square"), p => p.glasses?.split(" ")[0]],
    ["glasses|spectacles|specs|eyewear", p => !!p.glasses, p => p.glasses?.split(" ")[0]],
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
    ["afro", p => style(p) === "afro"],
    ["curly|curls|curled|frizzy", p => ["curls","afro"].includes(style(p))],
    ["pony ?-?tail", p => style(p) === "ponytail"],
    ["plaits?|pig ?-?tails?|braids?|bunches", p => style(p) === "plaits"],
    ["bun", p => style(p) === "bun"],
    ["mohawk|mohican", p => style(p) === "mohawk"],
    ["spiky|spikes|spikey", p => ["spiky","mohawk"].includes(style(p))],
    ["fringe|bangs", p => style(p) === "bob"],
    ["long hair(?:ed)?|hair (?:is )?long", p => ["long","ponytail","plaits"].includes(style(p)) || style(p) === "curls" && p.who === "woman"],
    ["short hair(?:ed)?|hair (?:is )?short", p => ["short","spiky","quiff","mohawk"].includes(style(p)) || style(p) === "curls" && p.who === "man"],
    ["eye ?brows?", () => null],
    ["eyes?|eyed", () => true, p => p.glasses?.includes("sunglasses") ? null : p.eyes],
    ["hair(?:ed)?|brunette|blonde?|redhead(?:ed)?|ginger", p => !!p.hair, p => p.hair?.split(" ")[0], hairNames],
    ["freckles?|freckled|freckly", p => !!p.freckles],
    ["mole|beauty spot", p => !!p.mole],
    ["lip ?-?stick|make ?-?up|red lips", p => !!p.lipstick],
    ["old|older|elderly|wrinkles|wrinkly|pensioner|gran(?:d(?:ma|pa|dad))?(?:ny)?|retired", p => !!p.old],
    ["young|younger", p => !p.old],
    ["tongue", p => p.mouth === "tongue"],
    ["teeth", p => ["smile","grin"].includes(p.mouth)],
    ["smil(?:e|es|ing|ey)|happy|grin(?:ning)?|cheerful|laugh(?:ing)?|jolly", smiling],
    ["sad|frown(?:ing)?|unhappy|miserable|grumpy|upset|cross", p => p.mouth === "sad"],
    ["shocked|surprised|gasping|open mouth|mouth (?:is )?open", p => p.mouth === "shocked"],
    ["background|backdrop|behind (?:them|him|her)", () => true, p => p.back],
    ["top|shirt|t ?-?shirt|jumper|sweater|dress|clothes|clothing|jacket|outfit", () => true, p => p.top],
  ].map(([text, test, colour, names]) => ({ match:words(text), test, colour, names:names || alike }));
  const wears = { match:words("wear(?:s|ing)?|dressed|got on|anything|something"), test:() => null, colour:null, clothes:true };

  const numbers = { three:3, four:4, five:5, six:6 };
  function aboutName(text) {
    if (!/\b(?:name|called|letters?)\b/.test(text)) return null;
    let found = text.match(/(?:start|starts|starting|begin|begins|beginning)s? with (?:an? |the )?(?:letter )?([a-z])\b/);
    if (found) return p => p.name[0].toLowerCase() === found[1];
    found = text.match(/(?:end|ends|ending) (?:with|in) (?:an? |the )?(?:letter )?([a-z])\b/);
    if (found) return p => p.name.at(-1).toLowerCase() === found[1];
    found = text.match(/\b(\d|three|four|five|six) letters?\b/);
    if (found) return p => p.name.length === (numbers[found[1]] || +found[1]);
    found = text.match(/(?:have|has|contain|contains|got|with|include|includes) (?:an? |the )?(?:letter )?([a-z])\b(?: in)?/);
    return found ? p => p.name.toLowerCase().includes(found[1]) : null;
  }

  // One part of a question: a subject, a colour, or both.
  function read(part) {
    const named = aboutName(part);
    if (named) return { test:named };
    const subject = subjects.find(s => s.match.test(part)) || (wears.match.test(part) ? wears : null);
    // "Black" in "blackboard" is not a colour, but several colours may be named.
    const shades = colours.filter(([, match]) => match.test(part)).map(([name]) => name);
    return { subject, shades };
  }
  function tester({ test, subject, shades }) {
    if (test) return test;
    if (!subject) return null;
    if (!shades.length) return subject.clothes || subject.test === undefined || subject.test(people[0]) === null || subject.colour && subject.test(people[0]) === true && people.every(p => subject.test(p) === true) ? null : subject.test;
    const wanted = shades.flatMap(shade => (subject.names || alike)[shade] || [shade]);
    if (subject.clothes) return p => wearing(p).some(colour => wanted.includes(colour));
    if (!subject.colour) return subject.test;
    return p => !!subject.test(p) && wanted.includes(subject.colour(p));
  }

  function understand(question) {
    const text = String(question).toLowerCase().replace(/[’`]/g, "'").replace(/[^a-z0-9' -]/g, " ").replace(/\s+/g, " ").trim();
    if (!text) return null;
    // A name on its own is a guess at the face, not a question about it.
    const name = people.findIndex(p => new RegExp("^(?:is|it's|its|are)?(?: it| they| he| she| your person| the person)?(?: called)? ?" + p.name.toLowerCase() + "$").test(text));
    if (name >= 0) return { guess:name };
    const not = /\b(?:no|not|without|never|lack|lacks|lacking|un-?covered)\b|n't\b/.test(text);
    const all = /\band\b|\bwith both\b/.test(text) && !/\bor\b/.test(text);
    const parts = text.split(/ or | and |, /).map(read);
    // "Red or blue hat": the colour on its own borrows the subject that follows, or the one before.
    parts.forEach((part, i) => {
      if (part.test || part.subject || !part.shades.length) return;
      part.subject = parts.slice(i + 1).find(p => p.subject)?.subject || parts.slice(0, i).reverse().find(p => p.subject)?.subject;
    });
    const tests = parts.map(tester);
    if (tests.some(test => !test)) return null;
    const says = p => all ? tests.every(test => test(p)) : tests.some(test => test(p));
    return { yes:people.map((p, i) => i).filter(i => says(people[i]) !== not) };
  }

  // Ideas for anyone stuck, and everything the computer knows how to ask.
  const ideas = ["Are they a woman?", "Are they smiling?", "Are they wearing a hat?", "Do they wear glasses?", "Do they have a beard?", "Do they have facial hair?", "Are they bald?",
    "Is their hair black?", "Is their hair brown?", "Is their hair ginger or blonde?", "Do they have long hair?", "Is their hair curly?", "Do they have blue eyes?", "Do they have brown eyes?",
    "Do they have green eyes?", "Are they wearing earrings?", "Are they wearing something red?", "Is their top blue?", "Is their top purple?", "Do they have freckles?", "Are they sad?",
    "Are they wearing a bow tie?", "Is anything round their neck?", "Is their background yellow?", "Is their background pink or purple?", "Are they old?", "Can you see their teeth?",
    "Is there anything on their head?", "Is their name four letters long?", "Does their name start with R?", "Are they sticking their tongue out?", "Are they wearing sunglasses?"];
  return { understand, ideas };
})();
