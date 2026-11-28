/* Sketch 2 — actions. Each is (arg, el) => optional next screen id (may be async).
   Anything that changes data goes to the server with SQ.act(type, args); the rest is UI state in SQ.u. */
(function () {
  const SQ = window.SQ;
  const A = {};
  const U = () => SQ.u;
  const toast = (m) => SQ.toast(m);
  const me = () => SQ.d.user;
  const toggle = (arr, v) => {
    const i = arr.indexOf(v);
    if (i >= 0) arr.splice(i, 1);
    else arr.push(v);
  };

  SQ.defaultReqDraft = () => ({ text: "", origin: (me() && me().origin) || "union", when: ["Friday night"], vibe: [], vibeQ: "", area: (me() && me().homeArea) || "", size: "2 to 4", budget: me() && me().budget != null ? String(me().budget) : "", source: "manual" });
  const emptyDayInfo = () => ({ entrances: [""], transit: "", home: "", coatCheck: { on: false, note: "" }, reentry: { on: false, note: "" }, stepFree: { on: false, note: "" }, quietRoom: { on: false, note: "" }, payments: [], floorPlan: null });
  SQ.emptyHostDraft = (over = {}) => ({ id: null, kind: "new", eventId: null, title: "", description: "", date: "", time: "20:00", endTime: "", price: "", age: (SQ.d.host && SQ.d.host.agePolicy === "19+") ? "19+" : "All ages", vibes: [], venue: { name: SQ.d.host && SQ.d.host.type === "Venue" ? SQ.d.host.name : "", address: "" }, image: null, ticketLink: (SQ.d.host && SQ.d.host.ticketLink) || "", dayInfo: emptyDayInfo(), fromRequest: null, aiMode: null, ...over });
  SQ.emptySpotDraft = () => ({ title: "", description: "", date: "", time: "20:00", endTime: "", price: "", vibes: [], venue: { name: "", address: "" }, organizer: "", ticketLink: "", image: null });

  // ---------- general ----------
  A.toast = (msg) => toast(msg);

  // ---------- attendee account and onboarding ----------
  A.demoLogin = async () => {
    await SQ.act("demoLogin");
    toast("You're in the demo account. Discover, Community and Sidequests are open to try.");
    return "discover";
  };
  // Sign-up checks, in order: the format of email and phone (red fields), then an email or phone that's
  // already on an account (a pop-up pointing to log in), then a taken username (free ones to pick)
  A.signup = async () => {
    const f = U().signup;
    const phone = f.phone.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
    f.bad = { email: !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim()), phone: !!f.phone.trim() && phone.length !== 10 };
    f.linked = U().handleTaken = null;
    if (!f.name.trim()) return toast("Add your name to continue.");
    if (f.bad.email || f.bad.phone) return;
    const r = await SQ.act("checkSignup", f);
    if (r.linked) return void (f.linked = r.linked);
    if (r.suggestions) return void (U().handleTaken = { bind: "signup.username", list: r.suggestions });
    await SQ.act("signup", f);
    return "ob-vibes";
  };
  A.closeLinked = () => {
    U().signup.linked = null;
  };
  A.loginLinked = () => {
    const f = U().signup;
    if (f.linked === "email") U().login.email = f.email.trim();
    f.linked = null;
    return "login";
  };
  // Usernames are checked as soon as you leave the field (sign-up and profile editing), with free ones to pick
  const setBind = (path, v) => {
    const keys = path.split(".");
    keys.slice(0, -1).reduce((o, k) => o[k], U())[keys[keys.length - 1]] = v;
  };
  A.checkHandle = async (value, el) => {
    const bind = el.dataset.bind;
    U().handleTaken = null;
    if (!value.replace(/^@+/, "").trim()) return;
    const name = bind.startsWith("signup") ? U().signup.name : U().profileDraft.name;
    const r = await SQ.act("checkSignup", { username: value, name });
    if (r.suggestions) U().handleTaken = { bind, list: r.suggestions };
  };
  A.pickHandle = (h) => {
    setBind(U().handleTaken.bind, h);
    U().handleTaken = null;
  };
  // Log in: email -> 6-digit code -> whichever account (attendee or host) uses that email
  A.requestCode = async () => {
    const l = U().login;
    l.error = null;
    try {
      const r = await SQ.post("/api/act", { type: "requestCode", args: { email: l.email } }).then((x) => x.result);
      Object.assign(l, { code: "", demoCode: r.demoCode || null, resendAt: Date.now() + 60000 });
      SQ.render();
      return "login-code";
    } catch (err) {
      l.error = err.message;
    }
  };
  A.verifyCode = async () => {
    const l = U().login;
    l.error = null;
    try {
      const r = (await SQ.post("/api/act", { type: "verifyCode", args: { email: l.email, code: l.code } })).result;
      SQ.setIds({ user: r.userId, host: r.hostId });
      await SQ.refresh();
      Object.assign(l, { code: "", demoCode: null });
      return r.role === "host" ? "host-demand" : me() && me().registered ? "discover" : "ob-vibes";
    } catch (err) {
      l.error = err.message;
    }
  };
  A.setRole = (r) => {
    U().role = r;
  };
  A.roleNext = () => (U().role === "host" ? "host-type" : "signup");
  // A vibe tile stands for several vibes: picking it adds them all, unpicking removes them
  A.toggleTile = (label) => {
    const t = SQ.TILES.find((x) => x[0] === label);
    const v = me().vibes;
    const on = t[2].some((x) => v.includes(x));
    return SQ.act("setProfile", { vibes: on ? v.filter((x) => !t[2].includes(x)) : [...v, ...t[2]] });
  };
  A.toggleVibe = (v) => SQ.act("setProfile", { vibes: me().vibes.includes(v) ? me().vibes.filter((x) => x !== v) : [...me().vibes, v] });
  A.addVibe = async () => {
    const t = U().vibeText.trim();
    if (!t) return;
    for (const v of t.split(/,\s*/).filter(Boolean)) await SQ.act("setProfile", { addVibe: v });
    U().vibeText = "";
  };
  A.vibesNext = () => (me().vibes.length < 2 ? toast("Pick two or more to continue.") : "ob-past");
  A.togglePast = (v) => SQ.act("setProfile", { togglePast: v });
  A.toggleWhen = (w) => SQ.act("setProfile", { toggleWhen: w });
  A.setDays = (d) => SQ.act("setProfile", { days: d });
  // The first area picked is home; trip times start from the station nearest it
  A.toggleArea = (name) => {
    const u = me();
    const areas = u.areas || [];
    const rest = areas.filter((a) => a !== name);
    const home = areas.includes(name) ? (u.homeArea === name ? rest[0] || "" : u.homeArea) : u.homeArea || name;
    const h = SQ.HOODS.find((x) => x[0] === home);
    return SQ.act("setProfile", { toggleArea: name, homeArea: home, origin: h ? h[3] : u.origin });
  };
  A.addArea = async () => {
    const q = U().areaText.trim().toLowerCase();
    const h = q && SQ.HOODS.find((x) => x[0].toLowerCase().includes(q));
    if (!h) return q && toast("That neighbourhood isn't on the map yet.");
    U().areaText = "";
    if (!(me().areas || []).includes(h[0])) await A.toggleArea(h[0]);
  };
  A.findFriend = () => {};
  A.syncContacts = async () => {
    await SQ.act("setProfile", { contactsSynced: true });
  };
  A.toggleMember = (name) => SQ.act("toggleMember", { name });
  // Friends page: "Add friend" searches people on Sidequest by name, @username, email or phone
  A.openFriends = () => {
    U().friendsPage = { q: "", found: null, searched: "" };
    return "friends";
  };
  // "+ Add Sidequesters": searches everyone on SideQuest for what's typed, or asks for a name first
  A.addSidequesters = async () => {
    const f = U().friendsPage;
    if (!f.q.trim()) {
      const i = document.querySelector(".sqr-search input");
      if (i) setTimeout(() => i.focus());
      return toast("Type a name, @username, email or phone, then tap Add Sidequesters.");
    }
    return A.findPeople();
  };
  A.findPeople = async () => {
    const f = U().friendsPage;
    if (!f.q.trim()) return toast("Type a name, @username, email or phone first.");
    f.found = (await SQ.act("findPeople", { q: f.q })).people;
    f.searched = f.q.trim();
  };
  A.addFriend = async (key) => {
    await SQ.act("addFriend", { key });
    const now = me().friendList.some((p) => p.key === key);
    const f = U().friendsPage;
    if (f.found) f.found = f.found.map((p) => (p.key === key ? { ...p, friend: now, pending: !now } : p));
    toast(now ? "Added to your friends." : "Friend request sent.");
  };
  A.answerFriend = async (arg) => {
    const [id, yes] = arg.split("|");
    await SQ.act("answerFriend", { id, accept: yes === "1" });
    toast(yes === "1" ? "You're friends now." : "Request declined.");
  };
  // A friend's profile: their recent sidequests, and remove friend
  A.openFriend = async (key) => {
    U().friendProfile = (await SQ.act("friendProfile", { key })).profile;
    return "friend";
  };
  A.removeFriend = async () => {
    const f = U().friendProfile;
    if (!confirm(`Remove ${f.full || f.name} from your friends?`)) return;
    await SQ.act("removeFriend", { key: f.key });
    toast("Removed from your friends.");
    SQ.back();
  };
  A.setOrigin = (o) => SQ.act("setProfile", { origin: o });
  A.setTransit = (t) => SQ.act("setProfile", { transit: t });
  A.setBudget = (v) => SQ.act("setProfile", { budget: v });
  A.setMaxMinutes = (v) => SQ.act("setProfile", { maxMinutes: v });
  A.finishOnboarding = async () => {
    await SQ.act("setProfile", { registered: true });
    return "discover";
  };

  // ---------- discover ----------
  // Discover filters (UI state; the feed itself stays the taste avatar's picks)
  const DF = () => U().df;
  // Custom opens its picker at once (From first); it stays open until Done (screens-attendee.js dfPicker)
  A.dfTod = (v) => {
    DF().tod = v;
    if (v === "Custom") U().dfPick = "todFrom";
    else if (/^tod/.test(U().dfPick || "")) U().dfPick = null;
  };
  A.dfDate = (v) => {
    DF().date = v;
    if (v === "Custom") U().dfPick = "from";
    else if (["from", "to"].includes(U().dfPick)) U().dfPick = null;
  };
  A.dfCat = (c) => toggle(DF().cats, c);
  A.dfCats = (c) => { DF().cats = c ? [c] : []; };
  A.dfFriends = (v) => { DF().friends = !!v; };
  A.dfAmen = (n) => toggle(DF().amen, n);
  // Sliders: "" turns the limit off; the price slider's top stop ($100+) and the chip's x do the same
  A.dfPrice = (v) => { DF().price = v === "" || Number(v) >= 100 ? "" : Number(v); };
  A.dfDist = (v) => { DF().dist = v === "" ? "" : Number(v); };
  A.dfClear = () => { U().df = SQ.emptyDf(); U().dfPick = null; };
  A.setWeekTab = (t) => { U().weekTab = t; };
  A.openMix = (l) => {
    U().mix = l;
    return "mix";
  };
  // A pin on Discover's map (launch.js has the rest of the map's actions)
  A.mapPin = (id) => {
    if (SQ.lx) SQ.lx.state().sel = `e${Number(id)}`;
    if (U().screen !== "discover") return "discover";
  };
  const shareText = async (text) => {
    try {
      if (navigator.share) await navigator.share({ title: "Sidequest", text });
      else {
        await navigator.clipboard.writeText(text);
        toast("Copied. Paste it in your group chat.");
      }
    } catch {}
  };
  A.shareWeek = () => shareText("My Weekly Sidequests on Sidequest, picked for my taste.");
  A.shareMix = () => shareText(`The ${U().mix || "Live Sets"} Vibe Mix on Sidequest this week.`);
  // Search: the AI ranks a page of picks within the filters that are on, and the results page reveals them 5 at a
  // time as you scroll, asking for the next page once they've all been shown. Changing a filter searches again.
  const REVEAL = 5;
  let searchRun = 0; // only the latest search may write its answer
  // The last search stays until a new one: searching the same words again from For you or Map reopens its results
  A.search = (arg, el, again = false) => {
    const s = U().search;
    const q = again ? s.ran : s.q.trim();
    if (!q) return toast("Say what you're in the mood for, like \"jazz and cheap eats\".");
    if (SQ.hideSuggest) SQ.hideSuggest();
    if (!again && !s.venue && q === s.ran && (s.result || s.loading) && SQ.u.screen !== "search") return "search";
    const run = ++searchRun;
    Object.assign(s, { venue: null, host: null, series: null, ran: q, loading: true, since: Date.now(), result: null, error: null, matches: [], shown: REVEAL, more: false, loadingMore: false, sig: SQ.filterSig() });
    if (SQ.u.screen !== "search") SQ.go("search");
    else SQ.render();
    // Places for the same words ("Chinese skewers", "karaoke with private rooms"), beside the events; the server only
    // searches when the words name something specific, within its usage caps, and keeps nothing
    s.places = null;
    const at = (SQ.lx && SQ.lx.state().loc) || null;
    s.placesNote = null;
    s.placesReason = null;
    SQ.post("/api/places", { query: q, userId: SQ.userId(), lat: at ? at.lat : null, lng: at ? at.lng : null })
      .then((r) => { if (run === searchRun) { s.places = Array.isArray(r.places) ? r.places : []; s.placesWant = r.want || null; s.placesNote = r.note || null; s.placesReason = r.reason || null; if (!s.loading) SQ.render(); } }, () => { if (run === searchRun) { s.places = []; if (!s.loading) SQ.render(); } });
    SQ.post("/api/search", { userId: SQ.userId(), query: q, only: SQ.filteredIds() })
      .then((r) => {
        if (run !== searchRun) return;
        Object.assign(s, { result: r, matches: r.matches, more: r.more });
      }, (err) => {
        if (run === searchRun) s.error = err.message;
      })
      .finally(() => {
        if (run !== searchRun) return;
        s.loading = false;
        SQ.saveSearch();
        SQ.render();
      });
  };
  // A venue picked from the search suggestions: list what's on there (the search screen reads s.venue)
  A.searchVenue = (name) => {
    const s = U().search;
    if (SQ.hideSuggest) SQ.hideSuggest();
    ++searchRun; // a keyword search still loading mustn't replace this
    Object.assign(s, { venue: String(name || ""), host: null, series: null, q: String(name || ""), ran: "", loading: false, result: null, error: null, matches: [], more: false, loadingMore: false });
    SQ.saveSearch();
    if (SQ.u.screen !== "search") return "search";
  };
  // A host's upcoming events (from the suggestions, or tapping the host on an event page)
  A.searchHost = (name) => {
    const s = U().search;
    if (SQ.hideSuggest) SQ.hideSuggest();
    ++searchRun;
    Object.assign(s, { host: String(name || ""), venue: null, series: null, q: String(name || ""), ran: "", loading: false, result: null, error: null, matches: [], more: false, loadingMore: false });
    SQ.saveSearch();
    if (SQ.u.screen !== "search") return "search";
  };
  // Every upcoming date of one recurring night ("See all dates" on its event page)
  A.searchSeries = (id) => {
    const s = U().search;
    const first = SQ.seriesEvents ? SQ.seriesEvents(id)[0] : null;
    ++searchRun;
    Object.assign(s, { series: String(id || ""), venue: null, host: null, q: first ? first.title : "", ran: "", loading: false, result: null, error: null, matches: [], more: false, loadingMore: false });
    SQ.saveSearch();
    if (SQ.u.screen !== "search") return "search";
  };
  // All / Events / Places on the results (All by default; kept for the next search too)
  A.searchKind = (kind) => {
    const s = U().search;
    s.kind = ["all", "events", "places"].includes(kind) ? kind : "all";
    s.shown = Math.max(s.shown || 0, REVEAL);
    SQ.saveSearch();
  };
  A.searchRetry = () => A.search(null, null, true); // "Try again" after a failed search: the same words and filters
  // The results page reached its end: show the next 5, fetching another page first if they've all been shown
  A.searchMore = async () => {
    const s = U().search;
    if (s.loading || s.loadingMore) return;
    if (s.shown < s.matches.length + (s.places || []).length) {
      s.shown += REVEAL;
      SQ.saveSearch();
      return;
    }
    if (!s.more) return;
    const run = searchRun;
    s.loadingMore = true;
    SQ.render();
    try {
      const exclude = [...s.matches.map((m) => m.id), ...me().notForMe];
      const r = await SQ.post("/api/search", { userId: SQ.userId(), query: s.ran, only: SQ.filteredIds(), exclude });
      if (run !== searchRun) return;
      s.matches = [...s.matches, ...r.matches];
      s.more = r.more && r.matches.length > 0;
      s.shown += REVEAL;
    } catch (err) {
      if (run === searchRun) s.more = false;
      toast(err.message);
    }
    if (run === searchRun) {
      s.loadingMore = false;
      SQ.saveSearch();
    }
  };
  A.openQuest = (id) => {
    U().quest = Number(id);
    return "quest";
  };
  A.follow = async (host) => {
    const r = await SQ.act("follow", { host });
    toast(r.following ? `Following ${host}. You'll hear about their next quest.` : `Unfollowed ${host}.`);
  };
  // ---------- Cards shown and tapped: ids, the screen and the position only (click-through, "seen and ignored") ----------
  const shownSig = {};
  const shownTimer = {};
  SQ.cardOrder = {};
  SQ.cardsShown = (surface, ids) => {
    const list = ids.map(Number).filter(Number.isFinite).slice(0, 20);
    const sig = list.join(",");
    if (!SQ.userId() || !list.length || shownSig[surface] === sig) return;
    shownSig[surface] = sig;
    SQ.cardOrder[surface] = list;
    clearTimeout(shownTimer[surface]);
    // After the screen has settled, so a card that flashed past during a re-render isn't counted
    shownTimer[surface] = setTimeout(() => {
      fetch("/api/cards", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ user: SQ.userId(), surface, ids: list }) }).catch(() => {});
    }, 800);
  };
  const cardAt = (id) => {
    const surface = U().screen;
    const pos = (SQ.cardOrder[surface] || []).indexOf(Number(id));
    return { surface, position: pos >= 0 ? pos : undefined };
  };
  // ---------- Optimistic taps: Save, More like this, Not for me ----------
  // A tap shows its result at once: SQ.fb.want holds what was tapped ("more:12" → true) until the server agrees, and
  // the change saves in the background (one request at a time per item; taps made meanwhile are caught up after).
  // On an error the tap goes back and a toast says so. A second tap takes it back. Places have no server side: their
  // More like this / Not for me stay in this browser. More like this and Not for me repaint in place (data-fb, no
  // re-render, so nothing is lost between quick taps); Save goes through the usual action and re-render.
  const FB = (SQ.fb = { want: {}, busy: {}, recent: new Set() });
  const isPlaceId = (id) => /^p/.test(String(id));
  const fbId = (id) => (isPlaceId(id) ? String(id) : String(Number(id)));
  const PLACE_KEY = () => `sq2.placeFb.${SQ.userId ? SQ.userId() || "anon" : "anon"}`;
  const placeFb = () => {
    try {
      const v = JSON.parse(localStorage.getItem(PLACE_KEY()));
      return { more: Array.isArray(v && v.more) ? v.more : [], hide: Array.isArray(v && v.hide) ? v.hide : [] };
    } catch {
      return { more: [], hide: [] };
    }
  };
  const SERVER = {
    save: (id) => (SQ.me().saved || []).includes(Number(id)),
    more: (id) => (isPlaceId(id) ? placeFb().more.includes(id) : (SQ.me().moreLike || []).includes(Number(id))),
    hide: (id) => (isPlaceId(id) ? placeFb().hide.includes(id) : (SQ.me().notForMe || []).includes(Number(id))),
  };
  const fbState = (kind, id) => {
    id = fbId(id);
    const k = `${kind}:${id}`;
    return k in FB.want ? FB.want[k] : !!(SQ.me() && SERVER[kind](id));
  };
  SQ.isSaved = (id) => fbState("save", id);
  SQ.isMore = (id) => fbState("more", id);
  SQ.isHidden = (id) => fbState("hide", id);
  SQ.hiddenNow = (id) => FB.recent.has(fbId(id)); // hidden this visit: its card stays, as "Hidden · Undo"
  async function fbSend(kind, id, want, ctx) {
    if (isPlaceId(id)) {
      const p = placeFb();
      p[kind] = want ? [...new Set([...p[kind], id])] : p[kind].filter((x) => x !== id);
      try { localStorage.setItem(PLACE_KEY(), JSON.stringify(p)); } catch {}
      return;
    }
    const eventId = Number(id);
    if (kind === "save") return SQ.act("save", { eventId, ...ctx });
    if (kind === "more") return SQ.act("moreLikeThis", { eventId, ...ctx });
    return SQ.act(want ? "notForMe" : "undoNotForMe", want ? { eventId, ...ctx } : { eventId });
  }
  function fbSync(kind, id, ctx = {}) {
    const k = `${kind}:${id}`;
    if (FB.busy[k]) return FB.busy[k];
    const run = (async () => {
      try {
        for (let i = 0; i < 4 && k in FB.want && SERVER[kind](id) !== FB.want[k]; i++) await fbSend(kind, id, FB.want[k], ctx);
        if (k in FB.want && SERVER[kind](id) === FB.want[k]) delete FB.want[k];
      } catch (err) {
        delete FB.want[k];
        if (kind === "hide") FB.recent.delete(id);
        fbPaint(id);
        if (kind === "save" && SQ.render) SQ.render();
        toast("Couldn't save that, so it's back as it was. Try again.");
        throw err;
      } finally {
        delete FB.busy[k];
      }
    })();
    FB.busy[k] = run;
    run.catch(() => {});
    return run;
  }
  SQ.fbSync = fbSync;
  // Repaint every copy of an item's buttons and card (lists, the map card, the event page) without a re-render
  function fbPaint(id) {
    const q = CSS.escape(id);
    const more = SQ.isMore(id), hidden = SQ.isHidden(id);
    document.querySelectorAll(`[data-fb-more="${q}"]`).forEach((b) => {
      b.classList.toggle("on", more);
      b.setAttribute("aria-pressed", String(more));
    });
    document.querySelectorAll(`[data-fb-card="${q}"]`).forEach((c) => c.classList.toggle("fb-hidden", hidden));
  }
  SQ.fbPaint = fbPaint;
  // More like this / Not for me / Undo: the buttons the card renderers draw (SQ.fbButtons, screens-attendee.js)
  function fbTap(kind, rawId, el) {
    const id = fbId(rawId);
    if (kind === "more") FB.want[`more:${id}`] = !SQ.isMore(id);
    else {
      const want = kind === "hide";
      FB.want[`hide:${id}`] = want;
      if (want) FB.recent.add(id);
    }
    fbPaint(id);
    const k = kind === "more" ? "more" : "hide";
    fbSync(k, id, isPlaceId(id) ? {} : cardAt(id));
    // On the event page there's no card to fold away: say so and go back
    if (kind === "hide" && U().screen === "quest" && !(el && el.closest("[data-fb-card]"))) {
      toast("Hidden. Fewer like this, and less from that organizer.");
      SQ.back();
    }
    if (kind === "unhide") {
      const b = document.querySelector(`[data-fb-card="${CSS.escape(id)}"] [data-fb="hide"]`);
      if (b) b.focus({ preventScroll: true });
    } else if (kind === "hide") {
      const u = el && el.closest("[data-fb-card]") && el.closest("[data-fb-card]").querySelector('[data-fb="unhide"]');
      if (u) u.focus({ preventScroll: true });
    }
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-fb]");
    if (!b || b.disabled) return;
    e.preventDefault();
    e.stopPropagation();
    fbTap(b.dataset.fb, b.dataset.arg, b);
  }, true);
  A.save = (id) => {
    const n = fbId(id);
    const want = !SQ.isSaved(n);
    FB.want[`save:${n}`] = want;
    toast(want ? "Saved to your Quest Log." : "Removed from saved.");
    const p = fbSync("save", n, cardAt(id));
    if (want && SQ.studyTask && SQ.studyTask.saving) SQ.studyTask.saving(Number(n), p);
  };
  // Share: the device's share sheet where there is one, else the link is copied
  A.share = async (id) => {
    const e = SQ.ev(id);
    const url = `${location.origin}/?quest=${id}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: e ? e.title : "SideQuest", url });
        return;
      } catch (err) {
        if (err && err.name === "AbortError") return;
      }
    }
    return A.copyLink(id);
  };
  A.accept = async (id) => {
    await SQ.act("accept", { eventId: Number(id) });
    U().quest = Number(id);
    return "tickets";
  };
  // Get tickets: 19+ sidequests ask your age once; free ones just go in your Sidequests; the rest hand off to the host's ticket page
  A.getTickets = async (id) => {
    const e = SQ.ev(id), u = SQ.me();
    U().quest = e.id;
    if (SQ.is19(e) && u.adult !== true) return u.adult === false ? "all-ages" : "age-check";
    if (e.price !== 0 && (e.ticketLink || e.sourceUrl)) return "tickets";
    await SQ.act("accept", { eventId: e.id });
    toast("You're in. It's in your Sidequests.");
    return A.gotTicket();
  };
  A.adultYes = async () => {
    await SQ.act("setProfile", { adult: true });
    SQ.u.history = SQ.u.history.filter((s) => s !== "age-check");
    return A.getTickets(U().quest);
  };
  A.adultNo = async () => {
    await SQ.act("setProfile", { adult: false });
    return "all-ages";
  };
  A.haveTicket = async (id) => {
    await SQ.act("accept", { eventId: Number(id) });
    SQ.startWallet(id);
    return "ticket-import";
  };
  A.connectTickets = (name) => toast(`${name} can't connect yet. A screenshot of the ticket works just as well.`);
  A.gotTicket = () => {
    U().logTab = "Upcoming";
    return "questlog";
  };
  A.addQuestTicket = () => A.addTicket(U().quest);
  // The same taps as actions (anything still using data-act="notForMe" / "moreLike"): optimistic too
  A.notForMe = (id) => fbTap("hide", id);
  A.undoNotForMe = (id) => fbTap("unhide", id);
  // "More like this": that event's vibes count for more in your taste (tap again to take it back)
  A.moreLike = (id) => fbTap("more", id);
  // Profile > Your taste: nudge a vibe up or down, take it out, or put it back to automatic
  A.tasteUp = (v) => setTaste(v, +1);
  A.tasteDown = (v) => setTaste(v, -1);
  A.tasteOut = (v) => SQ.act("setTaste", { vibe: v, value: 0 }).then(() => toast(`${v} is out of your taste.`));
  A.tasteAuto = (v) => SQ.act("setTaste", { vibe: v, value: null }).then(() => toast(`${v} is back to automatic.`));
  function setTaste(v, step) {
    const row = ((SQ.me().taste || {}).rows || []).find((r) => r.vibe === v);
    const now = row ? (row.edited != null ? row.edited : Math.round(Math.max(0, Math.min(5, row.weight)))) : 0;
    return SQ.act("setTaste", { vibe: v, value: Math.max(0, Math.min(5, now + step)) });
  }

  // ---------- events found by attendees: a link, a screenshot, or typed in -> draft -> unverified event ----------
  // open: the draft form is showing; mode: what filled it ("listing" = the page's own event data, or the AI)
  SQ.emptyShot = () => ({ link: "", open: false, preview: "", loading: false, error: null, mode: null, draft: { title: "", date: "", time: "", endTime: "", venue: "", address: "", area: "", price: "", priceTo: "", organizer: "", description: "", vibes: [], sourceUrl: "", source: "" } });
  A.addEvent = () => {
    U().shot = SQ.emptyShot();
    return "add-event";
  };
  // Shrink the screenshot to at most 1600px (JPEG) so uploads are quick and fit the AI's image limits
  const shrink = (file) => new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 1600 / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      resolve(c.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => reject(new Error("That file isn't an image we can read."));
    img.src = URL.createObjectURL(file);
  });
  // A fresh form that keeps the link they already pasted (after "we can't read that link")
  function freshShot() {
    const link = ((U().shot || {}).link || "").trim();
    const s = { ...SQ.emptyShot(), link };
    if (link) {
      s.draft.sourceUrl = link;
      try {
        s.draft.source = SQ.siteName(link);
      } catch {}
    }
    return (U().shot = s);
  }
  A.readShot = async (_, input) => {
    const file = input.files && input.files[0];
    if (!file) return;
    const s = freshShot();
    s.loading = true;
    try {
      s.preview = await shrink(file);
      SQ.render();
      const r = await SQ.post("/api/extract", { userId: SQ.userId(), image: s.preview });
      s.mode = r.mode;
      s.error = r.error || null;
      if (r.draft) Object.assign(s.draft, r.draft, { sourceUrl: r.draft.sourceUrl || s.draft.sourceUrl, source: r.draft.source || s.draft.source });
      if (s.draft.sourceUrl) A.loadCover(s.draft.sourceUrl).then(() => SQ.render());
    } catch (err) {
      s.error = err.message;
    }
    s.loading = false;
    s.open = true;
  };
  A.readLink = async () => {
    const url = U().shot.link.trim();
    if (!url) return toast("Paste the event's link first.");
    const s = (U().shot = { ...SQ.emptyShot(), link: url, loading: true });
    SQ.render();
    try {
      const r = await SQ.post("/api/from-link", { userId: SQ.userId(), url });
      if (r.existingId) {
        U().shot = null;
        U().quest = r.existingId;
        toast("That event is already on Sidequest. Here it is.");
        return "quest";
      }
      s.mode = r.mode;
      s.error = r.error || null;
      Object.assign(s.draft, r.draft || { sourceUrl: url });
      s.cover = (r.draft && r.draft.image) || null;
      if (r.mode === "unsupported") {
        s.loading = false; // no form: the message points to the screenshot and "Enter it yourself" buttons
        return;
      }
    } catch (err) {
      s.error = err.message;
      s.draft.sourceUrl = url;
    }
    s.loading = false;
    s.open = true;
  };
  // The cover preview: the listing's photo for the link in "Link to the original listing"
  A.loadCover = async (url) => {
    const s = U().shot;
    s.cover = null;
    if (!/^https?:\/\/\S+\.\S+/.test(url.trim())) return;
    s.coverLoading = true;
    SQ.render();
    try {
      const r = await SQ.post("/api/cover", { userId: SQ.userId(), url: url.trim() });
      if (s.draft.sourceUrl.trim() === url.trim()) s.cover = r.image;
    } catch {}
    s.coverLoading = false;
  };
  A.manualEvent = () => {
    const s = freshShot();
    s.open = true;
    if (s.link) A.loadCover(s.link).then(() => SQ.render());
  };
  A.shotArea = (a) => {
    U().shot.draft.area = U().shot.draft.area === a ? "" : a;
  };
  A.shotVibe = (v) => toggle(U().shot.draft.vibes, v);
  // Fields of an add-event form (paths into UI state) that are still empty; the form shows them in red
  SQ.missing = (paths) => paths.filter((p) => {
    const v = p.split(".").reduce((o, k) => o && o[k], U());
    return Array.isArray(v) ? !v.length : !String(v == null ? "" : v).trim();
  });
  const SHOT_FIELDS = ["shot.draft.title","shot.draft.date","shot.draft.time","shot.draft.endTime","shot.draft.venue","shot.draft.address","shot.draft.area","shot.draft.price","shot.draft.organizer","shot.draft.description","shot.draft.vibes","shot.draft.sourceUrl","shot.draft.source"];
  const SPOT_FIELDS = ["spotDraft.title","spotDraft.date","spotDraft.time","spotDraft.endTime","spotDraft.venue.name","spotDraft.venue.address","spotDraft.price","spotDraft.organizer","spotDraft.ticketLink","spotDraft.description","spotDraft.vibes"];
  function checkFilled(paths) {
    U().invalid = SQ.missing(paths);
    if (U().invalid.length) toast("Fill in the fields marked in red.");
    return !U().invalid.length;
  }
  A.importEvent = async () => {
    if (!checkFilled(SHOT_FIELDS)) return;
    const r = await SQ.act("importEvent", { draft: U().shot.draft, screenshot: U().shot.preview || null });
    const ticketId = U().shot.ticketId; // made from an unlinked ticket: link it and go back to the ticket
    U().shot = null;
    if (ticketId) {
      await SQ.act("linkTicket", { id: ticketId, eventId: r.eventId });
      toast(r.existing ? "That event is already on Sidequest. Your ticket is linked to it." : "Event added and your ticket is linked to it.");
      return SQ.back();
    }
    U().quest = r.eventId;
    toast(r.existing ? "That event is already on Sidequest. Here it is." : "Added as unverified. It's verified once someone else checks the listing.");
    return "quest";
  };
  // The purchase-ticket button: open the original listing, and remember this person has seen it so they can verify.
  // window.open goes first, before any await, or the browser blocks it as a popup.
  A.openTicket = async (id) => {
    const e = SQ.ev(id);
    window.open(e.ticketLink || e.sourceUrl, "_blank", "noopener");
    if (e.verification) await SQ.act("openTicket", { eventId: e.id });
  };
  A.verifyReal = async (id) => {
    await SQ.act("verify", { eventId: Number(id), real: true });
    toast("Thanks. You confirmed this event is real.");
  };
  A.verifyFake = async (id) => {
    const r = await SQ.act("verify", { eventId: Number(id), real: false });
    toast(r.status === "reported" ? "Thanks. It's hidden from feeds while it's reported." : "Thanks. Your report is in.");
  };
  A.openFlag = (id) => {
    U().flag = U().flag && U().flag.eventId === Number(id) ? null : { eventId: Number(id), field: "", note: "" };
  };
  A.flagField = (f) => {
    U().flag.field = f;
  };
  A.sendFlag = async () => {
    const f = U().flag;
    await SQ.act("flagInfo", f);
    U().flag = null;
    toast("Flagged. Everyone looking at this event will see it.");
  };

  // ---------- parties ----------
  A.sendToParty = async (id) => {
    await SQ.act("sendToParty", { eventId: Number(id) });
    toast(`Sent to ${SQ.d.party.name}. It's in the group vote.`);
    return "party";
  };
  A.addToVote = (id) => SQ.act("sendToParty", { eventId: Number(id) });
  A.vote = async (id) => {
    if (!SQ.d.party.poll.includes(Number(id))) await SQ.act("sendToParty", { eventId: Number(id) });
    return SQ.act("vote", { eventId: Number(id) });
  };
  A.partyCover = (cover) => SQ.act("partyCover", { cover });
  A.planIn = async (id) => {
    if (U().planOut === Number(id)) U().planOut = null;
    if (!SQ.me().log[id]) await SQ.act("accept", { eventId: Number(id) });
    toast("You're in. Your party can see it.");
  };
  A.planOut = (id) => {
    U().planOut = Number(id);
    toast("Got it. Your party will see you can't make it.");
  };
  A.changeMeet = () => {
    const v = prompt("Where should everyone meet?", U().meetAt || "");
    if (v && v.trim()) U().meetAt = v.trim();
  };
  A.noop = () => {};
  A.lockPoll = async () => {
    const r = await SQ.act("lockPoll");
    toast(`${SQ.d.party.name} is going to ${SQ.ev(r.eventId).title}.`);
    return "group-plan";
  };
  A.partyChat = async () => {
    const text = U().partyMsg.trim();
    if (!text) return;
    U().partyMsg = "";
    await SQ.act("partyChat", { text });
  };
  A.editMembers = () => {
    U().editMembers = !U().editMembers;
  };
  A.reblend = () => SQ.loadBlend(true);
  A.partyTheme = (name) => {
    U().partyTheme = U().partyTheme === name ? null : name;
  };

  // ---------- Quest Requests ----------
  A.upvote = (id) => SQ.act("upvote", { requestId: Number(id) });
  A.newRequest = () => {
    U().reqDraft = SQ.defaultReqDraft();
    return "request-new";
  };
  A.requestGap = (interest) => {
    if (SQ.d.user.demo) return toast("Requests aren't open in the demo account.");
    U().reqDraft = { ...SQ.defaultReqDraft(), text: interest, source: "gap" };
    return "request-new";
  };
  A.reqSet = (arg) => {
    const i = arg.indexOf(":");
    const [k, v] = [arg.slice(0, i), arg.slice(i + 1)];
    const d = U().reqDraft;
    // Vibe and when are multiselect; where is one area, and the map moves to it
    if (Array.isArray(d[k])) d[k] = d[k].includes(v) ? d[k].filter((x) => x !== v) : [...d[k], v];
    else d[k] = v;
    if (k === "area" && SQ.u.maps) delete SQ.u.maps["req-where"];
  };
  A.postRequest = async () => {
    const d = U().reqDraft;
    if (!d.text.trim()) return toast("Say what kind of quest you'd go to.");
    const r = await SQ.act("postRequest", d);
    toast(r.merged ? `Someone already asked for that. Your vote makes it ${r.votes}.` : "Request posted. If a host picks it up, you hear first.");
    U().reqDraft = SQ.defaultReqDraft();
    return "requests";
  };
  A.openNotif = (id) => {
    const n = me().notifications.find((x) => x.id === id);
    if (!n) return;
    if (n.link) { location.href = n.link; return; } // e.g. a Plan invite: opens the call or form (/sk/<room>)
    if (n.rate && n.eventId) return A.openRate(n.eventId);
    if (n.eventId) return A.openQuest(n.eventId);
    if (n.requestId) {
      SQ.act("readNotifications");
      return "requests";
    }
    if (n.friendFrom) return A.openFriends();
  };

  // ---------- Quest Log, rating, event day ----------
  A.setLogTab = (t) => {
    U().logTab = t;
  };
  A.openEventDay = (id) => {
    U().quest = Number(id);
    return "eventday";
  };
  A.skipToAfter = (id) => SQ.act("skipToAfter", { eventId: Number(id) });
  A.didGo = async (id) => {
    await SQ.act("attended", { eventId: Number(id), attended: true });
    return A.openRate(id);
  };
  A.didntGo = async (id) => {
    await SQ.act("attended", { eventId: Number(id), attended: false });
    toast("Thanks for being honest. We only count nights people really went.");
  };
  A.openRate = (id) => {
    const l = SQ.me().log[id] || {};
    U().quest = Number(id);
    U().rating = { stars: l.rating || 0, tags: l.tags || [], details: { ...(l.details || {}) }, with: [...(l.with || SQ.partyGoing(SQ.ev(id)))], photos: [...(l.photos || [])] };
    return "rate";
  };
  A.setDetail = (arg) => {
    const [k, n] = arg.split(":");
    U().rating.details[k] = U().rating.details[k] === Number(n) ? 0 : Number(n);
  };
  A.rateWith = (name) => toggle(U().rating.with, name);
  A.rateSomeone = () => {
    const n = (prompt("Who else was there?") || "").trim().slice(0, 30);
    if (n && !U().rating.with.includes(n)) U().rating.with.push(n);
  };
  // Photos are shrunk to 640px JPEGs so a few fit in the log
  A.addRatePhoto = async (file) => {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 640 / Math.max(bmp.width, bmp.height));
    const c = Object.assign(document.createElement("canvas"), { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) });
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    U().rating.photos.push(c.toDataURL("image/jpeg", 0.75));
  };
  A.removeRatePhoto = (i) => U().rating.photos.splice(Number(i), 1);
  A.openMemory = (id) => {
    U().quest = Number(id);
    return "memory";
  };
  A.toggleLogCal = () => {
    U().logTab = "Upcoming";
    U().logCal = !U().logCal;
  };
  A.calMonth = (d) => {
    U().calMonth = (U().calMonth || 0) + Number(d);
  };
  A.calDay = (k) => {
    U().calDay = k;
  };
  A.pickZone = (z) => {
    U().zone = U().zone === z ? null : z;
  };
  A.chatChannel = (c) => {
    U().chatCh = c;
  };
  A.wrapStep = (i) => {
    U().wrapStep = Number(i);
  };
  A.shareWrapped = (arg) => {
    const [n, vibe] = arg.split("|");
    return shareText(`I went on ${n} sidequests this year${vibe ? `, mostly ${vibe}` : ""}. Found on Sidequest.`);
  };
  // Check in: the venue's door QR (read by the browser when it can), or being there
  const checkIn = async (id, how) => {
    await SQ.act("checkIn", { eventId: Number(id), how });
    return "checkin-done";
  };
  A.scanCheckIn = async (file) => {
    if ("BarcodeDetector" in window) {
      try {
        const codes = await new window.BarcodeDetector({ formats: ["qr_code"] }).detect(await createImageBitmap(file));
        if (!codes.length) return toast("Couldn't find a QR code in that photo. Try again, or check in by location.");
      } catch {}
    }
    return checkIn(U().quest, "qr");
  };
  A.checkInHere = (id) => new Promise((resolve) => {
    const e = SQ.ev(id);
    if (!navigator.geolocation || !e.venue || e.venue.lat == null) return resolve(checkIn(id, "location"));
    navigator.geolocation.getCurrentPosition((pos) => {
      const r = Math.PI / 180;
      const km = 6371 * Math.hypot((pos.coords.longitude - e.venue.lng) * r * Math.cos(e.venue.lat * r), (pos.coords.latitude - e.venue.lat) * r);
      if (km > 0.5) {
        toast(`You look ${km.toFixed(1)} km away. Check in once you're at the door.`);
        return resolve();
      }
      resolve(checkIn(id, "location"));
    }, () => {
      toast("Location is off, so we checked you in on your word.");
      resolve(checkIn(id, "location"));
    }, { timeout: 8000 });
  });
  A.setStars = (n) => {
    U().rating.stars = Number(n);
  };
  A.toggleRateTag = (t) => toggle(U().rating.tags, t);
  A.submitRating = async () => {
    const r = U().rating;
    if (!r.stars) return toast("Tap a star rating first.");
    const res = await SQ.act("rate", { eventId: U().quest, stars: r.stars, tags: r.tags, details: r.details, with: r.with, photos: r.photos });
    toast(res.learned && res.learned.length ? `Story collected. Your taste avatar learned: ${res.learned.join(", ")}.` : "Story collected. Your taste avatar just updated.");
    U().logTab = "Completed";
    U().logCal = false;
    return "questlog";
  };
  A.findParty = (id) => {
    const e = SQ.ev(id);
    const crew = [...new Set([...SQ.partyGoing(e), ...(SQ.d.party.locked === e.id ? SQ.d.party.members : [])])];
    const spots = ["near the stage", "at the bar", "by the coat check", "out front"];
    toast(crew.length ? crew.map((n, i) => `${n} is ${spots[i % spots.length]}`).join(". ") + "." : "No one from your party is at this one. Send it to them?");
  };
  A.eventChat = async () => {
    const text = U().eventMsg.trim();
    if (!text) return;
    U().eventMsg = "";
    await SQ.act("eventChat", { eventId: U().quest, text, channel: U().chatCh || "general" });
  };

  // ---------- profile and switching ----------
  A.setTheme = (t) => SQ.setTheme(t);
  A.cycleTheme = () => {
    const order = ["dark", "light", "system"];
    SQ.setTheme(order[(order.indexOf(U().theme) + 1) % order.length]);
  };
  A.ageSetting = async () => {
    const u = me();
    if (u.adult === true) {
      if (confirm("Switch to all-ages picks? 19+ sidequests will be hidden.")) await SQ.act("setProfile", { adult: false });
    } else if (confirm("Are you 19 or older? The door still checks ID.")) await SQ.act("setProfile", { adult: true });
  };
  A.editProfile = () => {
    const u = me();
    U().profileDraft = { name: u.name || "", handle: u.handle || "" };
    U().handleTaken = null;
    U().profileAdd = null;
    return "profile-edit";
  };
  A.profileAdd = (k) => {
    U().profileAdd = U().profileAdd === k ? null : k;
  };
  A.saveProfile = async () => {
    const d = U().profileDraft;
    await SQ.act("setProfile", { name: d.name, handle: d.handle });
    U().handleTaken = null;
    SQ.back();
  };
  // A small square photo, so it fits in the profile
  async function square(file) {
    const bmp = await createImageBitmap(file);
    const side = Math.min(bmp.width, bmp.height);
    const c = Object.assign(document.createElement("canvas"), { width: 256, height: 256 });
    c.getContext("2d").drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, 256, 256);
    return c.toDataURL("image/jpeg", 0.8);
  }
  A.profilePhoto = async (file) => {
    await SQ.act("setProfile", { photo: await square(file) });
  };
  A.switchToHost = () => (SQ.d.host ? "host-demand" : "host-type");
  A.switchToAttendee = () => (me() ? (me().registered ? "discover" : "ob-vibes") : "landing");
  A.signOut = () => {
    SQ.setIds({ user: null });
    SQ.demoSession(false); // signed out on purpose: a reload stays signed out
    SQ.u.history = [];
    toast("Signed out.");
    return SQ.refresh().then(() => "landing");
  };

  // ---------- host registration ----------
  A.hostType = (t) => SQ.act("hostSet", { type: t });
  A.hostTypeNext = () => {
    const r = U().hostReg;
    const h = SQ.d.host;
    if (h && h.name && !r.name) Object.assign(r, { name: h.name, email: h.email, website: h.website || "", role: h.role || "", social: h.social, ticketLink: h.ticketLink, team: (h.team || []).slice() });
    return "host-account";
  };
  A.hostLoginAs = async (name) => {
    await SQ.act("hostLoginAs", { name });
    toast(`Signed in as ${name}.`);
    SQ.u.history = [];
    return "host-demand";
  };
  A.hostAccount = async () => {
    const r = U().hostReg;
    if (!r.name.trim()) return toast("Add your host name.");
    if (r.email.trim() && !/^\S+@\S+\.\S+$/.test(r.email.trim())) return toast("Check your work email.");
    await SQ.act("hostSet", { name: r.name, email: r.email, website: r.website, role: r.role });
    return "host-verify";
  };
  A.hostDoc = (k) => {
    U().hostReg.docKind = k;
  };
  A.hostDocFile = (file) => {
    if (file.size > 10 * 1024 * 1024) return toast("That file is over 10 MB.");
    U().hostReg.docFile = file.name;
  };
  A.hostVerifyNext = async () => {
    const r = U().hostReg;
    if (!r.docFile) return toast("Upload the document first.");
    await SQ.act("hostSet", { verifyDoc: { kind: r.docKind, file: r.docFile } });
    return "host-profile";
  };
  // Your vibes: each tile stands for a few vibes, all on or all off
  A.hostTile = (label) => {
    const t = SQ.TILES.find((x) => x[0] === label);
    const now = SQ.d.host.vibes;
    const on = t[2].some((v) => now.includes(v));
    return SQ.act("hostSet", { vibes: on ? now.filter((v) => !t[2].includes(v)) : [...now, ...t[2]] });
  };
  A.hostArea = (a) => {
    const now = SQ.d.host.areas || [];
    return SQ.act("hostSet", { areas: now.includes(a) ? now.filter((x) => x !== a) : [...now, a] });
  };
  A.hostAddArea = () => {
    const q = (prompt("Which neighbourhood?") || "").trim().toLowerCase();
    if (!q) return;
    const hood = SQ.HOODS.find((x) => x[0].toLowerCase().includes(q));
    if (!hood) return toast("We don’t know that neighbourhood yet.");
    if (!(SQ.d.host.areas || []).includes(hood[0])) return A.hostArea(hood[0]);
  };
  A.hostAge = (a) => SQ.act("hostSet", { agePolicy: a });
  A.hostLogo = async (file) => {
    await SQ.act("hostSet", { logo: await square(file) });
  };
  A.hostProfile = async () => {
    const h = SQ.d.host;
    if (!h.vibes.length) return toast("Pick at least one vibe.");
    await SQ.act("hostSet", { social: U().hostReg.social, ...(!h.area && { area: "Downtown" }) });
    return "host-ticketing";
  };
  A.hostTicketing = (t) => SQ.act("hostSet", { ticketing: t });
  A.hostTicketingNext = async () => {
    await SQ.act("hostSet", { ticketLink: SQ.d.host.ticketing === "Free RSVP in Sidequest" ? "" : U().hostReg.ticketLink });
    return "host-team";
  };
  A.teamRole = (role) => {
    U().hostReg.inviteRole = role;
  };
  A.teamAdd = () => {
    const r = U().hostReg;
    const email = r.invite.trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) return toast("Enter their email.");
    if (r.team.some((m) => m.email === email)) return toast("They’re already invited.");
    r.team.push({ email, role: r.inviteRole, status: "Invited" });
    r.invite = "";
  };
  A.teamRemove = (i) => {
    U().hostReg.team.splice(Number(i), 1);
  };
  A.hostTeamNext = async () => {
    await SQ.act("hostSet", { team: U().hostReg.team });
    return "host-claim";
  };
  A.claimToggle = (id) => {
    const c = U().hostReg.claim;
    const i = c.indexOf(Number(id));
    i < 0 ? c.push(Number(id)) : c.splice(i, 1);
  };
  A.claimListings = async () => {
    const ids = U().hostReg.claim || [];
    for (const eventId of ids) await SQ.act("claimListing", { eventId });
    if (ids.length) toast(`${ids.length} listing${ids.length === 1 ? "" : "s"} moved to your account.`);
    U().hostReg.claim = null;
    return "host-pending";
  };
  // ponytail: there's no review team in this sketch, so submitting approves straight away. Drop the hostApprove call once real review exists.
  A.hostSubmit = async () => {
    await SQ.act("hostSet", { team: U().hostReg.team, submit: true });
    await SQ.act("hostApprove");
    SQ.u.history = [];
    return "host-ready";
  };
  A.hostApprove = async () => {
    await SQ.act("hostApprove");
    toast("Approved. Your host tools are unlocked.");
  };

  // ---------- Add from a poster (hosts and attendees) ----------
  // Fill a form from one of the events read off the poster
  function fillFrom(target, draft) {
    const keep = target === "host" ? U().hostDraft : U().spotDraft;
    const d = JSON.parse(JSON.stringify(draft));
    if (target === "host") {
      if (!d.venue.name) d.venue = keep.venue; // a poster without a venue is at the host's own
      Object.assign(keep, { title: d.title, description: d.description, date: d.date, time: d.time || keep.time, endTime: d.endTime, price: d.price, vibes: d.vibes.length ? d.vibes : keep.vibes, venue: d.venue, image: d.image, ticketLink: d.ticketLink || keep.ticketLink });
    } else Object.assign(keep, d);
  }
  async function readPoster(target, file) {
    const st = (U().poster = { for: target, loading: true, error: null, result: null, pick: 0 });
    SQ.render();
    try {
      const image = await SQ.readImage(file);
      st.result = await SQ.post("/api/poster", { userId: SQ.userId(), hostId: SQ.hostId(), image });
      if (!st.result.events.length) st.error = "We couldn't find an event with a date on that image. You can still fill the form in yourself.";
      else fillFrom(target, st.result.events[0].draft);
      if (!st.result.events.length && target === "host") U().hostDraft.image = st.result.image; // still use it as the quest's poster
    } catch (err) {
      st.error = err.message;
    }
    st.loading = false;
  }
  A.posterHost = (file) => readPoster("host", file);
  A.posterSpot = (file) => readPoster("attendee", file);
  A.posterPick = (i) => {
    const st = U().poster;
    st.pick = Number(i);
    fillFrom(st.for, st.result.events[st.pick].draft);
  };
  A.spotEvent = () => {
    U().poster = null;
    U().spotDraft = SQ.emptySpotDraft();
    return "spot";
  };
  A.spotVibe = (v) => toggle(U().spotDraft.vibes, v);
  A.submitSpot = async () => {
    const d = U().spotDraft;
    if (!checkFilled(SPOT_FIELDS)) return;
    const r = await SQ.act("submitEvent", { draft: d });
    toast(r.merged ? "It was already on Sidequest. We added what your poster had that the listing didn't." : "Added. Thanks for sharing it with Toronto.");
    U().poster = null;
    U().spotDraft = SQ.emptySpotDraft();
    U().quest = r.eventId;
    SQ.u.history = [];
    return "quest";
  };
  A.claimListing = async (id) => {
    await SQ.act("claimListing", { eventId: Number(id) });
    toast("It's yours now: it shows in your quests, and you can message the people going.");
    U().poster = null;
    U().hostDraft = SQ.emptyHostDraft();
    U().hostQuest = Number(id);
    SQ.u.history = [];
    return "host-quests";
  };

  // ---------- host: create, drafts and publish ----------
  const keyOf = (iso) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "America/Toronto" });
  const timeOf = (iso) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "America/Toronto" });
  const real = (x) => (x && x !== "N/A" ? x : "");
  // A draft from a published sidequest, for editing it or running it again
  function draftFromEvent(e, over = {}) {
    const di = e.dayInfo || {};
    const sw = (o) => ({ on: !!(o && o.on), note: (o && o.note) || "" });
    return SQ.emptyHostDraft({ title: e.title, description: real(e.description), date: keyOf(e.startsAt), time: timeOf(e.startsAt), endTime: e.endsAt ? timeOf(e.endsAt) : "", price: e.price == null ? "" : String(e.price), age: e.agePolicy === "19+" || (e.tags || []).includes("19+") ? "19+" : "All ages", vibes: [...(e.vibes || [])],
      venue: { name: real(e.venue && e.venue.name), address: real(e.venue && e.venue.address) }, image: e.image || null, ticketLink: e.ticketLink || "",
      dayInfo: { ...emptyDayInfo(), entrances: di.entrances && di.entrances.length ? [...di.entrances] : [real(di.entrance)], transit: di.transit || "", home: di.home || "", coatCheck: sw(di.coatCheck), reentry: sw(di.reentry), stepFree: sw(di.stepFree), quietRoom: sw(di.quietRoom), payments: [...(di.payments || [])], floorPlan: di.floorPlan || null }, ...over });
  }
  const saveDraft = async (d) => {
    const r = await SQ.act("saveDraft", { draft: d });
    d.id = r.draftId;
    return r.draftId;
  };
  A.newDraft = () => {
    U().hostDraft = SQ.emptyHostDraft();
    U().poster = null;
    return "host-create";
  };
  A.duplicate = async (id) => {
    const e = SQ.ev(id);
    const d = draftFromEvent(e, { kind: "duplicate", date: "" });
    // Same weekday and time, a week after the last one (or the next one from today)
    const next = new Date(Math.max(Date.parse(e.startsAt), SQ.now().getTime()) + 7 * 86400000);
    d.date = keyOf(next);
    d.title = `${e.title} · ${next.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/Toronto" })}`;
    await saveDraft(d);
    toast("Duplicated to your drafts. Check the day, then publish.");
    U().hostTab = "Drafts";
    return "host-quests";
  };
  A.openDraft = (id, el) => {
    const d = ((SQ.d.host && SQ.d.host.drafts) || []).find((x) => x.id === id);
    if (!d) return;
    if (d.test && SQ.u.screen === "host-quests") {
      U().hostDraftId = d.id;
      return "host-draft-test";
    }
    U().hostDraft = { ...SQ.emptyHostDraft(), ...JSON.parse(JSON.stringify(d)), dayInfo: { ...emptyDayInfo(), ...(d.dayInfo || {}) } };
    U().poster = null;
    return "host-create";
  };
  A.deleteDraft = async (id) => {
    if (!confirm("Delete this draft?")) return;
    await SQ.act("deleteDraft", { id });
    toast("Draft deleted.");
    if (SQ.u.screen === "host-draft-test") return "host-quests";
  };
  A.editQuest = (id) => {
    U().hostDraft = draftFromEvent(SQ.ev(id), { eventId: Number(id) });
    U().poster = null;
    return "host-create";
  };
  A.editDayInfo = (id) => {
    A.editQuest(id);
    return "host-create-dayinfo";
  };
  A.draftSet = (arg) => {
    const i = arg.indexOf(":");
    U().hostDraft[arg.slice(0, i)] = arg.slice(i + 1);
  };
  // Vibe tags are the tiles attendees pick from; each stands for a few vibes
  A.draftVibe = (label) => {
    const d = U().hostDraft;
    const t = SQ.TILES.find((x) => x[0] === label);
    d.vibes = t[2].some((v) => d.vibes.includes(v)) ? d.vibes.filter((v) => !t[2].includes(v)) : [...d.vibes, ...t[2]];
  };
  A.draftPay = (p) => toggle(U().hostDraft.dayInfo.payments, p);
  A.draftNext = async () => {
    const d = U().hostDraft;
    if (!d.title.trim() || !d.date) return toast("Add a title and pick a day to continue.");
    if (!d.eventId) await saveDraft(d); // nothing is lost if they close the form now
    return "host-create-dayinfo";
  };
  A.addEntrance = () => {
    U().hostDraft.dayInfo.entrances.push("");
  };
  A.dayToggle = (k) => {
    const x = U().hostDraft.dayInfo[k];
    x.on = !x.on;
  };
  A.dayNote = (k) => {
    const x = U().hostDraft.dayInfo[k];
    if (k === "quietRoom") return A.dayToggle(k);
    const v = prompt("Add a detail attendees see", x.note || "");
    if (v == null) return;
    x.note = v.trim().slice(0, 80);
    if (x.note) x.on = true;
  };
  // The floor plan: shrunk to 1000px so it fits on the listing
  A.floorPlan = async (file) => {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 1000 / Math.max(bmp.width, bmp.height));
    const c = Object.assign(document.createElement("canvas"), { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) });
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    U().hostDraft.dayInfo.floorPlan = c.toDataURL("image/jpeg", 0.75);
  };
  A.aiDraft = async () => {
    const d = U().hostDraft;
    if (!d.fromRequest) return;
    U().drafting = true;
    SQ.render();
    try {
      const r = await SQ.post("/api/draft", { hostId: SQ.hostId(), requestId: d.fromRequest });
      Object.assign(d, { title: r.title, description: r.description, vibes: r.vibes.length ? r.vibes : d.vibes, price: r.price == null ? d.price : String(r.price), time: r.time || d.time, aiMode: r.mode });
      if (r.error) toast("The AI didn't answer, so this is a simple draft.");
    } catch (err) {
      toast(err.message);
    }
    U().drafting = false;
  };
  const cleanDraft = (d) => ({ ...d, dayInfo: { ...d.dayInfo, entrances: d.dayInfo.entrances.filter((x) => x.trim()) } });
  A.publish = async () => {
    const d = cleanDraft(U().hostDraft);
    const r = await SQ.act("publish", { draft: d });
    if (r.edited) {
      toast("Saved. Attendees see the changes now.");
      U().hostDraft = SQ.emptyHostDraft();
      SQ.u.history = [];
      U().hostQuest = r.eventId;
      return "host-checkin";
    }
    if (r.merged) toast("That event was already listed, so we merged your details into it. It's yours now.");
    const e = { vibes: d.vibes };
    U().hostQuest = r.eventId;
    U().published = { ...r, fits: Object.values(SQ.d.friends).filter((f) => f.vibes.some((v) => e.vibes.includes(v))).length + (me() && me().vibes.some((v) => e.vibes.includes(v)) ? 1 : 0) + (r.requesters || 0) };
    U().hostDraft = SQ.emptyHostDraft();
    U().poster = null;
    SQ.u.history = [];
    return "host-published";
  };
  A.schedulePublish = async () => {
    const r = await SQ.act("publish", { draft: cleanDraft(U().hostDraft), publishAt: SQ.nextMonday9() });
    toast("Scheduled for Monday 9 AM. It's in your drafts until then.");
    U().hostDraft = SQ.emptyHostDraft();
    U().hostTab = "Drafts";
    SQ.u.history = [];
    return r.scheduled ? "host-quests" : undefined;
  };
  // Draft test: from a request, or from a saved draft
  A.testFromRequest = async (id) => {
    A.draftFromRequest(id);
    const d = U().hostDraft;
    await A.aiDraft();
    const draftId = await saveDraft(d);
    await SQ.act("testDraft", { id: draftId });
    U().hostDraftId = draftId;
    return "host-draft-test";
  };
  A.testDraft = async () => {
    await SQ.act("testDraft", { id: U().hostDraftId });
  };
  A.simulateDraft = async () => {
    await SQ.act("simulateDraft", { id: U().hostDraftId });
    toast("Simulated 3 days of interest from people whose taste fits.");
  };
  A.applyTweak = async () => {
    const d = ((SQ.d.host && SQ.d.host.drafts) || []).find((x) => x.id === U().hostDraftId);
    const tw = d && SQ.tweakFor(d);
    if (!tw) return;
    if (tw.go) {
      A.openDraft(d.id);
      return tw.go;
    }
    await SQ.act("saveDraft", { draft: { ...d, ...tw.set } });
    toast("Tweak applied to the draft.");
  };
  A.viewAsAttendee = (id) => {
    if (!me()) return toast("Sign up as an attendee (Profile > Request a quest) to see it in a feed.");
    U().quest = Number(id);
    return "quest";
  };

  // ---------- host: Demand Insights ----------
  A.toggleDemandMap = () => {
    U().demandMap = !U().demandMap;
  };
  A.requestOnMap = () => {
    U().demandMap = true;
    return "host-demand";
  };
  A.planFromMap = () => A.requestOnMap();
  A.hostTab = (t) => {
    U().hostTab = t;
  };
  A.insightTab = (t) => {
    U().insightTab = t;
  };
  A.insightDays = (n) => {
    U().insightDays = Number(n);
  };
  A.openRequest = (id) => {
    U().hostRequest = Number(id);
    return "host-request";
  };
  A.claim = async (id) => {
    const r = await SQ.act("claim", { requestId: Number(id) });
    toast(`Claimed. ${r.told} requesters were told you're on it.`);
  };
  A.unclaim = (id) => SQ.act("unclaim", { requestId: Number(id) });
  // The next Friday / Saturday / Sunday / weeknight, for a request's "when"
  function nextDateFor(when) {
    const target = { Fridays: [5], "Friday night": [5], Saturdays: [6], Sundays: [0], "Weekend days": [6, 0], Weeknights: [1, 2, 3, 4] }[when];
    for (let i = 1; i <= 14; i++) {
      const d = new Date(SQ.now().getTime() + i * 86400000);
      const key = d.toLocaleDateString("en-CA", { timeZone: "America/Toronto" });
      if (!target || target.includes(new Date(key).getUTCDay())) return key;
    }
    return "";
  }
  A.draftFromRequest = (id) => {
    const r = SQ.req(id);
    U().poster = null;
    U().hostDraft = SQ.emptyHostDraft({ fromRequest: r.id, title: r.text.replace(/^\w/, (c) => c.toUpperCase()), date: nextDateFor((r.whens || [r.when])[0]), price: r.budget == null ? "" : String(r.budget) });
    setTimeout(() => A.aiDraft().then(SQ.render), 0); // draft with AI straight away
    return "host-create";
  };

  // ---------- host: event day, messages, recap ----------
  A.openHostQuest = (id) => {
    U().hostQuest = Number(id);
    const e = SQ.ev(id);
    if (e && (e.over || e.ended)) return A.openRecap(id);
    return "host-checkin";
  };
  A.openCheckin = (id) => {
    U().hostQuest = Number(id);
    return "host-checkin";
  };
  A.openRecap = (id) => {
    U().hostQuest = Number(id);
    U().insightTab = "Recap";
    return "host-insights";
  };
  A.checkin = (name) => SQ.act("checkin", { eventId: U().hostQuest, name });
  // Scan a ticket QR at the door: a guest's name checks them in; any other ticket code counts as one more in
  A.scanGuest = async (file) => {
    if (!("BarcodeDetector" in window)) return toast("This browser can't read QR codes. Check guests in by name below.");
    const codes = await new window.BarcodeDetector({ formats: ["qr_code", "pdf417", "aztec", "code_128"] }).detect(await createImageBitmap(file)).catch(() => []);
    if (!codes.length) return toast("Couldn't find a ticket code in that photo. Try again closer up.");
    const text = codes[0].rawValue.trim();
    const e = SQ.ev(U().hostQuest);
    const guest = [...(e.friends || []), ...(e.attendees || [])].find((g) => text.toLowerCase().includes(g.toLowerCase()));
    const name = guest || `Ticket ${text.slice(-6)}`;
    if ((SQ.d.checkins[e.id] || []).includes(name)) return toast(`${name} is already in.`);
    await SQ.act("checkin", { eventId: e.id, name });
    toast(`${name} checked in.`);
  };
  A.quickUpdate = async (text) => {
    const r = await SQ.act("hostMessage", { eventId: U().hostQuest, text, audience: "attendees" });
    toast(`Posted "${text}"${r.reached ? ` to ${r.reached} ${r.reached === 1 ? "person" : "people"}` : ""}. It's pinned on their event day screen.`);
  };
  A.endEvent = async (id) => {
    if (!confirm("End the event? Attendees are asked if they went and how it was.")) return;
    await SQ.act("endEvent", { eventId: Number(id) });
    toast("Event ended. Attendees are asked if they went and how it was.");
    U().hostQuest = Number(id);
    U().insightTab = "Recap";
    return "host-insights";
  };
  A.inviteFollow = async (id) => {
    const r = await SQ.act("inviteFollow", { eventId: Number(id) });
    toast(r.asked ? `Asked ${r.asked} ${r.asked === 1 ? "guest" : "guests"} who rated it 4 or 5 stars to follow you.` : "No one who rated it 4 or 5 stars is left to ask.");
  };
  A.msgEvent = (id) => {
    Object.assign(U().msg, { eventId: Number(id), audience: "attendees" });
  };
  A.msgAudience = (k) => {
    U().msg.audience = k;
  };
  A.msgQuick = (t) => {
    U().msg.text = t;
  };
  A.msgWhen = (k) => {
    U().msg.when = k;
  };
  A.hostMessage = async () => {
    const m = U().msg;
    if (m.audience === "attendees" && !m.eventId) return toast("Pick which sidequest this is about.");
    if (!m.text.trim()) return toast("Write an update first.");
    if (m.when === "later" && !m.sendAt) return toast("Pick when to send it.");
    const r = await SQ.act("hostMessage", { eventId: m.audience === "attendees" ? m.eventId : null, text: m.text, audience: m.audience, sendAt: m.when === "later" ? new Date(m.sendAt).toISOString() : null });
    m.text = "";
    m.sendAt = "";
    toast(r.scheduled ? "Scheduled. It goes out at that time." : `Sent${r.reached ? ` to ${r.reached} ${r.reached === 1 ? "person" : "people"}` : ""}.${m.audience === "attendees" ? " It's pinned on their event day screen too." : ""}`);
  };
  A.copyLink = async (id) => {
    const url = `${location.origin}/?quest=${id}`;
    try {
      await navigator.clipboard.writeText(url);
      toast("Link copied");
    } catch {
      prompt("Copy this link", url);
    }
  };
  A.openUrl = (url) => {
    if (/^https:\/\//.test(url)) window.open(url, "_blank", "noopener");
  };

  SQ.actions = Object.assign(A, SQ.actions || {}); // screens defined before this file may have added their own
})();
