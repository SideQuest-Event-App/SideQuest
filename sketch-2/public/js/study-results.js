// Study results (/study/results): the summary from /api/sk/study/summary, plus the CSV downloads.
// Needs the study key. Shows numbers only: no names, transcripts or private answers exist in the data.
(() => {
  const out = document.getElementById("out");
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const fmt = (v) => (v == null ? "–" : String(v));
  const keyInput = document.getElementById("key");
  try { keyInput.value = sessionStorage.getItem("study:key") || ""; } catch {}

  function armTable(title, arms) {
    const rows = [["Calls", "calls"], ["Reached picks", "reached_picks"], ["Mean seconds to picks", "mean_secs_to_picks"], ["Mean questions asked", "mean_questions"], ["Picks accepted (share)", "accepted_rate"], ["Chose “lead” at check-in (share)", "lead_rate"], ["Felt natural (1–5)", "natural"], ["Helped us decide (1–5)", "decide"], ["Trust the picks (1–5)", "trust"], ["Would use again (1–5)", "again"]];
    return `<section class="fact"><h2>${esc(title)}</h2><div class="wrap"><table class="tbl"><thead><tr><th></th><th>A · ${esc(arms.A.persona)}</th><th>B · ${esc(arms.B.persona)}</th></tr></thead><tbody>
      ${rows.map(([label, k]) => `<tr><td>${esc(label)}</td><td>${esc(fmt(arms.A[k]))}</td><td>${esc(fmt(arms.B[k]))}</td></tr>`).join("")}</tbody></table></div></section>`;
  }

  // The five tasks: group totals only (completion, median time, mean ease, and task 2's two questions)
  function taskTable(tasks) {
    if (!tasks || !tasks.length) return "";
    const pct = (v) => (v == null ? "–" : `${Math.round(v * 100)}%`);
    const t2 = tasks.find((t) => t.task === 2) || {};
    return `<section class="fact" id="tasks"><h2>The five tasks</h2><div class="wrap"><table class="tbl"><thead><tr><th>Task</th><th>Tried</th><th>Completed</th><th>Stuck</th><th>Skipped</th><th>Median time (s)</th><th>Mean ease (1–7)</th></tr></thead><tbody>
      ${tasks.map((t) => `<tr><td>${t.task}. ${esc(t.title)}</td><td>${esc(fmt(t.attempted))}</td><td>${pct(t.completion_rate)} <span class="small">(${t.auto} seen, ${t.self} said)</span></td><td>${esc(fmt(t.stuck))}</td><td>${esc(fmt(t.skipped))}</td><td>${esc(fmt(t.median_secs))}</td><td>${esc(fmt(t.mean_ease))}</td></tr>`).join("")}</tbody></table></div>
      <p class="small">Task 2's questions, built from each tester's saved event: ${esc(fmt(t2.answered))} answered; start time right ${pct(t2.time_correct_rate)}, price right ${pct(t2.cost_correct_rate)}.</p></section>`;
  }
  const USE = { discover: "Discover", map: "Map", squads: "Squads", plan: "Plan with Sidekick", profile: "Profile" };

  // ---------- Everything else collected: who got how far, the questionnaire, the last questions, the comments ----------
  const VIBES = { "live-music": "Live music", comedy: "Comedy", markets: "Markets", "board-games": "Board games", dance: "Dance", "art-shows": "Art shows", "food-pop-ups": "Food pop-ups", theatre: "Theatre", jazz: "Jazz", zines: "Zines", other: "Other" };
  const SPEND = { "under-20": "Under $20", "20-40": "$20–40", "40-80": "$40–80", "80+": "$80+", "prefer-not": "Prefer not to say" };
  const TRAVEL = { 15: "15 min", 30: "30 min", 45: "45 min", "60+": "60+ min" };
  const QS = {
    q1: ["How often do you go out in a typical month?", { 0: "0", "1-2": "1–2", "3-4": "3–4", "5+": "5+" }],
    q2: ["Pick up to 5 kinds of nights you enjoy", VIBES],
    q3: ["What's your ideal night like? (1 very chill – 5 very wild)", null],
    q4: ["New places or old favourites? (1 always favourites – 5 always new)", null],
    q5: ["Which nights usually work for you?", { mon: "Mon", tue: "Tue", wed: "Wed", thu: "Thu", fri: "Fri", sat: "Sat", sun: "Sun" }],
    q6: ["What time do you like to start?", { "before-6": "Before 6", "6-8": "6–8 PM", "after-8": "After 8", "after-10": "After 10" }],
    q7: ["How far will you travel for a good night?", TRAVEL],
    q8: ["What do you usually spend on a night out?", SPEND],
    q9: ["How many people do you usually go out with?", { 1: "Just me", 2: "2", "3-4": "3–4", "5+": "5+" }],
    q10: ["In your friend group, who usually makes the plan?", { me: "Me", "someone-else": "Someone else", "we-vote": "We vote", nobody: "Honestly, nobody" }],
    q11: ["What most often keeps a plan from moving forward?", { cost: "Cost", timing: "Timing", "no-one-decides": "No one decides", "too-far": "Too far", "nothing-appeals": "Nothing appeals", "something-else": "Something else" }],
    q12: ["Your most recent night out", { kind: ["Type of outing", VIBES], cost: ["Approximate cost", SPEND], travel: ["Travel time", TRAVEL] }],
  };
  // One bar per answer: the count, as a share of the people asked
  function bars(counts, labels, of) {
    const rows = Object.entries(counts).filter(([k, n]) => k !== "skipped" || n > 0);
    return `<div class="bars">${rows.map(([k, n]) => `<div class="bar-row"><span class="bar-l">${esc(k === "skipped" ? "Skipped" : (labels && labels[k]) || k)}</span><span class="bar-t"><i style="width:${of ? Math.round((n / of) * 100) : 0}%"></i></span><span class="bar-n">${n}</span></div>`).join("")}</div>`;
  }
  function funnelBlock(f) {
    if (!f) return "";
    const steps = [["Consented and started", f.consented], ["Finished the 12 questions", f.questionnaire], ["Tried at least one task", f.any_task], ["Tried all five tasks", f.all_tasks], ["Rated call 1", f.call1_survey], ["Rated call 2", f.call2_survey], ["Finished (last questions)", f.finished]];
    return `<section class="fact" id="funnel"><h2>How far testers got</h2>${bars(Object.fromEntries(steps.map(([l, n]) => [l, n])), null, f.consented || 1)}
      <p class="small">${f.consented ? `${Math.round((f.finished / f.consented) * 100)}% of testers finished.` : "No testers yet."} Unfinished sessions are deleted after 24 hours without activity.</p></section>`;
  }
  function questionnaireBlock(q) {
    if (!q) return "";
    const items = Object.entries(QS).map(([k, [label, labels]]) => {
      const d = q.questions[k];
      if (!d) return "";
      if (d.type === "parts") return `<div class="qa"><h3>${k.slice(1)}. ${esc(label)}</h3>${Object.entries(labels).map(([part, [pl, pls]]) => `<p class="small qa-sub">${esc(pl)}</p>${bars(d.parts[part], pls, q.testers || 1)}`).join("")}</div>`;
      return `<div class="qa"><h3>${k.slice(1)}. ${esc(label)}${d.mean != null ? ` <span class="small">· mean ${esc(fmt(d.mean))}</span>` : ""}</h3>${bars(d.counts, labels, q.testers || 1)}</div>`;
    }).join("");
    return `<section class="fact" id="questionnaire"><h2>Before the tasks: the 12 questions</h2><p class="small">${q.testers} testers answered. Questions 2 and 5 allow several answers, so their counts can add up to more than the number of testers.</p>${items}</section>`;
  }
  const quotes = (list, empty = "No comments yet.") => (list && list.length ? `<ul class="quotes">${list.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>` : `<p class="small">${empty}</p>`);
  function taskComments(tasks, comments, t2) {
    if (!tasks || !tasks.length) return "";
    const by = (comments && comments.tasks) || {};
    const t2rows = t2 && t2.length ? `<p class="small">Task 2 answers: ${t2.map((a, i) => `tester ${i + 1}: time ${a.time ? "right" : "wrong"}, price ${a.cost ? "right" : `wrong (answered ${esc(a.cost_answer || "–")})`}`).join("; ")}.</p>` : "";
    return `<section class="fact" id="taskComments"><h2>What got in the way: comments on each task</h2>${tasks.map((t) => `<div class="qa"><h3>${t.task}. ${esc(t.title)}</h3>${quotes(by[t.task])}</div>`).join("")}${t2rows}</section>`;
  }
  // The look: which design testers would want (they saw Look A–D, shuffled; the names are only shown here)
  function lookBlock(look, comments) {
    if (!look) return "";
    const thumb = (k) => `<img class="look-th" src="/img/looks/${k}-1.jpg" alt="">`;
    const rows = Object.entries(look.picks).sort((a, b) => b[1] - a[1]);
    return `<section class="fact" id="theLook"><h2>The look: which design testers would want</h2>
      <p class="small">${look.testers} testers picked. They saw the four as Look A–D in a shuffled order, without these names.</p>
      <div class="bars">${rows.map(([k, n]) => `<div class="bar-row look-row"><span class="bar-l">${thumb(k)}${esc(look.names[k])}</span><span class="bar-t"><i style="width:${look.testers ? Math.round((n / look.testers) * 100) : 0}%"></i></span><span class="bar-n">${n}</span></div>`).join("")}</div>
      <p class="small">Opened full size before picking: ${Object.entries(look.opened).map(([k, n]) => `${esc(look.names[k])} ${n}`).join(" · ")}.</p>
      <div class="qa"><h3>Why they picked it</h3>${quotes(comments && comments.look_why)}</div></section>`;
  }
  const RATINGS = [["lean_call_form", "Call or form? (1 definitely a call – 5 definitely a form)"], ["comfort_sharing", "Comfortable sharing budget and dealbreakers (1–5)"], ["taste_fit", "Events and places matched their taste (1–5)"], ["share_likely", "Likely to send the Sidekick link to their group chat this week (1–5)"]];
  function lastQuestions(data) {
    const lq = data.last_questions || {};
    const c = data.comments || {};
    const one = (k, label) => {
      const x = lq[k];
      if (!x) return "";
      return `<div class="qa"><h3>${esc(label)} <span class="small">· mean ${esc(fmt(x.all.mean))} (${x.all.answers} answered) · kept A ${esc(fmt(x.kept_A.mean))} · kept B ${esc(fmt(x.kept_B.mean))}</span></h3>${bars(x.all.counts, null, x.all.answers || 1)}</div>`;
    };
    return `<section class="fact" id="lastQuestions"><h2>After the calls: the last questions</h2>
      <div class="qa"><h3>Overall, how easy or hard was planning with Sidekick? (1 very hard – 7 very easy) <span class="small">· mean ${esc(fmt(data.preference.mean_seq))}</span></h3>${bars(data.seq_counts || {}, null, data.preference.testers || 1)}</div>
      <div class="qa"><h3>Which part would they use most?</h3>${bars(data.use_most || {}, USE, data.preference.testers || 1)}</div>
      ${RATINGS.map(([k, l]) => one(k, l)).join("")}
      <div class="qa"><h3>Why that voice?</h3>${quotes(c.why_voice)}</div>
      <div class="qa"><h3>How they plan now, and how Sidekick compared</h3>${quotes(c.plan_now)}</div>
      <div class="qa"><h3>Why they lean toward a call or a form</h3>${quotes(c.lean_why)}</div>
      <div class="qa"><h3>What felt off about the picks</h3>${quotes(c.felt_off)}</div>
      <div class="qa"><h3>New to Toronto: what would help, what's missing</h3>${quotes(c.new_to_toronto)}</div>
      <div class="qa"><h3>Would they send the link? Why</h3>${quotes(c.share_why)}</div>
      <div class="qa"><h3>One thing they'd change</h3>${quotes(c.change)}</div>
      <p class="small">Comments are shown as typed, after names, emails, phone numbers and amounts were removed. No comment is linked to a tester.</p></section>`;
  }

  async function load(key) {
    out.innerHTML = '<p class="muted">Loading…</p>';
    const res = await fetch(`/api/sk/study/summary?key=${encodeURIComponent(key)}`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { out.innerHTML = `<p class="note">${esc(data.error || "Couldn't load the results.")}</p>`; return; }
    try { sessionStorage.setItem("study:key", key); } catch {}
    const p = data.preference;
    const o = data.order_check;
    const k = encodeURIComponent(key);
    const rem = data.removals || [];
    out.innerHTML = `
      <section class="fact" id="removals"><h2>Removal requests</h2>${rem.length
        ? `<div class="wrap"><table class="tbl"><thead><tr><th>Reference code</th><th>Date</th></tr></thead><tbody>${rem.map((r) => `<tr><td>#${esc(r.code)}</td><td>${esc(r.date)}</td></tr>`).join("")}</tbody></table></div><p class="small">These sessions are left out of every result and have been deleted.</p>`
        : '<p class="muted">None so far.</p>'}</section>
      <div class="print-head"><p class="small">Exported ${esc(new Date().toLocaleString("en-CA", { dateStyle: "medium", timeStyle: "short" }))} · ${data.sessions} crews</p><button class="btn sm out no-print" type="button" id="printPdf">Save as PDF</button></div>
      ${funnelBlock(data.funnel)}
      <section class="fact"><h2>Assignment</h2><p class="muted">${data.sessions} crews assigned: ${data.assigned.AB} AB (Concierge first), ${data.assigned.BA} BA (Friend first).</p></section>
      ${questionnaireBlock(data.questionnaire)}
      ${taskTable(data.tasks)}
      ${taskComments(data.tasks, data.comments, data.task2_answers)}
      ${armTable("Call 1: the main comparison (first exposure only)", data.first_call)}
      <section class="fact"><h2>Which voice would you keep?</h2>
        <p class="muted">${p.testers} testers: ${p.keep_A} kept A (concierge), ${p.keep_B} kept B (friend). Exact binomial test against 50/50: p = ${fmt(p.p_value)}. Mean ease (SEQ, 1–7): ${fmt(p.mean_seq)}.</p>
        <p class="muted" id="useMost">The part they'd use most: ${Object.entries(data.use_most || {}).map(([k, n]) => `${esc(USE[k] || k)} ${n}`).join(", ") || "–"}.</p></section>
      <section class="fact"><h2>Order check</h2>
        <p class="muted">${o.kept_first_heard} kept the voice they heard first, ${o.kept_second_heard} the second (p = ${fmt(o.p_value)}). Kept A: ${o.keep_A_when_AB} of ${o.testers_AB} when A came first, ${o.keep_A_when_BA} of ${o.testers_BA} when A came second.</p></section>
      ${armTable("Call 2 (short, after hearing the other voice; a check, not the main result)", data.second_call)}
      ${lastQuestions(data)}
      ${lookBlock(data.look, data.comments)}
      <section class="fact" id="downloads"><h2>Downloads</h2><div class="btns">
        <a class="btn out" href="/api/sk/study/export?key=${k}">Calls (CSV, one row per call)</a>
        <a class="btn out" href="/api/sk/study/export?key=${k}&table=preferences">Preferences (CSV, one row per tester)</a>
        <a class="btn out" href="/api/sk/study/export?key=${k}&table=questionnaire">Questionnaire (CSV, one row per tester)</a>
        <a class="btn out" href="/api/sk/study/export?key=${k}&table=tasks">Tasks (CSV, one row per tester per task)</a>
        <a class="btn out" href="/api/sk/study/aggregate?key=${k}">Questionnaire and task distributions for synthetic data (JSON, needs 10 or more testers)</a></div></section>
      <section class="fact" id="startOver"><h2>Start over</h2>
        <p class="muted">Deletes every result recorded so far (${data.sessions} crews), their study profiles and any synthetic data, and starts the voice assignment again. Use it to clear the team's own test runs before real testers. This can't be undone.</p>
        <div class="btns"><button class="btn out" type="button" id="clearAll">Delete all results so far</button></div></section>`;
    document.getElementById("printPdf").addEventListener("click", () => window.print());
    document.getElementById("clearAll").addEventListener("click", async () => {
      const typed = prompt(`This permanently deletes all ${data.sessions} crews' results. Type DELETE to confirm.`);
      if (typed !== "DELETE") return;
      const r = await fetch("/api/sk/study/clear", { method: "POST", headers: { "content-type": "application/json", "x-study-key": key }, body: JSON.stringify({ confirm: "DELETE" }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) return alert(d.error || "Couldn't delete the results.");
      alert(`Deleted ${d.cleared} crews' results. Testing starts fresh.`);
      load(key);
    });
  }
  document.getElementById("keyForm").addEventListener("submit", (e) => { e.preventDefault(); if (keyInput.value) load(keyInput.value); });
  if (keyInput.value) load(keyInput.value);
})();
