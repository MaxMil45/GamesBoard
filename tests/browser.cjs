// The browser the checks use. They play without the pauses between turns, unless a check asks for them:
// tests/beat.cjs looks at the pauses themselves.
const { chromium } = require("playwright");
const quick = () => { try { localStorage.getItem("gamesboard:pace") ?? localStorage.setItem("gamesboard:pace", "off"); } catch {} };
exports.chromium = { ...chromium, launch:async options => {
  const browser = await chromium.launch(options), context = browser.newContext.bind(browser), page = browser.newPage.bind(browser);
  browser.newContext = async settings => { const made = await context(settings); await made.addInitScript(quick); return made; };
  browser.newPage = async settings => { const made = await page(settings); await made.addInitScript(quick); return made; };
  return browser;
} };
