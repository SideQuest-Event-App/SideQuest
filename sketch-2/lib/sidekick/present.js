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
//   POST /api/sk/present/stt                the presenter's words so far (raw audio body) -> { text }, ElevenLabs
//                                           speech-to-text. The key needs the Speech to Text permission. Env:
//                                           ELEVENLABS_API_KEY, ELEVENLABS_STT_MODEL, SIDEKICK_STT_DAILY (calls, 600).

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

// The night out is the next Friday in Toronto (tomorrow, when the talk is on a Thursday). SIDEKICK_DEMO_NIGHT
// (YYYY-MM-DD) sets another night. demoDeadline is kept for reference; the demo room has no deadline, so the form
// can't close in the middle of the talk.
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
  { name: "Mahjong Bar", img: "/img/demo/mahjong.jpg", area: "Dundas West", note: "behind a convenience-store front", lat: 43.6497, lng: -79.4278 },
  { name: "Cry Baby Gallery", img: "/img/demo/crybaby.jpg", area: "Dundas West", note: "behind an art gallery", kind: "Speakeasy · cocktail bar", open: true, lat: 43.6492, lng: -79.4322 }, // open: the place page the animation opens
  { name: "Civil Liberties", img: "/img/demo/civil-liberties.jpg", area: "Bloordale", note: "cocktail bar", lat: 43.6611, lng: -79.4310 },
  { name: "BarChef", img: "/img/demo/barchef.jpg", area: "Queen West", note: "cocktail bar", lat: 43.6479, lng: -79.4003 },
];

// ---------- Speech to text (ElevenLabs) ----------
const STT_MAX = 4 * 1024 * 1024;
let stt = { day: "", n: 0, off: "" }; // off: why it's switched off until a restart ("permission")
function readRaw(req) {
  return new Promise((resolve) => {
    const parts = [];
    let size = 0;
    req.on("data", (c) => { size += c.length; if (size > STT_MAX) { req.destroy(); resolve(null); } else parts.push(c); });
    req.on("end", () => resolve(Buffer.concat(parts)));
    req.on("error", () => resolve(null));
  });
}
async function transcribe(audio, type) {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key || process.env.SIDEKICK_ELEVENLABS_OFF === "1") return { status: 503, body: { error: "Speech to text isn't set up.", reason: "no-key" } };
  if (stt.off) return { status: 503, body: { error: "The ElevenLabs key can't do speech to text.", reason: stt.off } };
  const day = new Date().toISOString().slice(0, 10);
  if (stt.day !== day) stt = { day, n: 0, off: "" };
  if (++stt.n > Number(process.env.SIDEKICK_STT_DAILY || 600)) return { status: 429, body: { error: "Today's speech-to-text limit is used up.", reason: "cap" } };
  const ext = /mp4|m4a|aac/.test(type) ? "m4a" : /ogg/.test(type) ? "ogg" : /wav/.test(type) ? "wav" : "webm";
  const form = new FormData();
  form.append("model_id", process.env.ELEVENLABS_STT_MODEL || "scribe_v1");
  form.append("language_code", "en");
  form.append("tag_audio_events", "false");
  form.append("file", new Blob([audio], { type: type || "audio/webm" }), `said.${ext}`);
  const base = (process.env.ELEVENLABS_BASE_URL || "https://api.elevenlabs.io").replace(/\/$/, "");
  try {
    const r = await fetch(`${base}/v1/speech-to-text`, { method: "POST", headers: { "xi-api-key": key }, body: form, signal: AbortSignal.timeout(8000) });
    const data = await r.json().catch(() => ({}));
    if (r.status === 401 || r.status === 403) {
      const why = JSON.stringify(data.detail || data).includes("permission") ? "permission" : "auth";
      stt.off = why;
      console.log(`[present] speech to text off: ${why} (${r.status})`);
      return { status: 503, body: { error: "The ElevenLabs key can't do speech to text.", reason: why } };
    }
    if (!r.ok) return { status: 502, body: { error: "Speech to text failed.", reason: `http-${r.status}` } };
    return { status: 200, body: { text: String(data.text || "").replace(/\s+/g, " ").trim() } };
  } catch {
    return { status: 504, body: { error: "Speech to text took too long.", reason: "timeout" } };
  }
}

async function handle(req, res, url, { readBody, sendJSON }) {
  const action = url.pathname.split("/").filter(Boolean)[3];
  if (req.method === "POST" && action === "stt") {
    if (!process.env.SIDEKICK_STUDY_KEY) return sendJSON(res, 403, { error: "The demo is locked." });
    if (!keyOk(req, url, {})) return sendJSON(res, 401, { error: "Wrong or missing key." });
    const audio = await readRaw(req);
    if (!audio || audio.length < 1000) return sendJSON(res, 400, { error: "No audio." });
    const out = await transcribe(audio, String(req.headers["content-type"] || ""));
    return sendJSON(res, out.status, out.body);
  }
  const body = req.method === "POST" ? await readBody(req) : {};
  if (!process.env.SIDEKICK_STUDY_KEY) return sendJSON(res, 403, { error: "The demo is locked. Set SIDEKICK_STUDY_KEY on the server." });
  if (!keyOk(req, url, body)) return sendJSON(res, 401, { error: "Wrong or missing key." });
  const roomId = String(body.room || url.searchParams.get("room") || current || "");
  if (req.method === "GET" && action === "check") return sendJSON(res, 200, { ok: true, room: current });
  if (req.method === "POST" && action === "begin") {
    const night = demoNight();
    const out = rooms.createRoom({ crew: CREW, planner: PLANNER, nights: [night], persona: "friend", form: true, presentation: true, noLearn: true }); // no deadline: answers stay open until slide 14 shows the picks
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

module.exports = { handle, demoNight, demoDeadline, SPEAKEASIES, _reset: () => { current = null; stt = { day: "", n: 0, off: "" }; } };
