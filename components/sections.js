/* sections.js — the moving parts of the content sections, rebuilt from the reference page.
   1. HC.splitChars + HC.pushText — break a heading into one box per character and let the pointer push
      them about exactly like the hero title (lean away, skew, two coloured ghosts, swipe flick).
   2. HC.odometer (E12) — a number whose digits roll like slot-machine reels: it runs fast to three short
      of the target in 1.2s (ease-out), then clicks the last three steps one by one, each slower
      (0.2s, 0.4s, 1s); a digit only turns when the digit below it rolls over, higher digits lag 55ms
      each; starts when 60% of it is on screen, once.
   3. HC.pinnedCards (E21) — a card row that pins while you scroll down and slides sideways instead;
      each card turns away (up to 18°) and sinks back (up to 64px) the further it is from the centre;
      a horizontal wheel/trackpad gesture scrolls the page; tabbing to a card scrolls to it.
      Too short a window, or reduced motion: no pin, the row just scrolls sideways.
   4. HC.reveal (E16) · 5. HC.careerCalendar (E17) · 6. HC.copyButton (E23) · 7. HC.scrollReveal — see each below. */
(function () {
  "use strict";
  const { clamp } = HC;

  /* ---------- 1. pushable headings ---------- */
  HC.splitChars = function (el) {
    const text = el.textContent;
    el.setAttribute("aria-label", text.trim());
    el.innerHTML = [...text].map((c) => (c === " " ? " " : `<span class="ch" aria-hidden="true">${c}</span>`)).join("");
    el.querySelectorAll(".ch").forEach((s, i) => s.style.setProperty("--i", i));   // its turn when the title arrives (site.css, ch-in)
    return [...el.querySelectorAll(".ch")];
  };
  HC.pushText = function (area, els) {
    const nodes = els.flatMap((el) => HC.splitChars(el));
    HC.glyphPush(area, () => nodes);
  };

  /* ---------- 2. odometer ---------- */
  HC.odometer = function (el) {
    const target = Number(el.dataset.value), fmt = new Intl.NumberFormat("en-US");
    const text = fmt.format(target), L = String(target).length;
    el.setAttribute("aria-label", (el.dataset.prefix || "") + text + (el.dataset.suffix || ""));
    const reels = [];
    const frag = document.createDocumentFragment();
    for (const ch of text) {
      if (!/\d/.test(ch)) { const s = document.createElement("span"); s.className = "odo-sym"; s.textContent = ch; frag.append(s); continue; }
      const d = document.createElement("span"); d.className = "odo-digit"; d.setAttribute("aria-hidden", "true");
      const win = document.createElement("span"); win.className = "odo-win";
      const strip = document.createElement("span"); strip.className = "odo-strip";
      const prev = document.createElement("span"), cur = document.createElement("span"), next = document.createElement("span");
      prev.className = "odo-prev"; strip.append(prev, cur, next); win.append(strip); d.append(win); frag.append(d);
      const i = reels.length;
      reels.push({ strip, prev, cur, next, power: 10 ** (L - i - 1), delay: (L - i - 1) * 55, digit: -1 });
    }
    el.replaceChildren(frag); el.classList.add("odo");
    // small targets (under 3) have fewer slow clicks, so the reel never shows a negative number
    const base = Math.max(0, target - 3), clicks = [200, 400, 1000].slice(3 - (target - base));
    const ease = (ms) => {
      if (ms < 1200) return base * (1 - Math.pow(1 - ms / 1200, 5));
      let r = ms - 1200, v = base;
      for (const step of clicks) { if (r < step) { const e = r / step; return v + e * e * (3 - 2 * e); } r -= step; v++; }
      return target;
    };
    const paint = (val, ms) => {
      for (const R of reels) {
        const w = ms >= 1800 ? ease(Math.max(1800, ms - R.delay)) : val;
        const whole = Math.floor(w / R.power), dg = whole % 10;
        const a = clamp(w - (whole * R.power + R.power - 1), 0, 1);
        if (dg !== R.digit) { R.prev.textContent = (dg + 9) % 10; R.cur.textContent = dg; R.next.textContent = (dg + 1) % 10; R.digit = dg; }
        R.strip.style.transform = `translateY(${(-a * 1.2).toFixed(3)}em)`;
        R.cur.style.opacity = Math.pow(1 - a, 0.65).toFixed(3);
        R.next.style.opacity = Math.pow(a, 0.65).toFixed(3);
      }
    };
    const total = 2800 + (L - 1) * 55;
    let raf = 0, t0 = null, ms = 0, done = false, seen = false;
    const finish = () => { done = true; cancelAnimationFrame(raf); paint(target, total); };
    const frame = (now) => {
      raf = 0;
      if (t0 !== null) ms += Math.min(now - t0, 64);
      t0 = now;
      paint(ease(ms), ms);
      if (ms >= total) { done = true; return; }
      raf = requestAnimationFrame(frame);
    };
    const go = () => { cancelAnimationFrame(raf); raf = 0; t0 = null; if (HC.reduce) { finish(); return; } if (!done && seen && !document.hidden) raf = requestAnimationFrame(frame); };
    paint(0, 0);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; go(); }, { threshold: 0.6 }).observe(el);
    document.addEventListener("visibilitychange", go);
  };

  /* ---------- 3. pinned sideways cards ---------- */
  HC.pinnedCards = function (root) {
    const stage = root.querySelector(".pin-stage"), view = root.querySelector(".pin-view"), cards = [...root.querySelectorAll(".pcard")];
    let dirty = true, raf = 0, top = 0, start = 0, distance = 0, geo = [];
    function layout() {
      const navH = 64;
      const H = stage.offsetHeight, mid = innerHeight / 2 - (view.offsetTop + view.offsetHeight / 2);
      top = Math.max(navH, Math.min(mid, innerHeight - H - 16));
      const first = cards[0], last = cards[cards.length - 1];
      start = first.offsetLeft - (view.clientWidth - first.offsetWidth) / 2;
      distance = last.offsetLeft - first.offsetLeft;
      geo = cards.map((c) => ({ c, centre: c.offsetLeft + c.offsetWidth / 2 }));
      const pin = !HC.reduce && distance > 0 && H + top + 16 < innerHeight;
      root.toggleAttribute("data-pinned", pin);
      stage.style.top = pin ? top + "px" : "0px";
      root.style.height = pin ? H + distance + "px" : "";
      if (!pin && view.scrollLeft < 1) view.scrollLeft = Math.max(0, start);
      dirty = false;
    }
    function frame() {
      raf = 0;
      if (dirty) layout();
      if (root.hasAttribute("data-pinned")) {
        const x = start + clamp(top - root.getBoundingClientRect().top, 0, distance);
        if (Math.abs(view.scrollLeft - x) > 0.5) view.scrollLeft = x;
      }
      const half = view.clientWidth / 2;
      for (const { c, centre } of geo) {
        const i = clamp((centre - view.scrollLeft - half) / half, -1.4, 1.4);
        c.style.setProperty("--depth", HC.reduce ? "0px" : (-64 * Math.max(0, 1 - i * i)).toFixed(1) + "px");
        c.style.setProperty("--turn", HC.reduce ? "0deg" : (-i * 18).toFixed(2) + "deg");
      }
    }
    const kick = () => { if (!raf && !document.hidden) raf = requestAnimationFrame(frame); };
    const relayout = () => { dirty = true; kick(); };
    new ResizeObserver(relayout).observe(stage);
    addEventListener("resize", relayout);
    addEventListener("scroll", kick, { passive: true });
    view.addEventListener("scroll", kick, { passive: true });
    view.addEventListener("wheel", (e) => {
      if (!root.hasAttribute("data-pinned") || e.ctrlKey || !e.cancelable) return;
      const d = e.shiftKey && e.deltaX === 0 ? e.deltaY : e.deltaX;
      if (!d || (!e.shiftKey && Math.abs(d) <= Math.abs(e.deltaY))) return;
      e.preventDefault();
      scrollBy({ top: d * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1), behavior: "instant" });
    }, { passive: false });
    view.addEventListener("focusin", (e) => {
      const c = e.target.closest(".pcard");
      if (!c || !root.hasAttribute("data-pinned")) return;
      const x = c.offsetLeft - (view.clientWidth - c.offsetWidth) / 2;
      scrollTo({ top: scrollY + root.getBoundingClientRect().top - top + clamp(x - start, 0, distance), behavior: "instant" });
    });
    if (document.fonts) document.fonts.ready.then(relayout);
    relayout();
  };

  /* ---------- 4. steps that draw themselves in (E16) ---------- */
  // when the row comes into view, each step rises in and the connector to the next one draws across
  HC.reveal = function (el) {
    if (HC.reduce) { el.classList.add("in"); return; }
    new IntersectionObserver(([e], o) => { if (e.isIntersecting) { el.classList.add("in"); o.disconnect(); } }, { threshold: 0.35 }).observe(el);
  };

  /* ---------- 5. career calendar (E17) ---------- */
  // Built like the reference's event calendar: 12px squares, 4px apart, one square per month here
  // (a column per half-year, six months down it). Each job/phase paints its months in its colour; a
  // month shared by two phases is split corner to corner. Hover or focus a month, or a caption below,
  // and only that phase's months stay lit — the rest fade out, the other captions dim to 30% and the
  // active caption's title takes the phase colour; a tooltip shows the month and its phases. Arrow
  // keys walk the grid (left/right a half-year, up/down a month), Home/End jump, Esc closes.
  HC.careerCalendar = function (root, phases, { from, now }) {
    const ym = (s) => { const [y, m] = s.split(".").map(Number); return y * 12 + m - 1; };
    const first = ym(from), last = ym(now), fy = Math.floor(first / 12), ly = Math.floor(last / 12);
    const cols = (ly - fy + 1) * 2;
    const cal = root.querySelector(".cc-days"), months = root.querySelector(".cc-labels"), tip = root.querySelector(".cc-tip");
    cal.style.gridTemplateColumns = months.style.gridTemplateColumns = `repeat(${cols}, 12px)`;
    const days = [];
    for (let y = fy; y <= ly; y++) for (let m = 0; m < 12; m++) {
      const i = y * 12 + m, col = (y - fy) * 2 + (m < 6 ? 1 : 2), row = (m % 6) + 1;
      const on = phases.filter((p) => i >= ym(p.from) && i <= (p.to ? ym(p.to) : last)).map((p) => p.id);
      let el;
      if (i < first || i > last || !on.length) {
        el = document.createElement("span"); el.className = "cc-day cc-off"; el.setAttribute("aria-hidden", "true");
      } else {
        el = document.createElement("button"); el.type = "button"; el.className = "cc-day"; el.tabIndex = -1;
        el.dataset.phases = on.join(" "); el.dataset.date = `${y}.${String(m + 1).padStart(2, "0")}`;
        el.setAttribute("aria-label", el.dataset.date + " · " + on.map((id) => phases.find((p) => p.id === id).name).join("、"));
        const cs = on.map((id) => `var(--ph-${id})`);
        el.style.background = cs.length > 1 ? `linear-gradient(135deg, ${cs[0]} 50%, ${cs[1]} 50%)` : cs[0];
        days.push(el);
      }
      el.style.gridColumn = col; el.style.gridRow = row;
      cal.append(el);
    }
    months.innerHTML = Array.from({ length: ly - fy + 1 }, (_, k) => `<span style="grid-column:${k * 2 + 1} / span 2">${fy + k}</span>`).join("");
    phases.forEach((p) => root.style.setProperty(`--ph-${p.id}`, p.color));
    days[days.length - 1].tabIndex = 0;

    let cur = null, timer = 0;
    const hide = () => { clearTimeout(timer); tip.hidden = true; cur?.removeAttribute("aria-describedby"); cur = null; };
    const show = (d) => {
      if (cur === d && !tip.hidden) return;
      cur?.removeAttribute("aria-describedby"); cur = d;
      tip.querySelector("time").textContent = d.dataset.date;
      tip.querySelector(".cc-tip-ph").replaceChildren(...d.dataset.phases.split(" ").map((id) => {
        const s = document.createElement("span"); s.style.color = `var(--ph-${id})`; s.textContent = phases.find((p) => p.id === id).name; return s;
      }));
      tip.hidden = false;
      const c = d.getBoundingClientRect(), f = root.querySelector(".cc").getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
      const left = Math.max(12 - f.left, Math.min(c.left + c.width / 2 - f.left - w / 2, innerWidth - 12 - f.left - w));
      const below = c.top < h + 16;
      tip.style.left = left + "px";
      tip.style.top = (below ? c.bottom + 10 : c.top - h - 10) - f.top + "px";
      tip.dataset.side = below ? "below" : "above";
      tip.style.setProperty("--tip-x", c.left + c.width / 2 - f.left - left + "px");
      d.setAttribute("aria-describedby", tip.id);
    };
    const activate = (t) => {
      clearTimeout(timer);
      const d = t?.closest(".cc-day:not(.cc-off)"), cap = t?.closest(".cc-cap");
      const ph = d?.dataset.phases || cap?.dataset.phase;
      if (ph) root.dataset.active = ph; else delete root.dataset.active;
      d ? show(d) : hide();
    };
    const later = () => { clearTimeout(timer); timer = setTimeout(() => activate(root.querySelector(":focus-visible")), 220); };
    root.addEventListener("pointerover", (e) => { const t = e.target.closest(".cc-day:not(.cc-off), .cc-cap"); t ? activate(t) : later(); });
    root.addEventListener("focusin", (e) => { const t = e.target.closest(".cc-day:not(.cc-off), .cc-cap"); t ? activate(t) : later(); });
    root.addEventListener("pointerleave", () => { const t = root.querySelector(":focus-visible"); t ? activate(t) : later(); });
    root.addEventListener("focusout", () => queueMicrotask(() => { const t = root.querySelector(":focus-visible"); t ? activate(t) : later(); }));
    root.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { hide(); delete root.dataset.active; return; }
      const k = days.indexOf(e.target);
      if (k < 0) return;
      // neighbours by grid position
      const pos = (el) => [Number(el.style.gridColumn), Number(el.style.gridRow)];
      const [c0, r0] = pos(e.target);
      const want = { ArrowLeft: [c0 - 1, r0], ArrowRight: [c0 + 1, r0], ArrowUp: [c0, r0 - 1], ArrowDown: [c0, r0 + 1] }[e.key];
      let n;
      if (e.key === "Home") n = days[0]; else if (e.key === "End") n = days[days.length - 1];
      else if (want) n = days.find((d) => { const [c, r] = pos(d); return c === want[0] && r === want[1]; });
      else return;
      e.preventDefault();
      if (!n) return;
      e.target.tabIndex = -1; n.tabIndex = 0; n.focus();
    });
    addEventListener("resize", hide);
  };

  /* ---------- 7. scroll reveal ---------- */
  // as on the reference page: blocks rise 24px and fade in over 560ms when they enter the screen,
  // siblings 55ms apart (at most 165ms); scrolling them back out before they finish resets them.
  HC.scrollReveal = function (selector) {
    if (HC.reduce) return;
    const els = [...document.querySelectorAll(selector)];
    const anims = new Map();
    const io = new IntersectionObserver((list) => {
      for (const en of list) {
        const el = en.target;
        if (!en.isIntersecting) { if (anims.has(el)) { anims.get(el).cancel(); anims.delete(el); } continue; }
        if (anims.has(el)) continue;
        const sibs = [...el.parentElement.children].filter((c) => els.includes(c));
        const a = el.animate([{ opacity: 0, transform: "translateY(24px)" }, { opacity: 1, transform: "translateY(0)" }],
          { duration: 560, delay: Math.min(sibs.indexOf(el) * 55, 165), easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" });
        anims.set(el, a);
        a.finished.then(() => { io.unobserve(el); anims.delete(el); }).catch(() => {});
      }
    }, { rootMargin: "0px 0px -24px 0px" });
    els.forEach((el) => { if (el.getBoundingClientRect().bottom > 0) io.observe(el); });
  };

  /* ---------- 6. copy-the-email button (E23) ---------- */
  HC.copyButton = function (btn) {
    const label = btn.textContent;
    btn.addEventListener("click", async () => {
      const text = btn.dataset.copy;
      let ok = false;
      try { await navigator.clipboard.writeText(text); ok = true; } catch (e) {
        const t = document.createElement("textarea"); t.value = text; document.body.append(t); t.select();
        try { ok = document.execCommand("copy"); } catch (e2) { ok = false; }
        t.remove();
      }
      btn.textContent = ok ? "已复制 ✓" : text;
      btn.classList.toggle("done", ok);
      clearTimeout(btn._t); btn._t = setTimeout(() => { btn.textContent = label; btn.classList.remove("done"); }, 2000);
    });
  };
})();
