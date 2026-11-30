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
      <section class="fact"><h2>Assignment</h2><p class="muted">${data.sessions} crews assigned: ${data.assigned.AB} AB (Concierge first), ${data.assigned.BA} BA (Friend first).</p></section>
      ${taskTable(data.tasks)}
      ${armTable("Call 1: the main comparison (first exposure only)", data.first_call)}
      <section class="fact"><h2>Which voice would you keep?</h2>
        <p class="muted">${p.testers} testers: ${p.keep_A} kept A (concierge), ${p.keep_B} kept B (friend). Exact binomial test against 50/50: p = ${fmt(p.p_value)}. Mean ease (SEQ, 1–7): ${fmt(p.mean_seq)}.</p>
        <p class="muted" id="useMost">The part they'd use most: ${Object.entries(data.use_most || {}).map(([k, n]) => `${esc(USE[k] || k)} ${n}`).join(", ") || "–"}.</p></section>
      <section class="fact"><h2>Order check</h2>
        <p class="muted">${o.kept_first_heard} kept the voice they heard first, ${o.kept_second_heard} the second (p = ${fmt(o.p_value)}). Kept A: ${o.keep_A_when_AB} of ${o.testers_AB} when A came first, ${o.keep_A_when_BA} of ${o.testers_BA} when A came second.</p></section>
      ${armTable("Call 2 (short, after hearing the other voice; a check, not the main result)", data.second_call)}
      <section class="fact"><h2>Downloads</h2><div class="btns">
        <a class="btn out" href="/api/sk/study/export?key=${k}">Calls (CSV, one row per call)</a>
        <a class="btn out" href="/api/sk/study/export?key=${k}&table=preferences">Preferences (CSV, one row per tester)</a>
        <a class="btn out" href="/api/sk/study/export?key=${k}&table=questionnaire">Questionnaire (CSV, one row per tester)</a>
        <a class="btn out" href="/api/sk/study/export?key=${k}&table=tasks">Tasks (CSV, one row per tester per task)</a>
        <a class="btn out" href="/api/sk/study/aggregate?key=${k}">Questionnaire and task distributions for synthetic data (JSON, needs 10 or more testers)</a></div></section>
      <section class="fact" id="startOver"><h2>Start over</h2>
        <p class="muted">Deletes every result recorded so far (${data.sessions} crews), their study profiles and any synthetic data, and starts the voice assignment again. Use it to clear the team's own test runs before real testers. This can't be undone.</p>
        <div class="btns"><button class="btn out" type="button" id="clearAll">Delete all results so far</button></div></section>`;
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
