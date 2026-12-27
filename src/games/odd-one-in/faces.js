// The Guess Which crowd: 24 original people in studio light, and the brush that draws them.
// Every look below is both drawn and used to answer questions, so the picture and the answer always agree.
// The TV and the phones share this file. Colours are words, so players can ask about them.
globalThis.GuessWhichFaces = (() => {
  // skin 1–5 is light to dark. hair is "colour style"; hat, glasses, scarf, tie and bowtie are "colour kind" or a colour.
  const crowd = [
    { name:"Ada", who:"woman", skin:1, hair:"ginger curls", eyes:"green", mouth:"smile", freckles:1, earrings:"yellow", top:"green", back:"pink" },
    { name:"Mei", who:"woman", skin:2, hair:"black bob", eyes:"brown", hat:"red beret", mouth:"plain", scarf:"yellow", top:"purple", back:"green" },
    { name:"Iris", who:"woman", skin:1, hair:"grey bun", eyes:"blue", glasses:"yellow round", mouth:"plain", necklace:1, top:"blue", back:"orange", old:1 },
    { name:"Noor", who:"woman", skin:3, hair:null, eyes:"brown", hat:"blue headscarf", mouth:"smile", top:"purple", back:"yellow" },
    { name:"Zoe", who:"woman", skin:5, hair:"black afro", eyes:"brown", hat:"yellow headband", mouth:"grin", earrings:"yellow", top:"orange", back:"purple" },
    { name:"Bea", who:"woman", skin:1, hair:"blonde long", eyes:"blue", hat:"yellow sunhat", mouth:"smile", necklace:1, top:"blue", back:"pink" },
    { name:"Rose", who:"woman", skin:2, hair:"pink spiky", eyes:"green", mouth:"tongue", earrings:"white", top:"black", back:"blue" },
    { name:"June", who:"woman", skin:2, hair:"white curls", eyes:"brown", glasses:"red square", mouth:"smile", scarf:"pink", top:"purple", back:"green", old:1 },
    { name:"Tess", who:"woman", skin:1, hair:"brown plaits", eyes:"brown", hat:"blue cap", mouth:"sad", freckles:1, top:"yellow", back:"orange" },
    { name:"Ruby", who:"woman", skin:4, hair:"purple long", eyes:"brown", glasses:"black sunglasses", mouth:"plain", lipstick:1, earrings:"red", top:"red", back:"yellow" },
    { name:"Wanda", who:"woman", skin:1, hair:"black long", eyes:"green", hat:"purple top hat", mouth:"smile", lipstick:1, mole:1, bowtie:"white", top:"black", back:"blue" },
    { name:"Vera", who:"woman", skin:3, hair:"brown ponytail", eyes:"green", glasses:"black round", mouth:"sad", tie:"red", top:"white", back:"purple" },
    { name:"Leo", who:"man", skin:3, hair:"black curls", eyes:"brown", beard:"beard", mouth:"plain", scarf:"red", top:"white", back:"green" },
    { name:"Finn", who:"man", skin:1, hair:"grey short", eyes:"blue", hat:"brown cowboy hat", beard:"beard", mouth:"plain", top:"red", back:"blue", old:1 },
    { name:"Otis", who:"man", skin:5, hair:null, bald:1, beardColour:"black", eyes:"brown", glasses:"yellow round", beard:"beard", mouth:"smile", bowtie:"pink", top:"blue", back:"yellow" },
    { name:"Hugo", who:"man", skin:1, hair:"brown short", eyes:"brown", hat:"green flat cap", beard:"moustache", mouth:"plain", tie:"yellow", top:"brown", back:"purple" },
    { name:"Felix", who:"man", skin:1, hair:"ginger quiff", eyes:"blue", beard:"beard", mouth:"grin", freckles:1, bowtie:"blue", top:"yellow", back:"pink" },
    { name:"Raj", who:"man", skin:4, hair:null, beardColour:"black", eyes:"brown", hat:"red turban", beard:"beard", mouth:"smile", top:"orange", back:"green" },
    { name:"Ken", who:"man", skin:2, hair:"black spiky", eyes:"brown", glasses:"black square", mouth:"grin", earrings:"white", top:"red", back:"blue" },
    { name:"Amir", who:"man", skin:3, hair:"black short", eyes:"green", beard:"moustache", mouth:"sad", tie:"blue", top:"white", back:"orange" },
    { name:"Gus", who:"man", skin:1, hair:null, bald:1, beardColour:"white", eyes:"blue", glasses:"black sunglasses", beard:"moustache", mouth:"smile", top:"green", back:"pink", old:1 },
    { name:"Max", who:"man", skin:2, hair:"blonde short", eyes:"blue", hat:"orange beanie", mouth:"shocked", freckles:1, top:"blue", back:"purple" },
    { name:"Pablo", who:"man", skin:3, hair:"brown long", eyes:"brown", beard:"goatee", mouth:"grin", earrings:"yellow", necklace:1, top:"purple", back:"orange" },
    { name:"Cody", who:"man", skin:5, hair:"blue mohawk", eyes:"brown", mouth:"tongue", earrings:"red", top:"black", back:"yellow" },
  ];
  // Two packs share one board. `people` always holds the pack in play, so everyone who reads it sees the same faces.
  const packs = { crowd, wacky:GuessWhichCreatures.people }, people = [...crowd];
  let pack = "crowd";
  function use(name) {
    const next = packs[name] ? name : "crowd";
    if (next !== pack) people.splice(0, people.length, ...packs[pack = next]);
  }
  const inks = { red:"#d8383f", blue:"#2f6fd6", green:"#2f9a5a", yellow:"#f6bf2c", purple:"#8347c4", pink:"#f07cb4", orange:"#f0792a", black:"#2c2a3a", white:"#fbf8f0", brown:"#8b5833" };
  const hairs = { black:["#2b2635","#4d4560"], brown:["#6e4026","#95603b"], blonde:["#efba42","#ffdd85"], ginger:["#d65a24","#f58c4b"],
    grey:["#9ea4b1","#c8cdd8"], white:["#e6e8ee","#ffffff"], pink:["#ec5f9f","#ff98c6"], blue:["#2f74dc","#6fa8ff"], purple:["#7c46c4","#aa7bea"] };
  const skins = [null, ["#ffd8bb","#f2ab8a"], ["#f4c59b","#dc9b6d"], ["#d99c6b","#b97746"], ["#a9693f","#844a28"], ["#75472d","#552f1b"]];
  const backs = { pink:["#ff7fb2","#a3265f"], green:["#4ccf86","#0f5a3c"], yellow:["#ffdc62","#c98f0a"], blue:["#5aaeff","#123f80"], purple:["#a87bff","#41207f"], orange:["#ff9a4d","#b0430c"] };
  const eyeInks = { brown:"#7d4522", blue:"#3b95f2", green:"#35a85c" };
  const darker = (hex, by = .75) => "#" + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * by).toString(16).padStart(2, "0")).join("");

  // Draws person `id` into a square of `size`. All shapes are laid out on a 200 × 200 grid.
  function paint(page, id, size) {
    // The person goes on a sheet of their own first, so the light can fall on them and not on the wall behind.
    const sheet = () => Object.assign(document.createElement("canvas"), { width:size, height:size });
    const figure = sheet(), ctx = figure.getContext("2d");
    const p = people[id], [skin, shade] = p.is ? [] : skins[p.skin], [hairColour, style] = (p.hair || " ").split(/ (.*)/);
    const [hair, shine] = hairs[hairColour] || [], [beardInk, beardShine] = hairs[p.beardColour || hairColour] || [];
    const [hatColour, hat] = (p.hat || " ").split(/ (.*)/), cloth = inks[p.top];
    ctx.save();
    ctx.scale(size / 200, size / 200);
    ctx.lineCap = ctx.lineJoin = "round";
    const fill = (color, draw) => { ctx.beginPath(); draw(); ctx.fillStyle = color; ctx.fill(); };
    const line = (color, width, draw) => { ctx.beginPath(); draw(); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke(); };
    const oval = (x, y, rx, ry, turn = 0) => ctx.ellipse(x, y, rx, ry, turn, 0, 7);
    const dot = (color, x, y, rx, ry = rx, turn = 0) => fill(color, () => oval(x, y, rx, ry, turn));
    const path = text => new Path2D(text);
    const shape = (color, text) => { ctx.fillStyle = color; ctx.fill(path(text)); };
    const stroke = (color, width, text) => { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke(path(text)); };
    const both = draw => { draw(1); ctx.save(); ctx.translate(200, 0); ctx.scale(-1, 1); draw(-1); ctx.restore(); };

    if (p.is) GuessWhichCreatures.figure({ ctx, p, dot, shape, stroke, both, line, darker, path, inks, hairs });
    else person();
    function person() {
    // Hair behind the head.
    if (style === "long") {
      shape(hair, "M52 100C40 40 160 40 148 100C150 130 160 150 158 178C140 190 60 190 42 178C40 150 50 130 52 100Z");
      both(() => stroke(shine, 4, "M56 118C54 140 50 154 52 172"));
    }
    if (style === "bob") shape(hair, "M54 100C46 42 154 42 146 100L152 142C140 154 124 150 118 146L82 146C76 150 60 154 48 142Z");
    if (style === "afro") {
      for (let i = 0; i < 14; i++) dot(hair, 100 + Math.cos(i * .449) * 48, 82 + Math.sin(i * .449) * 42, 22);
      dot(hair, 100, 82, 52);
    }
    if (style === "curls") for (let i = 0; i < 11; i++) {
      const a = Math.PI * (.86 + i * .128), low = p.who === "woman" ? 1.16 : 1;
      dot(i % 2 ? hair : darker(hair, .9), 100 + Math.cos(a) * 47, 98 + Math.sin(a) * 46 * (Math.sin(a) > 0 ? low : 1), 17);
    }
    if (style === "curls" && p.who === "woman") both(() => { dot(hair, 52, 122, 17); dot(darker(hair, .9), 54, 142, 15); });
    if (style === "bun") { dot(hair, 100, 44, 22); stroke(shine, 4, "M88 40C94 32 106 32 112 40"); dot(hair, 100, 88, 48, 42); }
    if (style === "ponytail") { shape(hair, "M132 58C176 44 190 96 166 142C164 120 156 98 136 88Z"); stroke(shine, 4, "M148 66C168 76 170 100 166 120"); dot(inks.red, 138, 70, 7, 10, .4); dot(hair, 100, 90, 46, 42); }
    if (style === "plaits") both(() => {
      for (let i = 0; i < 5; i++) dot(i % 2 ? shine : hair, 50 - i, 112 + i * 14, 11 - i, 10);
      dot(inks.red, 45, 170, 8, 5);
      dot(hair, 44, 180, 7, 9);
    });

    // Shoulders and neck.
    shape(cloth, "M14 200C18 170 58 162 80 154L120 154C142 162 182 170 186 200Z");
    shape(darker(cloth, .86), "M14 200C16 184 26 176 40 170C38 180 36 190 36 200ZM186 200C184 184 174 176 160 170C162 180 164 190 164 200Z");
    shape(shade, "M82 136L118 136L119 160C112 170 88 170 81 160Z");
    if (p.tie || p.bowtie) {
      both(() => shape("#ffffff", "M80 152L100 170L84 182L72 158Z"));
      both(() => stroke("#d8d2c4", 1.5, "M80 152L100 170L84 182"));
    } else if (!p.scarf) stroke(darker(cloth, .72), 4, "M79 156C88 172 112 172 121 156");
    if (p.tie) shape(inks[p.tie], "M93 168L107 168L104 178L110 200L90 200L96 178Z");
    if (p.necklace) for (let i = 0; i < 9; i++) dot(i % 2 ? "#fffaf0" : "#ffe6a6", 76 + i * 6, 162 + Math.sin(i / 8 * Math.PI) * 16, 4);

    // Ears and head.
    if (hat !== "headscarf") both(() => { dot(skin, 60, 106, 9, 12); dot(shade, 60, 107, 4.5, 7); });
    const head = path(p.who === "man" ? "M61 94C60 68 76 54 100 54C124 54 140 68 139 94C139 112 136 127 127 138C118 149 110 152 100 152C90 152 82 149 73 138C64 127 61 112 61 94Z" :
      "M62 94C61 68 77 54 100 54C123 54 139 68 138 94C138 112 132 128 121 139C113 148 107 152 100 152C93 152 87 148 79 139C68 128 62 112 62 94Z");
    ctx.fillStyle = skin;
    ctx.fill(head);
    ctx.save();
    ctx.clip(head);
    ctx.globalAlpha = .38;
    shape(shade, "M118 50C142 76 140 128 104 154L150 154L150 50Z");
    ctx.globalAlpha = 1;
    if (p.beard === "beard") {
      shape(beardInk, "M56 104C66 108 68 120 78 122C88 114 112 114 122 122C132 120 134 108 144 104L148 160L52 160Z");
      stroke(beardShine, 2.5, "M70 132C74 140 78 144 84 146M130 132C126 140 122 144 116 146M100 142L100 149");
    }
    ctx.restore();
    if (p.beard === "beard") shape(beardInk, "M66 124C72 146 84 158 100 159C116 158 128 146 134 124L128 140C118 150 82 150 72 140Z");

    // Cheeks, freckles, lines and marks.
    ctx.globalAlpha = .15;
    both(() => dot(p.skin > 3 ? "#d0523a" : "#ff7d74", 74, 118, 8, 5.5));
    ctx.globalAlpha = 1;
    if (p.freckles) both(() => [[70,112],[76,115],[71,118],[80,111]].forEach(([x, y]) => dot(darker(shade, .82), x, y, 1.6)));
    if (p.old) both(() => { stroke(darker(shade, .92), 1.8, "M64 98L69 100M65 105L70 104"); stroke(darker(shade, .92), 1.8, "M80 122C78 126 78 128 79 131"); });
    if (p.old && !p.hat) stroke(darker(shade, .92), 1.8, "M88 74C96 72 104 72 112 74");
    if (p.mole) dot("#4a2a1c", 118, 124, 2.2);

    // Mouth, then a moustache over it.
    const lip = p.lipstick ? "#c81e4a" : p.skin > 3 ? "#7d2f2a" : "#b8483f", bite = "#6b1f2a";
    if (p.mouth === "smile") {
      shape("#fbf6ee", "M84 126C92 129.5 108 129.5 116 126C112 136 88 136 84 126Z");
      stroke(lip, p.lipstick ? 4 : 2.6, "M82 124.5C92 129 108 129 118 124.5");
      stroke(lip, p.lipstick ? 4 : 2, "M86 129.5C92 137.5 108 137.5 114 129.5");
    } else if (p.mouth === "grin") {
      shape("#ffffff", "M78 122C90 127 110 127 122 122C120 142 80 142 78 122Z");
      stroke("#d9d4cc", 1.2, "M89 126L90 136M100 127L100 138M111 126L110 136M80 130C92 134 108 134 120 130");
      stroke(lip, 2.8, "M78 122C90 127 110 127 122 122C120 142 80 142 78 122Z");
    } else if (p.mouth === "tongue") {
      shape(bite, "M83 124C92 128 108 128 117 124C116 138 84 138 83 124Z");
      shape("#ff7d96", "M92 131C96 129 106 129 110 131C111 144 108 148 101 148C94 148 91 144 92 131Z");
      stroke("#d8506e", 1.8, "M101 133L101 142");
    } else if (p.mouth === "shocked") {
      dot(bite, 100, 131, 8, 10);
      dot("#ff7d96", 100, 137, 5, 3.5);
    } else if (p.mouth === "sad") stroke(lip, 4, "M86 134C94 126 106 126 114 134");
    else stroke(lip, p.lipstick ? 6 : 4, "M88 130C96 132.5 104 132.5 112 129");
    if (p.beard === "moustache" || p.beard === "beard") shape(p.beard === "beard" ? beardShine : beardInk, "M100 118C92 113 80 116 74 126C84 124 94 128 100 123C106 128 116 124 126 126C120 116 108 113 100 118Z");
    if (p.beard === "goatee") {
      shape(beardInk, "M89 141C96 138 104 138 111 141C112 154 106 161 100 162C94 161 88 154 89 141Z");
      shape(beardInk, "M100 119C94 116 86 118 82 124C90 123 96 125 100 122C104 125 110 123 118 124C114 118 106 116 100 119Z");
    }

    // Nose, eyes and brows.
    shape(shade, "M101 92C102 101 110 110 108 115C105 119 96 119 92 115C97 115.5 101 113 100 107C99 102 99 97 101 92Z");
    const shades = (p.glasses || "").includes("sunglasses");
    if (!shades) both(side => {
      // Almond eyes with a heavy upper lid. Someone shocked opens them wide.
      ctx.save();
      if (p.mouth === "shocked") { ctx.translate(0, -48); ctx.scale(1, 1.48); }
      const eye = path("M72 100.5C76 92.5 88 92 92.5 101C88 106 77 106 72 100.5Z");
      ctx.fillStyle = "#f7f4f2";
      ctx.fill(eye);
      ctx.save();
      ctx.clip(eye);
      dot(darker(eyeInks[p.eyes], .6), 82 + side * .8, 99.4, 5.9);
      dot(eyeInks[p.eyes], 82 + side * .8, 99.8, 5);
      dot("#0d0a10", 82 + side * .8, 99.4, 2.4);
      shape("#00000038", "M70 90H94V96.5H70Z");
      ctx.restore();
      dot("#ffffff", 80 + side * 1.6, 97.6, 1.3);
      stroke("#1d1519", p.who === "woman" ? 3 : 2.2, "M71.5 100.5C76 92 88 91.5 93 101");
      if (p.who === "woman") stroke("#1d1519", 2.4, "M72 100L67.5 95.5");
      stroke(shade, 1.6, "M75.5 107.5C79 109.5 85 109.5 89 107.5");
      ctx.restore();
    });
    const brow = p.hair ? darker(hair, hairColour === "white" || hairColour === "grey" ? .8 : .85) : p.beardColour ? darker(beardInk, .8) : "#2b2635";
    both(() => stroke(brow, p.who === "man" ? 5 : 3.4, p.mouth === "sad" ? "M71 90C78 86 86 82 91 82.5" : p.mouth === "shocked" ? "M71 82C77 76 87 76 92 81" : "M70.5 89C77 83.5 86 84 92 87.5"));

    // Hair in front.
    const cap = "M58 100C52 40 148 40 142 100C140 92 138 84 134 80";
    if (["long", "afro", "ponytail", "plaits", "bun"].includes(style)) {
      shape(hair, cap + "C120 78 106 72 100 64C94 72 80 78 66 80C62 84 60 92 58 100Z");
      stroke(shine, 3.5, "M72 66C80 58 90 54 98 55M126 68C120 60 112 56 106 55");
    } else if (style === "bob") {
      shape(hair, "M56 108C50 38 150 38 144 108C142 96 140 90 138 84L62 84C60 90 58 96 56 108Z");
      stroke(shine, 3.5, "M72 62C84 52 116 52 128 62M80 70L79 81M100 68L100 81M120 70L121 81");
    } else if (style === "short") {
      shape(hair, cap + "C126 70 112 72 96 68C84 66 74 72 66 82C62 86 60 92 58 100Z");
      stroke(shine, 3.5, "M74 64C84 54 104 52 118 58");
    } else if (style === "curls") {
      for (let i = 0; i < 7; i++) dot(i % 2 ? darker(hair, .9) : hair, 66 + i * 11.4, 72 - Math.sin(i / 6 * Math.PI) * 13, 13);
      for (let i = 0; i < 5; i++) stroke(shine, 2.6, `M${70 + i * 14} ${64 - Math.sin((i + .5) / 5 * Math.PI) * 13}c3 -5 9 -5 11 0`);
    } else if (style === "quiff") {
      shape(hair, "M58 100C54 74 62 62 74 58C78 34 126 22 142 44C146 56 140 60 140 66C146 78 144 90 142 100C140 90 138 82 132 78C112 84 90 78 78 70C68 78 62 88 58 100Z");
      stroke(shine, 4, "M84 58C94 42 118 36 132 46M92 66C104 58 120 56 132 60");
    } else if (style === "spiky") {
      shape(hair, "M58 98C54 84 54 74 58 64L48 56L64 52L60 36L78 44L84 24L98 40L112 22L120 42L140 34L136 52L152 56L142 66C146 76 146 86 142 98C140 88 138 82 132 78L120 84L110 74L98 83L88 74L76 83L68 78C62 84 60 90 58 98Z");
      stroke(shine, 3.2, "M72 60L76 50M94 54L97 44M116 56L118 46M132 62L138 54");
    } else if (style === "mohawk") {
      shape(darker(skin, .82), "M60 92C58 58 80 53 100 53C120 53 142 58 140 92C136 76 124 70 100 70C76 70 64 76 60 92Z");
      shape(hair, "M84 74C72 40 82 10 100 6C118 10 128 40 116 74C108 68 92 68 84 74Z");
      stroke(shine, 4, "M92 60C86 40 90 24 98 16M108 60C114 40 110 26 104 18");
    }
    if (p.bald) { ctx.globalAlpha = .55; stroke("#ffffff", 5, "M78 70C82 64 88 61 94 60"); ctx.globalAlpha = 1; }

    if (p.earrings) both(() => { dot(inks[p.earrings], 57, 123, 5.5); dot("#ffffff90", 55.5, 121, 1.8); });

    // Glasses.
    if (p.glasses) {
      const [colour, kind] = p.glasses.split(" "), ink = inks[colour];
      if (kind === "sunglasses") {
        both(() => { shape(ink, "M65 90C74 87 88 87 96 90C97 106 90 113 81 113C71 113 65 105 65 90Z"); stroke("#ffffff70", 4, "M72 95L78 104"); });
      } else both(() => {
        ctx.fillStyle = "#ffffff2e";
        const lens = kind === "round" ? "M66.5 100A15.5 15.5 0 1 1 97.5 100A15.5 15.5 0 1 1 66.5 100Z" : "M66 88L97 88L95 110C95 113 93 114 90 114L73 114C70 114 68 113 68 110Z";
        ctx.fill(path(lens));
        stroke(ink, 4, lens);
        stroke("#ffffffb0", 2.4, "M73 98L79 91");
      });
      stroke(ink, 4, "M96 97C98 95 102 95 104 97");
      both(() => stroke(ink, 4, "M66 97L59 99"));
    }

    // Neckwear.
    if (p.bowtie) {
      const ink = inks[p.bowtie];
      both(() => shape(ink, "M100 170C88 158 78 158 76 161C74 168 74 176 76 183C80 186 90 182 100 172Z"));
      both(() => stroke(darker(ink, .75), 2, "M94 171L82 167M94 173L83 177"));
      dot(darker(ink, .8), 100, 171, 6, 7);
    }
    if (p.scarf) {
      const ink = inks[p.scarf];
      shape(ink, "M64 146C76 160 124 160 136 146C146 156 144 170 134 174C112 182 88 182 66 174C56 170 54 156 64 146Z");
      shape(darker(ink, .85), "M112 172L134 168L140 200L116 200Z");
      stroke(darker(ink, .75), 2.6, "M66 158C84 170 116 170 134 158M72 168C88 175 108 176 124 172");
    }

    // Hats go on last.
    const ink = inks[hatColour];
    if (hat === "beret") {
      shape(ink, "M50 72C40 44 78 26 112 32C144 36 156 54 146 70C126 60 80 60 50 72Z");
      stroke(darker(ink, .7), 5, "M54 72C82 60 118 60 144 70");
      stroke(ink, 5, "M104 32C104 26 108 23 112 22");
      stroke("#ffffff50", 4, "M70 48C80 40 92 38 102 39");
    } else if (hat === "sunhat") {
      dot(darker(ink, .82), 100, 70, 84, 17);
      dot(ink, 100, 67, 84, 16);
      shape(ink, "M62 66C62 34 78 24 100 24C122 24 138 34 138 66C124 72 76 72 62 66Z");
      shape(inks.blue, "M61 58C80 66 120 66 139 58L138 68C122 74 78 74 62 68Z");
      stroke("#ffffff60", 3, "M74 46C78 38 84 34 92 33M30 66C42 60 50 58 58 57");
      dot("#ffffff", 128, 60, 8); dot(inks.orange, 128, 60, 3.5);
    } else if (hat === "cap") {
      shape(ink, "M58 78C54 40 78 30 100 30C122 30 146 40 142 78C124 70 76 70 58 78Z");
      shape(darker(ink, .72), "M54 78C70 64 130 64 146 78C150 88 142 90 134 86C114 78 86 78 66 86C58 90 50 88 54 78Z");
      stroke(darker(ink, .8), 2.5, "M100 30L100 68M78 34C72 46 70 58 71 71M122 34C128 46 130 58 129 71");
      dot(darker(ink, .72), 100, 30, 5, 3.5);
      dot("#ffffff", 100, 54, 9); shape(ink, "M100 47l2 5 5 .3-4 3.4 1.4 5-4.4-2.8-4.4 2.8 1.4-5-4-3.4 5-.3Z");
    } else if (hat === "top hat") {
      dot(darker(ink, .7), 100, 66, 66, 13);
      shape(ink, "M66 64C70 40 64 16 62 6C80 0 120 0 138 6C136 16 130 40 134 64C120 70 80 70 66 64Z");
      dot(darker(ink, 1.15), 100, 6, 38, 6);
      shape(inks.yellow, "M66 48C80 54 120 54 134 48L134 60C120 66 80 66 66 60Z");
      stroke("#ffffff50", 5, "M76 14C78 26 79 34 78 44");
    } else if (hat === "cowboy hat") {
      shape(darker(ink, .75), "M14 58C22 78 60 84 100 80C140 84 178 78 186 58C172 66 150 66 138 64L62 64C50 66 28 66 14 58Z");
      shape(ink, "M60 66C62 34 72 20 84 24C92 27 95 32 100 32C105 32 108 27 116 24C128 20 138 34 140 66C122 74 78 74 60 66Z");
      shape(darker(ink, .55), "M60 58C80 66 120 66 140 58L140 67C122 75 78 75 60 67Z");
      dot(inks.yellow, 100, 67, 5);
      stroke("#ffffff40", 4, "M74 48C76 38 78 34 82 32");
    } else if (hat === "flat cap") {
      shape(ink, "M52 76C46 48 74 34 104 36C134 36 154 50 150 72C130 64 80 64 52 76Z");
      shape(darker(ink, .72), "M50 78C58 66 96 60 122 68C114 78 74 84 54 86C48 86 47 82 50 78Z");
      stroke(darker(ink, .82), 2, "M72 44C80 52 84 58 86 66M96 37C102 46 106 56 108 64M122 39C126 48 130 56 132 65M58 58C88 48 120 48 148 58");
    } else if (hat === "beanie") {
      dot("#ffffff", 100, 22, 13);
      for (let i = 0; i < 8; i++) dot("#ffe9d2", 100 + Math.cos(i * .785) * 10, 22 + Math.sin(i * .785) * 10, 4);
      shape(ink, "M58 76C54 42 78 30 100 30C122 30 146 42 142 76Z");
      stroke(darker(ink, .82), 3, "M76 38C71 48 70 58 71 66M92 32L91 64M108 32L109 64M124 38C129 48 130 58 129 66");
      shape(darker(ink, .8), "M54 66C70 60 130 60 146 66C149 74 148 80 146 84C130 78 70 78 54 84C52 80 51 74 54 66Z");
    } else if (hat === "turban") {
      shape(ink, "M54 86C40 46 70 22 100 22C130 22 160 46 146 86C132 70 116 62 100 58C84 62 68 70 54 86Z");
      stroke(darker(ink, .74), 3.5, "M54 78C64 60 82 50 112 40M50 64C62 48 80 38 104 30M146 78C136 60 118 50 88 40M150 64C138 50 126 40 112 34");
      dot(inks.yellow, 100, 52, 6, 8); dot("#ffffff", 100, 50, 2.5, 3);
    } else if (hat === "headband") {
      shape(ink, "M57 84C64 66 82 58 100 58C118 58 136 66 143 84L142 70C132 54 118 47 100 47C82 47 68 54 58 70Z");
      dot(darker(ink, .85), 124, 53, 9, 7, .5); dot(ink, 136, 46, 8, 5, -.6); dot(ink, 134, 60, 8, 5, .9);
    } else if (hat === "headscarf") {
      ctx.fillStyle = ink;
      ctx.fill(path("M100 40C58 40 46 76 48 106C48 140 40 160 34 176C60 196 140 196 166 176C160 160 152 140 152 106C154 76 142 40 100 40ZM100 68C124 68 136 84 135 104C134 128 120 148 100 148C80 148 66 128 65 104C64 84 76 68 100 68Z"), "evenodd");
      stroke(darker(ink, .78), 3, "M64 92C68 70 84 62 100 62C116 62 132 70 136 92M58 150C80 176 118 176 146 158M54 166C80 188 120 186 148 170");
      stroke("#ffffff55", 4, "M66 64C74 54 86 49 98 48");
    }
    }
    ctx.restore();

    // One lamp from the left: the far side falls into cool shadow with a hard edge, as in a printed poster.
    ctx.save();
    ctx.scale(size / 200, size / 200);
    ctx.globalCompositeOperation = "source-atop";
    const fall = ctx.createLinearGradient(40, 60, 175, 130);
    fall.addColorStop(0, "#ffe8c81c");
    fall.addColorStop(.35, "#12123a00");
    fall.addColorStop(1, "#12123a66");
    ctx.fillStyle = fall;
    ctx.fillRect(0, 0, 200, 200);
    shape("#10103430", "M108 0C122 40 112 78 119 100C124 122 110 146 112 160C118 176 124 188 122 200H200V0Z");
    const floor = ctx.createLinearGradient(0, 140, 0, 200);
    floor.addColorStop(0, "#0b0c1c00");
    floor.addColorStop(1, "#0b0c1c3c");
    ctx.fillStyle = floor;
    ctx.fillRect(0, 140, 200, 60);
    ctx.restore();

    // The wall behind, in the person's own colour, then the person, then a rim of that colour along their lit side.
    const [light, deep] = backs[p.back], wall = page.createRadialGradient(size * .36, size * .4, 0, size * .42, size * .45, size * .86);
    wall.addColorStop(0, light);
    wall.addColorStop(1, deep);
    page.fillStyle = wall;
    page.fillRect(0, 0, size, size);
    const rim = sheet(), edge = rim.getContext("2d");
    edge.drawImage(figure, 0, 0);
    edge.globalCompositeOperation = "source-in";
    edge.fillStyle = "#fff4dc";
    edge.fillRect(0, 0, size, size);
    edge.globalCompositeOperation = "destination-out";
    edge.drawImage(figure, size * .011, size * .006);
    page.drawImage(figure, 0, 0);
    page.globalAlpha = .6;
    page.drawImage(rim, 0, 0);
    page.globalAlpha = 1;
  }

  const pictures = {};
  // A picture address for a page. Each face is only drawn once.
  function picture(id) {
    const key = pack + id;
    if (!pictures[key]) {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 320;
      paint(canvas.getContext("2d"), id, 320);
      pictures[key] = canvas.toDataURL("image/png");
    }
    return pictures[key];
  }
  return { people, paint, picture, use, get pack() { return pack; }, count:people.length };
})();
