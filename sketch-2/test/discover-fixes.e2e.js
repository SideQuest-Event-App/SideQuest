// Discover, filters and Sidequests fixes (from the internal test review), each "fixed when" as a check, in a real
// browser against the real server (its own port; data/db.json is copied first and put back afterwards):
//
//  a. Filters > Time of day > Custom: one tap opens From / To and a picker; choosing a time changes only that field
//     (the sheet isn't redrawn, the picker is the same element) and it stays open until Done. At 375 and 1280 px.
//  b. Filters > Date > Custom: the same, no redraw (no flash) after picking a day.
//  c. More like this / Not for me: the state changes within 100 ms of one tap even with the server slowed down
//     (filled violet "✓ More like this"; "Not for me" folds the card to "Hidden · Undo"), saves in the background, a
//     second tap takes it back, quick taps all count, and a failed save goes back with a toast. On For you, Events,
//     Places and the map card.
//  d. Sidequests > Your events > event: Copy link has a link icon and its own label ("Link copied"), apart from Share.
//
//   NODE_PATH=/opt/node-tools/node_modules node test/discover-fixes.e2e.js
//   FIX_SHOTS=/some/folder ... to keep the 375 px screenshots (fixapp-*.png)

const { spawn } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");
const net = require("net");
const assert = require("assert");

const ROOT = path.join(__dirname, "..");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "discover-fixes-"));
const SHOTS = process.env.FIX_SHOTS || null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let failures = 0;
async function test(name, fn) {
  try { await fn(); console.log(`PASS  ${name}`); } catch (err) { failures++; console.log(`FAIL  ${name}\n      ${String(err.stack || err.message).split("\n").slice(0, 5).join("\n      ")}`); }
}
const freePort = () => new Promise((resolve) => { const s = net.createServer(); s.listen(0, () => { const p = s.address().port; s.close(() => resolve(p)); }); });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (s) => String(s || "").replace(/\s+/g, " ").trim();

// Keep the real database and logs as they were
const DATA = path.join(ROOT, "data");
const KEEP = ["db.json", "analytics.jsonl"];
const saved = {};
for (const f of KEEP) { const p = path.join(DATA, f); if (fs.existsSync(p)) { saved[f] = path.join(tmp, f); fs.copyFileSync(p, saved[f]); } }
function restore() {
  for (const f of KEEP) {
    const p = path.join(DATA, f);
    if (saved[f]) fs.copyFileSync(saved[f], p);
    else if (fs.existsSync(p)) fs.unlinkSync(p);
  }
}

const PLACES = [
  { id: "p9101", kind: "place", title: "Night Owl Noodles", type: "Restaurant", hood: "Kensington", lat: 43.6545, lng: -79.4005, open: true, hours: "Open until 2 AM · drop in any time", price: "About $15 each", url: "https://maps.google.com/?cid=1", attribution: "Google Maps", vibes: ["Food & drink"] },
  { id: "p9102", kind: "place", title: "Late Dumpling House", type: "Restaurant", hood: "Chinatown", lat: 43.6532, lng: -79.3975, open: true, hours: "Open until 3 AM · drop in any time", price: "About $12 each", url: "https://maps.google.com/?cid=2", attribution: "Google Maps", vibes: ["Food & drink"] },
];

(async () => {
  let chromium;
  try { ({ chromium } = require("playwright")); } catch { chromium = null; }
  if (!chromium) { console.log("FAIL  Playwright isn't installed (try NODE_PATH=/opt/node-tools/node_modules)"); restore(); process.exit(1); }
  const port = await freePort();
  const env = { ...process.env, PORT: String(port), SIDEKICK_STUDY_FILE: path.join(tmp, "study.json"), SIDEKICK_USAGE_FILE: path.join(tmp, "usage.json"), AI: "off", ANTHROPIC_API_KEY: "", SIDEKICK_PLACES_OFF: "1", SIDEKICK_ELEVENLABS_OFF: "1", SIDEKICK_STUN_URL: "off", SUPABASE_URL: "", SUPABASE_SECRET_KEY: "" };
  const server = spawn(process.execPath, [path.join(ROOT, "server.js")], { env, stdio: "ignore" });
  const base = `http://localhost:${port}`;
  for (let i = 0; i < 160; i++) { try { if ((await fetch(`${base}/api/state`)).ok) break; } catch {} await wait(250); }
  const act = async (type, args, user) => {
    const r = await fetch(`${base}/api/act`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ user, type, args }) });
    const body = await r.json();
    if (!r.ok) throw new Error(body.error);
    return body.result;
  };
  const stamp = Date.now().toString(36);
  const { userId } = await act("signup", { name: "Fix Test", email: `fix-${stamp}@example.com`, username: `fix_${stamp}` });
  await act("setProfile", { vibes: ["Live music", "Jazz", "Comedy", "Food & drink"], origin: "union", budget: 40, registered: true }, userId);
  const serverUser = async () => (await (await fetch(`${base}/api/state?user=${encodeURIComponent(userId)}&host=`)).json()).user;
  const until = async (fn, what, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { if (await fn()) return; await wait(150); } throw new Error(`never: ${what}`); };

  const browser = await chromium.launch();
  // A signed-in phone (or laptop); slow: ms added to /api/act calls whose type matches; fail: types answered with an error
  async function device({ width = 375, height = 812, slow = null, fail = null } = {}) {
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, timezoneId: "America/Toronto", permissions: ["clipboard-read", "clipboard-write"] });
    await ctx.addInitScript((uid) => {
      try {
        if (sessionStorage.getItem("__seeded")) return;
        sessionStorage.setItem("__seeded", "1");
        localStorage.setItem("sq2.user", uid);
        sessionStorage.setItem("sq2.mode", "demo");
      } catch {}
    }, userId);
    const state = { slow, fail };
    await ctx.route("**/*", async (r) => {
      const u = new URL(r.request().url());
      if (u.hostname !== "localhost") return r.abort();
      if (u.pathname === "/api/places") return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ places: PLACES, reason: null }) });
      if (u.pathname === "/api/act") {
        const type = (JSON.parse(r.request().postData() || "{}") || {}).type || "";
        if (state.fail && state.fail.test(type)) return r.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ error: "Something went wrong." }) });
        if (state.slow && state.slow[0].test(type)) await wait(state.slow[1]);
      }
      return r.continue().catch(() => {});
    });
    const page = await ctx.newPage();
    await page.goto(base);
    await page.waitForFunction(() => window.SQ && SQ.d && SQ.u && SQ.u.screen === "discover" && !document.getElementById("boot"), null, { timeout: 20000 });
    return { ctx, page, state };
  }
  const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
  const shot = async (page, name) => { if (SHOTS) { await wait(450); await page.screenshot({ path: path.join(SHOTS, name) }); } };

  // Opens Filters and taps a chip in a group; marks the sheet so a redraw would show
  async function openCustom(page, group, chip) {
    await page.evaluate(() => SQ.go("filters"));
    await page.waitForSelector(".footer-bar #df-show");
    await page.click(`[data-act="${group === "Date" ? "dfDate" : "dfTod"}"][data-arg="${chip}"]`);
    await page.waitForSelector(".dfp-pop .dfp-wheel");
    await page.evaluate(() => { document.querySelector(".dfp").dataset.mark = "kept"; window.__pop = document.querySelector(".dfp-pop"); window.__sheet = document.querySelector("#screen").firstElementChild; });
  }
  const stillSame = (page) => page.evaluate(() => document.querySelector(".dfp-pop") === window.__pop && document.querySelector(".dfp") && document.querySelector(".dfp").dataset.mark === "kept" && document.querySelector("#screen").firstElementChild === window.__sheet);

  try {
    for (const [w, h] of [[375, 812], [1280, 800]]) {
      await test(`a. Time of day > Custom at ${w} px: one tap opens From / To and the picker; picking only changes that field; it stays open until Done`, async () => {
        const { ctx, page } = await device({ width: w, height: h });
        await openCustom(page, "Time of day", "Custom");
        assert.strictEqual(await page.locator(".dfp-f").count(), 2);
        assert.deepStrictEqual((await page.locator(".dfp-f small").allInnerTexts()).map(norm), ["From", "To"]);
        assert.strictEqual(await page.getAttribute('[data-dfp-field="todFrom"]', "aria-expanded"), "true", "From is the field being picked");
        // Choose 7 PM: the field shows it, the picker stays, nothing redraws
        await page.click('#dfp-wheel [data-dfp-opt="19:00"]');
        await wait(400);
        assert.strictEqual(norm(await page.locator('[data-dfp-val="todFrom"]').innerText()), "7 PM");
        assert(await stillSame(page), "the sheet or the picker was redrawn after choosing a time");
        assert(await page.isVisible(".dfp-pop"), "the picker closed");
        assert.strictEqual(await page.getAttribute('#dfp-wheel [data-dfp-opt="19:00"]', "aria-selected"), "true");
        // To: 11:30 PM, still the same sheet
        await page.click('[data-dfp-field="todTo"]');
        await page.click('#dfp-wheel [data-dfp-opt="23:30"]');
        await wait(300);
        assert.strictEqual(norm(await page.locator('[data-dfp-val="todTo"]').innerText()), "11:30 PM");
        assert.strictEqual(await page.evaluate(() => document.querySelector("#screen").firstElementChild === window.__sheet), true, "the sheet was redrawn");
        assert(await page.isVisible(".dfp-pop"), "the picker closed before Done");
        // The count on Show follows, in place
        assert.match(norm(await page.locator("#df-show").innerText()), /^Show \d+ sidequests?$/);
        assert(await noOverflow(page), "sideways overflow");
        if (w === 375) await shot(page, "fixapp-time-picker.png");
        await page.click("[data-dfp-done]");
        assert.strictEqual(await page.locator(".dfp-pop").count(), 0, "Done closes the picker");
        assert.deepStrictEqual(await page.evaluate(() => [SQ.u.df.todFrom, SQ.u.df.todTo]), ["19:00", "23:30"]);
        // Back on Discover, the filter chip says the range
        await page.click("#df-show");
        await page.waitForSelector(".lx-chips");
        assert.match(norm(await page.locator(".lx-chips").innerText()), /7 PM to 11:30 PM/);
        await ctx.close();
      });
    }

    await test("b. Date > Custom: the picker opens on one tap, picking a day doesn't redraw (no flash), Done closes it", async () => {
      const { ctx, page } = await device();
      await openCustom(page, "Date", "Custom");
      const opts = await page.locator("#dfp-wheel .dfp-opt").evaluateAll((els) => els.slice(0, 4).map((e) => e.dataset.dfpOpt));
      assert.strictEqual(opts[0], "", "Any day first");
      await page.click(`#dfp-wheel [data-dfp-opt="${opts[2]}"]`);
      await wait(400);
      assert(await stillSame(page), "the sheet flashed (redrawn) after picking a day");
      assert.notStrictEqual(norm(await page.locator('[data-dfp-val="from"]').innerText()), "Any");
      await page.click("[data-dfp-done]");
      assert.strictEqual(await page.locator(".dfp-pop").count(), 0);
      assert.strictEqual(await page.evaluate(() => SQ.u.df.from), opts[2]);
      await ctx.close();
    });

    // One tap and how long until the button (or card) shows it, measured in the page
    const tapTime = (page, sel, check) => page.evaluate(([sel, check]) => {
      const b = document.querySelector(sel);
      const t0 = performance.now();
      b.click();
      return new Promise((res) => {
        const ok = () => new Function("b", `return (${check})(b)`)(b);
        if (ok()) return res(performance.now() - t0);
        const obs = new MutationObserver(() => { if (ok()) { obs.disconnect(); res(performance.now() - t0); } });
        obs.observe(document.body, { subtree: true, attributes: true, childList: true });
        setTimeout(() => res(9999), 2000);
      });
    }, [sel, check]);

    await test("c. More like this on Events: filled violet with ✓ within 100 ms (server slowed 800 ms), saved in the background; a second tap takes it back", async () => {
      const { ctx, page } = await device({ slow: [/moreLikeThis|notForMe/, 800] });
      await page.evaluate(() => { SQ.lx.state().tab = "events"; SQ.render(); });
      await page.waitForSelector(".dx-grid .lx-card.ev .fb-more");
      const id = await page.$eval(".dx-grid .lx-card.ev .fb-more", (b) => b.dataset.arg);
      const sel = `.dx-grid .lx-card.ev .fb-more[data-arg="${id}"]`;
      const ms = await tapTime(page, sel, "(b) => b.classList.contains('on') && b.getAttribute('aria-pressed') === 'true'");
      assert(ms < 100, `More like this took ${Math.round(ms)} ms`);
      const look = await page.$eval(sel, (b) => ({ bg: getComputedStyle(b).backgroundColor, ck: getComputedStyle(b.querySelector(".fb-ck")).display }));
      assert.strictEqual(look.bg, "rgb(110, 61, 182)", `filled violet: ${look.bg}`);
      assert.notStrictEqual(look.ck, "none", "the ✓ shows");
      await until(async () => ((await serverUser()).moreLike || []).includes(Number(id)), "the server saved More like this");
      // A second tap takes it back, at once and then on the server
      const ms2 = await tapTime(page, sel, "(b) => !b.classList.contains('on')");
      assert(ms2 < 100, `taking it back took ${Math.round(ms2)} ms`);
      await until(async () => !((await serverUser()).moreLike || []).includes(Number(id)), "the server took it back");
      // Three quick taps: on, off, on. Every tap counts, and the server ends up on
      await page.evaluate((s) => { const b = document.querySelector(s); b.click(); b.click(); b.click(); }, sel);
      assert.strictEqual(await page.getAttribute(sel, "aria-pressed"), "true");
      await until(async () => ((await serverUser()).moreLike || []).includes(Number(id)), "quick taps all counted");
      await wait(1000);
      assert.strictEqual(await page.getAttribute(sel, "aria-pressed"), "true", "the button stayed on");
      // Not for me on another card: folded to "Hidden · Undo" at once, then saved; Undo brings it back
      const other = await page.$$eval(".dx-grid .lx-card.ev .fb-not", (bs, id) => bs.map((b) => b.dataset.arg).find((x) => x !== id), id);
      const card = `.dx-grid .lx-card.ev[data-fb-card="${other}"]`;
      const ms3 = await tapTime(page, `${card} .fb-not`, "(b) => b.closest('[data-fb-card]').classList.contains('fb-hidden')");
      assert(ms3 < 100, `Not for me took ${Math.round(ms3)} ms`);
      assert.match(norm(await page.locator(`${card} .fb-gone`).innerText()), /Hidden · Undo$/);
      await page.$eval(card, (c) => c.scrollIntoView({ block: "center" }));
      await shot(page, "fixapp-more-like-this.png");
      await until(async () => (await serverUser()).notForMe.includes(Number(other)), "the server hid it");
      await page.click(`${card} .fb-undo`);
      assert(!(await page.$eval(card, (c) => c.classList.contains("fb-hidden"))), "Undo brings the card back");
      await until(async () => !(await serverUser()).notForMe.includes(Number(other)), "the server took Not for me back");
      // Taken back for the next checks
      await page.click(sel);
      await until(async () => !((await serverUser()).moreLike || []).includes(Number(id)), "reset");
      await ctx.close();
    });

    await test("c. A failed save goes back as it was, with a toast", async () => {
      const { ctx, page } = await device({ fail: /moreLikeThis/ });
      await page.evaluate(() => { SQ.lx.state().tab = "events"; SQ.render(); });
      await page.waitForSelector(".dx-grid .lx-card.ev .fb-more");
      const sel = ".dx-grid .lx-card.ev .fb-more";
      await page.click(sel);
      await page.waitForFunction((s) => document.querySelector(s).getAttribute("aria-pressed") === "false", sel, { timeout: 5000 });
      await page.waitForSelector("#toast.show");
      assert.match(norm(await page.locator("#toast").innerText()), /Couldn't save that/);
      await ctx.close();
    });

    await test("c. For you, Places and the map card have them too, and every copy of a card shows the same state", async () => {
      const { ctx, page } = await device({ slow: [/moreLikeThis/, 600] });
      // For you: the rails' posters
      await page.evaluate(() => { SQ.lx.state().tab = "foryou"; SQ.render(); });
      await page.waitForSelector(".dx-rail .lx-card.ev .fb-more");
      const id = await page.$eval(".dx-rail .lx-card.ev .fb-more", (b) => b.dataset.arg);
      const ms = await tapTime(page, `.dx-rail .fb-more[data-arg="${id}"]`, "(b) => b.classList.contains('on')");
      assert(ms < 100, `For you: ${Math.round(ms)} ms`);
      // The map card for the same event shows it on too
      await page.evaluate((id) => { SQ.lx.state().sel = `e${id}`; SQ.render(); }, id);
      await page.waitForSelector(".lx-selwrap .fb-more");
      assert.strictEqual(await page.getAttribute(".lx-selwrap .fb-more", "aria-pressed"), "true", "the map card agrees");
      assert.match(norm(await page.locator(".lx-selwrap .fb-more").innerText()), /✓\s*More like this/);
      await shot(page, "fixapp-more-like-this-card.png");
      const ms2 = await tapTime(page, ".lx-selwrap .fb-more", "(b) => !b.classList.contains('on')");
      assert(ms2 < 100, `map card: ${Math.round(ms2)} ms`);
      assert.strictEqual(await page.getAttribute(`.dx-rail .fb-more[data-arg="${id}"]`, "aria-pressed"), "false", "the poster follows the map card");
      await until(async () => !((await serverUser()).moreLike || []).includes(Number(id)), "back off on the server");
      // Places: kept on this device, the same instant state
      await page.evaluate(() => { const L = SQ.lx.state(); L.sel = null; L.tab = "places"; SQ.render(); });
      await page.waitForSelector(".dx-grid .lx-card.pl .fb-more", { timeout: 10000 });
      const pid = await page.$eval(".dx-grid .lx-card.pl .fb-more", (b) => b.dataset.arg);
      const ms3 = await tapTime(page, `.dx-grid .fb-more[data-arg="${pid}"]`, "(b) => b.classList.contains('on')");
      assert(ms3 < 100, `Places: ${Math.round(ms3)} ms`);
      await page.evaluate(() => SQ.render());
      assert.strictEqual(await page.getAttribute(`.dx-grid .fb-more[data-arg="${pid}"]`, "aria-pressed"), "true", "a place's More like this is kept");
      const ms4 = await tapTime(page, `.dx-grid .lx-card[data-fb-card="${pid}"] .fb-not`, "(b) => b.closest('[data-fb-card]').classList.contains('fb-hidden')");
      assert(ms4 < 100, `Places Not for me: ${Math.round(ms4)} ms`);
      await page.click(`.dx-grid .lx-card[data-fb-card="${pid}"] .fb-undo`);
      assert(await noOverflow(page), "sideways overflow");
      await ctx.close();
    });

    await test("d. Sidequests > Your events > event: Copy link (link icon, \"Link copied\") is apart from Share (the share arrow), and the header fits at 375 px", async () => {
      const ev = (await (await fetch(`${base}/api/state?user=${encodeURIComponent(userId)}&host=`)).json());
      const events = (await (await fetch(`${base}/api/events`)).json());
      const list = Array.isArray(events) ? events : events.events || ev.events || [];
      const soon = list.filter((e) => Date.parse(e.startsAt) > Date.now() + 3600000).sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0];
      assert(soon, "no upcoming event");
      await act("accept", { eventId: soon.id }, userId);
      const { ctx, page } = await device();
      await page.evaluate(() => { SQ.u.sqTab = "events"; SQ.go("questlog"); });
      await page.locator(`#screen [data-act=openQuest][data-arg="${soon.id}"]`).first().click();
      await page.waitForSelector(".qd-nav [data-act=copyLink]");
      const btns = await page.$$eval(".qd-nav .qd-pill", (bs) => bs.map((b) => ({ text: b.innerText.trim(), icon: b.querySelector("svg").innerHTML, act: b.dataset.act })));
      assert.deepStrictEqual(btns.map((b) => [b.act, b.text]), [["copyLink", "Copy link"], ["share", "Share"]]);
      assert.notStrictEqual(btns[0].icon, btns[1].icon, "Copy link and Share use different icons");
      // Once the page has slid in
      await page.waitForFunction(() => { const r = document.querySelector(".qd-nav > .icon-btn").getBoundingClientRect(); return r.left < 40 && !document.getAnimations().some((a) => a.playState === "running"); }, null, { timeout: 5000 }).catch(() => {});
      const rects = await page.$$eval(".qd-nav > *", (els) => els.filter((e) => getComputedStyle(e).display !== "none").map((e) => { const r = e.getBoundingClientRect(); return { c: e.className, l: Math.round(r.left), r: Math.round(r.right), w: innerWidth }; }));
      assert(rects.every((x) => x.l >= 0 && x.r <= x.w), `the header's buttons don't fit at 375 px: ${JSON.stringify(rects)}`);
      await page.click(".qd-nav [data-act=copyLink]");
      await page.waitForSelector("#toast.show");
      assert.match(norm(await page.locator("#toast").innerText()), /^Link copied$/);
      assert.strictEqual(await page.evaluate(() => navigator.clipboard.readText()), `${base}/?quest=${soon.id}`);
      await shot(page, "fixapp-copy-link.png");
      await act("unaccept", { eventId: soon.id }, userId);
      await ctx.close();
    });
  } finally {
    await browser.close();
    server.kill();
    restore();
  }
  console.log(failures ? `\n${failures} failed` : "\nAll passed");
  process.exit(failures ? 1 : 0);
})().catch((err) => { console.error(err); restore(); process.exit(1); });
