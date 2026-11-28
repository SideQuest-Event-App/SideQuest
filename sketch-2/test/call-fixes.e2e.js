// The approved fixes to the Sidekick call, each checked by its "fixed when", in a real browser against the app running
// in this process (places off, a fake AI that takes 700 ms a line, Sidekick's voice from a mocked /api/sk/tts that
// answers a silent clip about as long as the line, and a fake speech recogniser the test speaks through).
//
//  1. Slow recogniser (finals held 30 s): "Heard: …" shows at once, the words go out after a 1.2 s pause, Sidekick's
//     reply starts within 3 s, and the mic is never off for more than 1 s after a line (also when the audio's "ended"
//     event never fires, as on iPhones).
//  2. Answer to speech start: under 1.5 s for scripted replies, under 3 s for an open question (the AI), logged.
//  3. No reply 6 s after a line: Sidekick asks again, with the choices as buttons, and a tap answers.
//  4. Picks in two steps: "Your options · 1 of 2" lights each card while it's read and has no vote buttons; "Pick one ·
//     2 of 2" only once the picks line has been fully read. Phone (375) and desktop (1280).
//  5. No line is cut off in a full call, and the ended screen waits for the closing line.
//  6. The closing line is fixed and short ("Locked in. Enjoy your night!" / "All set. Enjoy your evening."), and
//     nothing is said after it.
//  7. "Demo's plan" never becomes "Demo's plan plan".
//  8. Practice friends: "✓ Robin and Jules joined the call", their avatars pop in, the button says they were added.
//  9. Plan form: Decide by is a row with the current choice; it opens a sheet where nothing looks chosen until tapped.
// 10. Who's speaking, two phones in in-app audio: the ring and "<Name> is speaking…" within 300 ms of sound, gone
//     within 1 s of quiet; Sidekick's orb moves while it speaks; captions under the speaker's name.
//
// Screenshots (375 px, 2x) go to CALLFIX_SHOTS (or a temp folder).
//
//   NODE_PATH=/opt/node-tools/node_modules node test/call-fixes.e2e.js

const fs = require("fs");
const os = require("os");
const path = require("path");
const net = require("net");
const assert = require("assert");

let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join("/opt/node-tools/node_modules", "playwright"))); }

const ROOT = path.join(__dirname, "..");
const DB = path.join(ROOT, "data", "db.json");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "call-fixes-"));
const SHOTS = process.env.CALLFIX_SHOTS || path.join(tmp, "shots");
fs.mkdirSync(SHOTS, { recursive: true });

let failures = 0;
async function test(name, fn) {
  try { await fn(); console.log(`PASS  ${name}`); } catch (err) { failures++; console.log(`FAIL  ${name}\n      ${err.stack || err.message}`); }
}
const freePort = () => new Promise((resolve) => { const s = net.createServer(); s.listen(0, () => { const p = s.address().port; s.close(() => resolve(p)); }); });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms, what) {
  const end = Date.now() + ms;
  let last;
  while (Date.now() < end) { try { last = await fn(); if (last) return last; } catch (err) { last = err.message; } await wait(60); }
  throw new Error(`Timed out waiting for ${what} (last: ${JSON.stringify(last)})`);
}

// Sidekick's voice: a silent clip as long as the line would take (110 ms a word, plus 300 ms)
const clipMs = (text) => 300 + String(text).split(/\s+/).filter(Boolean).length * 110;
function wav(ms) {
  const n = Math.round(8 * ms);
  const b = Buffer.alloc(44 + n * 2);
  b.write("RIFF", 0); b.writeUInt32LE(36 + n * 2, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(8000, 24); b.writeUInt32LE(16000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(n * 2, 40);
  return b;
}

// Before any page script: a fake recogniser the test speaks through (finals held back), the phone's voice recorded,
// optionally no "ended" event from audio (iPhones), and a microphone the test can make loud or quiet
const INIT = () => {
  window.__skRecLog = [];
  window.__toasts = [];
  window.__marks = {};
  if (window.speechSynthesis) {
    speechSynthesis.speak = (u) => { setTimeout(() => { u.onstart && u.onstart(); setTimeout(() => u.onend && u.onend(), 300 + u.text.split(/\s+/).length * 110); }, 20); };
    speechSynthesis.cancel = () => {};
  }
  class FakeSR {
    constructor() { window.__srInst = this; this.on = false; }
    start() { this.on = true; setTimeout(() => this.on && this.onstart && this.onstart(), 5); }
    stop() { this.on = false; setTimeout(() => this.onend && this.onend(), 5); }
    abort() { this.stop(); }
  }
  window.SpeechRecognition = FakeSR;
  window.webkitSpeechRecognition = FakeSR;
  const result = (text, fin) => { const r = [{ transcript: text }]; r.isFinal = fin; return r; };
  // Say a sentence: the words arrive as interim results, 80 ms apart; the final only after finalMs (30 s: a slow phone)
  window.__say = (text, finalMs = 30000) => {
    const r = window.__srInst;
    if (!r || !r.on) return false;
    const words = text.split(" ");
    words.forEach((w, i) => setTimeout(() => { if (r.on && r.onresult) r.onresult({ resultIndex: 0, results: [result(words.slice(0, i + 1).join(" "), false)] }); }, i * 80));
    setTimeout(() => { if (r.on && r.onresult) r.onresult({ resultIndex: 0, results: [result(text, true)] }); }, finalMs);
    window.__marks.saidAt = Date.now() + (words.length - 1) * 80; // the last word
    return true;
  };
  if (window.__noEnded || sessionStorage.getItem("noEnded")) {
    // iPhones: the audio's "ended" event sometimes never comes
    Object.defineProperty(HTMLMediaElement.prototype, "onended", { set() {}, get() { return null; }, configurable: true });
  }
  // A microphone the test controls: a tone, loud (talking) or silent
  if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
    navigator.mediaDevices.getUserMedia = async () => {
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      gain.gain.value = 0;
      osc.frequency.value = 220;
      osc.connect(gain);
      const dest = ctx.createMediaStreamDestination();
      gain.connect(dest);
      osc.start();
      window.__talk = (on) => { gain.gain.value = on ? 0.6 : 0; window.__marks.talk = { on, at: Date.now() }; ctx.resume(); };
      return dest.stream;
    };
  }
  document.addEventListener("DOMContentLoaded", () => {
    const t = document.getElementById("toast");
    if (t) new MutationObserver(() => { if (t.classList.contains("show")) window.__toasts.push({ text: t.textContent, at: Date.now() }); }).observe(t, { attributes: true, childList: true, characterData: true, subtree: true });
    // When things first appear on screen
    new MutationObserver(() => {
      const m = window.__marks;
      if (!m.done && document.querySelector("section.done")) m.done = Date.now();
      if (document.querySelector(".heard-me") && !m.heardSeen) m.heardSeen = Date.now();
      const line = document.getElementById("spkLine");
      const ring = document.querySelector("#stage .av.speaking:not(.me-av)");
      m.spk = m.spk || [];
      const on = Boolean(line && line.textContent.trim());
      if (on !== Boolean(m.spkOn)) { m.spkOn = on; m.spk.push({ on, at: Date.now(), text: line ? line.textContent : "", ring: Boolean(ring) }); }
    }).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  });
};

(async () => {
  const backup = fs.existsSync(DB) ? fs.readFileSync(DB) : null;
  const port = await freePort();
  Object.assign(process.env, {
    PORT: String(port), SIDEKICK_USAGE_FILE: path.join(tmp, "usage.json"), AI: "off", ANTHROPIC_API_KEY: "",
    SIDEKICK_PLACES_OFF: "1", SIDEKICK_STUN_URL: "off", SIDEKICK_ELEVENLABS_OFF: "1", SIDEKICK_THINK_REVEAL_MS: "0",
    SIDEKICK_SOLO_MS: "400", SIDEKICK_CONFIRM_MS: "1500", SIDEKICK_CONFIRM_STEPS_MS: "300",
  });
  process.env.SUPABASE_URL = ""; process.env.SUPABASE_SECRET_KEY = "";
  // A fake AI: 700 ms a line; facts are read by keyword
  const claude = require(path.join(ROOT, "lib", "sidekick", "claude"));
  const AI_MS = 700;
  claude.available = () => true;
  // The picks come back as the line book draft (a real, two-part line); an open question gets a short answer
  claude.say = async (system, user) => { await wait(AI_MS); const draft = (String(user).match(/Draft line \(use it[^)]*\): (.*)/) || [])[1]; return /Present these two picks/.test(user) && draft ? draft : "Saturday's busier, so get there a little early."; };
  claude.tool = async () => { await wait(AI_MS); throw new Error("fake AI: read with keywords"); };
  const ai = require(path.join(ROOT, "lib", "ai"));
  ai.match = async () => ({ matches: [] });
  for (const k of ["log", "error", "warn", "info"]) {
    const orig = console[k].bind(console);
    console[k] = (...args) => { const t = args.map(String).join(" "); if (/^(PASS|FAIL|SKIP|All passed|\d+ failed|\s)/.test(t)) orig(...args); };
  }
  const say = (...a) => process.stdout.write(`${a.join(" ")}\n`);

  require(path.join(ROOT, "server.js"));
  const R = require(path.join(ROOT, "lib", "sidekick", "rooms"));
  const T = R._test;
  const base = `http://localhost:${port}`;
  await until(() => fetch(`${base}/api/sk/nights`).then((r) => r.ok), 30000, "the server");
  const post = (p, body) => fetch(base + p, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then(async (r) => ({ status: r.status, body: await r.json().catch(() => ({})) }));
  const nights = (await (await fetch(`${base}/api/sk/nights`)).json()).nights.filter((n) => n.events > 2);
  const two = nights.slice(0, 2).map((n) => n.date);
  const DAY = new Date(`${two[0]}T12:00:00`).toLocaleDateString("en-US", { weekday: "long" }); // the first night, as people say it

  const browser = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--autoplay-policy=no-user-gesture-required", "--disable-features=WebRtcHideLocalIpsWithMdns"] });
  const pageErrors = [];
  const ttsAsked = [];
  async function phone({ width = 375, height = 667, rooms = {}, user = null, noEnded = false } = {}) {
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: width < 500 ? 2 : 1, permissions: ["microphone"] });
    await ctx.route("**/*", (rt) => (new URL(rt.request().url()).hostname === "localhost" ? rt.continue() : rt.abort()));
    await ctx.route("**/api/sk/tts**", (rt) => {
      const req = rt.request();
      const text = req.method() === "GET" ? new URL(req.url()).searchParams.get("text") : (req.postDataJSON() || {}).text;
      ttsAsked.push({ text, method: req.method(), at: Date.now() });
      return rt.fulfill({ status: 200, contentType: "audio/wav", body: wav(clipMs(text)) });
    });
    await ctx.addInitScript(([u, r, ne]) => {
      try {
        if (u) localStorage.setItem("sq2.user", u);
        for (const [rid, me] of Object.entries(r)) localStorage.setItem(`sk:${rid}`, JSON.stringify(me));
        if (ne) sessionStorage.setItem("noEnded", "1");
      } catch {}
    }, [user, rooms, noEnded]);
    await ctx.addInitScript(INIT);
    const page = await ctx.newPage();
    page.on("pageerror", (e) => pageErrors.push(e.message));
    return { ctx, page };
  }
  const shot = (page, name) => page.screenshot({ path: path.join(SHOTS, `fixcall-${name}.png`) });
  const lineLog = (page) => page.evaluate(() => window.__skLineLog || []);
  const recLog = (page) => page.evaluate(() => window.__skRecLog || []);
  // Each line Sidekick read on this phone: { id, text, start, end }
  const linesRead = async (page) => {
    const out = new Map();
    for (const x of await lineLog(page)) out.set(x.id, { ...(out.get(x.id) || {}), ...x });
    return [...out.values()];
  };
  // Every time a line ended with the mic on: how long until the recogniser was live again
  async function micGaps(page, untilAt = Infinity) {
    const rec = await recLog(page);
    const gaps = [];
    const lines = await linesRead(page);
    for (const l of lines) {
      if (!l.end || l.end > untilAt) continue;
      if (lines.some((n) => n.start && n.start >= l.end && n.start - l.end < 1000)) continue; // Sidekick's next line followed at once: still talking
      const back = rec.find(([k, t]) => k === "live" && t >= l.end - 5);
      gaps.push(back ? back[1] - l.end : Infinity);
    }
    return gaps;
  }
  const allText = [];
  const keepText = async (page) => allText.push(await page.evaluate(() => document.body.innerText));
  const startVoice = async (page, rid) => {
    await page.goto(`${base}/sk/${rid}`);
    await page.waitForSelector("#dock #mic");
    if (await page.$("#sheet")) await page.keyboard.press("Escape");
    if ((await page.getAttribute("#dock #mic", "aria-pressed")) !== "true") await page.click("#dock #mic");
    await until(() => page.evaluate(() => window.__srInst && window.__srInst.on), 4000, "the mic");
  };
  const times = { scripted: [], open: [] };

  try {
    // ---------- 1 to 3, 5 to 7: one call on a phone, from hello to the ending ----------
    const made = (await post("/api/sk/rooms", { name: "Asia", crew: "Demo's plan", nights: two, persona: "friend" })).body;
    const rid = made.room;
    const room = T.rooms.get(rid);
    await post(`/api/sk/rooms/${rid}/answer`, { p: made.person, slot: "origin", value: "union", source: "start" });
    const A = await phone({ rooms: { [rid]: { person: made.person, mode: "voice" } } });
    const pg = A.page;
    await startVoice(pg, rid);
    await until(async () => (await linesRead(pg)).some((l) => l.end), 15000, "the welcome line, read to the end");
    await keepText(pg);

    // Say something, then wait for Sidekick's next line to start on this phone: { sent, start, ms }
    async function answer(text, { finalMs = 30000 } = {}) {
      const before = new Set((await linesRead(pg)).map((l) => l.id));
      await until(() => pg.evaluate(() => window.__srInst && window.__srInst.on && !(window.__skLineLog || []).some(() => false)), 4000, "the mic live");
      const nSent = await pg.evaluate(() => (window.__skSent || []).length);
      assert(await pg.evaluate(([t, f]) => window.__say(t, f), [text, finalMs]), "the recogniser was listening");
      const saidAt = await pg.evaluate(() => window.__marks.saidAt);
      const sent = await until(() => pg.evaluate((n) => (window.__skSent || [])[n], nSent), 5000, `"${text}" sent`);
      const next = await until(async () => (await linesRead(pg)).find((l) => !before.has(l.id) && l.start), 8000, `Sidekick's reply to "${text}"`);
      return { saidAt, sent: sent.at, start: next.start, ms: next.start - sent.at, fromWords: next.start - saidAt, line: next };
    }

    await test("1. A slow recogniser (finals held 30 s): Heard shows at once, the reply starts within 3 s, the mic is back within 1 s", async () => {
      const r = await answer(`${DAY} works for me`);
      if (process.env.DEBUG) say(JSON.stringify({ r, said: room.said.map((x) => [x.move, x.at - r.sent, x.text.slice(0, 40)]), lines: room.lines.map((l) => [l.at - r.sent, l.text]), card: room.card }));
      const heard = await pg.evaluate(() => window.__marks.heardSeen - window.__marks.saidAt);
      assert(heard < 400, `"Heard" within 400 ms of the words (${heard} ms)`);
      assert(r.fromWords < 3000, `the reply started ${r.fromWords} ms after the last word`);
      assert(r.sent - r.saidAt >= 1000 && r.sent - r.saidAt < 1800, `the words went out after the 1.2 s pause, not the final (${r.sent - r.saidAt} ms)`);
      times.scripted.push(r.ms);
      await shot(pg, "heard");
      await keepText(pg);
      // The final, 30 s later, doesn't send the words twice
      assert.strictEqual(room.lines.filter((l) => l.text.toLowerCase().startsWith(`${DAY.toLowerCase()} works`)).length, 1, "the line went in once");
      say(`      ${DAY} -> reply starts ${r.fromWords} ms after the last word (${r.ms} ms after it was sent)`);
    });

    await test("3. No reply 6 s after a line: Sidekick asks again with the choices as buttons, and a tap answers", async () => {
      // The question Sidekick just asked (a fresh one: two lines of chatter on one question bring ideas, a reply)
      const P = require(path.join(ROOT, "lib", "sidekick", "plan"));
      const slot = await until(() => room.card && !P.SLOTS[room.card.slot].private && room.card.slot, 6000, "a public question");
      await until(async () => !(await pg.evaluate(() => window.__skLineBusy())), 9000, "its line read");
      const saidBefore = room.said.length;
      await until(() => pg.evaluate(() => window.__skMicState().recLive && window.__srInst.on), 4000, "the mic live again");
      assert(await pg.evaluate(() => window.__say("oh wait my phone is buzzing", 30000)), "the recogniser was listening");
      await until(() => pg.evaluate(() => window.__skReasks >= 1), 9000, "the re-ask").catch(async (e) => { if (process.env.DEBUG) say(JSON.stringify({ said: room.said.map((x) => [x.move, x.text.slice(0, 50)]), card: room.card, lines: room.lines.map((l) => l.text), sent: await pg.evaluate(() => window.__skSent), mic: await pg.evaluate(() => window.__skMicState()) })); throw e; });
      assert.strictEqual(room.said.length, saidBefore, "the server had nothing to say");
      await pg.waitForSelector("#say .reask .chips [data-quick]");
      const text = await pg.textContent("#say .reask .cap-t");
      assert.match(text, /^Sorry, I missed that\. .+\? Tap one or say it\.$/);
      await wait(400);
      await shot(pg, "reask");
      await keepText(pg);
      await pg.click("#say .reask .chips [data-quick]");
      await until(() => ((room.answers[made.person] || {})[slot]), 4000, "the tapped answer");
    });

    await test("2. Answer to speech start: under 1.5 s scripted, under 3 s for an open question (the AI)", async () => {
      // A scripted answer: the next question comes from the line book
      const P = require(path.join(ROOT, "lib", "sidekick", "plan"));
      if (room.card && P.SLOTS[room.card.slot] && P.SLOTS[room.card.slot].private) await post(`/api/sk/rooms/${rid}/answer`, { p: made.person, slot: room.card.slot, value: room.card.slot === "budget" ? "any" : [] });
      // Settled: Sidekick's latest line (the question) has been read here
      await until(async () => { const last = room.said[room.said.length - 1]; return last && !room.thinking && (await linesRead(pg)).some((l) => l.id === last.id && l.end) && !(await pg.evaluate(() => window.__skLineBusy())); }, 9000, "the latest question read");
      const card = await until(() => room.card && P.SLOTS[room.card.slot] && !P.SLOTS[room.card.slot].private && room.card.slot, 8000, "an open question");
      await until(async () => !(await pg.evaluate(() => window.__skLineBusy())), 9000, "its line read");
      const words = { vibe: "live music for sure", time: "after eight", night: DAY.toLowerCase(), origin: "from union", kind: "a ticketed show" }[card] || "after eight";
      if (process.env.DEBUG) say(`      card for the scripted answer: ${card} ${JSON.stringify({ said: room.said.map((x) => [x.move, x.text.slice(0, 60)]), lines: room.lines.map((l) => l.text), ans: room.answers[made.person], mode: room.mode })}`);
      const r1 = await answer(words);
      times.scripted.push(r1.ms);
      // An open question to Sidekick: written by the (fake, 700 ms) AI
      await until(async () => !(await pg.evaluate(() => window.__skLineBusy())), 9000, "the reply read");
      const r2 = await answer("Sidekick, will it be busy there");
      times.open.push(r2.ms);
      assert(times.scripted.every((t) => t < 1500), `scripted replies start under 1.5 s: ${times.scripted.join(", ")} ms`);
      assert(times.open.every((t) => t < 3000), `open questions start under 3 s: ${times.open.join(", ")} ms`);
      say(`      answer -> speech start: scripted ${times.scripted.join(", ")} ms; open question ${times.open.join(", ")} ms (fake AI ${AI_MS} ms)`);
    });

    await test("4. Picks, phone: step 1 reads both cards (no vote buttons), step 2 only after the picks line ends", async () => {
      await post(`/api/sk/rooms/${rid}/answer`, { p: made.person, slot: "budget", value: "any" });
      for (const [slot, value] of [["night", [two[0]]], ["time", ["evening", "late"]], ["vibe", ["music"]]]) if (!(room.answers[made.person] || {})[slot]) await post(`/api/sk/rooms/${rid}/answer`, { p: made.person, slot, value });
      await post(`/api/sk/rooms/${rid}/ask`, { p: made.person });
      await pg.waitForSelector("#pkStep", { timeout: 25000 });
      const seen = new Set();
      let shot1 = false;

      while (!(await pg.$("[data-vote]"))) {
        const st = await pg.evaluate(() => ({ step: document.getElementById("pkStep").textContent, reading: [...document.querySelectorAll(".pick-card")].findIndex((c) => c.classList.contains("reading")) }));
        assert.match(st.step, /1 of 2/);
        seen.add(st.reading);
        if (!shot1 && st.reading === 0) { shot1 = true; await shot(pg, "picks-step1"); await keepText(pg); }
        await wait(80);
      }
      const picksLine = room.said.find((x) => x.move === "picks");
      const read = (await linesRead(pg)).find((l) => l.id === picksLine.id);
      const step2 = await pg.evaluate(() => window.__skPickSteps.filter((s) => s.step === 2).pop().at);
      assert(read && read.end, "the picks line was read to the end");
      assert(step2 >= read.end, `voting opened after the line ended (${step2 - read.end} ms)`);
      assert(read.end - read.start >= clipMs(picksLine.text) * 0.75, "and it wasn't cut short");
      assert(seen.has(0) && seen.has(1), `each card lit up while it was read (${[...seen]})`);
      assert.match(await pg.textContent("#pkStep"), /Pick one · 2 of 2/);
      await wait(300);
      await shot(pg, "picks-step2");
      await keepText(pg);
    });

    await test("5 and 6. The closing line is short and fixed, the ended screen waits for it, nothing after it, no line cut off", async () => {
      await pg.click("[data-vote]");
      await until(() => Object.keys(room.votes).length, 4000, "the vote");
      await pg.waitForSelector("#lock:not([disabled])");
      const lockAt = Date.now();
      await pg.click("#lock");
      await pg.waitForSelector(".done", { timeout: 9000 });
      const closing = room.said.filter((x) => x.move === "locked").pop();
      assert.strictEqual(closing.text, "Locked in. Enjoy your night!");
      const read = await until(async () => (await linesRead(pg)).find((l) => l.id === closing.id && l.end), 4000, "the closing line read");
      const doneAt = await pg.evaluate(() => window.__marks.done);
      assert(doneAt >= read.end - 30, `the ended screen came after the closing line (${doneAt - read.end} ms)`);
      assert(doneAt - lockAt < 8500, "within 8 s");
      assert.match(await pg.textContent("#doneSay"), /Locked in\. Enjoy your night!/);
      await wait(300);
      await shot(pg, "ending");
      await keepText(pg);
      // Every line played to its end (the mocked clip's length), none stopped by the next line or screen
      const lines = await linesRead(pg);
      const short = lines.filter((l) => l.start && (!l.end || l.end - l.start < clipMs(l.text) * 0.75));
      assert.deepStrictEqual(short.map((l) => l.text), [], "no line cut off");
      // The mic was back within 1 s after every line while the call was on
      const gaps = await micGaps(pg, lockAt);
      assert(gaps.length >= 3 && gaps.every((g) => g <= 1000), `mic back within 1 s after each line: ${gaps.join(", ")} ms`);
      say(`      mic off after a line: ${gaps.join(", ")} ms`);
      await wait(7000);
      assert(!room.said.some((x) => x.move === "wrap"), "no goodbye speech after the closing line");
    });

    await test("1b. When the audio's ended event never comes (iPhones), the mic is still back within 1 s", async () => {
      const m2 = (await post("/api/sk/rooms", { name: "Asia", crew: "Friday Crew", nights: two, persona: "concierge" })).body;
      const P2 = await phone({ rooms: { [m2.room]: { person: m2.person, mode: "voice" } }, noEnded: true });
      await post(`/api/sk/rooms/${m2.room}/answer`, { p: m2.person, slot: "origin", value: "union", source: "start" });
      await startVoice(P2.page, m2.room);
      const l = await until(async () => (await linesRead(P2.page)).find((x) => x.end), 20000, "the first line to end").catch(async (err) => { if (process.env.DEBUG) say(JSON.stringify({ lines: await lineLog(P2.page), rec: await recLog(P2.page), said: T.rooms.get(m2.room).said })); throw err; });
      const gaps = await micGaps(P2.page);
      const realEnd = l.start + clipMs(l.text);
      if (process.env.DEBUG) say(JSON.stringify({ l, mic: await P2.page.evaluate(() => window.__skMicState()), rec: await recLog(P2.page), errs: pageErrors }));
      await wait(1200);
      const back = ((await recLog(P2.page)).find(([k, t]) => k === "live" && t > l.start) || [0, Infinity])[1];
      assert(back - realEnd <= 1000, `mic back ${back - realEnd} ms after the audio really ended (gaps ${gaps})`);
      assert(/Friday Crew's plan/.test(await P2.page.evaluate(() => window.__skPlanOf("Friday Crew"))));
      await P2.ctx.close();
    });

    await test("4b. Picks, desktop (1280): both picks read before voting; the Concierge closes with \"All set. Enjoy your evening.\"", async () => {
      const m = (await post("/api/sk/rooms", { name: "Asia", crew: "Desk crew", nights: [two[0]], persona: "concierge" })).body;
      const rm = T.rooms.get(m.room);
      const D = await phone({ width: 1280, height: 800, rooms: { [m.room]: { person: m.person, mode: "voice" } } });
      await startVoice(D.page, m.room);
      for (const [slot, value] of [["origin", "union"], ["budget", "any"], ["time", ["evening", "late"]], ["vibe", ["music"]]]) await post(`/api/sk/rooms/${m.room}/answer`, { p: m.person, slot, value });
      await post(`/api/sk/rooms/${m.room}/ask`, { p: m.person });
      await D.page.waitForSelector("#pkStep", { timeout: 25000 });
      assert.strictEqual(await D.page.$("[data-vote]"), null, "no vote buttons while the picks are read");
      await D.page.waitForSelector("[data-vote]", { timeout: 30000 });
      const pl = rm.said.find((x) => x.move === "picks");
      const read = (await linesRead(D.page)).find((l) => l.id === pl.id);
      const step2 = await D.page.evaluate(() => window.__skPickSteps.filter((s) => s.step === 2).pop().at);
      assert(read && read.end && step2 >= read.end, "voting opened after the picks line ended");
      await D.page.click("[data-vote]");
      await D.page.waitForSelector("#lock:not([disabled])");
      await D.page.click("#lock");
      await D.page.waitForSelector(".done", { timeout: 9000 });
      assert.strictEqual(rm.said.filter((x) => x.move === "locked").pop().text, "All set. Enjoy your evening.");
      await D.ctx.close();
    });

    await test("7. No screen shows \"plan plan\"", async () => {
      assert.strictEqual(await pg.evaluate(() => window.__skPlanOf("Demo's plan")), "Demo's plan");
      assert.strictEqual(await pg.evaluate(() => window.__skPlanOf("Friday Crew")), "Friday Crew's plan");
      const share = await pg.inputValue("#planShare input").catch(() => "");
      allText.push(share);
      const bad = allText.filter((t) => /plan(['’]s)? plan/i.test(t));
      assert.deepStrictEqual(bad, [], "no plan plan");
      assert(/^Demo's plan: /.test(share), `the share text: ${share.slice(0, 40)}`);
    });
    await A.ctx.close();

    await test("8. Practice friends: a confirmation, their avatars pop in, and the button says they were added", async () => {
      const m = (await post("/api/sk/rooms", { name: "You", crew: "Study crew", nights: two, persona: "friend" })).body;
      const S = await phone({ rooms: { [m.room]: { person: m.person, mode: "voice" } } });
      // The study's practice route, played by the test: two practice friends join like phones
      await S.page.route("**/api/sk/study/fix1/**", async (rt) => {
        if (/\/practice$/.test(rt.request().url())) {
          await post(`/api/sk/rooms/${m.room}/join`, { name: "Robin (practice)", mode: "text", answers: {} });
          await post(`/api/sk/rooms/${m.room}/join`, { name: "Jules (practice)", mode: "text", answers: {} });
          return rt.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, added: 2 }) });
        }
        return rt.fulfill({ status: 200, contentType: "application/json", body: "{}" });
      });
      await S.page.goto(`${base}/sk/${m.room}?study=fix1&v=1`);
      await S.page.waitForSelector("#practice");
      const t0 = Date.now();
      await S.page.click("#practice");
      await S.page.waitForFunction(() => /Practice friends added/.test((document.getElementById("practice") || {}).textContent || ""), null, { timeout: 4000 });
      const toast = await until(() => S.page.evaluate(() => window.__toasts.find((t) => /joined the call/.test(t.text))), 2000, "the confirmation");
      assert.strictEqual(toast.text.trim(), "✓ Robin and Jules joined the call");
      assert(toast.at - t0 < 1500, `within a second or so of the tap (${toast.at - t0} ms)`);
      assert(await S.page.$("#top .av.pop"), "the new avatars pop in");
      assert(await S.page.isDisabled("#practice"), "the button is done");
      await shot(S.page, "practice");
      // Their lines show who's speaking too
      const robin = T.rooms.get(m.room).people.find((p) => /Robin/.test(p.name));
      await post(`/api/sk/rooms/${m.room}/line`, { p: robin.id, text: "Saturday works for me, maybe something with live music?", kind: "typed" });
      await S.page.waitForFunction(() => /Robin is speaking/.test((document.getElementById("spkLine") || {}).textContent || ""), null, { timeout: 3000 });
      assert(await S.page.$("#top .av.speaking"), "Robin's avatar has the ring");
      await S.ctx.close();
    });

    await test("9. Plan form: Decide by is a row with its choice; its sheet has nothing chosen until a tap; the choice is kept", async () => {
      const rnd = Math.random().toString(36).slice(2, 8);
      const act = async (user, type, args) => { const r = await post("/api/act", { user, type, args }); if (r.status !== 200) throw new Error(`${type}: ${r.body.error}`); return r.body.result; };
      const { userId } = await act(null, "signup", { name: "Asia Lee", email: `asia.${rnd}@callfix-test.dev`, username: `asia${rnd}` });
      await act(userId, "setProfile", { vibes: ["Live music", "Comedy"] });
      await act(userId, "setProfile", { registered: true });
      const F = await phone({ user: userId });
      await F.page.goto(`${base}/sk?persona=friend`);
      await F.page.click('[data-pfpath="later"]');
      await F.page.waitForSelector(".pf-night");
      const later = await F.page.$$eval(".pf-night", (b) => b.map((x) => x.dataset.date));
      for (const d of await F.page.$$eval('.pf-night[aria-pressed="true"]', (b) => b.map((x) => x.dataset.date))) await F.page.click(`.pf-night[data-date="${d}"]`);
      await F.page.click(`.pf-night[data-date="${later[Math.min(later.length - 1, 6)]}"]`);
      await F.page.click("#pfNext");
      await F.page.click('[data-pfhow="form"]');
      await F.page.waitForSelector("#pfDecideRow");
      const row = await F.page.textContent("#pfDecideRow");
      assert.match(row, /^Decide by.+›$/, `a row with the current choice and a › (${row})`);
      await F.page.click("#pfDecideRow");
      await F.page.waitForSelector("#dlSheet [role=dialog]");
      const labels = await F.page.$$eval("#dlSheet .dl-opt", (b) => b.map((x) => x.textContent.trim()));
      assert(labels.includes("Pick a time…") && labels.some((l) => /^The evening before \(.+ 6 PM\)$/.test(l)), `the choices: ${labels}`);
      assert.strictEqual(await F.page.$('#dlSheet [aria-checked="true"]'), null, "nothing looks chosen yet");
      await shot(F.page, "decide-by");
      await F.page.click('#dlSheet [data-dlkey="two"]');
      assert.strictEqual(await F.page.getAttribute('#dlSheet [data-dlkey="two"]', "aria-checked"), "true");
      await F.page.click("#dlDone");
      assert.match(await F.page.textContent("#pfDecideV"), /^2 days before · /);
      await F.ctx.close();
    });

    await test("10. Who's speaking, two phones in in-app audio: ring and line within 300 ms, cleared within 1 s; orb moves", async () => {
      const m = (await post("/api/sk/rooms", { name: "Asia", crew: "Talk crew", nights: two, persona: "friend" })).body;
      const ravi = (await post(`/api/sk/rooms/${m.room}/join`, { name: "Robin", mode: "voice", answers: {} })).body.person;
      const P = await phone({ rooms: { [m.room]: { person: m.person, mode: "voice" } } });
      const Q = await phone({ rooms: { [m.room]: { person: ravi, mode: "voice" } } });
      await P.page.goto(`${base}/sk/${m.room}`);
      await Q.page.goto(`${base}/sk/${m.room}`);
      for (const x of [P, Q]) { await x.page.waitForSelector("#dock #mic"); if (await x.page.$("#sheet")) await x.page.keyboard.press("Escape"); }
      // In-app audio starts by itself; each phone meters the other's stream
      await until(async () => (await P.page.evaluate((id) => window.__skSpeak().metered.includes(id), ravi)) && (await Q.page.evaluate((id) => window.__skSpeak().metered.includes(id), m.person)), 30000, "both phones metering each other");
      await until(() => Q.page.evaluate(() => typeof window.__talk === "function"), 4000, "Robin's mic");
      await wait(1500);
      // A first word to wake the audio path (the first sound after a silent start is reported, not judged)
      await until(async () => !(await Q.page.evaluate(() => window.__skLineBusy())), 15000, "Sidekick quiet");
      const w0 = await Q.page.evaluate(() => { window.__talk(true); return Date.now(); });
      const first = await until(() => P.page.evaluate((t) => (window.__marks.spk || []).find((s) => s.on && s.at >= t), w0), 3000, "the first word");
      await Q.page.evaluate(() => window.__talk(false));
      await until(() => P.page.evaluate(() => !window.__marks.spkOn), 3000, "quiet again");
      await wait(600);
      const ons = [];
      const offs = [];
      for (let i = 0; i < 3; i++) {
        await until(async () => !(await Q.page.evaluate(() => window.__skLineBusy())) && !(await P.page.evaluate(() => window.__skLineBusy())), 15000, "Sidekick quiet on both phones");
        const at = await Q.page.evaluate(() => { window.__talk(true); return Date.now(); });
        const seen = await until(() => P.page.evaluate((t) => (window.__marks.spk || []).find((s) => s.on && s.at >= t), at), 3000, "Robin is speaking on Asia's phone");
        ons.push(seen.at - at);
        assert.match(seen.text, /^Robin is speaking…$/);
        assert(await P.page.$("#stage .av.speaking"), "the ring on Robin's avatar");
        if (i === 0) { await wait(250); await shot(P.page, "speaking"); }
        await wait(900);
        const off = await Q.page.evaluate(() => { window.__talk(false); return Date.now(); });
        const gone = await until(() => P.page.evaluate((t) => (window.__marks.spk || []).find((s) => !s.on && s.at >= t), off), 3000, "the line to clear");
        offs.push(gone.at - off);
        await wait(500);
      }
      say(`      who's speaking: first word ${first.at - w0} ms; then shown ${ons.join(", ")} ms after the sound, cleared ${offs.join(", ")} ms after it stopped`);
      assert(ons.every((t) => t <= 300), `shown within 300 ms: ${ons}`);
      assert(offs.every((t) => t <= 1000), `cleared within 1 s: ${offs}`);
      // Sidekick's orb moves while its line plays (a typed line gets an answer)
      await post(`/api/sk/rooms/${m.room}/line`, { p: m.person, text: "Sidekick, what's on Saturday?", kind: "typed" });
      await until(() => P.page.evaluate(() => (window.__skSpeakLog || []).some((s) => s.sk)), 8000, "the orb speaking");
      await P.ctx.close();
      await Q.ctx.close();
    });

    await test("No page errors", async () => { assert.deepStrictEqual(pageErrors, []); });
    say(`      screenshots: ${SHOTS}`);
  } finally {
    await browser.close().catch(() => {});
    if (backup) fs.writeFileSync(DB, backup);
  }
  say(failures ? `\n${failures} failed` : "\nAll passed");
  process.exit(failures ? 1 : 0);
})();
