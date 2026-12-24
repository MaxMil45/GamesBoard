// Fills in what the oldest supported browser lacks: Chromium 85, on Samsung TVs from 2022.
// Everything here is skipped where the browser already has it. Loaded before any other script.
(() => {
  const add = (target, name, value) => {
    if (!(name in target)) Object.defineProperty(target, name, { value, writable:true, configurable:true });
  };
  const at = function (n) {
    n = Math.trunc(n) || 0;
    return this[n < 0 ? this.length + n : n];
  };
  add(Array.prototype, "at", at);
  add(String.prototype, "at", at);
  add(Array.prototype, "findLast", function (test, self) {
    for (let i = this.length - 1; i >= 0; i--) if (test.call(self, this[i], i, this)) return this[i];
  });
  add(Array.prototype, "findLastIndex", function (test, self) {
    for (let i = this.length - 1; i >= 0; i--) if (test.call(self, this[i], i, this)) return i;
    return -1;
  });
  add(Array.prototype, "with", function (i, value) {
    const copy = [...this];
    copy[i < 0 ? copy.length + i : i] = value;
    return copy;
  });
  add(String.prototype, "replaceAll", function (from, to) {
    return from instanceof RegExp ? this.replace(from, to) : this.split(from).join(to);
  });
  add(Object, "hasOwn", (object, key) => Object.prototype.hasOwnProperty.call(object, key));
  // Matches are plain data, so this covers arrays, objects, maps, sets and dates.
  add(globalThis, "structuredClone", function clone(value) {
    if (!value || typeof value !== "object") return value;
    if (Array.isArray(value)) return value.map(clone);
    if (value instanceof Map) return new Map([...value].map(([k, v]) => [clone(k), clone(v)]));
    if (value instanceof Set) return new Set([...value].map(clone));
    if (value instanceof Date) return new Date(value);
    const copy = {};
    for (const key of Object.keys(value)) copy[key] = clone(value[key]);
    return copy;
  });
  add(Element.prototype, "replaceChildren", function (...nodes) {
    this.textContent = "";
    this.append(...nodes);
  });
  add(CanvasRenderingContext2D.prototype, "roundRect", function (x, y, w, h, radii = 0) {
    const r = Math.min(+(Array.isArray(radii) ? radii[0] : radii) || 0, Math.abs(w) / 2, Math.abs(h) / 2);
    this.moveTo(x + r, y);
    this.arcTo(x + w, y, x + w, y + h, r);
    this.arcTo(x + w, y + h, x, y + h, r);
    this.arcTo(x, y + h, x, y, r);
    this.arcTo(x, y, x + w, y, r);
    this.closePath();
  });

  // Colours blended from a team's or a space's own colour. The stylesheets use color-mix(), and where that is
  // missing they read ready-made blends such as --team-26-16303a, set here beside each --team.
  if (CSS.supports("color", "color-mix(in srgb, red, red)")) return;
  const blends = {
    tint:["9 #081b2a","34 #0d2231"],
    team:["12 #151b2c","12 #171a35","14 #0a1c2c","15 #122638","16 #0a1f2e","16 #0c0f1c","16 #102430","26 #061824","26 #16303a",
      "40 transparent","46 #0c0f1c","60 #1c2340","60 #ffffff22","70 #fff"],
    ink:["55 transparent"], fx:["55 transparent","70 transparent"], cat:["22 #131a36","60 #131a36","70 #fff"],
    band:["5 #080b14","8 #0f1526","16 #0b0e20","20 #101831","26 #1d2744","34 #10172b","45 #ffd9a0","52 #1a2140","55 #0d1120","62 #10142d","75 #fff"],
    glow:["50 transparent"],
  };
  const pen = document.createElement("canvas").getContext("2d"), known = new Map();
  function read(color) {
    if (!known.has(color)) {
      pen.fillStyle = "#000";
      pen.fillStyle = color;
      const text = pen.fillStyle;
      known.set(color, text[0] === "#" ? [1, 3, 5].map(i => parseInt(text.slice(i, i + 2), 16)).concat(1) : text.match(/[\d.]+/g).map(Number));
    }
    return known.get(color);
  }
  function blend(color, share, base) {
    const a = read(color), b = base === "transparent" ? [0, 0, 0, 0] : read(base), alpha = a[3] * share + b[3] * (1 - share);
    const mixed = [0, 1, 2].map(i => alpha ? Math.round((a[i] * a[3] * share + b[i] * b[3] * (1 - share)) / alpha) : 0);
    return "rgba(" + mixed + "," + +alpha.toFixed(3) + ")";
  }
  function dye(node) {
    const style = node.style;
    for (const name in blends) {
      const color = style.getPropertyValue("--" + name).trim();
      if (!color || style.getPropertyValue("--" + name + "-of") === color) continue;
      style.setProperty("--" + name + "-of", color);
      for (const recipe of blends[name]) {
        const [percent, base] = recipe.split(" "), value = blend(color, percent / 100, base);
        style.setProperty("--" + name + "-" + percent + "-" + base.replace("#", ""), value);
        // The takeover's glow is itself a blend of the city's colour.
        if (name === "band" && percent === "45") style.setProperty("--glow-50-transparent", blend(value, .5, "transparent"));
      }
    }
  }
  const styled = '[style*="--"]';
  new MutationObserver(changes => {
    for (const { type, target, addedNodes } of changes) {
      if (type === "attributes") dye(target);
      else for (const node of addedNodes) if (node.nodeType === 1) {
        if (node.matches(styled)) dye(node);
        node.querySelectorAll(styled).forEach(dye);
      }
    }
  }).observe(document.documentElement, { subtree:true, childList:true, attributes:true, attributeFilter:["style"] });
})();
