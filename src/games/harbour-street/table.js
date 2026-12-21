// Printed chart and painted wooden miniatures for the Harbour Street board.
function harbourTable(lots, colors, onPick, onLost) {
  return GamesBoardTable.createBoard({
    spaces: lots, colors, onPick, onLost,
    surface, face, decorate, building,
    // The loose dice are for play between bids. Never advance the match RNG.
    onDice: roll => {
      const values = Array.from({ length: 2 }, () => 1 + Math.floor(Math.random() * 6));
      roll(values);
      $.querySelector(".hs-inspect").innerHTML =
        `<b>Practice roll · ${values.join(" + ")}</b><span>Dice do not affect the auction</span>`;
    },
  });

  function surface({ print }) {
    return print(1536, 1536, ctx => {
      const sea = ctx.createRadialGradient(768, 680, 70, 768, 768, 950);
      sea.addColorStop(0, "#43a7ac");
      sea.addColorStop(.55, "#167482");
      sea.addColorStop(1, "#0e394c");
      ctx.fillStyle = sea;
      ctx.fillRect(0, 0, 1536, 1536);
      for (let i = 0; i < 1300; ++i) {
        const x = Math.random() * 1536, y = Math.random() * 1536;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + 10, y + 6, x + 20, y);
        ctx.quadraticCurveTo(x + 30, y + 6, x + 40, y);
        ctx.strokeStyle = i % 2 ? "#98eeda45" : "#003e562e";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.strokeStyle = "#f6d48c";
      ctx.lineWidth = 3;
      ctx.strokeRect(14, 14, 1508, 1508);
      ctx.setLineDash([12, 9]);
      ctx.beginPath();
      ctx.roundRect(166, 166, 1204, 1204, 310);
      ctx.stroke();
      ctx.setLineDash([]);
      for (const x of [148, 1388]) for (const y of [148, 1388]) {
        ctx.save();
        ctx.translate(x, y);
        ctx.beginPath();
        ctx.arc(0, 0, 69, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 8; ++i) {
          ctx.rotate(Math.PI / 4);
          const r = i % 2 ? 92 : 53;
          for (const sign of [-1, 1]) {
            ctx.fillStyle = sign === 1 ? "#ffe2a1" : "#bb853e";
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(sign * 11, -15);
            ctx.lineTo(0, -r);
            ctx.fill();
          }
        }
        ctx.restore();
      }
      ctx.textAlign = "center";
      ctx.font = "bold 77px Georgia";
      ctx.fillStyle = "#104058";
      ctx.fillText("Harbour Street", 768, 1004);
      ctx.fillStyle = "#fff1c7";
      ctx.fillText("Harbour Street", 768, 997);
      ctx.font = "bold 22px Segoe UI";
      ctx.fillStyle = "#ffd082";
      ctx.fillText("—    W A T E R F R O N T    A U C T I O N S    —", 768, 1054);
    });
  }

  function face({ print }, lot, i) {
    return print(420, 348, (ctx, refresh) => {
      ctx.fillStyle = "#fff1cd";
      ctx.fillRect(0, 0, 420, 348);
      ctx.strokeStyle = "#c29454";
      ctx.lineWidth = 3;
      ctx.strokeRect(5, 5, 410, 338);
      ctx.textAlign = "center";
      ctx.fillStyle = "#805639";
      ctx.font = "bold 32px Segoe UI";
      ctx.fillText(String(i + 1).padStart(2, "0") + "   /   " +
        GamesBoardHarbour.districts[lot.district].toUpperCase(), 210, 50, 228);
      ctx.fillStyle = "#142f41";
      ctx.font = "bold 64px Georgia";
      ctx.fillText(lot.name, 210, 263, 378);
      ctx.font = "bold 40px Segoe UI";
      ctx.fillText("£" + lot.rent + " rent", 210, 317);
      const icon = new Image();
      icon.onload = () => { ctx.drawImage(icon, 64, 63, 292, 124); refresh(); };
      icon.src = "data:image/svg+xml," + encodeURIComponent(deedArt(lot)
        .replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="376" height="160" '));
    });
  }

  function building({ box }, parent) {
    box(parent, "#ffdf90", .57, .55, .44, 0, .275, 0, .025);
    for (const x of [-.15, .15]) {
      box(parent, "#9a3426", .35, .09, .56, x, .62, 0, .02).rotation.z = -Math.sign(x) * .54;
      box(parent, "#103345", .12, .18, .025, x, .31, .23);
    }
    box(parent, "#783125", .1, .28, .12, .18, .7, -.1);
  }

  function decorate(kit) {
    const { scene, group, disc, mesh, box } = kit;
    const island = group(scene, -.44, .03, -.18);
    const cream = "#fff0c9", red = "#cc3d24", navy = "#183044";
    disc(island, "#98decd", 1.37, .024, 0, .012, 0, 1.31, 15).scale.z = .68;
    disc(island, "#e8b86d", 1.23, .15, 0, .09, 0, 1.1, 12).scale.z = .65;
    for (let i = 0; i < 15; i++) {
      const a = i * Math.PI * 2 / 15;
      const rock = mesh(island, new TableThree.DodecahedronGeometry(.17 + (i % 4) * .043),
        ["#58606b", "#766f68", "#ad9781"][i % 3],
        Math.sin(a) * 1.04, .13, Math.cos(a) * .61);
      rock.rotation.y = i;
      rock.scale.y = .76;
    }
    const tower = group(island, -.24, .15, 0);
    disc(tower, navy, .55, .15, 0, .075, 0, .49);
    for (let i = 0; i < 5; i++) {
      disc(tower, i % 2 ? red : cream, .445 - i * .033, .32, 0, .31 + .32 * i, 0, .413 - i * .033);
      box(tower, navy, .096, .16, .06, 0, .31 + .32 * i, .427 - i * .033);
    }
    disc(tower, navy, .42, .09, 0, 1.8, 0);
    disc(tower, "#ffbd32", .245, .44, 0, 2.06, 0);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      disc(tower, navy, .02, .46, Math.sin(a) * .25, 2.06, Math.cos(a) * .25);
    }
    disc(tower, red, .42, .31, 0, 2.42, 0, .055);
    disc(tower, "#f7c15a", .06, .2, 0, 2.6, 0);
    const hut = group(island, .53, .16, -.07);
    hut.rotation.y = -.32;
    building(kit, hut);
    for (const [x, z, h] of [[-.81,-.21,.87], [-.87,.14,.58], [.86,-.27,.85]]) {
      disc(island, "#183d36", .08, .35, x, .29, z);
      disc(island, "#2b7050", .25, h, x, .42 + h / 2, z, 0, 8);
    }
    for (const [x, z, size, color] of [[1.52,.45,.94,red], [-1.76,.68,.68,"#e69219"]]) {
      const boat = group(scene, x, .05, z);
      boat.scale.setScalar(size);
      boat.rotation.y = x * .28;
      disc(boat, cream, .77, .025, 0, 0, 0).scale.z = .37;
      disc(boat, navy, .39, .22, 0, .13, 0, .62, 12).scale.z = .41;
      disc(boat, color, .61, .08, 0, .26, 0).scale.z = .41;
      disc(boat, navy, .022, 1.26, 0, .91, 0);
      for (const sign of [-1, 1]) {
        const sail = disc(boat, sign > 0 ? color : cream, .31, sign > 0 ? .81 : 1.07,
          sign * .17, sign > 0 ? .8 : .92, 0, 0, 3);
        sail.scale.z = .3;
        sail.rotation.z = sign * .27;
      }
    }
  }
}
