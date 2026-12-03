// The showcase demo: two private pages for the presenter, opened with the study key (SIDEKICK_STUDY_KEY).
//
//   /sk/present  slides 3-8 as a live page: Begin makes a fresh form room (the class night out), the presenter's
//                words are transcribed by the browser, Sidekick's two lines play from saved recordings
//                (public/audio/demo), then the room's link, its QR code with a live count, and "share it anywhere".
//   /sk/live     slide 14: what the class answered (first names, nights, vibes, feedback; never a budget or an area),
//                Sidekick's picks, "Lock in" (every phone on the room's page switches to the plan), then Explore.
//
// API (every call needs the key, as ?key=, the x-present-key header, or "key" in the body):
//   GET  /api/sk/present/check              is the key right?
//   POST /api/sk/present/begin              a fresh room; the previous demo room is set aside
//   GET  /api/sk/present/state?room=        the results (the latest demo room when no room is given)
//   POST /api/sk/present/picks  { room }    Sidekick picks now (the form closes)
//   POST /api/sk/present/lock   { room }    lock the top pick
//   GET  /api/sk/present/explore            the speakeasy search shown on Explore

const crypto = require("crypto");
const rooms = require("./rooms");
const P = require("./plan");

const CREW = "INF2573 night out";
const PLANNER = "Asia";

let current = null; // the latest demo room's id (memory only: a restart starts over with Begin)

function keyOk(req, url, body) {
  const key = process.env.SIDEKICK_STUDY_KEY;
  if (!key) return false;
  const given = String((body && body.key) || url.searchParams.get("key") || req.headers["x-present-key"] || "");
  const a = Buffer.from(given);
  const b = Buffer.from(key);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// The night out is the next Friday in Toronto (tomorrow, when the talk is on a Thursday); answers close the day
// before at 6 PM when that's still ahead. SIDEKICK_DEMO_NIGHT (YYYY-MM-DD) sets another night.
function demoNight(t = Date.now()) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(process.env.SIDEKICK_DEMO_NIGHT || "")) return process.env.SIDEKICK_DEMO_NIGHT;
  for (let i = 1; i <= 7; i++) {
    const iso = P.localDay(new Date(t + i * 86400000).toISOString());
    if (new Date(`${iso}T12:00:00Z`).getUTCDay() === 5) return iso;
  }
  return P.localDay(new Date(t + 86400000).toISOString());
}
function demoDeadline(night, t = Date.now()) {
  const x = new Date(`${night}T12:00:00Z`);
  x.setUTCDate(x.getUTCDate() - 1);
  const at = rooms._test.torontoAt(x.toISOString().slice(0, 10), 18);
  return at > t + 10 * 60000 ? at : null;
}

// Explore's search: "speakeasies" means a cocktail bar to SideQuest's search (lib/search/want.js). These are the
// four the presenter chose to show, with their spots on the map (approximate, for the drawing only).
const SPEAKEASIES = [
  { name: "Mahjong Bar", area: "Dundas West", note: "behind a convenience-store front", lat: 43.6497, lng: -79.4278 },
  { name: "Cry Baby Gallery", area: "Dundas West", note: "behind an art gallery", lat: 43.6492, lng: -79.4322 },
  { name: "Civil Liberties", area: "Bloordale", note: "cocktail bar", lat: 43.6611, lng: -79.4310 },
  { name: "BarChef", area: "Queen West", note: "cocktail bar", lat: 43.6479, lng: -79.4003 },
];

async function handle(req, res, url, { readBody, sendJSON }) {
  const action = url.pathname.split("/").filter(Boolean)[3];
  const body = req.method === "POST" ? await readBody(req) : {};
  if (!process.env.SIDEKICK_STUDY_KEY) return sendJSON(res, 403, { error: "The demo is locked. Set SIDEKICK_STUDY_KEY on the server." });
  if (!keyOk(req, url, body)) return sendJSON(res, 401, { error: "Wrong or missing key." });
  const roomId = String(body.room || url.searchParams.get("room") || current || "");
  if (req.method === "GET" && action === "check") return sendJSON(res, 200, { ok: true, room: current });
  if (req.method === "POST" && action === "begin") {
    const night = demoNight();
    const out = rooms.createRoom({ crew: CREW, planner: PLANNER, nights: [night], persona: "friend", form: true, deadline: demoDeadline(night), presentation: true, noLearn: true });
    current = out.room;
    return sendJSON(res, 200, { room: out.room, night: P.nightLabel(night), state: rooms.presentState(out.room) });
  }
  if (req.method === "GET" && action === "state") {
    const st = rooms.presentState(roomId);
    return st ? sendJSON(res, 200, st) : sendJSON(res, 404, { error: "No demo room yet. Press Begin on the presenter page first.", none: true });
  }
  if (req.method === "POST" && action === "picks") {
    const st = await rooms.presentPicks(roomId);
    return st ? sendJSON(res, 200, st) : sendJSON(res, 404, { error: "No demo room yet.", none: true });
  }
  if (req.method === "POST" && action === "lock") {
    const st = rooms.presentLock(roomId);
    return st ? sendJSON(res, 200, st) : sendJSON(res, 404, { error: "No demo room yet.", none: true });
  }
  if (req.method === "GET" && action === "explore") return sendJSON(res, 200, { query: "speakeasies", places: SPEAKEASIES });
  return sendJSON(res, 404, { error: "Not found" });
}

module.exports = { handle, demoNight, demoDeadline, SPEAKEASIES, _reset: () => { current = null; } };
