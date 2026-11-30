// Sidekick inside the app: links to /sk (the Plan tab, "Plan it", a squad's Plan / Join) open the Plan flow and the call
// in a full-screen layer over the app, instead of leaving for another page. The app stays loaded underneath, so leaving
// Sidekick lands exactly where you were, with no start-up loader.
//
//   SQ.sidekick.open(href)        open /sk... in the layer (or bring back a call that's minimized)
//   SQ.sidekick.close({ screen }) close it; the app goes to `screen` if given
//   SQ.sidekick.minimize(crew)    the call keeps running hidden; the app shows "On call · <crew>  Return" at the top
//   SQ.sidekick.ended()           the minimized call ended: the bar goes
//
// sidekick.js calls these through window.parent when it runs inside the layer (its EMBED mode). Opened on its own
// (a shared /sk/<room> link, the study checklist), Sidekick is still a page of its own, as before.
(() => {
  const SQ = window.SQ;
  let layer = null;
  let frame = null;
  let bar = null;
  let hidden = false;
  let pushed = false; // our history entry is on top (the phone's back button closes Sidekick)
  let skipPop = false;

  const skPath = (href) => {
    try {
      const u = new URL(href, location.href);
      return u.origin === location.origin && /^\/sk(\/|$)/.test(u.pathname) ? u.pathname + u.search : null;
    } catch { return null; }
  };
  // Everything that isn't the layer or its bar: hidden from taps and screen readers while Sidekick is open
  const appParts = () => [...document.body.children].filter((el) => el !== layer && el !== bar && el.tagName !== "SCRIPT");
  function appInert(on) {
    for (const el of appParts()) {
      if (on) { el.setAttribute("inert", ""); el.setAttribute("aria-hidden", "true"); }
      else { el.removeAttribute("inert"); el.removeAttribute("aria-hidden"); }
    }
    document.documentElement.classList.toggle("sk-open", on);
  }
  function push(href) {
    if (pushed) { history.replaceState({ skLayer: true }, "", href); return; }
    history.pushState({ skLayer: true }, "", href);
    pushed = true;
  }
  function unpush() {
    if (!pushed) return;
    pushed = false;
    skipPop = true;
    history.back();
  }
  function removeBar() {
    if (bar) bar.remove();
    bar = null;
    document.documentElement.style.removeProperty("--sq-top");
  }

  function open(href) {
    const path = skPath(href) || "/sk";
    if (layer && hidden) return show();
    if (!layer) {
      layer = document.createElement("div");
      layer.id = "skLayer";
      layer.className = "sk-layer";
      layer.setAttribute("role", "dialog");
      layer.setAttribute("aria-modal", "true");
      layer.setAttribute("aria-label", "Sidekick");
      frame = document.createElement("iframe");
      frame.id = "skFrame";
      frame.title = "Sidekick";
      frame.allow = "microphone; autoplay; clipboard-write";
      frame.src = path;
      layer.appendChild(frame);
      document.body.appendChild(layer);
      frame.addEventListener("load", () => { try { frame.contentWindow.focus(); } catch {} });
    } else frame.src = path;
    hidden = false;
    layer.classList.remove("hidden");
    appInert(true);
    push(path);
  }

  function close(opts = {}) {
    if (layer) layer.remove();
    layer = null;
    frame = null;
    hidden = false;
    removeBar();
    appInert(false);
    unpush();
    if (opts.screen && SQ.screens && SQ.screens[opts.screen]) SQ.go(opts.screen);
    else if (SQ.render) SQ.render(); // the Plan tab's live dot follows the call
  }

  function minimize(crew) {
    if (!layer) return;
    hidden = true;
    layer.classList.add("hidden");
    appInert(false);
    unpush();
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "skBar";
      bar.className = "sk-bar";
      bar.setAttribute("role", "region");
      bar.setAttribute("aria-label", "Ongoing call");
      bar.innerHTML = '<span class="sk-bar-orb" aria-hidden="true"></span><span class="sk-bar-t"></span><button type="button" class="sk-bar-btn" id="skReturn">Return</button>';
      document.body.appendChild(bar);
      bar.querySelector("#skReturn").addEventListener("click", show);
    }
    bar.querySelector(".sk-bar-t").textContent = `On call · ${crew || "your crew"}`;
    document.documentElement.style.setProperty("--sq-top", `${Math.ceil(bar.getBoundingClientRect().height)}px`);
    if (SQ.render) SQ.render();
    bar.querySelector("#skReturn").focus();
  }

  function show() {
    if (!layer) return;
    hidden = false;
    layer.classList.remove("hidden");
    removeBar();
    appInert(true);
    let path = "/sk";
    try { path = frame.contentWindow.location.pathname + frame.contentWindow.location.search; } catch {}
    push(path);
    try { frame.contentWindow.focus(); frame.contentWindow.postMessage({ sk: "shown" }, location.origin); } catch {}
  }

  function ended() {
    if (!hidden) return;
    close();
  }

  // Taps on any link to /sk inside the app open the layer
  document.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest && e.target.closest("a[href]");
    if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
    if (a.closest("#skLayer, #skBar")) return;
    const path = skPath(a.getAttribute("href"));
    if (!path) return;
    e.preventDefault();
    open(path);
  }, true);

  // The phone's back button: closes the Plan flow, or tucks a live call away (it keeps running)
  window.addEventListener("popstate", () => {
    if (skipPop) { skipPop = false; return; }
    if (!layer || hidden || !pushed) return;
    pushed = false;
    let live = false;
    try { live = Boolean(frame.contentWindow.SK_EMBED && frame.contentWindow.SK_EMBED.live()); } catch {}
    if (live) { try { frame.contentWindow.SK_EMBED.minimize(); return; } catch {} }
    close();
  });

  SQ.sidekick = { open, close, minimize, show, ended, isOpen: () => Boolean(layer && !hidden), hasCall: () => Boolean(layer && hidden) };
})();
