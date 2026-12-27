// Run with npm run tv-remote. Checks every screen as a sofa sees it: 1920x1080 at the TV level and a remote with
// arrows, OK and Back. Each button must be reachable by arrows and show that it is chosen, words must be big
// enough, and nothing may sit in the outer 2% that some TVs cut off.
//   --report   list what is small or near the edge instead of stopping at it
const { chromium } = require("./browser.cjs");
const { pathToFileURL } = require("node:url");
const path = require("node:path"), assert = require("node:assert/strict");
const report = process.argv.includes("--report");
const exe = process.argv.indexOf("--browser");
const people = [2,6,4,4,4,1,1,4,8], bots = [null,null,null,null,null,true,null,[1,2,3],[1,2,3,4,5,6,7]];

// Follows every arrow from every button it can get to, the way a patient thumb would.
function look() {
  const root = document.querySelector("dialog[open]") || document.querySelector("main .op-takeover, main .op-sheet") || document.querySelector("main");
  const usable = [...root.querySelectorAll("button:enabled,input:not([hidden])")].filter(b => b.getClientRects().length && getComputedStyle(b).visibility !== "hidden");
  const name = b => (b.innerText || b.getAttribute("aria-label") || b.id || b.className).trim().replace(/\s+/g, " ").slice(0, 40);
  const first = document.activeElement, seen = new Set(), queue = [], plain = [];
  // Nothing is chosen while the computers play. The first arrow then picks a button.
  if (first === document.body) document.body.dispatchEvent(new KeyboardEvent("keydown", { key:"ArrowDown", bubbles:true, cancelable:true }));
  if (root.contains(document.activeElement) && document.activeElement !== root) queue.push(document.activeElement);
  while (queue.length) {
    const from = queue.pop();
    if (seen.has(from)) continue;
    seen.add(from);
    for (const key of ["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"]) {
      from.focus({ preventScroll:true });
      from.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles:true, cancelable:true }));
      const to = document.activeElement;
      if (to && to !== from && !seen.has(to) && usable.includes(to)) queue.push(to);
    }
  }
  for (const b of usable) {
    if (!seen.has(b)) continue;
    b.focus({ preventScroll:true });
    // A card shows it on its picture.
    if (![b, ...b.children].some(x => getComputedStyle(x).outlineStyle !== "none" || getComputedStyle(x).boxShadow !== "none")) plain.push(name(b));
  }
  first?.focus();
  const small = new Map(), edge = new Set(), W = innerWidth, H = innerHeight;
  const words = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (words.nextNode()) {
    const node = words.currentNode, el = node.parentElement, text = node.nodeValue.trim();
    if (!text || el.closest("script,style,[hidden],[aria-hidden=true],.sr-only") || !el.getClientRects().length) continue;
    const style = getComputedStyle(el), range = document.createRange();
    if (style.visibility === "hidden" || Number(style.opacity) < .1) continue;
    range.selectNodeContents(node);
    const r = range.getBoundingClientRect();
    if (!r.width || r.bottom < 0 || r.top > H || r.width < 3) continue;
    const size = parseFloat(style.fontSize) * (el.getBoundingClientRect().width / (el.offsetWidth || el.getBoundingClientRect().width || 1));
    if (size < 18.4 && !el.closest(".bf-cell")) small.set(text.slice(0, 40), Math.round(size * 10) / 10);
    if (r.left < W * .02 || r.right > W * .977 || r.top < H * .023 || r.bottom > H * .977) edge.add(text.slice(0, 40) + " " + [r.left, r.top, r.right, r.bottom].map(Math.round));
  }
  return { buttons:usable.length, start:first ? name(first) : "", lost:usable.filter(b => !seen.has(b)).map(name), plain, small:[...small], edge:[...edge],
    scroll:document.documentElement.scrollHeight - H, wide:document.documentElement.scrollWidth - W };
}

(async () => {
  const browser = await chromium.launch(exe > 0 ? { executablePath:process.argv[exe + 1] } : { channel:"msedge" });
  const page = await browser.newPage({ viewport:{ width:1920, height:1080 } }), errors = [], faults = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem("gamesboard:quality", "TV"));
  await page.goto(pathToFileURL(path.resolve("index.html")).href);
  await page.waitForFunction(() => document.activeElement?.matches(".tile"));
  const settled = async (ms = 900) => {
    await page.waitForFunction(() => !document.querySelector(".table-loading, canvas[data-warming]"));
    await page.waitForTimeout(ms);
  };
  const check = async name => {
    const x = await page.evaluate(look);
    const bad = [x.lost.length && "arrows cannot reach: " + x.lost.join(" | "), x.plain.length && "focus does not show on: " + x.plain.join(" | "),
      x.edge.length && "near the edge: " + x.edge.join(" | "), x.small.length && "small words: " + x.small.map(([t, n]) => t + " " + n).join(" | "),
      x.wide > 0 && "wider than the screen by " + x.wide].filter(Boolean);
    console.log(name.padEnd(24) + x.buttons + " buttons, starts on “" + x.start + "”" + (x.scroll > 0 ? ", scrolls " + x.scroll : "") + (bad.length ? "\n    " + bad.join("\n    ") : ""));
    if (bad.length) faults.push(name);
  };
  const key = async (k, ms = 200) => { await page.keyboard.press(k); await page.waitForTimeout(ms); };
  const remoteBack = code => page.evaluate(code => {
    const e = new KeyboardEvent("keydown", { key:"Unidentified", bubbles:true, cancelable:true });
    Object.defineProperty(e, "keyCode", { value:code });
    (document.activeElement || document.body).dispatchEvent(e);
  }, code);

  await settled();
  await check("Home");
  await page.evaluate(() => openSettings());
  await settled(300);
  await check("Settings");
  await remoteBack(10009);
  assert.equal(await page.locator("dialog[open]").count(), 0, "Samsung's Back closes a panel");
  for (let i = 0; i < 9; i++) {
    const name = await page.evaluate(i => gameTitle(i), i);
    // Pick the game and start it with OK alone, as a remote would.
    await page.evaluate(i => intro(i), i);
    await page.waitForFunction(() => document.querySelector(".setup"));
    await settled(400);
    await check(name + " setup");
    await page.evaluate(([n, b]) => start(n, !!b, Array.isArray(b) ? b : null), [people[i], bots[i]]);
    await page.waitForFunction(() => document.querySelector("main").dataset.table);
    await settled(1500);
    await check(name);
    await page.locator(".help-open").click();
    await check(name + " rules");
    await remoteBack(461);
    assert.equal(await page.locator("dialog[open]").count(), 0, "LG's Back closes the rules");
    // The browser's own Back steps out of the game and keeps the match.
    await key("ArrowRight");
    await page.goBack().catch(() => {});
    await page.waitForFunction(() => game === -1);
    await settled(300);
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("gamesboard:last-match")).game), i, name + " is kept for Continue");
  }
  assert.deepEqual(errors, []);
  await browser.close();
  if (faults.length && !report) throw new Error("Not ready for a sofa: " + faults.join(", "));
  console.log(faults.length ? faults.length + " screens to look at" : "Every screen works with a remote");
})().catch(error => { console.error(error); process.exit(1); });
