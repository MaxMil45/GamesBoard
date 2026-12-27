// The Guess Which wacky pack: 24 original oddballs, each with a look of its own and a line to say when found.
// As in faces.js, everything in the table is drawn and also answers questions, so change both together.
globalThis.GuessWhichCreatures = (() => {
  // `is` lists words for what they are, `tags` the groups they belong to. Everything else reads as in faces.js.
  const people = [
    { name:"Bolt", is:"robot|android|machine", tags:"metal", skin:"grey", eyes:"red", mouth:"grin", antennae:1, boxy:1, top:"blue", back:"orange", says:"Beep boop. You found me." },
    { name:"Zib", is:"alien|martian", tags:"space", skin:"green", eyes:"purple", eyeCount:3, mouth:"smile", antennae:1, top:"purple", back:"pink", says:"Take me to your biscuits." },
    { name:"Grimble", is:"wizard|sorcerer", tags:"magic human", who:"man", skin:"pink", hair:"white long", eyes:"blue", hat:"purple wizard hat", glasses:"yellow round", beard:"beard", mouth:"plain", old:1, top:"purple", back:"blue", says:"I have turned my own sandwich into a newt." },
    { name:"Hexa", is:"witch", tags:"magic", who:"woman", skin:"green", hair:"orange long", eyes:"yellow", hat:"black wizard hat", mole:1, mouth:"grin", old:1, top:"black", back:"purple", says:"My broom failed its MOT." },
    { name:"Vlad", is:"vampire|dracula", tags:"dead spooky", who:"man", skin:"white", hair:"black short", eyes:"red", mouth:"smile", fangs:1, pointy:1, bowtie:"red", top:"black", back:"green", says:"I vant to suck your orange juice." },
    { name:"Barney", is:"pirate|captain", tags:"human sea", who:"man", skin:"pink", hair:"black long", eyes:"brown", eyeCount:1, patch:1, hat:"black pirate hat", beard:"beard", earrings:"yellow", mouth:"grin", top:"red", back:"yellow", says:"X marks my lunch." },
    { name:"Giggles", is:"clown", tags:"human funny", skin:"white", hair:"orange afro", eyes:"blue", redNose:1, mouth:"grin", lipstick:1, bowtie:"yellow", top:"green", back:"pink", says:"My car has nineteen friends in it." },
    { name:"Zappa", is:"super ?-?hero(?:ine)?", tags:"human", who:"woman", skin:"brown", hair:"pink spiky", eyes:"green", mask:1, mouth:"smile", top:"yellow", back:"blue", says:"I can fly, but only downwards." },
    { name:"Ribbit", is:"frog|toad|prince", tags:"animal green", who:"man", skin:"green", eyes:"yellow", hat:"yellow crown", mouth:"tongue", top:"red", back:"purple", says:"Kiss me. Go on. No? Fine." },
    { name:"Scorch", is:"dragon", tags:"animal", skin:"red", eyes:"yellow", horns:1, pointy:1, mouth:"grin", fangs:1, top:"green", back:"blue", says:"I only wanted toast." },
    { name:"Boo", is:"ghost|spirit", tags:"dead spooky", skin:"white", eyes:"black", mouth:"shocked", top:"white", back:"purple", says:"You scared ME!" },
    { name:"Rattles", is:"skeleton", tags:"dead spooky", skin:"white", eyes:"orange", hat:"black top hat", mouth:"grin", bald:1, bowtie:"blue", top:"black", back:"orange", says:"I had the stomach for it once." },
    { name:"Morris", is:"zombie", tags:"dead spooky", who:"man", skin:"green", hair:"purple spiky", eyes:"red", stitches:1, mouth:"sad", tie:"red", top:"brown", back:"yellow", says:"Braaains. Or crisps. Crisps is fine." },
    { name:"Tutti", is:"mummy|pharaoh", tags:"dead spooky", skin:"yellow", eyes:"green", eyeCount:1, bandages:1, mouth:"hidden", top:"yellow", back:"blue", says:"Mmmf mmf mmmmf." },
    { name:"Brian", is:"yeti|abominable snowman|bigfoot", tags:"animal furry", who:"man", skin:"blue", hair:"white long", eyes:"brown", horns:1, mouth:"smile", fangs:1, scarf:"red", top:"white", back:"green", says:"It is not abominable. It is a phase." },
    { name:"Clank", is:"knight", tags:"metal human", skin:"grey", eyes:"blue", hat:"grey helmet", mouth:"hidden", top:"grey", back:"pink", says:"I have needed the loo since 1412." },
    { name:"Stella", is:"astronaut|space ?-?(?:man|woman)", tags:"space human", who:"woman", skin:"brown", hair:"black curls", eyes:"brown", hat:"white helmet", mouth:"smile", freckles:1, top:"white", back:"orange", says:"Houston, I have dropped my keys." },
    { name:"Sparkle", is:"unicorn|horse|pony", tags:"animal magic", who:"woman", skin:"white", hair:"pink long", eyes:"purple", horns:1, pointy:1, mouth:"smile", top:"pink", back:"yellow", says:"I sneeze glitter. It is a medical problem." },
    { name:"Gloop", is:"blob|slime|jelly", tags:"", skin:"purple", eyes:"green", eyeCount:1, mouth:"tongue", top:"purple", back:"green", says:"I am mostly pudding." },
    { name:"Shush", is:"ninja", tags:"human", skin:"pink", eyes:"brown", mask:1, mouth:"hidden", hat:"red headband", top:"black", back:"yellow", says:"You saw nothing." },
    { name:"Maud", is:"queen|royal(?:ty)?", tags:"human", who:"woman", skin:"pink", hair:"grey curls", eyes:"blue", hat:"yellow crown", necklace:1, lipstick:1, earrings:"red", mouth:"plain", old:1, top:"blue", back:"pink", says:"One is not amused. One is slightly amused." },
    { name:"Coral", is:"mermaid", tags:"sea magic", who:"woman", skin:"blue", hair:"ginger long", eyes:"green", starfish:1, necklace:1, mouth:"smile", top:"green", back:"orange", says:"No, I do not know that crab." },
    { name:"Crumbs", is:"toast|bread|slice", tags:"food", skin:"brown", eyes:"black", mouth:"shocked", boxy:1, bowtie:"green", top:"yellow", back:"green", says:"Is that a butter knife?" },
    { name:"Chomp", is:"shark|fish", tags:"animal sea", who:"man", skin:"grey", eyes:"black", glasses:"yellow sunglasses", mouth:"grin", fangs:1, tie:"pink", top:"blue", back:"purple", says:"I am a vegetarian on Tuesdays." },
  ];
  // Ideas that split this pack well. The computer asks these too.
  const ideas = ["Are they human?", "Are they an animal?", "Are they dead?", "Are they magic?", "Are they from space?", "Do they live in the sea?", "Are they made of metal?",
    "Is their skin green?", "Are they white or grey?", "Do they have horns?", "Do they have pointy ears?", "Do they have fangs?", "Do they have two eyes?", "Are they wearing a mask?",
    "Are they wearing a crown or a helmet?", "Is there anything on their head?", "Do they have hair?", "Do they have long hair?", "Do they have a beard?", "Are they smiling?", "Can you see their teeth?",
    "Can you see their mouth?", "Do they have green or yellow eyes?", "Do they have red eyes?", "Are they wearing a bow tie?", "Is anything round their neck?", "Is their top black or white?", "Is their background blue?",
    "Is their background pink or purple?", "Are they a woman?", "Are they old?", "Would you eat them?"];

  const skins = { grey:["#b9c2d0","#7d889b"], green:["#8fd45a","#4f9a34"], pink:["#ffcfb0","#ec9f7c"], white:["#f7f5ff","#c3bfde"], brown:["#a9693f","#7b4526"], red:["#ef5040","#ad2430"],
    yellow:["#efdfae","#c2a766"], blue:["#7cc4f2","#3f86c4"], purple:["#b06cf0","#7236b8"] };
  const irises = { red:"#ff3b30", purple:"#9b4dff", blue:"#2f8df5", yellow:"#ffc21a", brown:"#8a4f28", green:"#27b45f", black:"#1b1826", orange:"#ff8a1e" };

  // Draws `p` with the brushes from faces.js, on the same 200 × 200 grid.
  function figure({ ctx, p, dot, shape, stroke, both, line, darker, path, inks, hairs }) {
    const [skin, shade] = skins[p.skin], cloth = inks[p.top] || "#9ea4b1", ink = "#241a35";
    const [hairWord] = (p.hair || "").split(" "), [hair, shine] = hairs[hairWord] || [inks.orange, "#ffb06b"];
    const HEAD = "M58 96C58 66 76 52 100 52C124 52 142 66 142 96C142 128 124 154 100 154C76 154 58 128 58 96Z";
    // Bold outlines give this pack a comic-book look.
    const solid = (color, text, width = 4) => { shape(color, text); stroke(ink, width, text); };
    const ball = (color, x, y, rx, ry = rx, width = 4) => { dot(color, x, y, rx, ry); line(ink, width, () => ctx.ellipse(x, y, rx, ry, 0, 0, 7)); };
    const shoulders = (color = cloth) => {
      solid(color, "M12 206C16 172 56 162 82 154L118 154C144 162 184 172 188 206Z");
      stroke(darker(color, .72), 5, "M40 186L38 200M160 186L162 200");
    };
    const head = (color = skin, dark = shade, text = HEAD) => {
      shape(color, text);
      ctx.save();
      ctx.clip(path(text));
      ctx.globalAlpha = .5;
      shape(dark, "M122 40C146 80 138 128 96 160L170 160L170 40Z");
      ctx.globalAlpha = 1;
      ctx.restore();
      stroke(ink, 4, text);
    };
    const eye = (x, y, r = 14, white = "#ffffff") => {
      ball(white, x, y, r, r, 3.4);
      dot(irises[p.eyes], x + 1, y + 1, r * .6);
      dot("#0d0a10", x + 1, y + 1, r * .32);
      dot("#ffffff", x - r * .2, y - r * .25, r * .2);
    };
    const eyes = (y = 94, r = 14, gap = 20) => { eye(100 - gap, y, r); eye(100 + gap, y, r); };
    const brows = (y = 74, tilt = 4, color = ink) => stroke(color, 5, `M70 ${y - tilt}L90 ${y + tilt}M130 ${y - tilt}L110 ${y + tilt}`);
    const ears = (color = skin) => p.pointy ? both(() => solid(color, "M62 88L28 66C30 92 44 108 64 110Z")) : both(() => ball(color, 58, 102, 9, 12));
    const teeth = (x, y, n, w, h, color = "#ffffff") => { for (let i = 0; i < n; i++) solid(color, `M${x + i * w} ${y}l${w / 2} ${h}l${w / 2} ${-h}Z`, 2); };
    const smile = (y = 126, w = 22) => {
      stroke(ink, 4.5, `M${100 - w} ${y}C${100 - w / 2} ${y + 14} ${100 + w / 2} ${y + 14} ${100 + w} ${y}`);
      if (p.fangs) both(() => solid("#ffffff", `M${100 - w * .62} ${y + 6}l4 13l6 -10Z`, 2.4));
    };
    const grin = (y = 120, w = 28, color = "#ffffff") => {
      const mouth = `M${100 - w} ${y}C${100 - w / 2} ${y + 6} ${100 + w / 2} ${y + 6} ${100 + w} ${y}C${98 + w} ${y + 28} ${102 - w} ${y + 28} ${100 - w} ${y}Z`;
      shape(color, mouth);
      ctx.save();
      ctx.clip(path(mouth));
      for (let x = 100 - w + 9; x < 100 + w; x += 10) stroke("#9d94b5", 2, `M${x} ${y - 4}V${y + 30}`);
      stroke("#9d94b5", 2, `M60 ${y + 12}H140`);
      ctx.restore();
      stroke(ink, 4, mouth);
    };
    const gape = (y = 130) => { ball("#4a1430", 100, y, 11, 14); dot("#ff7d96", 100, y + 7, 7, 5); };
    const tongue = (y = 122) => {
      solid("#4a1430", `M74 ${y}C90 ${y + 6} 110 ${y + 6} 126 ${y}C124 ${y + 26} 76 ${y + 26} 74 ${y}Z`);
      solid("#ff6f91", `M94 ${y + 9}C100 ${y + 6} 112 ${y + 6} 116 ${y + 9}C120 ${y + 34} 114 ${y + 40} 106 ${y + 40}C97 ${y + 40} 92 ${y + 32} 94 ${y + 9}Z`, 3);
      stroke("#c63f63", 2.4, `M106 ${y + 13}V${y + 28}`);
    };
    const mane = (color = hair, light = shine) => {
      solid(color, "M52 92C38 28 162 28 148 92C150 128 166 150 162 186C140 198 60 198 38 186C34 150 50 128 52 92Z");
      both(() => stroke(light, 4, "M48 128C46 148 44 160 46 178M56 136C54 152 54 164 56 180"));
    };
    const fringe = () => {
      solid(hair, "M54 100C48 38 152 38 146 100C142 84 134 74 118 70C108 76 100 74 96 66C86 78 64 78 54 100Z");
      stroke(shine, 4, "M72 62C82 52 94 50 104 51");
    };
    const spikes = () => {
      solid(hair, "M56 98C48 80 46 66 40 48L62 54L62 24L84 44L98 12L114 44L138 24L138 54L160 48C154 66 152 80 144 98C138 82 126 74 100 74C74 74 62 82 56 98Z");
      stroke(shine, 4, "M70 60L70 44M97 56L98 34M126 60L130 44");
    };
    const bowtie = () => {
      const c = inks[p.bowtie];
      both(() => solid(c, "M100 172C86 156 74 156 72 160C69 168 69 178 72 187C76 190 88 186 100 174Z", 3.4));
      ball(darker(c, .78), 100, 173, 7, 8, 3);
    };
    const tie = () => { both(() => solid("#ffffff", "M82 154L100 172L82 184L70 160Z", 3)); solid(inks[p.tie], "M92 168L108 168L105 178L112 206L88 206L95 178Z", 3); };
    const beard = () => {
      solid(hair, "M56 106C66 112 72 122 80 122C90 114 110 114 120 122C128 122 134 112 144 106C148 146 128 190 100 196C72 190 52 146 56 106Z");
      stroke(shine, 4, "M76 142C80 158 86 168 92 174M124 142C120 158 114 168 108 174M100 152V178");
    };
    const pearls = () => { for (let i = 0; i < 9; i++) ball("#fffaf0", 72 + i * 7, 164 + Math.sin(i / 8 * Math.PI) * 17, 4.6, 4.6, 2); };
    const crown = y => {
      solid(inks.yellow, `M62 ${y}L56 ${y - 40}L78 ${y - 22}L100 ${y - 48}L122 ${y - 22}L144 ${y - 40}L138 ${y}C120 ${y + 7} 80 ${y + 7} 62 ${y}Z`);
      [[56,-42,"red"],[100,-50,"blue"],[144,-42,"red"]].forEach(([x, up, c]) => ball(inks[c], x, y + up, 6, 6, 3));
      [[78,"green"],[100,"red"],[122,"green"]].forEach(([x, c]) => dot(inks[c], x, y - 7, 5));
    };
    const pointedHat = (color, band, stars) => {
      solid(color, "M58 66C74 40 82 18 118 2C116 14 126 40 142 66C120 74 80 74 58 66Z");
      solid(darker(color, .82), "M26 72C50 58 150 58 174 72C150 88 50 88 26 72Z");
      solid(band, "M60 60C80 69 120 69 140 60L142 69C120 78 80 78 58 69Z", 3);
      if (stars) [[90,42,6],[114,30,4.5],[120,52,5]].forEach(([x, y, r]) => shape("#ffe27a", `M${x} ${y - r}L${x + r * .4} ${y - r * .3}L${x + r} ${y}L${x + r * .4} ${y + r * .4}L${x} ${y + r}L${x - r * .4} ${y + r * .4}L${x - r} ${y}L${x - r * .4} ${y - r * .3}Z`));
      else solid(inks.yellow, "M92 60H108V74H92Z", 3);
    };
    const antennae = () => both(() => { stroke(ink, 9, "M82 58C76 40 70 32 64 26"); stroke(skin, 4, "M82 58C76 40 70 32 64 26"); ball(inks.yellow, 62, 23, 9); });

    const art = {
      Bolt() {
        shoulders(); solid("#8b96a8", "M84 144H116V164H84Z");
        antennae();
        both(() => solid(inks.orange, "M44 88H60V118H44Z"));
        head(skin, shade, "M56 62C56 56 60 52 66 52H134C140 52 144 56 144 62V140C144 146 140 150 134 150H66C60 150 56 146 56 140Z");
        both(() => { dot("#5f6b80", 65, 61, 3); dot("#5f6b80", 65, 141, 3); });
        solid("#28304a", "M66 72H134V108H66Z"); eyes(90, 12, 17); grin(120, 26, "#d9e6ff");
        ball(inks.yellow, 100, 182, 9); stroke(inks.red, 3, "M100 182L104 177");
      },
      Zib() {
        shoulders(); solid(skin, "M88 140H112V162H88Z");
        antennae();
        head(skin, shade, "M44 84C44 50 70 40 100 40C130 40 156 50 156 84C156 112 124 152 100 152C76 152 44 112 44 84Z");
        eye(68, 92, 14); eye(132, 92, 14); eye(100, 72, 16); smile(124, 17);
        both(() => { dot(shade, 66, 116, 4); dot(shade, 74, 124, 3); });
      },
      Grimble() {
        mane(); shoulders(); ears(); head(); beard();
        shape(skin, "M88 118C94 114 106 114 112 118C106 130 94 130 88 118Z"); stroke(ink, 3.5, "M91 121C97 124 103 124 109 121");
        eyes(98, 10, 19); both(() => { line(inks.yellow, 5, () => ctx.arc(81, 98, 16, 0, 7)); line(ink, 1.6, () => ctx.arc(81, 98, 19, 0, 7)); }); stroke(inks.yellow, 5, "M96 97H104");
        ball(skin, 100, 112, 9, 8, 3); both(() => solid(hair, "M66 80C74 74 86 76 92 84C84 84 76 86 66 80Z", 2.6));
        pointedHat(inks.purple, inks.yellow, true);
      },
      Hexa() {
        mane(); shoulders(); head(); eyes(98, 12, 19); brows(82, 4);
        solid(skin, "M94 98C92 112 78 118 84 124C92 128 108 124 108 116L104 98Z", 3); ball(shade, 118, 121, 5, 5, 2.4); stroke(ink, 2, "M119 116L122 111");
        grin(130, 21); shape("#4a1430", "M99 134H109V143H99Z");
        pointedHat("#38304e", inks.green, false);
      },
      Vlad() {
        both(() => solid("#c02637", "M80 156L38 122C28 150 24 178 26 206H84Z"));
        shoulders("#38304e"); solid("#ffffff", "M82 156L118 156L110 206H90Z", 3); ears(); head();
        eyes(98, 12, 19); brows(80, 4, "#38304e"); stroke(shade, 4, "M100 104L95 114H102"); smile(126, 21);
        solid("#38304e", "M56 98C46 36 154 36 144 98C140 86 134 78 124 72L100 90L76 72C66 78 60 86 56 98Z"); stroke("#7a6d9c", 4, "M72 62C84 52 96 50 106 51");
        bowtie();
      },
      Barney() {
        mane("#38304e", "#6c6088"); shoulders(); stroke("#ffffff", 7, "M52 176L46 206M84 166L80 206M116 166L120 206M148 176L154 206");
        ears(); head(); beardOf("#38304e", "#6c6088"); eye(80, 98, 13); grin(126, 19, "#fff3cf"); shape(inks.yellow, "M96 130H104V140H96Z");
        stroke(ink, 5, "M54 82L146 100"); solid("#15101f", "M108 84H134C136 102 130 112 121 112C111 112 106 102 108 84Z", 3); ball(skin, 100, 112, 9, 8, 3);
        line(inks.yellow, 4.5, () => ctx.arc(54, 122, 8, 0, 7));
        solid("#38304e", "M22 72C36 22 164 22 178 72C150 58 50 58 22 72Z"); stroke(inks.yellow, 4, "M34 58C62 42 138 42 166 58");
        ball("#ffffff", 100, 42, 9, 8, 2.4); dot(ink, 96.5, 42, 2.3); dot(ink, 103.5, 42, 2.3); stroke("#ffffff", 4, "M86 54L114 60M114 54L86 60");
      },
      Giggles() {
        both(() => [[50,72,22],[38,98,20],[48,122,17]].forEach(([x, y, r]) => { ball(hair, x, y, r); stroke(shine, 4, `M${x - 8} ${y - 8}c4 -6 10 -6 13 -2`); }));
        shoulders(); [[40,188,"red"],[76,196,"yellow"],[126,196,"red"],[160,186,"yellow"]].forEach(([x, y, c]) => dot(inks[c], x, y, 7));
        head(); both(() => shape("#57b8ff", "M80 66C94 78 94 112 80 124C66 112 66 78 80 66Z")); eyes(94, 12, 20);
        solid("#ff5c68", "M66 120C80 128 120 128 134 120C134 156 66 156 66 120Z"); grin(125, 24); ball(inks.red, 100, 110, 13); dot("#ffffff", 95, 105, 3.6);
        solid(inks.blue, "M76 54L104 6L124 54C110 60 90 60 76 54Z"); ball(inks.yellow, 104, 8, 8); dot("#ffffff", 100, 38, 4.5); bowtie();
      },
      Zappa() {
        both(() => solid(inks.red, "M78 158L22 168L6 206H80Z")); shoulders(); ears(); head();
        solid(inks.blue, "M56 84C74 76 90 80 100 88C110 80 126 76 144 84C146 108 126 116 112 108C104 104 96 104 88 108C74 116 54 108 56 84Z"); eyes(96, 11, 21);
        stroke(shade, 4, "M97 112C98 117 103 117 105 114"); smile(127, 22); spikes();
        solid(inks.red, "M106 164L84 188H98L92 206L118 180H104Z", 3);
      },
      Ribbit() {
        shoulders(); stroke("#ffffff", 9, "M62 166C80 190 120 190 138 166"); crown(54);
        head(skin, shade, "M36 104C36 78 62 66 100 66C138 66 164 78 164 104C164 134 136 154 100 154C64 154 36 134 36 104Z");
        both(() => ball(skin, 62, 72, 23)); eye(62, 72, 15); eye(138, 72, 15); dot(shade, 94, 104, 2.6); dot(shade, 106, 104, 2.6);
        stroke(ink, 4, "M50 114C74 126 126 126 150 114"); tongue(119); both(() => dot("#ff9d8a", 50, 126, 8, 5));
      },
      Scorch() {
        both(() => solid(inks.yellow, "M74 62C62 50 56 34 60 14C74 26 86 38 90 54Z")); shoulders(); solid("#ffd98a", "M80 158H120L126 206H74Z", 3); stroke("#d99f3a", 3, "M78 176H122M76 192H124");
        ears(); head(); solid(inks.yellow, "M92 56L100 34L108 56Z", 3); eyes(88, 13, 21); brows(68, 5);
        head("#ff7a5c", shade, "M64 118C64 100 82 100 100 100C118 100 136 100 136 118C136 140 122 154 100 154C78 154 64 140 64 118Z");
        both(() => { dot(ink, 88, 111, 4, 3); ball("#e8e6f2", 48, 34, 9, 8, 2.4); ball("#e8e6f2", 38, 20, 6, 6, 2.4); });
        solid("#ffffff", "M72 124C90 130 110 130 128 124C120 146 80 146 72 124Z"); teeth(78, 127, 5, 9, 11);
      },
      Boo() {
        head("#fbfaff", "#c3bfde", "M42 206C38 160 44 40 100 40C156 40 162 160 158 206L140 190L122 206L100 190L78 206L60 190Z");
        both(() => { dot("#1b1826", 80, 92, 13, 18); dot("#ffffff", 76, 84, 4.5); dot("#ffc3dc", 66, 118, 9, 6); solid("#fbfaff", "M46 132C28 128 22 142 28 152C36 156 46 152 50 146Z"); }); gape(134);
      },
      Rattles() {
        shoulders("#38304e"); solid("#ffffff", "M82 156L118 156L110 206H90Z", 3); solid(skin, "M91 146H109V160H91Z", 3);
        head(skin, shade, "M52 92C52 60 72 48 100 48C128 48 148 60 148 92C148 110 138 118 134 122C134 146 124 156 100 156C76 156 66 146 66 122C62 118 52 110 52 92Z");
        both(() => { dot("#1b1430", 79, 96, 17, 18); dot(irises.orange, 81, 97, 7); dot("#fff1c2", 81, 97, 3); }); shape("#1b1430", "M100 108L93 121H107Z"); grin(128, 25);
        solid("#38304e", "M66 62C68 40 64 18 60 6C80 0 120 0 140 6C136 18 132 40 134 62C116 68 84 68 66 62Z"); solid("#38304e", "M34 64C56 54 144 54 166 64C148 78 52 78 34 64Z"); stroke(inks.blue, 9, "M69 52C88 57 112 57 131 52"); bowtie();
      },
      Morris() {
        shoulders(); ears(); head(); tie(); eye(80, 96, 16); eye(121, 98, 10); both(() => stroke(shade, 4, "M70 116C76 121 84 121 90 117"));
        stroke(shade, 4, "M100 104L95 114H102"); stroke(ink, 4.5, "M80 138C90 128 110 128 120 138"); shape("#ffffff", "M92 131H100V139H92Z");
        spikes(); stroke("#7a2233", 3.4, "M118 78L138 88M121 74L118 84M129 78L126 89M137 82L133 92M64 122L78 132M68 121L65 130M76 126L71 134");
      },
      Tutti() {
        shoulders(skin); head(); ctx.save(); ctx.clip(path(HEAD));
        [[58,64,142,54],[56,80,144,68],[56,122,144,134],[58,138,142,148],[60,112,140,120]].forEach(([a, b, c, d]) => { stroke("#8f7540", 3, `M${a} ${b}L${c} ${d}`); });
        shape("#2b2036", "M54 84L146 76V108L54 110Z"); ctx.restore(); eye(82, 96, 13); shape(skin, "M104 76L146 72V112L108 110Z"); stroke("#8f7540", 3, "M106 84L142 96M106 98L140 86");
        stroke(ink, 4, HEAD); stroke("#8f7540", 3, "M30 180L78 166M24 196L90 178M170 180L122 166M176 196L110 178"); solid(skin, "M138 64C158 54 168 66 184 54C182 72 160 76 142 76Z", 3.4);
      },
      Brian() {
        both(() => solid("#e8d9b0", "M68 60C48 56 36 44 34 24C52 32 74 34 84 50Z")); shoulders(inks.white);
        solid("#ffffff", "M100 34L114 46L132 42L138 58L156 64L152 82L166 98L154 112L160 132L142 140L136 158L116 156L100 168L84 156L64 158L58 140L40 132L46 112L34 98L48 82L44 64L62 58L68 42L86 46Z");
        head(skin, shade, "M64 98C62 74 80 68 100 76C120 68 138 74 136 98C138 128 122 146 100 146C78 146 62 128 64 98Z"); eyes(96, 13, 18); brows(76, -3); dot("#1d3c66", 100, 112, 8, 5.5); smile(123, 20);
        solid(inks.red, "M56 150C80 164 120 164 144 150C152 160 150 172 142 176C116 186 84 186 58 176C50 172 48 160 56 150Z"); solid("#b52a31", "M112 174L134 170L140 206H116Z");
      },
      Clank() {
        shoulders("#9ea9ba"); both(() => ball("#c6cfdc", 40, 178, 24, 16));
        solid(inks.red, "M98 48C96 18 122 2 160 14C146 18 152 30 166 34C146 34 128 40 112 52Z"); stroke("#ff9a9a", 4, "M110 34C118 24 128 20 140 20");
        head(skin, shade, "M52 96C52 60 72 44 100 44C128 44 148 60 148 96V126C148 140 124 158 100 162C76 158 52 140 52 126Z");
        solid("#1f1a30", "M60 82H140V106H60Z"); eyes(94, 10, 18); solid("#d7dee8", "M94 46H106V160H94Z", 3); [120,132,144].forEach(y => both(() => stroke(ink, 4, `M68 ${y}H86`)));
        both(() => ball(inks.yellow, 56, 112, 5, 5, 2.4));
      },
      Stella() {
        shoulders("#eceef6"); solid(inks.red, "M42 180H66V194H42Z", 3); ball(inks.blue, 146, 186, 9, 9, 3);
        ball("#eceef6", 100, 98, 68, 66); ball("#25406e", 100, 98, 54, 52);
        ctx.save(); ctx.beginPath(); ctx.arc(100, 98, 51, 0, 7); ctx.clip(); [[62,96],[70,72],[90,60],[112,60],[131,73],[139,97]].forEach(([x, y]) => dot("#38304e", x, y, 19));
        head(skin, shade, "M66 102C66 76 80 66 100 66C120 66 134 76 134 102C134 128 118 146 100 146C82 146 66 128 66 102Z"); ctx.restore();
        eyes(100, 11, 16); stroke(shade, 4, "M97 112C98 117 103 117 105 114"); smile(124, 15); both(() => [[72,114],[77,117],[71,120]].forEach(([x, y]) => dot("#6a3318", x, y, 1.7)));
        ctx.globalAlpha = .45; stroke("#ffffff", 8, "M56 92C58 74 66 64 76 58"); ctx.globalAlpha = 1; both(() => ball(inks.orange, 34, 100, 8, 15));
      },
      Sparkle() {
        solid(hair, "M84 48C40 40 30 90 42 122C28 150 36 184 60 194C74 170 60 150 68 128Z"); stroke("#8bd8ff", 8, "M58 72C42 96 58 126 48 160"); stroke(inks.yellow, 6, "M70 66C54 96 68 126 58 172");
        shoulders(); ears(); solid(inks.yellow, "M90 56L100 4L112 56Z"); stroke("#c98f0a", 3, "M94 44L108 38M96 30L106 25");
        head(); head("#ffd3e6", "#e79dc0", "M68 126C68 110 84 106 100 106C116 106 132 110 132 126C132 146 118 156 100 156C82 156 68 146 68 126Z"); eyes(88, 14, 21); both(() => { dot(ink, 88, 122, 3.6, 5); stroke(ink, 3.4, "M68 80L60 73M74 75L69 66"); });
        smile(134, 16); solid(hair, "M100 54C118 44 142 56 142 82C128 82 112 74 100 54Z"); stroke("#8bd8ff", 5, "M112 58C122 62 130 68 134 75");
      },
      Gloop() {
        head(skin, shade, "M22 206C10 172 40 166 42 130C38 76 66 38 100 38C138 38 160 74 158 126C158 162 192 172 178 206Z");
        [[56,150,9],[146,160,12],[66,182,7],[128,186,6],[142,74,7]].forEach(([x, y, r]) => { dot("#d9b0ff", x, y, r); dot("#ffffff", x - r * .3, y - r * .3, r * .3); });
        stroke("#e2c4ff", 8, "M58 92C60 74 68 62 78 56"); eye(100, 88, 27); tongue(128);
      },
      Shush() {
        solid(inks.red, "M138 74C160 62 168 72 188 58C184 80 162 84 142 84Z"); solid(inks.red, "M138 80C158 84 164 98 182 98C170 110 148 100 138 88Z");
        shoulders("#38304e"); stroke("#6c6088", 5, "M70 162L104 206M130 162L84 206"); head("#38304e", "#211a33");
        solid(skin, "M62 84C82 78 118 78 138 84C140 104 134 110 124 110C112 108 88 108 76 110C66 110 60 104 62 84Z"); eyes(96, 10, 19); brows(84, 3);
        solid(inks.red, "M58 72C80 62 120 62 142 72L142 84C120 74 80 74 58 84Z"); ball("#dfe5ef", 100, 72, 8, 7, 2.6); stroke("#6c6088", 4, "M72 124C88 132 112 132 128 124");
      },
      Maud() {
        for (let i = 0; i < 11; i++) { const a = Math.PI * (.8 + i * .14); ball(i % 2 ? hair : shine, 100 + Math.cos(a) * 48, 96 + Math.sin(a) * 46, 16, 16, 3); }
        shoulders(); solid(inks.red, "M30 176L90 206H70L22 190Z", 3); head(); eyes(98, 11, 19); both(() => { shape("#a58ae0", "M68 90C72 80 90 80 93 90Z"); stroke(ink, 3, "M68 91C74 86 88 86 93 91M70 110C76 114 84 114 90 111"); dot("#ff8fa5", 72, 118, 8, 5); ball(inks.red, 56, 126, 6, 7, 2.6); });
        stroke(shade, 4, "M97 108C98 115 103 115 105 111"); solid("#d3174a", "M86 130C94 124 98 128 100 128C102 128 106 124 114 130C106 138 94 138 86 130Z", 2.6);
        for (let i = 0; i < 6; i++) ball(i % 2 ? hair : shine, 66 + i * 13.6, 72 - Math.sin(i / 5 * Math.PI) * 9, 11, 11, 3); crown(58); pearls();
      },
      Coral() {
        mane(); shoulders(); for (let y = 178; y < 206; y += 11) for (let x = 48 + y % 2 * 8; x < 156; x += 16) stroke("#1d7443", 3, `M${x} ${y}q8 9 16 0`);
        both(() => solid("#4fd0c4", "M62 88L34 80L42 96L30 106L44 110L42 124L64 114Z")); head(); eyes(98, 13, 20); both(() => stroke(ink, 3.4, "M66 90L58 84M71 85L65 76")); stroke(shade, 4, "M97 112C98 117 103 117 105 114"); smile(127, 19);
        both(() => dot("#ff9fb8", 70, 118, 8, 5)); fringe(); solid("#ffcf3f", "M134 44L140 58L155 58L144 68L149 83L135 75L121 83L126 68L114 58L129 58Z", 3); pearls();
      },
      Crumbs() {
        shoulders(); solid("#b46a2c", "M44 78C28 50 58 34 78 40C90 34 112 34 124 40C146 34 172 50 156 78V144C156 152 150 156 144 156H56C50 156 44 152 44 144Z");
        head("#ffdf9e", "#e6b25c", "M54 80C40 58 62 46 80 51C92 46 110 46 122 51C140 46 160 58 146 80V140C146 144 143 146 139 146H61C57 146 54 144 54 140Z"); solid("#ffe95c", "M84 60H116V76C112 86 108 72 102 80C96 90 92 74 84 78Z", 3);
        eyes(96, 13, 20); brows(76, -4); gape(126); [[66,120],[72,130],[132,122],[128,134],[64,72],[136,72]].forEach(([x, y]) => dot("#c98a3a", x, y, 2.4)); bowtie();
      },
      Chomp() {
        shoulders(); solid(shade, "M84 52C92 30 108 14 130 8C122 24 124 40 128 58Z"); both(() => solid(skin, "M62 128L18 146C32 156 50 158 70 150Z"));
        head(skin, shade, "M46 100C46 66 74 44 100 40C126 44 154 66 154 100C154 136 128 160 100 160C72 160 46 136 46 100Z"); shape("#f4f6fb", "M56 118C74 106 126 106 144 118C138 146 120 157 100 157C80 157 62 146 56 118Z");
        solid("#7a1836", "M62 116C84 124 116 124 138 116C134 148 66 148 62 116Z"); ctx.save(); ctx.clip(path("M62 116C84 124 116 124 138 116C134 148 66 148 62 116Z")); teeth(62, 117, 8, 9.6, 13); for (let i = 0; i < 7; i++) shape("#ffffff", `M${68 + i * 9.6} 146l4.8 -11l4.8 11Z`); ctx.restore(); stroke(ink, 4, "M62 116C84 124 116 124 138 116C134 148 66 148 62 116Z");
        both(() => { solid(inks.yellow, "M56 78C70 74 88 74 97 80C98 98 90 106 77 106C64 106 56 96 56 78Z"); shape("#2c2a3a", "M61 82C72 79 86 79 92 83C92 95 86 101 77 101C68 101 61 94 61 82Z"); stroke("#ffffff90", 4, "M68 86L74 96"); }); stroke(inks.yellow, 6, "M95 82H105"); tie();
      },
    };
    function beardOf(color, light) { solid(color, "M56 106C66 112 72 122 80 122C90 114 110 114 120 122C128 122 134 112 144 106C146 142 126 174 100 178C74 174 54 142 56 106Z"); stroke(light, 4, "M72 140C76 152 82 160 88 164M128 140C124 152 118 160 112 164"); }
    art[p.name]();
  }
  return { people, ideas, figure };
})();
