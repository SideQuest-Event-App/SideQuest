// Runs the synthetic crews in test/personas.json through Sidekick's real engine (via sidekick-eval's run),
// then checks the picks against each persona's REAL limits, not the nearest card option.
//
//   node test/sidekick-personas.js             (AI if ANTHROPIC_API_KEY is set, else keywords)
//   node test/sidekick-personas.js --keywords  (no AI calls)
//   node test/sidekick-personas.js --lines     (also print what Sidekick said)
//   node test/sidekick-personas.js c02 c05     (only these crews)

const { run, events, FRI, SAT } = require("./sidekick-eval");
const { personas, crews } = require("./personas.json");
const { lineBookOf } = require("../lib/sidekick/study")._test;
const byId = Object.fromEntries(personas.map((p) => [p.id, p]));

// Persona fields -> the engine's card options
const BUDGETS = [20, 30, 50];
const cardBudget = (b) => (b == null || b > 50 ? "any" : String(BUDGETS.filter((x) => x <= b).pop() || 20)); // below $20 can't be entered: 20
const VIBE = { "Live music": "music", Jazz: "music", "Indie gigs": "music", Comedy: "comedy", "Games & social": "games", Dance: "dance", Electronic: "dance", "Art & making": "arts", "Film nights": "arts", Photography: "arts" };
const nightsFor = (p) => {
  const a = p.availability.join(" ");
  if (/Friday/.test(a) && !/Saturday/.test(a)) return [FRI];
  if (/Saturday/.test(a) && !/Friday/.test(a)) return [SAT];
  return [FRI, SAT];
};
const AGE_19 = /19\+|ages? 19|must be 19|21\+/i;

function toScript(c) {
  const members = c.members.map((id) => byId[id]);
  // ponytail: no per-person consent, late joins or private messages in the engine yet, so those people sit out
  const inCall = members.filter((p) => p.consent === "accepts");
  const skipped = members.filter((p) => p.consent !== "accepts").map((p) => `${p.name} (${p.consent})`);
  const people = inCall.map((p) => ({ name: p.name, budget: cardBudget(p.budget), origin: p.origin || undefined, mode: p.entry === "form" ? "form" : p.entry === "chat" ? "text" : "voice" }));
  const lines = (c.transcript || [])
    .map((l) => l.match(/^(p\d+): (.*)$/))
    .filter((m) => m && inCall.includes(byId[m[1]]))
    .map((m) => [byId[m[1]].name, m[2]]);
  const nights = inCall.map(nightsFor).reduce((a, b) => a.filter((d) => b.includes(d)));
  const vibe = [...new Set(inCall.flatMap((p) => p.vibes.map((v) => VIBE[v]).filter(Boolean)))];
  return {
    script: { name: c.name, people, lines, taps: { night: nights.length ? nights : [FRI, SAT], time: ["evening", "late"], vibe: vibe.length ? vibe : ["music"] } },
    inCall, skipped,
  };
}

// Checks the engine can't know about: real budgets, trip limits, age, step-free entry
function personaChecks(picks, inCall) {
  const out = [];
  const minBudget = Math.min(...inCall.map((p) => (p.budget == null ? Infinity : p.budget)));
  const minor = inCall.find((p) => p.age < 19);
  const stepFree = inCall.find((p) => p.needs.some((n) => /step-free/i.test(n)));
  for (const pk of picks) {
    const e = events.find((x) => x.id === pk.id);
    if (!e) continue;
    if (e.price == null && minBudget === 0) out.push(`${e.title}: price not listed, but someone can only do free`);
    if (e.price != null && e.price > minBudget) out.push(`${e.title}: $${e.price}, tightest real budget is $${minBudget}`);
    for (const p of inCall) {
      const t = e.travel && e.travel.from && e.travel.from[p.origin];
      if (t && p.maxMinutes && t.minutes > p.maxMinutes) out.push(`${e.title}: ${t.minutes} min for ${p.name} (max ${p.maxMinutes})`);
      if (t && /More than one transfer/.test(p.avoid.join()) && t.transfers > 1) out.push(`${e.title}: ${t.transfers} transfers for ${p.name}`);
    }
    if (minor && AGE_19.test(`${e.description} ${(e.tags || []).join(" ")}`)) out.push(`${e.title}: looks 19+, ${minor.name} is ${minor.age}`);
    if (stepFree && !/step-free|accessible/i.test(JSON.stringify(e.dayInfo || {}))) out.push(`${e.title}: step-free entry not confirmed for ${stepFree.name}`);
  }
  return out;
}

(async () => {
  const only = process.argv.slice(2).filter((a) => /^c\d+$/.test(a));
  if (process.argv.includes("--keywords")) process.env.ANTHROPIC_API_KEY = "";
  console.log(`Nights: ${FRI} and ${SAT}. Understanding speech with: ${process.env.ANTHROPIC_API_KEY ? "AI" : "keywords"}\n`);
  let fails = 0;
  for (const c of crews.filter((c) => !only.length || only.includes(c.id))) {
    const { script, inCall, skipped } = toScript(c);
    const arms = {};
    for (const persona of ["friend", "concierge"]) {
      const r = (arms[persona] = await run(script, persona));
      const problems = [...r.violations, ...r.leaks.map((l) => `LEAK: ${l}`), ...personaChecks(r.ids.map((id) => ({ id })), inCall)];
      const honestEmpty = c.id === "c06" && !r.picks.length; // c06 expects "nothing fits"
      const ok = (r.picks.length === 2 || honestEmpty) && !problems.length;
      if (!ok) fails++;
      console.log(`${ok ? "PASS" : "FAIL"}  ${c.id} [${persona}] ${c.name}: ${r.questions} questions${r.relaxed.length ? `, loosened ${r.relaxed.join(", ")}` : ""}`);
      r.picks.forEach((p) => console.log(`        pick: ${p}`));
      problems.forEach((p) => console.log(`        ✗ ${p}`));
      if (process.argv.includes("--lines")) r.lines.forEach((l) => console.log(`        ${l}`));
    }
    // The study's fairness check: only the voice may differ between arms
    const [f, k] = [arms.friend, arms.concierge];
    const other = (r, me) => r.lines.map((l) => lineBookOf(l.replace(/^\(\w+\) /, ""))).filter((b) => b && b !== me).length;
    const armIssues = [];
    if (f.questions !== k.questions) armIssues.push(`questions ${f.questions} vs ${k.questions}`);
    if (f.ids.join() !== k.ids.join()) armIssues.push("different picks");
    const leaked = other(f, "friend") + other(k, "concierge");
    if (leaked) armIssues.push(`${leaked} lines from the other voice's line book`);
    if (armIssues.length) fails++;
    console.log(`        arms: ${armIssues.length ? "DIFFER (" + armIssues.join(", ") + ")" : "same questions and picks, no lines from the other voice"}`);
    if (skipped.length) console.log(`        not tested (engine has no support yet): ${skipped.join(", ")}`);
  }
  console.log(fails ? `\n${fails} FAIL` : "\nPASS");
  process.exit(fails ? 1 : 0);
})();
