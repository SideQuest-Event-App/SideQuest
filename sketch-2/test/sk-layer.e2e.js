// Sidekick inside the app (public/js/sklayer.js + sidekick.js's EMBED mode), in a real browser against the app
// running in this process (AI, places and voices off):
//
//  1. The Plan tab opens Sidekick in a layer over the app: no page load, the app stays loaded and hidden from taps.
//  2. Exit closes it, back on the same screen, still no page load.
//  3. A call: minimize tucks it under the app's "On call · <crew>  Return" bar (the call keeps running), the app works
//     under the bar, the Plan tab shows the live dot and brings the call back, and so does Return.
//  4. The phone's back button tucks a live call away (it doesn't end it); the call ending while tucked away removes the bar.
//  5. "See it in Sidequests" and "Back to SideQuest" inside the layer close it and go to that screen in the app.
//  6. No button anywhere has a gradient: the main buttons are solid violet.
//  7. Opened on its own (a shared /sk link), Sidekick is still a page of its own.
//
//   NODE_PATH=/opt/node-tools/node_modules node test/sk-layer.e2e.js

const fs = require("fs");
const os = require("os");
const path = require("path");
const net = require("net");
const assert = require("assert");
const { spawn } = require("child_process");
let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join("/opt/node-tools/node_modules", "playwright"))); }

const ROOT = path.join(__dirname, "..");
const DB = path.join(ROOT, "data", "db.json");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "sk-layer-"));
const SHOTS = process.env.LAYER_SHOTS || path.join(tmp, "shots");
fs.mkdirSync(SHOTS, { recursive: true });

let failures = 0;
async function test(name, fn) {
  try { await fn(); console.log(`PASS  ${name}`); } catch (err) { failures++; console.log(`FAIL  ${name}\n      ${err.stack || err.message}`); }
}
const freePort = () => new Promise((resolve) => { const s = net.createServer(); s.listen(0, () => { const p = s.address().port; s.close(() => resolve(p)); }); });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms, what) {
  const t0 = Date.now();
  let last;
  for (;;) {
    try { last = await fn(); if (last) return last; } catch (err) { last = err.message; }
    if (Date.now() - t0 > ms) throw new Error(`Timed out waiting for ${what} (last: ${JSON.stringify(last)})`);
    await wait(120);
  }
}

(async () => {
  const backup = fs.existsSync(DB) ? fs.readFileSync(DB) : null;
  const port = await freePort();
  const server = spawn(process.execPath, [path.join(ROOT, "server.js")], {
    env: { ...process.env, PORT: String(port), SIDEKICK_USAGE_FILE: path.join(tmp, "usage.json"), AI: "off", ANTHROPIC_API_KEY: "", SUPABASE_URL: "", SUPABASE_SECRET_KEY: "", SIDEKICK_PLACES_OFF: "1", SIDEKICK_ELEVENLABS_OFF: "1", SIDEKICK_STUN_URL: "off", SIDEKICK_THINK_REVEAL_MS: "0" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let log = "";
  server.stdout.on("data", (d) => (log += d));
  server.stderr.on("data", (d) => (log += d));
  const base = `http://localhost:${port}`;
  let browser;
  const errors = [];
  try {
    await until(() => fetch(`${base}/api/sk/nights`).then((r) => r.ok), 30000, "the server");
    browser = await chromium.launch();
    const phone = async () => {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(`${base}/?demo=1`);
      await page.waitForSelector(".tabs a[href^='/sk']", { timeout: 30000 });
      await page.evaluate(() => { window.__loaded = Date.now(); }); // gone if the page ever reloads
      return { ctx, page, f: page.frameLocator("#skFrame") };
    };
    const sameLoad = (page) => page.evaluate(() => typeof window.__loaded === "number");
    const layerVis = (page) => page.evaluate(() => { const l = document.getElementById("skLayer"); return l ? getComputedStyle(l).visibility : "none"; });
    // The Plan flow to a live call: who (the squad), nights, start
    const startCall = async (page, f) => {
      await page.click(".tabs a[href^='/sk']");
      await f.locator("#pfTitle").waitFor({ timeout: 15000 });
      await f.locator("#pfNext").click();
      await f.locator(".cal").waitFor();
      await f.locator("#pfNext").click();
      await f.locator("#pfLocChange").click();
      await f.locator('.chips[data-name="origin"] .chip[data-value="union"]').click();
      await f.locator("#pfStart").click();
      await f.locator("#minBtn").waitFor({ timeout: 20000 });
      await wait(800);
      if (await f.locator("#sheet .sheet-scrim").count()) await f.locator("#sheet .sheet-scrim").click({ position: { x: 10, y: 10 } });
      await until(async () => !(await f.locator("#sheet .sheet-scrim").count()), 3000, "the People sheet to close");
    };

    await test("1+2. The Plan tab opens Sidekick over the app with no page load, the app is hidden from taps, and Exit lands on the same screen", async () => {
      const { ctx, page, f } = await phone();
      const screen = await page.evaluate(() => SQ.u.screen);
      await page.click(".tabs a[href^='/sk']");
      await f.locator("#pfTitle").waitFor({ timeout: 15000 });
      assert.strictEqual((await f.locator("#pfTitle").innerText()).trim(), "Who's coming?");
      assert(await sameLoad(page), "the app didn't reload");
      assert.strictEqual(new URL(page.url()).pathname, "/sk", "the address shows Sidekick");
      assert.strictEqual(await page.evaluate(() => document.getElementById("screen").closest("[inert]") !== null), true, "the app under it is inert");
      const box = await page.$eval("#skLayer", (e) => { const r = e.getBoundingClientRect(); return [r.top, r.left, r.width, r.height, innerWidth, innerHeight]; });
      assert.deepStrictEqual(box.slice(0, 4), [0, 0, box[4], box[5]], "full screen");
      await page.screenshot({ path: path.join(SHOTS, "1-plan-in-app.png") });
      await f.locator("#pfExit").click();
      await page.waitForSelector("#skLayer", { state: "detached", timeout: 5000 });
      assert(await sameLoad(page), "Exit didn't reload the app");
      assert.strictEqual(await page.evaluate(() => SQ.u.screen), screen, "back on the same screen");
      assert.strictEqual(new URL(page.url()).pathname, "/");
      assert.strictEqual(await page.evaluate(() => document.querySelector("[inert]") === null), true, "the app takes taps again");
      await ctx.close();
    });

    await test("3. A call: minimize shows the On call bar over the working app, the Plan tab's live dot and Return bring it back; the call keeps running", async () => {
      const { ctx, page, f } = await phone();
      await startCall(page, f);
      const room = await f.locator("body").evaluate(() => location.pathname.split("/")[2]);
      assert(room, "the call has a room");
      await f.locator("#minBtn").click();
      await page.waitForSelector("#skBar");
      assert.strictEqual(await layerVis(page), "hidden", "the call is tucked away, not closed");
      assert(/On call · Friday Crew/.test(await page.textContent("#skBar")));
      assert.strictEqual(await page.evaluate(() => document.querySelector("[inert]") === null), true, "the app takes taps");
      const top = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--sq-top")));
      assert(top >= 44, `screens start below the bar (${top})`);
      assert.strictEqual(await page.getAttribute(".tabs a[href^='/sk']", "href"), `/sk/${room}`, "the Plan tab points at the call");
      assert(await page.locator(".tabs .live-dot").count(), "the Plan tab has the live dot");
      await page.screenshot({ path: path.join(SHOTS, "3-minimized.png") });
      // Using the app under the bar
      await page.evaluate(() => SQ.go("profile"));
      await until(() => page.evaluate(() => SQ.u.screen === "profile"), 3000, "Profile");
      // Still in the call (the frame never reloaded): Return
      await page.click("#skReturn");
      assert.strictEqual(await layerVis(page), "visible");
      assert.strictEqual(await page.locator("#skBar").count(), 0, "the bar goes");
      assert(await f.locator("#minBtn").isVisible(), "back on the call");
      assert.strictEqual(new URL(page.url()).pathname, `/sk/${room}`);
      // Minimize again, then the Plan tab brings it back
      await f.locator("#minBtn").click();
      await page.waitForSelector("#skBar");
      await page.click(".tabs a[href^='/sk']");
      assert.strictEqual(await layerVis(page), "visible", "the Plan tab returns to the call");
      assert(await sameLoad(page), "no page load the whole time");
      const info = await (await fetch(`${base}/api/sk/rooms/${room}/info`)).json();
      assert.strictEqual(info.status, "live", "the call is still live");
      await ctx.close();
    });

    await test("4. The back button tucks a live call away; the call ending while tucked away removes the bar", async () => {
      const { ctx, page, f } = await phone();
      await startCall(page, f);
      const room = await f.locator("body").evaluate(() => location.pathname.split("/")[2]);
      const me = await f.locator("body").evaluate((_, r) => JSON.parse(localStorage.getItem(`sk:${r}`)), room);
      await page.goBack();
      await page.waitForSelector("#skBar", { timeout: 5000 });
      assert.strictEqual(await layerVis(page), "hidden");
      assert.strictEqual((await (await fetch(`${base}/api/sk/rooms/${room}/info`)).json()).status, "live", "back didn't end the call");
      assert.strictEqual(new URL(page.url()).pathname, "/");
      const r = await fetch(`${base}/api/sk/rooms/${room}/end`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ p: me.person }) });
      assert.strictEqual(r.status, 200);
      await page.waitForSelector("#skBar", { state: "detached", timeout: 10000 });
      assert.strictEqual(await page.locator("#skLayer").count(), 0, "the layer is gone");
      assert(await sameLoad(page));
      await ctx.close();
    });

    await test("5. Links back into the app close the layer and go to that screen (See it in Sidequests, Back to SideQuest)", async () => {
      const { ctx, page, f } = await phone();
      await page.click(".tabs a[href^='/sk']");
      await f.locator("#pfTitle").waitFor({ timeout: 15000 });
      await f.locator("body").evaluate(() => { const a = document.createElement("a"); a.id = "seeQuest"; a.href = "/"; a.textContent = "See it in Sidequests"; document.body.appendChild(a); setTimeout(() => a.click(), 0); });
      await page.waitForSelector("#skLayer", { state: "detached", timeout: 5000 });
      await until(() => page.evaluate(() => SQ.u.screen === "questlog"), 3000, "Sidequests");
      await page.click(".tabs a[href^='/sk']");
      await f.locator("#pfTitle").waitFor({ timeout: 15000 });
      await f.locator("body").evaluate(() => { const a = document.createElement("a"); a.id = "backHome"; a.href = "/sk"; a.textContent = "Back to SideQuest"; document.body.appendChild(a); setTimeout(() => a.click(), 0); });
      await page.waitForSelector("#skLayer", { state: "detached", timeout: 5000 });
      assert(await sameLoad(page), "no page load");
      await ctx.close();
    });

    await test("6. No button has a gradient; the main buttons are solid violet (the app and Sidekick)", async () => {
      const { ctx, page, f } = await phone();
      const appGrad = await page.evaluate(() => [...document.querySelectorAll("button, a, .btn, [role=button]")].filter((e) => /gradient/.test(getComputedStyle(e).backgroundImage)).map((e) => e.className));
      assert.deepStrictEqual(appGrad, [], "app buttons");
      await page.click(".tabs a[href^='/sk']");
      await f.locator("#pfNext").waitFor({ timeout: 15000 });
      const next = await f.locator("#pfNext").evaluate((e) => [getComputedStyle(e).backgroundImage, getComputedStyle(e).backgroundColor]);
      assert.deepStrictEqual(next, ["none", "rgb(169, 122, 242)"], "Sidekick's main button");
      const skGrad = await f.locator("body").evaluate(() => [...document.querySelectorAll("button, a, .btn")].filter((e) => /gradient/.test(getComputedStyle(e).backgroundImage)).map((e) => e.id || e.className));
      assert.deepStrictEqual(skGrad, [], "Sidekick buttons");
      await ctx.close();
    });

    await test("7. A shared /sk link still opens Sidekick as a page of its own", async () => {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const page = await ctx.newPage();
      await page.goto(`${base}/sk`);
      await page.waitForSelector("#pfTitle", { timeout: 15000 });
      assert.strictEqual(await page.locator("#skFrame").count(), 0);
      assert.strictEqual(await page.evaluate(() => document.documentElement.classList.contains("sk-embed")), false);
      await ctx.close();
    });

    assert.deepStrictEqual(errors, [], "no page errors");
  } catch (err) {
    failures++;
    console.log(`FAIL  setup\n      ${err.stack || err.message}\n${log.slice(-2000)}`);
  } finally {
    if (browser) await browser.close();
    server.kill();
    if (backup) fs.writeFileSync(DB, backup);
    console.log(failures ? `\n${failures} failed` : "\nall passed");
    console.log(`      screenshots: ${SHOTS}`);
    process.exit(failures ? 1 : 0);
  }
})();
