/* motion.js — one scroll-in / scroll-out system for both pages.
   Mark the HTML and this file does the rest:
     data-reveal="up|down|left|right|scale|fade"   this element comes in when it reaches the screen (default up)
     data-reveal-children="up|…"                   every direct child comes in, one after another
     data-reveal-order="columns"                   on a grid: children in the same column share a turn, so a row sweeps left to right
     data-reveal-step="40"                         milliseconds between turns (default 60, at most 8 turns of waiting)
     data-reveal-delay="150"                       a fixed wait for one element
     data-reveal-once                              plays once and stays (on the element or on its group)
   An element leaves again when it scrolls off, drifting toward the edge it left by, and replays when it comes back.
   "up" elements that arrive from the top of the screen (scrolling back up) drop in from above instead.
   The hidden state hangs on html.motion-ready, which only this script adds: without it, or with reduced motion,
   everything is simply visible. Styles are in site.css under "scroll reveal". */
(function () {
  "use strict";
  const STEP = 60, MAX_TURNS = 8;
  const root = document.documentElement;
  let items = [], groups = [], enterIO = null, exitIO = null, raf = 0;

  const dirOf = (el) => el.dataset.reveal || (el.parentElement && el.parentElement.dataset.revealChildren) || "up";
  const once = (el) => !!el.closest("[data-reveal-once]");

  function collect() {
    groups = [...document.querySelectorAll("[data-reveal-children]")];
    const set = new Set(document.querySelectorAll("[data-reveal]"));
    groups.forEach((g) => [...g.children].forEach((c) => set.add(c)));
    return [...set];
  }

  // who waits how long: a turn per child, or a turn per column when the group asks for it
  function assign() {
    for (const g of groups) {
      const kids = [...g.children].filter((c) => !c.hidden);
      const step = Number.isFinite(parseFloat(g.dataset.revealStep)) ? parseFloat(g.dataset.revealStep) : STEP;
      let turn = (el, i) => i;
      if (g.dataset.revealOrder === "columns") {
        const lefts = [...new Set(kids.map((k) => Math.round(k.offsetLeft)))].sort((a, b) => a - b);
        turn = (el) => lefts.indexOf(Math.round(el.offsetLeft));
      }
      kids.forEach((el, i) => { if (!el.dataset.revealDelay) setDelay(el, Math.min(turn(el, i), MAX_TURNS) * step); });
    }
    items.forEach((el) => { if (el.dataset.revealDelay) setDelay(el, parseFloat(el.dataset.revealDelay) || 0); });
  }
  function setDelay(el, ms) { el._rd = ms; el.style.setProperty("--rd", ms + "ms"); }

  function enter(en) {
    const el = en.target;
    if (!en.isIntersecting || el.classList.contains("is-in")) return;
    if (dirOf(el) === "up") el.style.setProperty("--ry", en.boundingClientRect.top < 0 ? "-24px" : "24px");
    el.classList.remove("is-out"); el.classList.add("is-in");
    el._ready = performance.now() + (el._rd || 0) + 80;   // before this it is still waiting its turn, invisible
    if (once(el)) { enterIO.unobserve(el); exitIO.unobserve(el); }
  }
  function exit(en) {
    const el = en.target;
    if (en.isIntersecting || !el.classList.contains("is-in")) return;
    el.classList.remove("is-in");
    // a fast scroll can take it away before its turn came: put it back quietly, or a whole screen of cards
    // would flash on only to fade out
    if (performance.now() < el._ready) return;
    el.style.setProperty("--ey", en.boundingClientRect.top < 0 ? "-10px" : "10px");
    el.classList.add("is-out");
  }

  function start() {
    if (HC.reduce || !("IntersectionObserver" in window)) return;
    root.classList.add("motion-ready");
    // two lines, not one: an element comes in a little inside the screen and only leaves near the very edge,
    // so resting on a boundary cannot make it flicker
    enterIO = new IntersectionObserver((l) => l.forEach(enter), { rootMargin: "-8% 0px -8% 0px" });
    exitIO = new IntersectionObserver((l) => l.forEach(exit), { rootMargin: "-2% 0px -2% 0px" });
    scan();
    addEventListener("resize", relayout);
  }
  // pick up anything marked since the last scan (cards a script has just written, for example)
  function scan() {
    if (!enterIO) return;
    const all = collect();
    const fresh = all.filter((el) => !items.includes(el));
    items = all; assign();
    fresh.forEach((el) => { enterIO.observe(el); exitIO.observe(el); });
  }
  function relayout() { cancelAnimationFrame(raf); raf = requestAnimationFrame(assign); }

  HC.motion = { start, scan, relayout };
})();
