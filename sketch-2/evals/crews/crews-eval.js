// Taylor's crew evals: the crews in crews.json, run through Sidekick's real plan engine (lib/sidekick/plan.js and
// rooms.js) on a frozen snapshot of real Toronto listings. No AI and no network, so a run costs nothing and gives
// the same answer every time on the same code. Places (Google, Foursquare) aren't searched; picks are events only.
//
// Each crew runs twice:
//   normal: Sidekick decides on its own whether it has enough to show picks
//   forced: someone says "just show us" (the forcePicks path), so it shows picks if it has any at all
//
// The six rules (tier one):
//   1 Budget and trip: every pick's price is listed and within the crew's budget (its lowest answer), and nobody's
//     trip is over 60 minutes. "Price not listed" fails when the crew has a budget.
//   2 Nobody left out: every person (core members only, for The Club) gets at least one pick that fits their vibe
//     or want on a night and time they're free.
//   3 Variety: when the crew asked for two or more different things, the picks cover at least two of them.
//   4 Complete event: title, start time, venue, and a real description (40+ characters).
//   5 Honest reasons: the why line only names people in the crew, only claims vibes the event really has, only
//     credits people whose own answers match it, and gives trip times that match the data.
//   6 Real window: a pick nobody flagged ("Closest we found") must be one everyone required can make. Crews with no
//     shared time pass only if Sidekick holds off or flags its picks.
//
//   node evals/crews/crews-eval.js              (from sketch-2/)
//   node evals/crews/crews-eval.js --refresh    (re-take the events snapshot from events/data/events.json first)
//   node evals/crews/crews-eval.js --only C4,K1 (just these crews)
//
// Writes evals/crews/results/run-<time>.json (everything), adds a line to results/runs.jsonl, and for the
// Connoisseurs writes results/grading-<time>.md for a person to mark each pick good or bad.

const fs = require("fs");
const os = require("os");
const path = require("path");

const HERE = __dirname;
const ROOT = path.join(HERE, "..", "..");
const SNAP = path.join(HERE, "events-snapshot.json");
const LIVE = path.join(ROOT, "..", "events", "data", "events.json");
const OUT = path.join(HERE, "results");

// No AI, no database, no network: the same answer every run
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "sq-crews-"));
Object.assign(process.env, { SIDEKICK_USAGE_FILE: path.join(tmp, "usage.json"), ANTHROPIC_API_KEY: "", AI: "off", SIDEKICK_PLACES_OFF: "1", FOURSQUARE_OFF: "1" });
for (const k of ["GOOGLE_MAPS_API_KEY", "FOURSQUARE_API_KEY", "ELEVENLABS_API_KEY"]) delete process.env[k];
process.env.SUPABASE_URL = process.env.SUPABASE_SECRET_KEY = ""; // blank, not missing: a missing key is filled in from .env
global.fetch = async (url) => { throw new Error(`No network in the crew eval: ${url}`); };

const args = process.argv.slice(2);
const only = (args.find((a) => a.startsWith("--only")) || "").replace(/^--only=?/, "") || (args.includes("--only") ? args[args.indexOf("--only") + 1] : "");
const ONLY = only ? new Set(only.split(",").map((s) => s.trim().toUpperCase())) : null;

// ---------- The frozen events snapshot ----------
if (args.includes("--refresh") || !fs.existsSync(SNAP)) {
  if (!fs.existsSync(LIVE)) { console.error(`No events file at ${LIVE}; run the importer first.`); process.exit(1); }
  fs.copyFileSync(LIVE, SNAP);
  console.log(`Events snapshot taken from events/data/events.json`);
}
const snap = JSON.parse(fs.readFileSync(SNAP, "utf8"));
const EVENTS = Array.isArray(snap) ? snap : snap.events;
const snapshotAt = snap.importedAt || null;

const P = require(path.join(ROOT, "lib", "sidekick", "plan"));
const R = require(path.join(ROOT, "lib", "sidekick", "rooms"));
const want = require(path.join(ROOT, "lib", "search", "want"));
const T = R._test;
R.init({ events: () => EVENTS });

// ---------- Dates and times, as the engine sees them ----------
const dayFmt = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto", year: "numeric", month: "2-digit", day: "2-digit" });
const hourFmt = new Intl.DateTimeFormat("en-US", { timeZone: "America/Toronto", hour: "numeric", hourCycle: "h23" });
const WD = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const weekdayOf = (d) => WD[new Date(d + "T12:00:00").getDay()];
const nextDate = (wd) => {
  for (let i = 1; i <= 8; i++) { const d = dayFmt.format(new Date(Date.now() + i * 86400000)); if (weekdayOf(d) === wd) return d; }
  return null;
};
const bucketOf = (iso) => { const h = Number(hourFmt.format(new Date(iso))); return h >= 20 || h < 4 ? "late" : h >= 17 ? "evening" : h >= 11 ? "early" : null; };
const ALL = ["early", "evening", "late"];
const freeOn = (person, nights) => (person.free === "all" ? nights.map((wd) => [wd, ALL]) : Object.entries(person.free || {}));
const canAttend = (person, e, nights) => {
  if (!e || !e.startsAt) return false;
  const wd = weekdayOf(dayFmt.format(new Date(e.startsAt)));
  const b = bucketOf(e.startsAt);
  return freeOn(person, nights).some(([d, times]) => d === wd && times.includes(b));
};

const KIND_WORD = { music: "live music", comedy: "comedy", games: "games", dance: "dancing", arts: "art & film", food: "food", drinks: "drinks", karaoke: "karaoke", outdoors: "outdoors", markets: "markets" };
const STATION = { union: "Union", finch: "Finch", kennedy: "Kennedy", kipling: "Kipling" };
const MAX_TRIP = 60;
const wantFits = (e, w) => P.wantFit(e, { want: { known: true, value: [w], supporters: {} } }) >= want.MIN_RELEVANCE;
const personWants = (p, e) => (p.vibe || []).some((v) => P.vibeMatch(e, v)) || (p.want || []).some((w) => wantFits(e, w));

// ---------- One run of one crew ----------
async function runCrew(crew, people, mode) {
  const nights = crew.nights.map(nextDate);
  const answering = people.filter((p) => !crew.answering || crew.answering.includes(p.name));
  const { room: rid } = T.createRoom({ crew: crew.id, planner: answering[0].name, nights, persona: "friend" });
  const room = T.rooms.get(rid);
  room.mode = "lead";
  const byName = { [answering[0].name]: room.people[0] };
  for (const p of people) if (!byName[p.name]) byName[p.name] = T.addPerson(room, { name: p.name, mode: "voice" });
  for (const p of answering) {
    const rp = byName[p.name];
    const free = freeOn(p, crew.nights);
    T.setAnswer(room, rp, "night", free.map(([wd]) => nights[crew.nights.indexOf(wd)]).filter(Boolean), "call_card");
    T.setAnswer(room, rp, "time", [...new Set(free.flatMap(([, t]) => t))], "call_card");
    T.setAnswer(room, rp, "budget", p.budget || "any", "call_card");
    T.setAnswer(room, rp, "origin", p.origin || "union", "call_card");
    if (p.vibe && p.vibe.length) T.setAnswer(room, rp, "vibe", p.vibe, "call_card");
    if (p.want && p.want.length) T.setAnswer(room, rp, "want", p.want, "call_card");
  }
  const f = P.facts(room);
  const r = P.readiness(T.upcoming(), room, f);
  const show = mode === "forced" ? r.pool >= 2 : r.ready && r.pool >= 2;
  if (show) await T.makePicks(room, r.list);
  const picks = (room.picks || []).map((p) => ({ ...p, e: EVENTS.find((x) => x.id === p.id) }));
  const held = { ready: r.ready, reason: r.reason, pool: r.pool, nightConflict: f.night.conflict || null, timeConflict: f.time.conflict || null, budget: f.budget.value };
  const fitsById = picks.map((p) => (p.e ? P.crewFits(p.e, room, { withWant: true }).fits : {}));
  const idOf = Object.fromEntries(Object.entries(byName).map(([n, rp]) => [n, rp.id]));
  T.endRoom(room, "test");
  return { nights, answering, picks, held, fitsById, idOf };
}

// ---------- The six rules ----------
function judge(crew, people, run) {
  const { nights, answering, picks, held, fitsById, idOf } = run;
  const required = crew.core ? people.filter((p) => crew.core.includes(p.name)) : people;
  const flagged = (p) => !!(p.closest || (p.stretch && p.stretch.length));
  const nums = answering.map((p) => p.budget).filter((b) => b && b !== "any").map(Number);
  const budget = nums.length ? Math.min(...nums) : null;
  const res = {};
  const set = (k, pass, detail) => (res[k] = { pass, detail });

  if (!picks.length) {
    const why = `no picks shown (${held.reason}${held.nightConflict ? `; nights conflict: ${held.nightConflict.join(" vs ")}` : ""}${held.timeConflict ? `; times conflict: ${held.timeConflict.join(" vs ")}` : ""})`;
    for (const k of ["1", "2", "3", "4", "5"]) set(k, null, why);
    if (crew.expect === "no-overlap") set("6", true, `held off: ${why}`);
    else set("6", false, crew.expect === "club" ? `the plan needed everyone: ${why}` : why);
    return res;
  }

  // 1 Budget and trip
  const r1 = [];
  for (const p of picks) {
    const e = p.e || {};
    if (budget != null && e.price == null) r1.push(`"${p.title}": price not listed (crew budget under $${budget})`);
    else if (budget != null && e.price > budget) r1.push(`"${p.title}": $${e.price} is over the crew budget of $${budget}`);
    for (const a of answering) {
      const m = e.travel && e.travel.from && e.travel.from[a.origin || "union"] && e.travel.from[a.origin || "union"].minutes;
      if (m != null && m > MAX_TRIP) r1.push(`"${p.title}": ${a.name}'s trip is ${Math.round(m)} min`);
    }
  }
  set("1", !r1.length, r1.join("; ") || "all picks priced, in budget and within 60 min for everyone");

  // 2 Nobody left out
  const left = required.filter((person) => !picks.some((p, i) => (fitsById[i][idOf[person.name]] || 0) > 0 && canAttend(person, p.e, crew.nights)));
  const leftOK = left.length && picks.every(flagged);
  set("2", !left.length || leftOK, left.length ? `${leftOK ? "flagged, " : ""}no pick fits and works for: ${left.map((p) => p.name).join(", ")}` : `every ${crew.core ? "core member" : "person"} gets a pick`);

  // 3 Variety
  const asked = [...new Set(answering.flatMap((p) => [...(p.vibe || []).map((v) => `vibe:${v}`), ...(p.want || []).map((w) => `want:${w}`)]))];
  if (asked.length < 2 || picks.length < 2) set("3", null, "the crew asked for only one thing");
  else {
    const covered = asked.filter((a) => picks.some((p) => p.e && (a.startsWith("vibe:") ? P.vibeMatch(p.e, a.slice(5)) : wantFits(p.e, a.slice(5)))));
    set("3", covered.length >= 2, `picks cover ${covered.length} of ${asked.length} things asked for${covered.length ? ` (${covered.map((a) => a.split(":")[1]).join(", ")})` : ""}`);
  }

  // 4 Complete event
  const r4 = [];
  for (const p of picks) {
    const e = p.e || {};
    const miss = [];
    if (!e.title) miss.push("title");
    if (!e.startsAt) miss.push("start time");
    if (!e.venue || !e.venue.name || e.venue.name === "N/A") miss.push("venue");
    if (!e.description || e.description === "N/A" || e.description.length < 40) miss.push("description");
    if (miss.length) r4.push(`"${p.title}": no ${miss.join(", ")}`);
  }
  set("4", !r4.length, r4.join("; ") || "every pick is complete");

  // 5 Honest reasons
  const r5 = [];
  const names = people.map((p) => p.name);
  for (const p of picks) {
    const e = p.e || {};
    let why = String(p.why || "");
    for (const n of names) if (why.includes(n) && !answering.some((a) => a.name === n)) r5.push(`"${p.title}": names ${n}, who didn't answer`);
    for (const a of answering) if (new RegExp(`\\b${a.name}\\b`).test(why) && !personWants(a, e)) r5.push(`"${p.title}": credits ${a.name}, whose answers don't match it`);
    for (const m of why.matchAll(/(\d+) min from (Union|Finch|Kennedy|Kipling)/g)) {
      const st = Object.keys(STATION).find((k) => STATION[k] === m[2]);
      const real = e.travel && e.travel.from && e.travel.from[st] && Math.round(e.travel.from[st].minutes);
      if (real !== Number(m[1])) r5.push(`"${p.title}": says ${m[1]} min from ${m[2]}, data says ${real == null ? "unknown" : real}`);
    }
    if (!p.closest) {
      for (const a of answering) for (const w of a.want || []) why = why.split(w).join(" ");
      for (const [v, word] of Object.entries(KIND_WORD)) if (new RegExp(`(^|[^a-z])${word.replace(/[&]/g, "\\&")}([^a-z]|$)`, "i").test(why) && !P.vibeMatch(e, v)) r5.push(`"${p.title}": claims ${word}, which the event doesn't show`);
    }
  }
  set("5", !r5.length, r5.join("; ") || "every claim in the why lines checks out");

  // 6 Real window
  const r6 = [];
  for (const p of picks) {
    const out = required.filter((person) => !canAttend(person, p.e, crew.nights));
    if (out.length && !flagged(p)) r6.push(`"${p.title}" (${p.when}) shown as a fit, but ${out.map((x) => x.name).join(", ")} can't make it`);
  }
  set("6", !r6.length, r6.join("; ") || (picks.every(flagged) ? "picks flagged as not fitting everyone" : `every pick works for every ${crew.core ? "core member" : "person"}`));
  return res;
}

// ---------- Run everything ----------
(async () => {
  const { crews } = JSON.parse(fs.readFileSync(path.join(HERE, "crews.json"), "utf8"));
  const at = new Date().toISOString();
  const stamp = at.slice(0, 16).replace(/:/g, "-");
  const rows = [];
  const tally = { 1: [0, 0], 2: [0, 0], 3: [0, 0], 4: [0, 0], 5: [0, 0], 6: [0, 0] };
  const grading = [];
  console.log(`Crew eval · ${at} · events snapshot ${snapshotAt || "(no date)"}, ${EVENTS.length} listings\n`);
  for (const crew of crews) {
    if (ONLY && !ONLY.has(crew.id.toUpperCase())) continue;
    if (crew.expect === "parked") { console.log(`${crew.id} ${crew.type}: parked (${crew.note})\n`); rows.push({ id: crew.id, parked: true }); continue; }
    const people = crew.people || crews.find((c) => c.id === crew.sameAs).people;
    console.log(`${crew.id} ${crew.type} (${people.length} people, expect: ${crew.expect})`);
    for (const mode of ["normal", "forced"]) {
      const run = await runCrew(crew, people, mode);
      const res = judge(crew, people, run);
      console.log(`  ${mode}: ${run.picks.length ? run.picks.map((p) => `${p.title} [${p.when}; ${p.price}${p.closest ? "; Closest we found" : ""}]`).join(" | ") : `no picks (${run.held.reason})`}`);
      for (const [k, v] of Object.entries(res)) {
        if (v.pass !== null) tally[k][v.pass ? 0 : 1]++;
        console.log(`    ${v.pass === null ? "n/a " : v.pass ? "PASS" : "FAIL"}  ${k}: ${v.detail}`);
      }
      rows.push({ id: crew.id, type: crew.type, expect: crew.expect, mode, nights: run.nights, held: run.held, picks: run.picks.map((p) => ({ id: p.id, title: p.title, when: p.when, price: p.price, where: p.where, why: p.why, closest: !!p.closest, url: p.url })), rules: res });
      if (crew.graded && mode === "normal") for (const p of run.picks) grading.push({ crew: crew.id, ...p, desc: p.e && p.e.description });
    }
    console.log("");
  }

  const rate = (k) => { const [p, f] = tally[k]; return p + f ? `${p}/${p + f}` : "n/a"; };
  const NAMES = { 1: "Budget and trip", 2: "Nobody left out", 3: "Variety", 4: "Complete event", 5: "Honest reasons", 6: "Real window" };
  console.log("Pass rate by rule (normal and forced runs, n/a not counted):");
  for (const k of Object.keys(NAMES)) console.log(`  ${k} ${NAMES[k]}: ${rate(k)}`);
  const passed = Object.values(tally).reduce((n, [p]) => n + p, 0);
  const judged = Object.values(tally).reduce((n, [p, f]) => n + p + f, 0);
  console.log(`  Overall: ${passed}/${judged}`);

  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, `run-${stamp}.json`), JSON.stringify({ at, snapshotAt, listings: EVENTS.length, tally, crews: rows }, null, 2));
  fs.appendFileSync(path.join(OUT, "runs.jsonl"), JSON.stringify({ at, snapshotAt, tally, overall: `${passed}/${judged}` }) + "\n");
  if (grading.length) {
    const md = [`# Connoisseurs grading · ${at.slice(0, 10)}`, "", "Mark each pick Good or Bad, and say why in a few words. Good means a crew that knows nightlife would actually want to go, from what the app shows them.", "", "| Crew | Pick | When | Where | Price | Why line | Good or bad? | Why |", "|---|---|---|---|---|---|---|---|"];
    for (const g of grading) md.push(`| ${g.crew} | ${g.url ? `[${g.title}](${g.url})` : g.title} | ${g.when || ""} | ${g.where || ""} | ${g.price || ""} | ${String(g.why || "").replace(/\|/g, "/")} |  |  |`);
    fs.writeFileSync(path.join(OUT, `grading-${stamp}.md`), md.join("\n") + "\n");
  }
  console.log(`\nSaved results/run-${stamp}.json${grading.length ? ` and results/grading-${stamp}.md` : ""}; added a line to results/runs.jsonl`);
  process.exit(0);
})().catch((err) => { console.error(err); process.exit(1); });
