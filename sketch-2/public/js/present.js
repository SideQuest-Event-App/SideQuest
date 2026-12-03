// The showcase's presenter page (/sk/present, lib/sidekick/present.js). Slides 3-8 of the deck, live:
//   0 title + Begin (makes a fresh form room)   1 you speak (transcribed)   2 Sidekick's first line (saved recording)
//   3 you reply (transcribed)   4 Sidekick's second line + the room's link   5 QR + live count   6 share it anywhere
// Click, Space, the right arrow or a clicker's Page Down moves on; the left arrow or Page Up goes back; F is full screen.
// Open it as /sk/present?key=<the study key>: the key is kept for this tab only and taken out of the address bar.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const LINES = {
    1: "Sidekick, do you mind helping me plan a night out for everyone in this class?",
    3: "Let's do it through a link. I need to get through a presentation.",
  };
  const VOICE = { 2: new Audio("/audio/demo/line1-hq.mp3"), 4: new Audio("/audio/demo/line2-hq.mp3") };
  for (const a of Object.values(VOICE)) a.preload = "auto";

  // ---------- The key ----------
  const store = { get: (k) => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch {} } };
  const fromUrl = new URLSearchParams(location.search).get("key");
  if (fromUrl) { store.set("sk:present-key", fromUrl); history.replaceState(null, "", location.pathname); }
  let key = store.get("sk:present-key") || "";
  const api = async (path, body) => {
    const r = await fetch(`/api/sk/present/${path}`, body ? { method: "POST", headers: { "content-type": "application/json", "x-present-key": key }, body: JSON.stringify(body) } : { headers: { "x-present-key": key } });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(data.error || "Something went wrong."), { status: r.status });
    return data;
  };
  async function checkKey() {
    try { await api("check"); $("#keybox").hidden = true; $("#stage").focus(); return true; } catch (err) {
      $("#keybox").hidden = false;
      $("#keyerr").textContent = key ? err.message : "";
      $("#keyin").focus();
      return false;
    }
  }
  $("#keyform").addEventListener("submit", (e) => { e.preventDefault(); key = $("#keyin").value.trim(); store.set("sk:present-key", key); checkKey(); });

  // ---------- The room ----------
  let room = null; // { id, url, night, deadline, crew }
  const torontoFmt = (t, o) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto", ...o }).format(new Date(t));
  function closesLabel(t) {
    const day = torontoFmt(t, { weekday: "short", month: "short", day: "numeric" }).replace(/\./g, "");
    const time = torontoFmt(t, { hour: "numeric", minute: "2-digit" }).replace(":00", "").replace(/\s?a\.?m\.?/i, " AM").replace(/\s?p\.?m\.?/i, " PM");
    return `${day}, ${time}`;
  }
  function fillRoom() {
    const host = `${location.host}/sk/${room.id}`;
    $$("[data-crewnight]").forEach((e) => (e.textContent = `${room.crew} · ${room.night}`));
    $$("[data-roomhost]").forEach((e) => (e.textContent = host));
    $$("[data-fornight]").forEach((e) => (e.textContent = `For ${room.night}`));
    $$("[data-closes]").forEach((e) => { e.textContent = room.deadline ? `Answers close ${closesLabel(room.deadline)}` : ""; e.hidden = !room.deadline; });
    drawQR(room.url);
    drawShare();
  }
  function drawQR(text) {
    const qr = qrcode(0, "M");
    qr.addData(text);
    qr.make();
    const n = qr.getModuleCount();
    let rects = "";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) rects += `<rect x="${c}" y="${r}" width="1.02" height="1.02"/>`;
    $("#qr").innerHTML = `<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" fill="#13101b" aria-hidden="true">${rects}</svg>`;
  }

  // ---------- Share it anywhere: the same link in three group chats ----------
  function drawShare() {
    const title = `${room.crew}: help plan our next night`;
    const desc = `Sidekick's planning ${room.night.split(",")[0]}. Answer in 30 seconds. No app needed.`;
    const host = location.host;
    const card = (extra = "") => `<div class="lp"><img src="/og/invite.jpg" alt=""><div class="lpt"><b>${esc(title)}</b>${extra}<span>${esc(host)}</span></div></div>`;
    const typing = '<div class="typing"><i></i><i></i><i></i></div>';
    const phone = (cls, label, head, inner) => `<div class="shc"><div class="sp ${cls}"><span class="isl"></span>${head}<div class="sbody">${inner}</div></div><span class="shl">${label}</span></div>`;
    const ask = '<div class="sm rx">end of term plans?? 👀</div>';
    const msg = '<div class="sm tx msg">Class night out! Add your answers 👇</div>';
    $("#shrow").innerHTML = [
      phone("im", "Messages", '<div class="sph"><span class="av">IC</span><b>INF2573 class</b></div>', `${ask}${msg}${card()}${typing}<div class="sm rx rep">I’m in 🙌</div>`),
      phone("wa", "WhatsApp", '<div class="sph"><span class="av">IC</span><div><b>INF2573 class</b><small>Jordan, Maya, Riya, you</small></div></div>',
        `${ask}<div class="lp"><div class="inner"><img src="/og/invite.jpg" alt=""><div class="lpt"><b>${esc(title)}</b><em>${esc(desc)}</em><span>${esc(host)}</span></div></div><div class="lnk">${esc(room.url)}</div><div style="padding:.2cqw .5cqw .3cqw;font-size:.95cqw">Class night out! Add your answers 👇</div></div>${typing}<div class="sm rx rep">done ✅</div>`),
      phone("ig", "Instagram", '<div class="sph"><span class="av">IC</span><div><b>inf2573.class</b><small>Group chat</small></div></div>', `${ask}${msg}${card()}${typing}<div class="sm rx rep">omg yes</div>`),
    ].join("");
  }
  let shareT = [];
  function playShare(on) {
    shareT.forEach(clearTimeout); shareT = [];
    const sps = $$(".sp");
    sps.forEach((p) => p.classList.remove("p1", "p2", "p3"));
    if (!on) return;
    sps.forEach((p, i) => {
      const d = RM ? 0 : 400 + i * 1500;
      shareT.push(setTimeout(() => p.classList.add("p1"), d));
      shareT.push(setTimeout(() => p.classList.add("p2"), RM ? 0 : d + 1100));
      shareT.push(setTimeout(() => p.classList.add("p3"), RM ? 0 : d + 2300));
    });
  }

  // ---------- Live count on the QR slide ----------
  let pollT = null;
  async function poll() {
    clearTimeout(pollT);
    if (!room || step !== 5) return;
    try {
      const st = await api(`state?room=${encodeURIComponent(room.id)}`);
      $("#cnt").textContent = st.answered;
      $("#cntL").innerHTML = st.answered === 1 ? "person has<br>answered so far" : "people have<br>answered so far";
      $("#stack").innerHTML = st.people.slice(0, 3).map((p, i) => `<i class="c${i + 1}">${esc(p.name.charAt(0).toUpperCase())}</i>`).join("");
    } catch {}
    pollT = setTimeout(poll, 2000);
  }

  // ---------- Your lines, as you say them ----------
  // The microphone opens on Begin and stays open. On slides 3 and 5 the page watches the sound level: when you start
  // talking it records, and your words appear as you speak (from Chrome's own recogniser when it works, and from
  // ElevenLabs speech-to-text on the server every ~1 s). After about 1.4 s of quiet it takes the final words, shows
  // them, and moves on to Sidekick's answer by itself. The red dot in the corner pulses with your voice.
  // The scripted line only appears if nothing could be transcribed (it says why in the corner); T types it on purpose.
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  const END_QUIET = 1400, MIN_TALK = 500, PARTIAL_EVERY = 1100;
  let mic = null; // { stream, ctx, an, buf, type }
  let sttOff = false, sttWhy = "";
  let turn = null; // the current listening turn
  let typeT = null, typedFallback = false;
  function micLabel(n, text, on = true) {
    $$(`.st[data-n="${n}"] [data-mic]`).forEach((m) => { m.classList.toggle("off", !on); m.querySelector("span").textContent = text; });
  }
  function micLevel(n, v) {
    $$(`.st[data-n="${n}"] [data-mic] i`).forEach((d) => (d.style.transform = `scale(${(1 + Math.min(1, v * 9) * 1.2).toFixed(2)})`));
  }
  function typeIn(el, text, done) {
    clearInterval(typeT);
    typedFallback = true;
    if (RM) { el.textContent = text; el.classList.add("done"); return done && done(); }
    const words = text.split(" ");
    let i = 0;
    el.textContent = "";
    typeT = setInterval(() => { i++; el.textContent = words.slice(0, i).join(" "); if (i >= words.length) { clearInterval(typeT); el.classList.add("done"); done && done(); } }, 160);
  }
  async function openMic() {
    if (mic || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return mic;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const an = ctx.createAnalyser();
      an.fftSize = 1024;
      ctx.createMediaStreamSource(stream).connect(an);
      const type = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"].find((t) => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || "";
      mic = { stream, ctx, an, buf: new Float32Array(an.fftSize), type };
    } catch (err) { mic = null; sttWhy = err && err.name === "NotAllowedError" ? "Microphone blocked" : "No microphone found"; }
    return mic;
  }
  const level = () => { mic.an.getFloatTimeDomainData(mic.buf); let s = 0; for (const x of mic.buf) s += x * x; return Math.sqrt(s / mic.buf.length); };

  async function sendAudio(t, final) {
    if (sttOff || !t.chunks.length) return null;
    if (!final && t.inflight) return null;
    t.inflight = true;
    try {
      const blob = new Blob(t.chunks, { type: t.rec.mimeType || mic.type || "audio/webm" });
      const r = await fetch("/api/sk/present/stt", { method: "POST", headers: { "content-type": blob.type, "x-present-key": key }, body: blob });
      const data = await r.json().catch(() => ({}));
      if (r.status === 503 || r.status === 401) { sttOff = true; sttWhy = data.reason === "permission" ? "Server transcription off" : ""; return null; }
      return r.ok ? data.text || "" : null;
    } catch { return null; } finally { t.inflight = false; }
  }
  function shown(t) { return (t.web + (t.webInterim ? ` ${t.webInterim}` : "")).trim() || t.stt; }
  function paint(t) {
    if (turn !== t || t.done) return;
    const txt = shown(t);
    if (!txt) return;
    clearInterval(typeT); typedFallback = false;
    t.el.textContent = txt;
    t.el.classList.remove("done");
  }

  function listen(n) {
    stopListening();
    const el = $(`#say${n === 1 ? 1 : 2}`);
    el.textContent = ""; el.classList.remove("done");
    typedFallback = false;
    if (!mic && !Rec) { micLabel(n, "Open in Chrome to transcribe", false); typeIn(el, LINES[n]); return; }
    const t = turn = { n, el, web: "", webInterim: "", stt: "", chunks: [], rec: null, sr: null, talking: false, talkMs: 0, lastVoice: 0, floor: 0, started: Date.now(), timer: null, lastSend: 0, inflight: false, done: false };
    micLabel(n, mic ? "Listening" : sttWhy || "Listening");

    // Chrome's recogniser: fast live words when it works
    if (Rec) {
      const startSR = () => {
        const r = new Rec();
        r.lang = "en-CA"; r.continuous = true; r.interimResults = true;
        r.onresult = (e) => {
          t.webInterim = "";
          for (let i = e.resultIndex; i < e.results.length; i++) {
            const s = e.results[i][0].transcript;
            if (e.results[i].isFinal) t.web = `${t.web} ${s.trim()}`.trim(); else t.webInterim += s;
          }
          t.lastVoice = Date.now(); t.talking = true; t.talkMs = Math.max(t.talkMs, MIN_TALK);
          paint(t);
        };
        r.onerror = (e) => { if (e.error === "not-allowed" || e.error === "service-not-allowed") t.sr = "off"; };
        r.onend = () => { if (turn === t && !t.done && t.sr !== "off") setTimeout(() => { if (turn === t && !t.done) { try { r.start(); } catch {} } }, 120); };
        t.sr = r;
        try { r.start(); } catch {}
      };
      startSR();
    }

    // The sound level decides when you've started and finished
    if (mic) {
      if (mic.ctx.state === "suspended") mic.ctx.resume();
      try {
        t.rec = new MediaRecorder(mic.stream, mic.type ? { mimeType: mic.type } : undefined);
        t.rec.ondataavailable = (e) => { if (e.data && e.data.size) t.chunks.push(e.data); };
        t.rec.start(250);
      } catch { t.rec = null; }
      let samples = [];
      t.timer = setInterval(async () => {
        if (turn !== t || t.done) return;
        const v = level(), now = Date.now();
        micLevel(n, v);
        if (now - t.started < 450) { samples.push(v); return; } // the room's own noise, before you speak
        if (!t.floor) { samples.sort((a, b) => a - b); t.floor = samples[Math.floor(samples.length / 2)] || 0.004; }
        const loud = v > Math.max(0.018, t.floor * 3);
        if (loud) { if (t.talking) t.talkMs += 50; t.talking = true; t.lastVoice = now; }
        // live words from the server while you talk
        if (t.talking && t.rec && !sttOff && now - t.lastSend > PARTIAL_EVERY && now - t.lastVoice < 800) {
          t.lastSend = now;
          sendAudio(t, false).then((txt) => { if (txt && turn === t && !t.done) { t.stt = txt; paint(t); } });
        }
        if (t.talking && t.talkMs >= MIN_TALK && now - t.lastVoice > END_QUIET) finishTurn(t);
      }, 50);
    } else if (Rec) {
      // no level meter (no microphone access for recording): end on the recogniser's own pause
      t.timer = setInterval(() => { if (t.talking && !t.done && Date.now() - t.lastVoice > END_QUIET) finishTurn(t); }, 100);
    }
  }

  async function finishTurn(t) {
    if (t.done) return;
    t.done = true;
    clearInterval(t.timer);
    micLabel(t.n, "Got it", false);
    micLevel(t.n, 0);
    if (t.sr && t.sr !== "off") { try { t.sr.onend = null; t.sr.stop(); } catch {} }
    let finalText = "";
    if (t.rec && t.rec.state !== "inactive") {
      await new Promise((res) => { t.rec.onstop = res; try { t.rec.stop(); } catch { res(); } });
      finalText = (await sendAudio(t, true)) || "";
    }
    if (turn !== t) return;
    finalText = finalText || shown(t);
    if (finalText) {
      t.final = finalText.charAt(0).toUpperCase() + finalText.slice(1);
      t.el.textContent = t.final; t.el.classList.add("done");
      setTimeout(() => { if (turn === t && step === t.n) show(t.n + 1); }, 500);
    } else {
      // heard a voice but couldn't make out words: show the line so the demo keeps going, and say why
      micLabel(t.n, sttWhy || "Couldn't make out the words", false);
      typeIn(t.el, LINES[t.n], () => setTimeout(() => { if (turn === t && step === t.n) show(t.n + 1); }, 500));
    }
  }
  function stopListening() {
    const t = turn;
    turn = null;
    if (!t) return;
    t.done = true;
    clearInterval(t.timer);
    if (t.sr && t.sr !== "off") { try { t.sr.onend = null; t.sr.onresult = null; t.sr.abort(); } catch {} }
    if (t.rec && t.rec.state !== "inactive") { try { t.rec.stop(); } catch {} }
  }
  // What ends up on the next slide as your (faded) line
  function finalLine(n) {
    const el = $(`#say${n === 1 ? 1 : 2}`);
    clearInterval(typeT);
    let t = typedFallback ? LINES[n] : (el.textContent || "").trim();
    if (!t) t = LINES[n];
    t = t.charAt(0).toUpperCase() + t.slice(1);
    el.textContent = t; el.classList.add("done");
    return t;
  }

  // ---------- Sidekick's voice ----------
  function speak(n) {
    for (const a of Object.values(VOICE)) { a.pause(); a.currentTime = 0; }
    $$(".orb.talk").forEach((o) => o.classList.remove("talk"));
    const a = VOICE[n];
    if (!a) return;
    const orb = $(`#orb${n === 2 ? 1 : 2}`);
    orb.classList.add("talk");
    a.onended = () => {
      orb.classList.remove("talk");
      if (n === 2) setTimeout(() => { if (step === 2) show(3); }, 700); // your turn again: slide 5 starts listening
    };
    a.play().catch(() => orb.classList.remove("talk"));
  }

  // ---------- Steps ----------
  let step = 0;
  const LAST = 6;
  function show(n) {
    const prev = step;
    step = Math.max(0, Math.min(LAST, n));
    if (step > 0 && !room) { step = 0; return; }
    if (prev === 1 && step !== 1) $("#said1").textContent = finalLine(1);
    if (prev === 3 && step !== 3) $("#said2").textContent = finalLine(3);
    if (step !== 1 && step !== 3) stopListening();
    $$(".st").forEach((s) => s.classList.toggle("on", Number(s.dataset.n) === step));
    if (step === 1 || step === 3) listen(step);
    speak(step === 2 || step === 4 ? step : 0);
    if (step === 5) poll(); else clearTimeout(pollT);
    playShare(step === 6);
  }
  async function begin() {
    const b = $("#begin");
    if (b.disabled) return;
    b.disabled = true;
    b.textContent = "Getting ready…";
    try {
      const [out] = await Promise.all([api("begin", {}), openMic()]);
      room = { id: out.room, url: `${location.origin}/sk/${out.room}`, night: out.night, deadline: out.state.deadline, crew: out.state.crew };
      fillRoom();
      for (const a of Object.values(VOICE)) a.load();
      show(1);
    } catch (err) {
      b.textContent = err.status === 401 ? "Key needed" : "Try again";
      if (err.status === 401) checkKey();
    } finally {
      b.disabled = false;
      if (step === 0 && b.textContent === "Getting ready…") b.textContent = "Begin";
    }
  }
  const next = () => (step === 0 ? begin() : show(step + 1));
  const back = () => show(step - 1);
  $("#begin").addEventListener("click", (e) => { e.stopPropagation(); begin(); });
  $("#stage").addEventListener("click", () => { if (step > 0) next(); });
  document.addEventListener("keydown", (e) => {
    if (!$("#keybox").hidden) return;
    if (["ArrowRight", "PageDown", " ", "Enter"].includes(e.key)) { e.preventDefault(); next(); }
    else if (["ArrowLeft", "PageUp"].includes(e.key)) { e.preventDefault(); back(); }
    else if ((e.key === "t" || e.key === "T") && (step === 1 || step === 3)) { stopListening(); micLabel(step, "Typed", false); typeIn($(`#say${step === 1 ? 1 : 2}`), LINES[step]); }
    else if (e.key === "f" || e.key === "F") { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); }
  });
  window.__present = { get step() { return step; }, get room() { return room; } }; // for the test
  checkKey();
})();
