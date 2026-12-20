/* core.js — shared runtime for every glyph component.
   Palettes (12, one random per load), a 60fps canvas stage that pauses when off-screen,
   pointer tracking, value noise, and small glyph helpers. */
(function () {
  "use strict";
  const HC = (window.HC = {});
  HC.reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  HC.MONO = '"JetBrains Mono", ui-monospace, Menlo, Consolas, monospace';
  HC.STEP = 1000 / 60;   // was 24fps; the star twinkle reads as choppy at that rate
  HC.TAU = Math.PI * 2;
  HC.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  HC.smooth = (a, b, x) => { const t = HC.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  /* ---------- palettes: bell, tentacle, accent, water, active ---------- */
  HC.PALETTES = [
    ["潮汐蓝绿", "#60b5ff", "#7ce66d", "#ffc166", "#529ab8", "#86eaff"],
    ["珊瑚薄荷", "#ff8690", "#74deba", "#ffe29b", "#609e9d", "#a0ffe2"],
    ["紫雾柠檬", "#bd9bff", "#d3eb74", "#ffa4d0", "#8e80b0", "#dbc8ff"],
    ["靛蓝杏桃", "#9baaff", "#ffb78b", "#71dfdb", "#737fa5", "#bacbff"],
    ["森林琥珀", "#6ad6a5", "#edc366", "#ff9c83", "#628c7e", "#a5f5cc"],
    ["玫瑰冰川", "#ff97c6", "#7bd5f5", "#ccb0ff", "#688ea4", "#a9e7ff"],
    ["晴空橙", "#69c8f5", "#ffb06f", "#88e2b4", "#608d9f", "#a1eaff"],
    ["莓果鼠尾草", "#e995c1", "#c2d399", "#ffd18b", "#997b98", "#ffbce5"],
    ["孔雀金", "#64d2d6", "#c4a8f4", "#f8d581", "#578b98", "#9dffff"],
    ["落日海岸", "#ffa17a", "#ed9bd3", "#e8d185", "#967b95", "#ffc3a1"],
    ["电光蓝紫", "#7faaff", "#e08aff", "#65e2c8", "#7684bc", "#c4aaff"],
    ["石墨银", "#e1e6ec", "#a5b3c3", "#efd0a0", "#718091", "#eff7ff"],
  ];
  HC.rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const cache = new Map();
  // colour between two hex colours at t, with alpha; cached as a CSS string
  HC.col = (a, b, t = 0, alpha = 1) => {
    const k = a + b + (Math.round(t * 20) / 20) + "|" + (Math.round(alpha * 20) / 20);
    let v = cache.get(k);
    if (!v) {
      const A = HC.rgb(a), B = HC.rgb(b), tt = Math.round(t * 20) / 20;
      const c = A.map((x, i) => Math.round(x + (B[i] - x) * tt));
      v = `rgba(${c[0]},${c[1]},${c[2]},${Math.round(alpha * 20) / 20})`;
      cache.set(k, v);
    }
    return v;
  };
  const palListeners = new Set();
  HC.onPalette = (fn) => palListeners.add(fn);
  HC.setPalette = (i) => {
    const n = HC.PALETTES.length;
    HC.palIndex = ((i % n) + n) % n;
    const [name, bell, tentacle, accent, water, active] = HC.PALETTES[HC.palIndex];
    HC.pal = { name, bell, tentacle, accent, water, active, bg: "#10141b", ink: "#f3f4f6", muted: "#a4adbc" };
    const r = document.documentElement.style;
    r.setProperty("--c-bell", bell); r.setProperty("--c-tentacle", tentacle); r.setProperty("--c-accent", accent);
    r.setProperty("--c-water", water); r.setProperty("--c-active", active);
    try { sessionStorage.setItem("hc-pal", String(HC.palIndex)); } catch (e) { /* private mode */ }
    palListeners.forEach((f) => f(HC.pal));
  };
  // a fresh random palette on every visit and every reload; going from one page of the site to another keeps the
  // one the visitor is looking at, so the colours do not jump mid-read
  let first = Math.floor(Math.random() * HC.PALETTES.length);
  try {
    const nav = performance.getEntriesByType("navigation")[0], kept = sessionStorage.getItem("hc-pal");
    if (kept !== null && nav && nav.type !== "reload") first = Number(kept) || 0;
  } catch (e) { /* keep the random one */ }
  HC.setPalette(first);

  /* ---------- noise ---------- */
  function h2(x, y) {
    let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  HC.hash = (i, k = 0) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };
  HC.noise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = h2(xi, yi), b = h2(xi + 1, yi), c = h2(xi, yi + 1), d = h2(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  HC.fbm = (x, y) => HC.noise(x, y) * 0.55 + HC.noise(x * 2.1 + 7, y * 2.1 + 3) * 0.3 + HC.noise(x * 4.3 + 1, y * 4.3 + 9) * 0.15;

  /* ---------- glyph helpers ---------- */
  HC.angleGlyph = (dx, dy) => {
    let a = Math.atan2(dy, dx); if (a < 0) a += Math.PI;
    if (a < Math.PI / 8 || a > (7 * Math.PI) / 8) return "-";
    if (a > (3 * Math.PI) / 8 && a < (5 * Math.PI) / 8) return "|";
    return a < Math.PI / 2 ? "\\" : "/";
  };
  HC.font = (g, px, weight = 600) => { g.font = `${weight} ${px}px ${HC.MONO}`; };

  /* ---------- the stage: a canvas that fills its host, 24fps, paused when unseen ---------- */
  HC.stage = function (host, hooks) {
    const cv = document.createElement("canvas");
    cv.className = "hc-canvas"; cv.setAttribute("aria-hidden", "true");
    const under = host.querySelector(".hc-canvas");
    if (hooks.overlay && under) under.after(cv); else host.prepend(cv);
    const g = cv.getContext("2d");
    const S = { host, cv, g, W: 0, H: 0, dpr: 1, t: HC.reduce ? 3 : 0, speed: 1, visible: false, hover: false,
      P: { x: 0, y: 0, vx: 0, vy: 0, in: false } };
    let raf = 0, last = 0;
    function draw(dt) {
      if (!S.W) return;
      S.t += dt;
      g.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
      g.globalAlpha = 1;
      if (hooks.overlay) g.clearRect(0, 0, S.W, S.H); else { g.fillStyle = HC.pal.bg; g.fillRect(0, 0, S.W, S.H); }
      g.textAlign = "center"; g.textBaseline = "middle";
      hooks.frame(S, dt);
      S.P.vx *= 0.6; S.P.vy *= 0.6;
    }
    function loop(now) {
      raf = 0;
      if (!S.visible || document.hidden) return;
      if (now - last >= HC.STEP - 1) {
        const dt = last ? Math.min(0.05, (now - last) / 1000) : HC.STEP / 1000;
        last = now; draw(dt * S.speed);
      }
      raf = requestAnimationFrame(loop);
    }
    function kick() {
      if (HC.reduce) { draw(0); return; }
      if (!raf && S.visible && !document.hidden) { last = 0; raf = requestAnimationFrame(loop); }
    }
    function size() {
      const r = host.getBoundingClientRect();
      S.dpr = Math.min(devicePixelRatio || 1, 2); S.W = r.width; S.H = r.height;
      cv.width = Math.round(S.W * S.dpr); cv.height = Math.round(S.H * S.dpr);
      if (hooks.resize) hooks.resize(S);
      draw(0);
    }
    new ResizeObserver(size).observe(host);
    new IntersectionObserver(([e]) => { S.visible = e.isIntersecting; kick(); }).observe(host);
    document.addEventListener("visibilitychange", kick);
    const local = (e) => { const r = host.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    host.addEventListener("pointermove", (e) => {
      const [x, y] = local(e);
      if (S.P.in) { S.P.vx = x - S.P.x; S.P.vy = y - S.P.y; }
      S.P.x = x; S.P.y = y; S.P.in = true; kick();
    });
    host.addEventListener("pointerleave", () => { S.P.in = false; kick(); });
    host.addEventListener("pointerdown", (e) => { const [x, y] = local(e); if (hooks.down) hooks.down(S, x, y, e); kick(); });
    HC.onPalette(() => { if (hooks.palette) hooks.palette(S); draw(0); });
    S.kick = kick; S.redraw = () => draw(0);
    return S;
  };

  /* ---------- registry: components register a mount function; the page mounts by data-component ---------- */
  const registry = {};
  HC.define = (name, mount) => { registry[name] = mount; };
  HC.get = (name) => registry[name];
  HC.mountAll = (root = document) => {
    root.querySelectorAll("[data-component]").forEach((tile) => {
      const mount = registry[tile.dataset.component];
      const host = tile.querySelector(".stage");
      if (!mount || !host || tile.__mounted) return;
      tile.__mounted = true;
      const S = mount(host, tile);
      const speed = tile.querySelector("input[data-speed]");
      if (S && speed) speed.addEventListener("input", () => { S.speed = Number(speed.value); });
    });
  };
})();
