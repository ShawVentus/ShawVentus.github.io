/* hero-parts.js — the small pieces that sit on the hero, rebuilt from how the reference page does them.
   1. HC.heroTitle — title intro: a pair of { } brackets blinks three times, then the title types in one
      character every 55ms while the brackets keep wrapping it (the line stays centred), then the subtitle
      lands character by character (a white block pops in, blinks, shrinks away and leaves the character),
      then the brackets fade out.
   2. HC.glyphPush — once the text is in, every character is a separate glyph that leans away from the
      pointer (85px reach), skews on a slow wave, and splits into two coloured ghost copies; a fast swipe
      flicks the characters along the swipe.
   3. HC.terminal — a code window that types a short "about me" in syntax colours: the cursor blinks three
      times at the start of each line, typing pauses on punctuation, the window keeps the last seven lines
      and starts over after a long rest.
   4. HC.navBar — top bar whose logo is a tiny glyph planet with a turning ring and an orbiting moon,
      running from the moment the page opens; nav links decode through code characters on hover. */
(function () {
  "use strict";
  const { clamp } = HC;

  /* ---------------- 1. title intro ---------------- */
  HC.heroTitle = function (root, { title, subtitle, onDone } = {}) {
    root.classList.add("ht-root");
    root.innerHTML = "";
    const line = document.createElement("div"); line.className = "ht";
    const bl = Object.assign(document.createElement("span"), { className: "ht-br l", textContent: "{" });
    const br = Object.assign(document.createElement("span"), { className: "ht-br r", textContent: "}" });
    const chars = [...title].map((c) => Object.assign(document.createElement("span"), { className: "ch" + (c === " " ? " sp" : ""), textContent: c === " " ? " " : c }));
    line.append(bl, ...chars, br);
    const sub = document.createElement("div"); sub.className = "ht-sub";
    const subs = [...subtitle].map((c) => Object.assign(document.createElement("span"), { className: "sc" + (c === " " ? " sp" : ""), textContent: c === " " ? " " : c }));
    sub.append(...subs);
    root.append(line, sub);
    root.setAttribute("aria-label", `${title} — ${subtitle}`);

    const BLINK = 160, LEAD = BLINK * 3, STEP = 55;
    const end = LEAD + (chars.length + subs.length) * STEP + 200, total = end + 300;
    let raf = 0, t0 = 0;
    function paint(t) {
      const n = Math.min(chars.length, Math.max(0, Math.floor((t - LEAD) / STEP)));
      chars.forEach((c, i) => { c.style.display = i < n ? "" : "none"; });
      line.classList.toggle("empty", n === 0);
      const bo = t < LEAD ? (t % BLINK < 100 ? 1 : 0) : Math.max(0, 1 - Math.max(0, t - end) / 300);
      bl.style.opacity = br.style.opacity = bo;
      subs.forEach((c, h) => {
        const a = t - (LEAD + (chars.length + h) * STEP);
        const up = clamp(a / 130, 0, 1), down = clamp((a - 190) / 130, 0, 1);
        const scale = (1 - Math.pow(1 - up, 3)) * (1 - down);
        const blink = a < 190 && a % 80 > 53 ? 0.18 : 1;
        c.style.visibility = a >= 0 ? "" : "hidden";
        c.style.setProperty("--bs", scale.toFixed(3));
        c.style.setProperty("--bo", a >= 0 && a < 320 ? blink : 0);
        c.style.setProperty("--to", clamp((a - 230) / 90, 0, 1).toFixed(3));
      });
    }
    function frame(now) {
      if (!t0) t0 = now;
      const t = now - t0;
      paint(Math.min(t, total));
      if (t < total) raf = requestAnimationFrame(frame);
      else { raf = 0; root.dataset.entered = ""; onDone && onDone(); }
    }
    function play() {
      cancelAnimationFrame(raf); t0 = 0; delete root.dataset.entered;
      if (HC.reduce) { paint(total); root.dataset.entered = ""; onDone && onDone(); return; }
      paint(0); raf = requestAnimationFrame(frame);
    }
    play();
    return { play, chars: () => [...chars, ...subs] };
  };

  /* ---------------- 2. pointer push on text glyphs ---------------- */
  HC.glyphPush = function (area, getNodes, isLive = () => true) {
    const R = 85;
    let P = null, prev = null, raf = 0, last = 0;
    const swipes = [];
    let items = [];
    const measure = () => {
      items = getNodes().map((node) => {
        const old = items.find((q) => q.node === node);
        const r = node.getBoundingClientRect();
        const o = old || { node, amount: 0, x: 0, y: 0, kx: 0, ky: 0 };
        o.cx = r.left + r.width / 2 - o.x; o.cy = r.top + r.height / 2 - o.y;
        return o;
      });
    };
    function frame(now) {
      raf = 0;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60; last = now;
      measure();
      const segs = swipes.splice(0);
      let busy = false;
      for (const q of items) {
        const d = P ? Math.hypot(q.cx - P.x, q.cy - P.y) : 1e3;
        const want = Math.max(0, 1 - d / R) ** 1.5;
        q.amount += (want - q.amount) * (1 - Math.exp(-dt * 10));
        const k = Math.exp(-dt * 4.5); q.kx *= k; q.ky *= k;
        for (const s of segs) {
          const ux = s.x - s.ax, uy = s.y - s.ay, L2 = ux * ux + uy * uy;
          const z = L2 ? clamp(((q.cx - s.ax) * ux + (q.cy - s.ay) * uy) / L2, 0, 1) : 0;
          const dist = Math.hypot(q.cx - s.ax - z * ux, q.cy - s.ay - z * uy);
          const F = Math.max(0, 1 - dist / R) ** 1.5 * s.power * 36;
          if (F > Math.hypot(q.kx, q.ky)) { const L = Math.sqrt(L2) || 1; q.kx = (ux / L) * F; q.ky = (uy / L) * F; }
        }
        if (q.amount < 0.005 && !want && Math.hypot(q.kx, q.ky) < 0.08 && Math.abs(q.x) + Math.abs(q.y) < 0.05) {
          if (q.painted) { q.amount = q.x = q.y = q.kx = q.ky = 0; q.painted = false; q.node.style.transform = ""; q.node.style.textShadow = ""; }
          continue;
        }
        busy = true; q.painted = true;
        const wave = Math.sin(now * 0.003 - q.cx * 0.035 + q.cy * 0.012);
        const jx = P ? q.cx - P.x : q.x, jy = P ? q.cy - P.y : q.y, jd = Math.hypot(jx, jy);
        const nx = jd > 0.5 ? jx / jd : 1, ny = jd > 0.5 ? jy / jd : 0;
        const tx = (nx * 11 - ny * wave * 3) * q.amount + q.kx, ty = (ny * 11 + nx * wave * 3) * q.amount + q.ky;
        const e = 1 - Math.exp(-dt * 14);
        q.x += (tx - q.x) * e; q.y += (ty - q.y) * e;
        const w = q.x * 0.42, h = q.y * 0.42;
        q.node.style.transform = `translate(${q.x.toFixed(2)}px,${q.y.toFixed(2)}px) skewX(${(wave * q.amount * 3).toFixed(2)}deg)`;
        q.node.style.textShadow = `${w.toFixed(2)}px ${h.toFixed(2)}px var(--split-a), ${(-w).toFixed(2)}px ${(-h).toFixed(2)}px var(--split-b)`;
      }
      if (busy || P) raf = requestAnimationFrame(frame); else last = 0;
    }
    const kick = () => { if (!raf && !HC.reduce) raf = requestAnimationFrame(frame); };
    area.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch" || !isLive()) return;
      const now = performance.now(), n = { x: e.clientX, y: e.clientY, time: now };
      if (prev) {
        const d = (now - prev.time) / 1000;
        if (d > 0 && d < 0.2) {
          const v = Math.hypot(n.x - prev.x, n.y - prev.y) / Math.max(0.004, d);
          swipes.push({ ax: prev.x, ay: prev.y, x: n.x, y: n.y, power: clamp((v - 80) / 1800, 0, 1) });
          if (swipes.length > 24) swipes.shift();
        }
      }
      prev = n; P = n; kick();
    }, { passive: true });
    area.addEventListener("pointerleave", () => { P = null; prev = null; kick(); });
  };

  /* ---------------- 3. typing terminal ---------------- */
  const TOKEN = /"[^"\n]*"|\bconst\b|\b\d+\b|\b[a-zA-Z_][\w-]*(?=\s*:)|^\$|\bnpx\b|\bhello-pm\b|[^"$]+?(?="|\$|\bconst\b|\b\d+\b|\bnpx\b|\bhello-pm\b|\b[a-zA-Z_][\w-]*(?=\s*:)|$)/g;
  function tokenize(text) {
    if (/^\s*(?:\/\*|\*|\/\/)/.test(text)) return [{ text, kind: "comment" }];
    return [...text.matchAll(TOKEN)].map((m) => {
      const s = m[0];
      return { text: s, kind: s.startsWith('"') ? "string" : s === "const" ? "keyword" : /^\d+$/.test(s) ? "number" : s === "$" || s === "npx" || s === "hello-pm" ? "command" : /^[a-zA-Z_][\w-]*$/.test(s) ? "property" : "plain" };
    });
  }
  HC.terminal = function (root, lines) {
    root.classList.add("term");
    root.innerHTML = `<div class="term-bar"><i></i><i></i><i></i><span>~/me — zsh</span></div><div class="term-out" aria-live="off"></div>`;
    root.setAttribute("aria-label", lines.join("\n"));
    const out = root.querySelector(".term-out");
    const toks = lines.map(tokenize), flat = toks.map((L) => L.flatMap((t) => [...t.text].map((char) => ({ char, kind: t.kind }))));
    const cursor = Object.assign(document.createElement("span"), { className: "term-cursor", textContent: "█" });
    cursor.setAttribute("aria-hidden", "true");
    const KEEP = 7, FAST = 3;
    let timer = 0, li = 0, ci = 0, row = null, run = null, kind = "", blinks = 0, running = false;
    const later = (ms, raw) => { timer = setTimeout(step, raw ? ms : ms / FAST); };
    const newRow = (i) => {
      const d = document.createElement("div"); d.className = "term-line" + (i === 0 || i === lines.length - 1 ? " accent" : "");
      out.append(d);
      while (out.children.length > KEEP) out.firstElementChild.remove();
      return d;
    };
    function step() {
      timer = 0;
      if (!running) return;
      if (!row) {
        if (li === lines.length) { li = 0; out.replaceChildren(); }
        row = newRow(li); row.append(cursor); ci = 0; run = null; kind = ""; blinks = 3;
      }
      if (blinks > 0) { cursor.style.opacity = blinks % 2 ? "1" : "0"; blinks--; later(35 + Math.random() * 30); return; }
      cursor.style.opacity = "1";
      const c = flat[li][ci];
      if (!c) {
        cursor.remove(); if (!ci) row.textContent = " ";
        row = null; li++;
        later(li === lines.length ? 4200 : li === 1 ? 850 : 160 + Math.random() * 260, li === lines.length);
        return;
      }
      if (!run || kind !== c.kind) {
        kind = c.kind;
        const s = document.createElement("span"); s.className = "tk-" + kind;
        run = document.createTextNode(""); s.append(run); row.insertBefore(s, cursor);
      }
      run.appendData(c.char); ci++;
      if (ci % 7 === 0 && Math.random() > 0.35) blinks = 3;
      later(/[,:;{}]/.test(c.char) ? 85 + Math.random() * 100 : 18 + Math.random() * 36);
    }
    function renderStill() {
      out.replaceChildren();
      toks.slice(-KEEP).forEach((L, k) => {
        const d = newRow(lines.length - KEEP + k);
        for (const t of L) { const s = document.createElement("span"); s.className = "tk-" + t.kind; s.textContent = t.text || " "; d.append(s); }
        if (!L.length) d.textContent = " ";
      });
    }
    new IntersectionObserver(([e]) => {
      running = e.isIntersecting;
      clearTimeout(timer); timer = 0;
      if (HC.reduce) { renderStill(); return; }
      if (running) later(180, true);
    }).observe(root);
  };

  /* ---------------- 4. nav bar with a tiny live logo ---------------- */
  const CODE = "01{}<>/=;:+*#$&%";
  function scramble(a) {
    const text = a.dataset.text || (a.dataset.text = a.textContent);
    let f = 0; clearInterval(a._t);
    if (HC.reduce) return;
    a._t = setInterval(() => {
      f++;
      a.textContent = [...text].map((c, i) => (i < f / 2 ? c : CODE[(Math.random() * CODE.length) | 0])).join("");
      if (f / 2 >= text.length) { clearInterval(a._t); a.textContent = text; }
    }, 1000 / 24);
  }
  HC.navBar = function (root, { name, links, cta }) {
    root.classList.add("nav");
    root.innerHTML = `<a class="nav-logo" href="#" aria-label="${name} 首页"><canvas width="112" height="72" aria-hidden="true"></canvas><b>${name}</b></a>
      <nav aria-label="主导航">${links.map(([l, href]) => `<a href="${href}">${l}</a>`).join("")}</nav>
      <a class="nav-cta" href="${cta[1]}">${cta[0]}</a>`;
    root.querySelectorAll("nav a, .nav-cta").forEach((a) => a.addEventListener("pointerenter", () => scramble(a)));
    // links whose section is not on this page stay put
    root.querySelectorAll("a").forEach((a) => a.addEventListener("click", (e) => { const h = a.getAttribute("href"); if (h === "#" || (h.startsWith("#") && !document.querySelector(h))) e.preventDefault(); }));
    const logo = root.querySelector(".nav-logo"), cv = logo.querySelector("canvas"), g = cv.getContext("2d");
    let t = 0, last = 0, hover = 0, want = 0, visible = false, raf = 0;
    logo.addEventListener("pointerenter", () => { want = 1; }); logo.addEventListener("pointerleave", () => { want = 0; });
    logo.addEventListener("focus", () => { want = 1; }); logo.addEventListener("blur", () => { want = 0; });
    function draw() {
      const p = HC.pal;
      g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, 56, 36);
      g.textAlign = "center"; g.textBaseline = "middle";
      const cx = 28, cy = 18, tilt = -0.32;
      const ringPt = (a, rx, ry) => { const ex = Math.cos(a) * rx, ey = Math.sin(a) * ry; return [cx + ex * Math.cos(tilt) - ey * Math.sin(tilt), cy + ex * Math.sin(tilt) + ey * Math.cos(tilt)]; };
      const spin = t * (0.8 + hover * 2.2);
      // far half of the ring (hidden behind the planet)
      HC.font(g, 5, 700);
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2 + spin;
        if (Math.sin(a) > 0) continue;
        const [x, y] = ringPt(a, 21, 5);
        if (Math.hypot(x - cx, y - cy) < 10) continue;
        g.fillStyle = HC.col(p.accent, p.bg, 0.35, 1); g.fillText(i % 3 ? "-" : "·", x, y);
      }
      // planet: a disc of small glyphs, banded
      HC.font(g, 4, 700);
      for (let y = -9; y <= 9; y += 3) for (let x = -9; x <= 9; x += 2.5) {
        if (x * x + y * y > 85) continue;
        const band = Math.sin(y * 0.9 + 1) > 0.2;
        g.fillStyle = HC.col(band ? p.bell : p.active, p.bg, 0.15 + (x + 9) / 40, 1);
        g.fillText((((x + y) * 7 + Math.floor(t * 4)) & 3) === 0 ? "1" : "0", cx + x, cy + y);
      }
      // near half of the ring, in front
      HC.font(g, 5, 700);
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2 + spin;
        if (Math.sin(a) <= 0) continue;
        const [x, y] = ringPt(a, 21, 5);
        g.fillStyle = HC.col(p.accent, p.ink, 0.15, 1); g.fillText(i % 3 ? "-" : "·", x, y);
      }
      // a moon on a wider orbit
      const ma = t * (1.3 + hover * 3);
      const [mx, my] = ringPt(ma, 26, 12);
      if (!(Math.sin(ma) < 0 && Math.hypot(mx - cx, my - cy) < 10)) { HC.font(g, 6, 700); g.fillStyle = "#fff"; g.fillText("▪", mx, my); }
    }
    function frame(now) {
      raf = 0;
      if (!visible || document.hidden) return;
      if (now - last >= HC.STEP - 1) { t += Math.min(0.1, last ? (now - last) / 1000 : 0); last = now; hover += (want - hover) * 0.15; draw(); }
      raf = requestAnimationFrame(frame);
    }
    const kick = () => { if (HC.reduce) { draw(); return; } if (!raf && visible && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } };
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); }).observe(cv);
    document.addEventListener("visibilitychange", kick);
    HC.onPalette(draw);
    draw();
  };

  /* ---------------- content for the previews (placeholders, swap in your own) ---------------- */
  const ME = {
    name: "YOUR NAME",
    subtitle: "产品经理 · Product Manager",
    links: [["关于", "#about"], ["项目", "#work"], ["文章", "#notes"], ["经历", "#experience"]],
    cta: ["联系我", "#contact"],
    terminal: [
      "$ npx hello-pm",
      "/**",
      " * 你好，我是一名产品经理",
      " * 关心用户、数据和商业闭环",
      " * 相信先想清楚，再做得简单",
      " */",
      "",
      "const me = {",
      '  role:    "Product Manager",',
      '  focus:   ["AI 产品", "增长", "B 端"],',
      "  shipped: 12,",
      '  status:  "open_to_work"',
      "};",
      "",
      "// ▶ Ready. Build. Ship.",
    ],
  };
  HC.ME = ME;

  HC.define("hero-title", (host) => {
    const box = document.createElement("div"); box.className = "ht-box"; host.append(box);
    const T = HC.heroTitle(box, { title: ME.name, subtitle: ME.subtitle });
    HC.glyphPush(host, T.chars, () => box.dataset.entered !== undefined);
    const again = host.closest(".tile").querySelector("[data-replay]");
    if (again) again.addEventListener("click", () => T.play());
    return null;
  });
  HC.define("hero-terminal", (host) => {
    const box = document.createElement("div"); host.append(box);
    HC.terminal(box, ME.terminal);
    return null;
  });
  HC.define("nav-bar", (host) => {
    const S = HC.get("scene-stars")(host);
    const bar = document.createElement("div"); host.append(bar);
    HC.navBar(bar, ME);
    return S;
  });
  // the hero, assembled: stars + roaming creatures + nav + title + terminal + black-hole button
  HC.define("hero-full", (host) => {
    const S = HC.get("scene-stars")(host);
    const btn = host.querySelector(".hc-btn");
    HC.svgCreatureStage(host, HC.STAR_CAST, { max: 3, gap: 2.2, colors: HC.STAR_COLORS, avoid: btn });
    HC.bhAttach["bh-collapse"](host, btn);
    const bar = document.createElement("div"); host.append(bar); HC.navBar(bar, ME);
    const box = document.createElement("div"); box.className = "ht-box hero"; host.append(box);
    const T = HC.heroTitle(box, { title: ME.name, subtitle: ME.subtitle });
    HC.glyphPush(host, T.chars, () => box.dataset.entered !== undefined);
    const term = document.createElement("div"); term.className = "hero-term"; host.append(term);
    HC.terminal(term, ME.terminal);
    return S;
  });
})();
