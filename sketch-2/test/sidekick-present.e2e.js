// The showcase demo pages (lib/sidekick/present.js), against a real local server and a real browser.
//  - every /api/sk/present call needs the study key; /sk/present and /sk/live are served, noindex
//  - Begin makes a form room that asks the optional feedback question; a friend answers it on the room's page
//  - the results show first names, nights, vibes and feedback, never a budget answer, an area or an origin
//  - the presenter page goes through its steps (scripted lines when there is no microphone) and draws the QR code
//  - slide 14 asks for picks, locks the top one, and a friend's phone on the room's page switches to the plan
//  - Explore types "speakeasies" and shows the four Places
//
//   node test/sidekick-present.e2e.js

const { spawn } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");
const net = require("net");
const http = require("http");
const { execFileSync } = require("child_process");
const assert = require("assert");

const ROOT = path.join(__dirname, "..");
const KEY = "present-test-key";
const freePort = () => new Promise((resolve) => { const s = net.createServer(); s.listen(0, () => { const p = s.address().port; s.close(() => resolve(p)); }); });
let failures = 0;
async function test(name, fn) {
  try { await fn(); console.log(`PASS  ${name}`); } catch (err) { failures++; console.log(`FAIL  ${name}\n      ${err.message}`); }
}

(async () => {
  let chromium;
  try { ({ chromium } = require("playwright")); } catch { console.log("SKIP  playwright not installed"); return; }
  const port = await freePort();
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "sk-present-"));
  // A stand-in for ElevenLabs speech-to-text: more audio, more words
  const sttCalls = [];
  const stub = http.createServer((req, res) => {
    let n = 0;
    req.on("data", (c) => (n += c.length));
    req.on("end", () => {
      if (req.url !== "/v1/speech-to-text") { res.writeHead(404); return res.end("{}"); }
      sttCalls.push({ bytes: n, key: req.headers["xi-api-key"] });
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ text: n > 40000 ? "sidekick, can you help me plan a night out for the class" : "sidekick, can you" }));
    });
  });
  const stubPort = await freePort();
  await new Promise((r) => stub.listen(stubPort, r));
  const server = spawn(process.execPath, [path.join(ROOT, "server.js")], {
    env: { ...process.env, PORT: String(port), SIDEKICK_USAGE_FILE: path.join(tmp, "usage.json"), AI: "off", ANTHROPIC_API_KEY: "", SIDEKICK_PLACES_OFF: "1", SIDEKICK_ELEVENLABS_OFF: "", ELEVENLABS_TTS_OFF: "1", ELEVENLABS_API_KEY: "stub-key", ELEVENLABS_BASE_URL: `http://localhost:${stubPort}`, SIDEKICK_STUDY_KEY: KEY },
    stdio: "ignore",
  });
  const base = `http://localhost:${port}`;
  const call = (p, { body, key = KEY } = {}) => fetch(base + p, { method: body ? "POST" : "GET", headers: { "content-type": "application/json", ...(key ? { "x-present-key": key } : {}) }, body: body ? JSON.stringify(body) : undefined }).then(async (r) => ({ status: r.status, body: await r.json().catch(() => ({})) }));
  let browser;
  try {
    for (let i = 0; i < 80; i++) { try { if ((await fetch(`${base}/api/sk/nights`)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 250)); }

    await test("The demo API needs the study key", async () => {
      assert.strictEqual((await call("/api/sk/present/check", { key: "" })).status, 401);
      assert.strictEqual((await call("/api/sk/present/check", { key: "wrong-key-same-len" })).status, 401);
      assert.strictEqual((await call("/api/sk/present/begin", { body: {}, key: "" })).status, 401);
      assert.strictEqual((await call("/api/sk/present/check")).status, 200);
    });

    await test("/sk/present and /sk/live are served and not indexed", async () => {
      for (const p of ["/sk/present", "/sk/live"]) {
        const r = await fetch(base + p);
        assert.strictEqual(r.status, 200, p);
        assert.match(r.headers.get("x-robots-tag") || "", /noindex/);
        assert.match(await r.text(), p === "/sk/present" ? /SideQuest Sidekick demo/ : /js\/live\.js/);
      }
      assert.strictEqual((await fetch(`${base}/audio/demo/line1-hq.mp3`)).headers.get("content-type"), "audio/mpeg");
    });

    browser = await chromium.launch();
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });

    // ---- Presenter page ----
    const pres = await ctx.newPage();
    await pres.addInitScript(() => { delete window.SpeechRecognition; delete window.webkitSpeechRecognition; HTMLMediaElement.prototype.play = function () { return Promise.resolve(); }; });
    await pres.goto(`${base}/sk/present?key=${KEY}`);
    let roomId;
    await test("Begin makes a fresh form room and goes to slide 3; the key leaves the address bar", async () => {
      await pres.waitForFunction(() => document.getElementById("keybox").hidden);
      assert.ok(!pres.url().includes("key="), pres.url());
      await pres.click("#begin");
      await pres.waitForFunction(() => window.__present.step === 1);
      roomId = await pres.evaluate(() => window.__present.room.id);
      assert.ok(roomId);
      const info = (await call(`/api/sk/rooms/${roomId}/info`, { key: "" })).body;
      assert.strictEqual(info.form, true);
      assert.strictEqual(info.feedback, true);
      assert.strictEqual(info.crew, "INF2573 night out");
    });
    await test("Without a microphone the scripted line types itself in, then the steps reach the QR and share slides", async () => {
      await pres.waitForFunction(() => /plan a night out/.test(document.getElementById("say1").textContent), null, { timeout: 30000 });
      await pres.keyboard.press("PageDown");
      assert.match(await pres.textContent("#said1"), /^Sidekick, do you mind/);
      await pres.keyboard.press("ArrowRight"); await pres.keyboard.press("ArrowRight");
      assert.match(await pres.textContent("#said2"), /through a link/);
      assert.match(await pres.textContent(".st[data-n='4'] [data-roomhost]"), new RegExp(`/sk/${roomId}$`));
      await pres.keyboard.press("ArrowRight");
      assert.ok(await pres.$$eval("#qr svg rect", (r) => r.length) > 100, "QR drawn");
      await pres.keyboard.press("ArrowRight");
      assert.strictEqual(await pres.$$eval("#shrow .sp", (p) => p.length), 3);
      assert.ok((await pres.textContent("#shrow")).includes(`/sk/${roomId}`));
      await pres.keyboard.press("ArrowLeft");
      assert.strictEqual(await pres.evaluate(() => window.__present.step), 5);
    });

    await test("With a microphone, what you say is shown, even after a long pause, and the script never types over it", async () => {
      const p2 = await ctx.newPage();
      await p2.addInitScript(() => {
        HTMLMediaElement.prototype.play = function () { return Promise.resolve(); };
        // A stand-in for Chrome's recogniser: silent for 9 s (Chrome gives up after 4 s and is restarted), then hears a line
        const speakAt = Date.now() + 9000;
        window.SpeechRecognition = window.webkitSpeechRecognition = class {
          start() {
            window.__recStarts = (window.__recStarts || 0) + 1;
            const began = Date.now();
            this._live = true;
            setTimeout(() => this.onstart && this.onstart(), 10);
            this._i = setInterval(() => {
              if (!this._live) return;
              if (Date.now() >= speakAt) {
                clearInterval(this._i); this._live = false;
                this.onresult && this.onresult({ resultIndex: 0, results: [{ 0: { transcript: "Hey class, help me plan" }, isFinal: false, length: 1 }] });
              } else if (Date.now() - began > 4000) {
                clearInterval(this._i); this._live = false;
                this.onerror && this.onerror({ error: "no-speech" }); this.onend && this.onend();
              }
            }, 100);
          }
          stop() { clearInterval(this._i); this._live = false; }
          abort() { this.stop(); }
        };
      });
      await p2.goto(`${base}/sk/present?key=${KEY}`);
      await p2.waitForFunction(() => document.getElementById("keybox").hidden);
      await p2.click("#begin");
      await p2.waitForFunction(() => window.__present.step === 1);
      await p2.waitForTimeout(7000);
      assert.strictEqual(await p2.textContent("#say1"), "", "nothing typed itself in during the pause");
      await p2.waitForFunction(() => document.getElementById("say1").textContent === "Hey class, help me plan", null, { timeout: 8000 });
      assert.ok(await p2.evaluate(() => window.__recStarts) >= 2, "restarted after Chrome stopped");
      // a pause after speaking: Sidekick answers without a click
      await p2.waitForFunction(() => window.__present.step === 2, null, { timeout: 6000 });
      assert.strictEqual(await p2.textContent("#said1"), "Hey class, help me plan");
      await p2.close();
    });

    await test("Speaking into the microphone: words appear while talking, then after a pause Sidekick answers by itself", async () => {
      let wav;
      try {
        wav = path.join(tmp, "talk.wav");
        const said = path.join(ROOT, "public/audio/demo/line1-hq.mp3");
        execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-f", "lavfi", "-t", "1.5", "-i", "anullsrc=r=48000:cl=mono", "-i", said, "-f", "lavfi", "-t", "20", "-i", "anullsrc=r=48000:cl=mono",
          "-filter_complex", "[1:a]aresample=48000,aformat=channel_layouts=mono[s];[0:a][s][2:a]concat=n=3:v=0:a=1", "-c:a", "pcm_s16le", wav]);
      } catch { console.log("      (skipped: no ffmpeg)"); return; }
      const b2 = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-audio-capture=${wav}%noloop`] });
      try {
        const c2 = await b2.newContext({ permissions: ["microphone"] });
        const p3 = await c2.newPage();
        await p3.addInitScript(() => { delete window.SpeechRecognition; delete window.webkitSpeechRecognition; HTMLMediaElement.prototype.play = function () { return Promise.resolve(); }; });
        await p3.goto(`${base}/sk/present?key=${KEY}`);
        await p3.waitForFunction(() => document.getElementById("keybox").hidden);
        const before = sttCalls.length;
        await p3.click("#begin");
        await p3.waitForFunction(() => window.__present.step === 1);
        await p3.waitForFunction(() => /^sidekick, can you/i.test(document.getElementById("say1").textContent), null, { timeout: 8000 });
        assert.strictEqual(await p3.evaluate(() => window.__present.step), 1, "still listening while words come in");
        await p3.waitForFunction(() => window.__present.step === 2, null, { timeout: 12000 });
        assert.strictEqual(await p3.textContent("#said1"), "Sidekick, can you help me plan a night out for the class");
        assert.ok(sttCalls.length - before >= 2, `partial and final transcriptions (${sttCalls.length - before})`);
        assert.ok(sttCalls.every((c) => c.key === "stub-key"));
      } finally { await b2.close(); }
    });

    await test("Speech to text needs the key", async () => {
      const r = await fetch(`${base}/api/sk/present/stt`, { method: "POST", headers: { "content-type": "audio/webm" }, body: Buffer.alloc(4000) });
      assert.strictEqual(r.status, 401);
    });

    // ---- A friend answers on their phone ----
    const phone = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
    await test("A friend sees the feedback question and answers; the QR slide counts them", async () => {
      await phone.goto(`${base}/sk/${roomId}`);
      await phone.waitForSelector("#skFeedback");
      await phone.fill("#name", "Priya");
      await phone.click(".chips[data-name='night'] .chip");
      await phone.click(".chips[data-name='vibe'] .chip");
      await phone.click(".chips[data-name='budget'] .chip");
      await phone.fill("#skFeedback", "Love that I didn't need an app.");
      await phone.click("[data-mode='form']");
      await pres.waitForFunction(() => document.getElementById("cnt").textContent === "1", null, { timeout: 10000 });
      assert.match(await pres.textContent("#stack"), /P/);
    });
    await test("A second friend answers by link (with an area to avoid and a budget)", async () => {
      const r = await call(`/api/sk/rooms/${roomId}/join`, { key: "", body: { name: "Jordan", mode: "form", answers: { nightIdx: [0], budget: "20", nos: ["Scarborough"], feedback: "<b>Pretty</b> slick" } } });
      assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    });
    await test("The results have names, nights and feedback, never a private answer", async () => {
      await new Promise((r) => setTimeout(r, 2500)); // Sidekick's turn runs after each answer
      const st = (await call(`/api/sk/present/state?room=${roomId}`)).body;
      assert.strictEqual(st.answered, 2);
      assert.strictEqual(st.picks, null, "the form stays open: no picks before slide 14");
      assert.strictEqual(st.deadline, null, "no deadline");
      const info = (await call(`/api/sk/rooms/${roomId}/info`, { key: "" })).body;
      assert.strictEqual(info.closed, false);
      assert.deepStrictEqual(st.people.map((p) => p.name).sort(), ["Jordan", "Priya"]);
      assert.deepStrictEqual(st.feedback.map((f) => f.name).sort(), ["Jordan", "Priya"]);
      assert.ok(st.feedback.some((f) => /Pretty/.test(f.text) && !/[<>]/.test(f.text)), "feedback cleaned: " + JSON.stringify(st.feedback));
      const raw = JSON.stringify(st);
      assert.ok(!/Scarborough/.test(raw), "no avoided area");
      assert.ok(!/"20"|origin|lat|lng/.test(raw.replace(st.budget || "", "")), "no budget answer or origin: " + raw);
      for (const p of st.people) assert.deepStrictEqual(Object.keys(p).sort(), ["at", "name"]);
    });

    // ---- Slide 14 ----
    const live = await ctx.newPage();
    await live.goto(`${base}/sk/live?key=${KEY}&room=${roomId}`);
    let top;
    await test("Slide 14 shows the results and Sidekick's picks", async () => {
      await live.waitForFunction(() => window.__live.state && window.__live.state.picks, null, { timeout: 30000 });
      await live.waitForSelector("#opts .opt.top");
      assert.strictEqual(await live.textContent("#sAns"), "2");
      assert.match(await live.textContent("#who"), /Priya/);
      await live.waitForSelector("#fbq:not([hidden])");
      top = await live.evaluate(() => window.__live.state.picks[0].title);
      assert.strictEqual(await live.textContent("#opts .opt.top h4"), top);
      assert.ok(!/Scarborough/.test(await live.textContent("body")));
    });
    await test("Lock in: slide 14 says so, and the friend's phone switches to the plan", async () => {
      await live.keyboard.press("ArrowRight");
      await live.waitForSelector("#r14.locked .lockpill");
      assert.match(await live.textContent("#r14extra"), /Sent to 2 phones/);
      const st = (await call(`/api/sk/present/state?room=${roomId}`)).body;
      assert.strictEqual(st.locked.title, top);
      await phone.waitForFunction((t) => document.body.innerText.includes(t), top, { timeout: 15000 });
    });
    await test("Explore types \"speakeasies\" and shows the four Places on the map", async () => {
      await live.keyboard.press("ArrowRight");
      await live.waitForFunction(() => document.getElementById("q").textContent === "speakeasies", null, { timeout: 10000 });
      await live.waitForFunction(() => document.querySelectorAll("#cards .card.shown").length === 4 && document.querySelectorAll("#pins .mpin.shown").length === 4, null, { timeout: 10000 });
      const names = await live.$$eval("#cards h4", (h) => h.map((x) => x.firstChild.textContent.trim()));
      assert.deepStrictEqual(names, ["Mahjong Bar", "Cry Baby Gallery", "Civil Liberties", "BarChef"]);
      const inside = await live.$$eval("#pins .mpin", (ps) => ps.every((p) => { const l = parseFloat(p.style.left), t = parseFloat(p.style.top); return l > 0 && l < 100 && t > 0 && t < 100; }));
      assert.ok(inside, "pins on the map");
      // after a pause the Cry Baby Gallery page opens, stays a couple of seconds, then it loops
      await live.waitForSelector("#plpage.shown", { timeout: 5000 });
      assert.match(await live.textContent("#plpage h3"), /Cry Baby Gallery/);
      assert.match(await live.textContent("#plpage"), /behind an art gallery/);
      const opened = Date.now();
      await live.waitForSelector("#plpage:not(.shown)", { timeout: 6000 });
      const stayed = Date.now() - opened;
      assert.ok(stayed > 1800 && stayed < 3600, `the page stays 2-3 s (${stayed} ms)`);
      // it loops: the search clears, the cards go, and it types again
      await live.waitForFunction(() => document.getElementById("q").textContent.length < 11 && !document.querySelector("#cards .card.shown"), null, { timeout: 6000 });
      await live.waitForFunction(() => document.getElementById("q").textContent === "speakeasies" && document.querySelectorAll("#cards .card.shown").length === 4, null, { timeout: 8000 });
    });
    await test("A new Begin sets the old room aside", async () => {
      const r = await call("/api/sk/present/begin", { body: {} });
      assert.notStrictEqual(r.body.room, roomId);
      assert.strictEqual((await call("/api/sk/present/state")).body.room, r.body.room);
    });
  } finally {
    if (browser) await browser.close();
    server.kill();
    stub.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  if (failures) { console.log(`\n${failures} failed`); process.exit(1); }
  console.log("\nAll passed");
})();
