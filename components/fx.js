/* fx.js — small pointer reactions shared by the three pages. All of them answer something the visitor does;
   nothing here moves by itself. With reduced motion none of it starts.
   1. HC.tilt(selector)   a card leans toward the pointer and lifts; when the pointer leaves it springs back and
                          overshoots a little before settling (a damped spring, stepped every frame).
   2. press               buttons, chips and tabs squash when pressed and bounce back on release.
   3. hop                 skill chips and social icons hop when the pointer arrives.
   4. HC.typeOnce(el)     types an element's text in once, character by character, with a block cursor. */
(function () {
  "use strict";

  /* ---------- 1. tilt ---------- */
  const MAX = 5.5, LIFT = -5, K = 190, DAMP = 15;      // degrees, px, spring stiffness, damping
  const live = new Set(); let raf = 0, last = 0;
  function step(now) {
    raf = 0;
    const dt = last ? Math.min(0.033, (now - last) / 1000) : 1 / 60; last = now;
    for (const s of live) {
      let rest = true;
      for (const k of ["rx", "ry", "lift"]) {
        const a = (s.to[k] - s[k]) * K - s.v[k] * DAMP;
        s.v[k] += a * dt; s[k] += s.v[k] * dt;
        if (Math.abs(s.to[k] - s[k]) > 0.01 || Math.abs(s.v[k]) > 0.05) rest = false;
      }
      s.el.style.setProperty("--rx", s.rx.toFixed(2) + "deg"); s.el.style.setProperty("--ry", s.ry.toFixed(2) + "deg"); s.el.style.setProperty("--lift", s.lift.toFixed(2) + "px");
      if (rest && !s.over) { live.delete(s); for (const k of ["--rx", "--ry", "--lift"]) s.el.style.removeProperty(k); }
    }
    if (live.size) raf = requestAnimationFrame(step); else last = 0;
  }
  const wake = (s) => { live.add(s); if (!raf) raf = requestAnimationFrame(step); };
  HC.tilt = function (selector, root = document) {
    if (HC.reduce) return;
    root.querySelectorAll(selector).forEach((el) => {
      if (el._tilt) return;
      const s = el._tilt = { el, rx: 0, ry: 0, lift: 0, v: { rx: 0, ry: 0, lift: 0 }, to: { rx: 0, ry: 0, lift: 0 }, over: false };
      el.classList.add("tilt");
      el.addEventListener("pointermove", (e) => {
        if (e.pointerType !== "mouse") return;
        const r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
        const m = MAX * Math.min(1, 320 / Math.max(r.width, r.height));   // big cards lean less
        el.style.setProperty("--mx", (e.clientX - r.left).toFixed(0) + "px"); el.style.setProperty("--my", (e.clientY - r.top).toFixed(0) + "px");   // the soft light under the pointer
        s.over = true; s.to.ry = px * 2 * m; s.to.rx = -py * 2 * m; s.to.lift = LIFT; wake(s);
      });
      const out = () => { s.over = false; s.to.rx = s.to.ry = s.to.lift = 0; el.style.removeProperty("--mx"); el.style.removeProperty("--my"); wake(s); };
      el.addEventListener("pointerleave", out);
      el.addEventListener("focus", () => { if (el.matches(":focus-visible")) { s.over = true; s.to.lift = LIFT; wake(s); } });
      el.addEventListener("blur", out);
    });
  };

  /* ---------- 2. press, 3. hop ---------- */
  const PRESS = ".cbtn, .game-start, .tide-cta, .nav-cta, .filt button, .angles button, .xa-tab, .toc button, .aterm-chips button, .foot-more, .pg-all";
  const HOP = ".s, .soc-a, .tags-a span";
  if (!HC.reduce && "animate" in Element.prototype) {
    const BOUNCE = "cubic-bezier(.3, 1.7, .45, 1)";
    document.addEventListener("pointerdown", (e) => {
      const el = e.target.closest && e.target.closest(PRESS); if (!el) return;
      el._press = el.animate([{ scale: 1 }, { scale: 0.93 }], { duration: 90, fill: "forwards", easing: "ease-out" });
      const up = () => {
        removeEventListener("pointerup", up); removeEventListener("pointercancel", up);
        if (el._press) { el._press.cancel(); el._press = null; }
        el.animate([{ scale: 0.93 }, { scale: 1 }], { duration: 420, easing: BOUNCE });
      };
      addEventListener("pointerup", up); addEventListener("pointercancel", up);
    });
    document.addEventListener("pointerover", (e) => {
      if (e.pointerType !== "mouse") return;
      const el = e.target.closest && e.target.closest(HOP);
      if (!el || (e.relatedTarget && el.contains(e.relatedTarget)) || (el._hop && el._hop.playState === "running")) return;
      el._hop = el.animate([{ translate: "0 0" }, { translate: "0 -4px" }, { translate: "0 0" }], { duration: 380, easing: BOUNCE });
    });
  }

  /* ---------- 4. type once ---------- */
  HC.typeOnce = function (el, { step = 34, delay = 300 } = {}) {
    if (HC.reduce) return;
    const chars = [];
    const walk = (node) => [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        [...n.textContent].forEach((c) => { const s = document.createElement("span"); s.textContent = c; s.style.visibility = "hidden"; chars.push(s); frag.append(s); });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n);
    });
    el.setAttribute("aria-label", el.textContent);
    walk(el);
    const cur = document.createElement("span"); cur.className = "tw-cur"; cur.setAttribute("aria-hidden", "true");
    let i = 0;
    setTimeout(function tick() {
      if (!el.isConnected || !chars[0] || !chars[0].isConnected) return;   // the text was replaced meanwhile
      if (i < chars.length) { chars[i].style.visibility = ""; chars[i].after(cur); i++; setTimeout(tick, /[，。、,.]/.test(chars[i - 1].textContent) ? step * 6 : step); }
      else setTimeout(() => cur.remove(), 1400);
    }, delay);
  };
})();
