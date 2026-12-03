// The showcase's slide 14 (/sk/live, lib/sidekick/present.js): the demo room's results, live.
//   0 what the class answered + Sidekick's picks   1 lock in the top pick (every phone on the room's page switches to it)
//   2 Explore: "speakeasies" types itself in, four Place cards and pins drop in
// Click, Space, the right arrow or Page Down moves on; the left arrow or Page Up goes back; F is full screen.
// Open it as /sk/live?key=<the study key> (and &room=<id> for a room other than the latest demo room).
// Privacy: first names, nights, vibes and feedback only. Never a budget, an area or a starting point with a name.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const store = { get: (k) => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch {} } };
  const qs = new URLSearchParams(location.search);
  if (qs.get("key")) store.set("sk:present-key", qs.get("key"));
  const roomParam = qs.get("room") || "";
  if (qs.get("key")) history.replaceState(null, "", location.pathname + (roomParam ? `?room=${encodeURIComponent(roomParam)}` : ""));
  let key = store.get("sk:present-key") || "";
  const api = async (path, body) => {
    const r = await fetch(`/api/sk/present/${path}`, body ? { method: "POST", headers: { "content-type": "application/json", "x-present-key": key }, body: JSON.stringify(body) } : { headers: { "x-present-key": key } });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(data.error || "Something went wrong."), { status: r.status, data });
    return data;
  };
  const roomQ = () => (roomParam ? `?room=${encodeURIComponent(roomParam)}` : "");

  // ---------- Results ----------
  let st = null, step = 0, pollT = null, fbT = null, fbI = 0, asked = false;
  const PICS = ["pg1", "pg2", "pg3"];
  function drawResults() {
    if (!st) return;
    $("#crew").textContent = st.crew;
    const night = st.nightLabels[0] || "";
    $("#sub").textContent = [night, st.budget].filter(Boolean).join(" · ");
    $("#sAns").textContent = st.answered;
    const can = st.nights[0] && st.answered ? Math.round((st.nights[0].n / st.answered) * 100) : null;
    $("#sCan").textContent = can == null ? "–" : `${can}%`;
    $("#sCanL").textContent = `can do ${night.split(",")[0] || "the night"}`;
    $("#sVibe").textContent = st.vibes[0] ? st.vibes[0].label : "–";
    const locked = Boolean(st.locked) && step >= 1;
    $("#r14").classList.toggle("locked", locked);
    $("#r14k").textContent = locked ? "Locked in" : "What you told Sidekick";
    if (locked) {
      clearInterval(fbT); fbT = null;
      const n = st.answered;
      $("#r14extra").innerHTML = `<span class="lockpill">✓ Locked in · ${esc(st.locked.when)}</span><p class="sent"><b>Sent to ${n} ${n === 1 ? "phone" : "phones"}</b> on the room’s page just now.</p>`;
    } else {
      if (!$("#r14extra .fbq") || !$("#r14extra .who-line")) {
        $("#r14extra").innerHTML = '<div class="fbq" id="fbq" hidden></div><p class="who-line" id="who"></p>';
      }
      const names = st.people.map((p) => p.name);
      $("#who").innerHTML = names.length ? `<b>Answered:</b> ${esc(names.slice(0, 14).join(", "))}${names.length > 14 ? ` and ${names.length - 14} more` : ""}` : "";
      drawFeedback();
    }
    // Picks
    const opts = $("#opts");
    if (st.picks) {
      const sig = JSON.stringify(st.picks.map((p) => p.id));
      if (opts.dataset.sig !== sig) {
        opts.dataset.sig = sig;
        opts.innerHTML = st.picks.slice(0, 3).map((p, i) => `<div class="opt${i === 0 ? " top" : ""}"><span class="pic ${PICS[i]}"></span><div><h4>${esc(p.title)}</h4><p>${esc([p.where, p.when, p.price].filter(Boolean).join(" · "))}</p></div><div class="pct">${p.crewMatch == null ? "" : `${Math.round(p.crewMatch)}%<small>fit</small>`}</div>${i === 0 && p.why ? `<span class="why">${esc(p.why)}</span>` : ""}</div>`).join("");
      }
    } else if (st.picking || (asked && st.answered)) {
      if (!opts.querySelector(".shim")) { opts.dataset.sig = ""; opts.innerHTML = '<span class="shim"></span><span class="shim"></span><span class="shim"></span>'; }
    } else {
      opts.dataset.sig = "";
      opts.innerHTML = `<p class="wait-note">${st.answered ? "Sidekick is picking…" : "Waiting for answers…"}</p>`;
    }
  }
  function drawFeedback() {
    const box = $("#fbq");
    if (!box) return;
    const fb = st.feedback || [];
    if (!fb.length) { box.hidden = true; return; }
    box.hidden = false;
    const show = () => { const f = fb[fbI % fb.length]; box.innerHTML = `<b>${esc(f.name)}</b>${esc(f.text)}`; };
    if (!fbT) {
      show();
      fbT = setInterval(() => {
        fbI++;
        if (RM) return show();
        box.style.opacity = 0;
        setTimeout(() => { show(); box.style.opacity = 1; }, 350);
      }, 4200);
    }
  }
  async function poll() {
    clearTimeout(pollT);
    try {
      st = await api(`state${roomQ()}`);
      if (!asked && st.answered >= 1 && !st.picks && !st.picking) {
        asked = true;
        api("picks", { room: st.room }).then((s) => { st = s; drawResults(); }).catch(() => { asked = false; });
      }
      drawResults();
    } catch (err) {
      if (err.status === 401) return checkKey();
      if (err.data && err.data.none) $("#opts").innerHTML = '<p class="wait-note">No demo room yet. Press Begin on the presenter page first.</p>';
    }
    pollT = setTimeout(poll, st && st.locked ? 5000 : 2000);
  }

  // ---------- Explore ----------
  const BOX = { w: -79.445, e: -79.39, n: 43.668, s: 43.638 };
  let exT = [], places = null, exLoops = 0;
  async function explore(on) {
    exT.forEach(clearTimeout); exT = [];
    $$("#cards .card, #pins .mpin").forEach((c) => c.classList.remove("shown", "tap", "hot"));
    $("#plpage").classList.remove("shown");
    if (!on) return;
    if (!places) {
      try { places = await api("explore"); } catch { return; }
      $("#cards").innerHTML = places.places.map((p, i) => `<div class="card"><span class="pic ${p.img ? "photo-pic" : `pg${[5, 6, 4, 3][i % 4]}`}"${p.img ? ` style="background-image:url('${esc(p.img)}')"` : ""}></span><div><h4>${esc(p.name)} <span class="plc">Place</span></h4><p>${esc(p.area)} · <span class="fit">${esc(p.note)}</span></p></div></div>`).join("");
      $("#pins").innerHTML = places.places.map((p) => {
        const x = ((p.lng - BOX.w) / (BOX.e - BOX.w)) * 100, y = ((BOX.n - p.lat) / (BOX.n - BOX.s)) * 100;
        return `<span class="mpin" style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%"><span>${esc(p.name)}</span></span>`;
      }).join("");
      // Two pins close together: the western one's label points left so both names show
      const pins = $$("#pins .mpin").map((el) => ({ el, x: parseFloat(el.style.left), y: parseFloat(el.style.top) }));
      for (const a of pins) for (const b of pins) if (a !== b && a.x < b.x && b.x - a.x < 18 && Math.abs(a.y - b.y) < 7) a.el.classList.add("l");
      const o = places.places.find((p) => p.open) || places.places[0];
      $("#plpage").innerHTML = `<div class="plhero${o.img ? "" : " pg6"}">${o.img ? `<span class="plimg" style="background-image:url('${esc(o.img)}')"></span>` : ""}<span class="back">‹ Explore</span></div><div class="plbody"><span class="plc">Place</span><h3>${esc(o.name)}</h3>
        <p class="plsub">${esc([o.kind || "Cocktail bar", o.area].join(" · "))}</p><p class="plnote">Hidden ${esc(o.note)}.</p>
        <div class="placts"><span class="pri">Plan a night here</span><span>Save</span><span>Directions ›</span></div><p class="plattr">Place info from Google Maps</p></div>`;
      $("#exHd").textContent = `Places · ${places.places.length} found`;
    }
    if (step !== 2) return;
    // The search types itself in and the pins and cards drop in. After a 2 second pause the Cry Baby Gallery card is
    // tapped, its pin lights up and its place page slides in for 2.5 seconds; then it all clears and runs again, for as
    // long as Explore is on screen (once, still, with reduced motion: the results only)
    const q = $("#q"), text = places.query;
    const openIdx = Math.max(0, places.places.findIndex((p) => p.open));
    const pg = $("#plpage");
    const reset = () => {
      $$("#cards .card, #pins .mpin").forEach((c) => c.classList.remove("shown", "tap", "hot"));
      pg.classList.remove("shown");
    };
    const openPage = () => {
      const pins = $$("#pins .mpin"), cards = $$("#cards .card");
      cards[openIdx] && cards[openIdx].classList.add("tap");
      pins[openIdx] && pins[openIdx].classList.add("hot");
      exT.push(setTimeout(() => {
        cards[openIdx] && cards[openIdx].classList.remove("tap");
        pg.classList.add("shown");
        exT.push(setTimeout(() => { pg.classList.remove("shown"); exT.push(setTimeout(play, 550)); }, 2500));
      }, 450));
    };
    const play = () => {
      if (step !== 2) return;
      reset();
      q.classList.remove("done"); q.textContent = "";
      const pins = $$("#pins .mpin"), cards = $$("#cards .card");
      const reveal = () => {
        q.classList.add("done");
        pins.forEach((p, i) => exT.push(setTimeout(() => p.classList.add("shown"), 250 + i * 160)));
        cards.forEach((c, i) => exT.push(setTimeout(() => c.classList.add("shown"), 500 + i * 260)));
        const shownAt = 500 + (cards.length - 1) * 260 + 400; // the last card has finished sliding in
        exT.push(setTimeout(openPage, shownAt + 2000));
      };
      [...text].forEach((ch, i) => exT.push(setTimeout(() => { q.textContent = text.slice(0, i + 1); if (i === text.length - 1) exT.push(setTimeout(reveal, 300)); }, (exLoops ? 450 : 500) + i * 140)));
      exLoops++;
    };
    if (RM) {
      q.textContent = text; q.classList.add("done");
      $$("#cards .card, #pins .mpin").forEach((c) => c.classList.add("shown"));
      return;
    }
    exLoops = 0;
    play();
  }

  // ---------- Steps ----------
  async function show(n) {
    step = Math.max(0, Math.min(2, n));
    $$(".st").forEach((s) => s.classList.toggle("on", Number(s.dataset.n) === (step === 2 ? 2 : 0)));
    if (step === 1 && st && st.picks && !st.locked) {
      try { st = await api("lock", { room: st.room }); } catch {}
    }
    drawResults();
    explore(step === 2);
  }
  const next = () => show(step + 1);
  const back = () => show(step - 1);
  $("#stage").addEventListener("click", next);
  document.addEventListener("keydown", (e) => {
    if (!$("#keybox").hidden) return;
    if (["ArrowRight", "PageDown", " ", "Enter"].includes(e.key)) { e.preventDefault(); next(); }
    else if (["ArrowLeft", "PageUp"].includes(e.key)) { e.preventDefault(); back(); }
    else if (e.key === "f" || e.key === "F") { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); }
  });

  async function checkKey() {
    try { await api("check"); $("#keybox").hidden = true; $("#stage").focus(); poll(); return true; } catch (err) {
      $("#keybox").hidden = false;
      $("#keyerr").textContent = key ? err.message : "";
      $("#keyin").focus();
      return false;
    }
  }
  $("#keyform").addEventListener("submit", (e) => { e.preventDefault(); key = $("#keyin").value.trim(); store.set("sk:present-key", key); checkKey(); });
  window.__live = { get step() { return step; }, get state() { return st; } }; // for the test
  checkKey();
})();
