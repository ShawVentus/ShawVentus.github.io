/* button-blackholes.js — black-hole call-to-action variants over the star scene.
   Every variant has a real black hole: a solid dark core sitting behind the button (the label is
   the event horizon), and something around it that only a black hole does to light and matter.
   They share the button itself: thin side brackets, a label typed in behind a block cursor.
   A 卡冈图雅 · B 正面吸积盘 · C 视界光环 (ASCII shading) · D 星尘吞噬 · E 双极喷流 · F 字符坍缩 */
(function () {
  "use strict";
  const { TAU, clamp, hash } = HC;

  function dressButton(btn) {
    btn.classList.add("blackhole");
    const label = btn.textContent.trim();
    btn.textContent = ""; btn.setAttribute("aria-label", label);
    const typed = document.createElement("span"); typed.className = "bh-typed"; btn.append(typed);
    if (HC.reduce) typed.textContent = label;
    else {
      btn.classList.add("typing");
      [...label].forEach((ch, i) => setTimeout(() => { typed.textContent += ch; if (i === label.length - 1) setTimeout(() => btn.classList.remove("typing"), 480); }, 600 + i * 70));
    }
    const st = { want: 0, v: 0 };
    btn.addEventListener("pointerenter", () => { st.want = 1; });
    btn.addEventListener("pointerleave", () => { st.want = 0; });
    return st;
  }
  const centre = (host, btn, H) => {
    const r = btn.getBoundingClientRect(), h = host.getBoundingClientRect();
    const b = { cx: r.left - h.left + r.width / 2, cy: r.top - h.top + r.height / 2, w: r.width, h: r.height };
    b.R = Math.min(b.w * 0.56, H * 0.26);           // event-horizon radius
    return b;
  };
  const inBtn = (x, y, b, pad = 4) => Math.abs(x - b.cx) < b.w / 2 + pad && Math.abs(y - b.cy) < b.h / 2 + pad;
  // darken the stars around the hole
  function well(g, b, R, k = 0.85) {
    const grd = g.createRadialGradient(b.cx, b.cy, b.R, b.cx, b.cy, R);
    grd.addColorStop(0, `rgba(16,20,27,${k})`); grd.addColorStop(1, "rgba(16,20,27,0)");
    g.fillStyle = grd; g.fillRect(b.cx - R, b.cy - R, R * 2, R * 2);
  }
  // the hole itself: a solid disc darker than the page, soft only at its very rim
  function core(g, b, R = b.R) {
    const grd = g.createRadialGradient(b.cx, b.cy, R * 0.86, b.cx, b.cy, R * 1.04);
    grd.addColorStop(0, "rgba(3,4,7,1)"); grd.addColorStop(1, "rgba(3,4,7,0)");
    g.fillStyle = grd; g.beginPath(); g.arc(b.cx, b.cy, R * 1.04, 0, TAU); g.fill();
  }
  // glyph colour by brightness 0..1: water → active → accent → near-white
  const tone = (p, lit) => lit > 0.86 ? HC.col(p.accent, p.ink, 0.5, 1)
    : HC.col(lit > 0.62 ? p.accent : lit > 0.32 ? p.active : p.water, p.bg, clamp(0.94 - lit, 0.04, 0.94), 1);

  // each variant can be attached to any host that already has a scene: HC.bhAttach[name](host, btn)
  HC.bhAttach = {};
  function variant(name, draw) {
    const attach = (HC.bhAttach[name] = (host, btn) => {
      const st = dressButton(btn);
      return HC.stage(host, {
        overlay: true,
        frame(O, dt) {
          st.v += (st.want - st.v) * 0.1;
          draw(O, centre(host, btn, O.H), st, dt, HC.pal);
        },
      });
    });
    HC.define(name, (host) => {
      const S = HC.get("scene-stars")(host);
      attach(host, host.querySelector(".hc-btn"));
      return S;
    });
  }

  /* A 卡冈图雅 — after the film's black hole: a thin, bright disk runs straight across just under
     the label; the far side of the disk is lensed up into a thick glowing arc over the top that
     flares out into the disk at both shoulders, the underside shows as a second arc below; inside
     both, separated by a dark gap, a hairline photon ring circles the shadow. Everything is drawn
     in streaks along its own direction, the streaks flow around, and a warm glow sits behind it.
     Hover heats it up: brighter, faster, the photon ring flares. */
  variant("bh-gargantua", (O, b, st, dt, p) => {
    const { g, W } = O, R = b.R * 0.92, cx = b.cx, cy = b.cy;
    const plane = cy + b.h * 0.56;                       // disk line, just under the label
    st.ph = (st.ph || 0) + dt * (1 + st.v * 1.6);
    const heat = st.v * 0.18;
    const hot = (lit) => (lit > 0.78 ? HC.col(p.ink, p.accent, clamp((1 - lit) * 2.2, 0, 1), 1) : HC.col(p.accent, p.bg, clamp(0.9 - lit, 0, 0.96), 1));
    well(g, b, R * 3.6, 0.9);
    // warm glow behind the rings
    const [ar, ag, ab] = HC.rgb(p.accent);
    const glow = g.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 2.7);
    glow.addColorStop(0, `rgba(${ar},${ag},${ab},${0.16 + st.v * 0.08})`); glow.addColorStop(1, `rgba(${ar},${ag},${ab},0)`);
    g.fillStyle = glow; g.fillRect(cx - R * 2.7, cy - R * 2.7, R * 5.4, R * 5.4);
    core(g, b, R);
    const put = (x, y, lit, ch) => { if (inBtn(x, y, b, 2)) return; g.fillStyle = hot(lit); g.fillText(ch, x, y); };
    // the two lensed arcs; upper: a in (π, 2π), lower: a in (0, π)
    HC.font(g, 10, 600);
    const arc = (upper, N, r0, r1, flare, maxLit) => {
      for (let i = 0; i < N; i++) {
        const a = (upper ? Math.PI : 0) + hash(i, upper ? 21 : 22) * Math.PI;
        const side = 1 - Math.abs(Math.sin(a)), sh = side * side;            // 1 at the shoulders
        // glyphs sit on concentric tracks so the arc reads as streaks of light, not noise
        const tracks = upper ? 10 : 7, k = Math.floor(hash(i, upper ? 23 : 24) * tracks);
        const u = (k + 0.5) / tracks, band = 0.78 + 0.22 * hash(k, upper ? 25 : 26);
        const r = R * (r0 + (r1 - r0 + flare * sh) * u);
        const x = cx + Math.cos(a) * r * (1 + 0.1 * sh * (upper ? 1 : 0.3));
        const y = cy + Math.sin(a) * r + (plane - cy) * side;
        const streak = 0.82 + 0.18 * Math.sin(a * 16 + u * 5 - st.ph * 2.2 * (upper ? 1 : -1));
        const lit = (maxLit - 0.55 * Math.pow(u, 2.2)) * streak * band + heat;
        put(x, y, lit, HC.angleGlyph(-Math.sin(a), Math.cos(a)));
      }
    };
    arc(true, 1900, 1.26, 1.74, 0.16, 1.08);
    arc(false, 1200, 1.22, 1.52, 0.04, 0.98);
    // hairline photon ring, broken where the disk crosses
    HC.font(g, 9, 600);
    const n = 170, pr = R * 1.06;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU, x = cx + Math.cos(a) * pr, y = cy + Math.sin(a) * pr;
      if (Math.abs(y - plane) < 7) continue;
      put(x, y, 0.82 + 0.12 * Math.sin(a * 3 - st.ph * 3) + st.v * 0.15, "·");
    }
    // the disk itself, in front of everything: thin, hottest in the middle, long tapering tails
    HC.font(g, 11, 600);
    const span = Math.max(R * 4.2, W * 0.5);
    for (let i = 0; i < 2300; i++) {
      const sgn = hash(i, 31) < 0.5 ? -1 : 1, d = Math.pow(hash(i, 32), 1.35);   // 0 centre → 1 tip
      const th = 1.5 + 8 * Math.pow(1 - d, 2.5);
      const w = (hash(i, 33) - 0.5) * 2;
      const x = cx + sgn * d * span, y = plane + w * th + sgn * d * 3;
      const streak = 0.8 + 0.2 * Math.sin(x * 0.09 - st.ph * 5);
      const lit = Math.pow(1 - d, 0.6) * (0.8 + 0.35 * (1 - Math.abs(w))) * streak + heat;
      if (lit < 0.05) continue;
      put(x, y, lit, lit > 0.7 ? "=" : "-");
    }
  });

  /* B 正面吸积盘 — seen from above: a whirlpool of short strokes, each drawn along its orbit, in
     spiral bands that wind tighter toward the hole; hot near the horizon, cool at the rim. */
  variant("bh-faceon", (O, b, st, dt, p) => {
    const { g } = O, R = b.R, sq = 0.78;
    well(g, b, R * 3.4);
    st.ph = (st.ph || 0) + dt * (1 + st.v * 1.6);
    const rOut = R * 3;
    HC.font(g, 12, 600);
    for (let i = 0; i < 1500; i++) {
      const rr = R * 1.06 + (rOut - R * 1.06) * Math.pow(hash(i, 1), 1.3);
      const a = hash(i, 2) * TAU + st.ph * 0.9 * Math.pow(R / rr, 1.5);
      const x = b.cx + Math.cos(a) * rr, y = b.cy + Math.sin(a) * rr * sq;
      if (inBtn(x, y, b, 4)) continue;
      const inner = 1 - (rr - R) / (rOut - R);
      const band = 0.5 + 0.5 * Math.sin(3 * (a - 2.6 * Math.log(rr / R)) - st.ph * 0.4);
      const lit = inner * inner * (0.45 + 0.55 * band) + band * 0.12 + st.v * 0.15;
      if (lit < 0.06) continue;
      g.fillStyle = tone(p, lit);
      g.fillText(HC.angleGlyph(-Math.sin(a), Math.cos(a) * sq), x, y);
    }
    core(g, b);
    // innermost stable orbit: a crisp ring
    HC.font(g, 10, 600);
    const n = 110;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU, x = b.cx + Math.cos(a) * R * 1.07, y = b.cy + Math.sin(a) * R * 1.07 * sq;
      if (inBtn(x, y, b, 2)) continue;
      g.fillStyle = tone(p, 0.7 + 0.25 * Math.sin(a - st.ph * 2)); g.fillText("·", x, y);
    }
  });

  /* C 视界光环 — the famous ring photo, shaded in ASCII: a thick glowing ring on a character grid
     (" .:-=+*#%@" by brightness), one side brighter, the bright spot slowly wandering, the gas
     flickering. Hover makes it flare. */
  const RAMP = " .:-=+*#%@";
  variant("bh-ring", (O, b, st, dt, p) => {
    const { g, t, W, H } = O, R = b.R * 1.12;
    const cw = 8, ch = 12;
    const hot = Math.PI / 2 + 0.6 * Math.sin(t * 0.25);
    well(g, b, R * 2.4);
    HC.font(g, 12, 600);
    const x0 = Math.max(0, b.cx - R * 2.2), x1 = Math.min(W, b.cx + R * 2.2);
    const y0 = Math.max(0, b.cy - R * 2), y1 = Math.min(H, b.cy + R * 2);
    for (let y = y0; y < y1; y += ch) for (let x = x0; x < x1; x += cw) {
      const dx = x - b.cx, dy = y - b.cy, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      const width = R * (0.2 + st.v * 0.05);
      const ring = Math.exp(-(((r - R) / width) ** 2));
      const glow = Math.exp(-(((r - R) / (R * 0.6)) ** 2)) * 0.25;
      const side = 0.45 + 0.55 * (0.5 + 0.5 * Math.cos(a - hot));
      const gas = 0.75 + 0.5 * (HC.fbm(x * 0.02 + t * 0.3, y * 0.02 - t * 0.2) - 0.5);
      const v = clamp((ring * side * gas + glow * side) * (1 + st.v * 0.4), 0, 1);
      if (r < R * 0.82 || v < 0.06 || inBtn(x, y, b, 2)) continue;
      const k = Math.min(RAMP.length - 1, Math.round(v * (RAMP.length - 1)));
      if (k === 0) continue;
      g.fillStyle = tone(p, v);
      g.fillText(RAMP[k], x, y);
    }
    core(g, b, R * 0.8);
  });

  /* D 星尘吞噬 — stars fall in on tightening spirals; tidal forces stretch each one into a streak
     along its path as it nears the horizon, and it flashes on the photon ring as it goes under. */
  variant("bh-devour", (O, b, st, dt, p) => {
    const { g, W, H } = O, R = b.R;
    well(g, b, R * 3);
    if (!st.parts) st.parts = [], st.flash = [];
    const far = Math.hypot(W, H) * 0.6;
    while (st.parts.length < 170) st.parts.push({ r: R * 1.3 + Math.random() * far, a: Math.random() * TAU, s: 0.6 + Math.random() * 0.8 });
    const pull = 1 + st.v * 2.2;
    HC.font(g, 11, 600);
    for (const q of st.parts) {
      const vr = 38 * pull * q.s * Math.pow(R / q.r, 0.6) * 2.2, va = 1.5 * Math.pow(R / q.r, 1.4) * pull;
      q.r -= vr * dt; q.a += va * dt;
      if (q.r < R * 1.02) {
        st.flash.push({ a: q.a, life: 1 });
        Object.assign(q, { r: far * (0.7 + Math.random() * 0.3), a: Math.random() * TAU, s: 0.6 + Math.random() * 0.8 });
        continue;
      }
      const near = clamp(1 - (q.r - R) / (R * 2.4), 0, 1);
      const len = Math.round(near * near * 9);        // stretched into a streak near the hole
      for (let k = 0; k <= len; k++) {
        const rr = q.r + k * 4 * near, aa = q.a - k * 0.05 * (1 + near);
        const x = b.cx + Math.cos(aa) * rr, y = b.cy + Math.sin(aa) * rr * 0.86;
        if (x < -10 || x > W + 10 || y < -10 || y > H + 10 || inBtn(x, y, b, 3)) continue;
        const lit = (0.3 + 0.65 * near) * (1 - k / (len + 1)) * q.s;
        g.fillStyle = tone(p, lit);
        g.fillText(k === 0 ? (near > 0.6 ? "◆" : "*") : len > 4 ? "-" : "·", x, y);
      }
    }
    core(g, b);
    HC.font(g, 10, 600);
    const n = 120;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      let lit = 0.28;
      for (const f of st.flash) { const d = Math.abs(((a - f.a) % TAU + TAU + Math.PI) % TAU - Math.PI); lit += f.life * Math.exp(-(d * d) / 0.08); }
      const x = b.cx + Math.cos(a) * R * 1.05, y = b.cy + Math.sin(a) * R * 1.05 * 0.86;
      if (inBtn(x, y, b, 2)) continue;
      g.fillStyle = tone(p, clamp(lit, 0, 1)); g.fillText("·", x, y);
    }
    st.flash = st.flash.filter((f) => (f.life -= dt * 1.6) > 0);
  });

  /* E 双极喷流 — a tilted disk around the hole and two jets of glyphs fired from its poles, with
     bright knots travelling outward along a slight helix. Hover fires them harder and longer. */
  variant("bh-jets", (O, b, st, dt, p) => {
    const { g, t, H } = O, R = b.R;
    well(g, b, R * 3.2);
    st.ph = (st.ph || 0) + dt * (1 + st.v * 1.5);
    const disk = (front) => {
      HC.font(g, 11, 600);
      for (let i = 0; i < 900; i++) {
        const rr = R * 1.15 + R * 1.6 * Math.pow(hash(i, 1), 1.5);
        const a = hash(i, 3) * TAU + st.ph * Math.pow(R / rr, 1.5);
        if ((Math.sin(a) > 0) !== front) continue;
        const x = b.cx + Math.cos(a) * rr, y = b.cy + Math.sin(a) * rr * 0.3 + (hash(i, 2) - 0.5) * 5;
        if (front && inBtn(x, y, b, 2)) continue;
        const lit = (1 - (rr - R) / (R * 1.9)) * (0.4 + 0.6 * (0.5 - 0.5 * Math.cos(a))) + st.v * 0.15;
        g.fillStyle = tone(p, lit); g.fillText("-", x, y);
      }
    };
    disk(false);
    core(g, b);
    const L = (H / 2 - R * 0.6) * (0.85 + st.v * 0.25), speed = 0.35 + st.v * 0.5;
    HC.font(g, 12, 600);
    for (const dir of [-1, 1]) {
      for (let k = 0; k < 220; k++) {
        const s = (hash(k, dir + 3) + t * speed * (0.8 + hash(k, 9) * 0.4)) % 1;
        const along = R * 0.7 + s * L, spread = 3 + s * 22;
        const x = b.cx + Math.sin(s * 14 - t * 4 * dir) * s * 9 + (hash(k, 11) - 0.5) * spread;
        const y = b.cy + dir * along;
        if (inBtn(x, y, b, 3) || Math.hypot(x - b.cx, y - b.cy) < R * 0.98) continue;
        const knot = 0.5 + 0.5 * Math.sin(s * 22 - t * 6);
        const lit = (1 - s) * (0.45 + 0.5 * knot) + st.v * 0.1;
        g.fillStyle = tone(p, lit);
        g.fillText(lit > 0.6 ? "|" : s > 0.6 ? "'" : ":", x, y);
      }
    }
    disk(true);
  });

  /* F 字符坍缩 — code characters drift inward on a slow swirl, packing tighter, shrinking and
     wearing down (code → o → ·) until the horizon takes them. At rest only the space around the
     button is falling in; bring the pointer near and the pull slowly spreads across the stage. */
  const CODE = "01{}<>/=;:+*[]()#$&%";
  variant("bh-collapse", (O, b, st, dt, p) => {
    const { g, W, H } = O, R = b.R;
    well(g, b, R * 2.6, 0.7);
    st.flow = (st.flow || 0) + dt * (0.035 + st.v * 0.09);
    const rOut = Math.hypot(W, H) * 0.55, N = 1400;
    // reach: at rest only the space around the button falls in; as the pointer comes near the
    // button the pull slowly spreads to the whole stage, and it slowly shrinks back after
    const P = O.P, d = P.in ? Math.hypot(P.x - b.cx, P.y - b.cy) : Infinity;
    const want = Math.max(st.v, clamp(1 - (d - b.w * 0.5) / (R * 3.5), 0, 1));
    st.reach = (st.reach || 0) + (want - (st.reach || 0)) * (1 - Math.exp(-dt * (want > (st.reach || 0) ? 0.9 : 0.6)));
    const r0 = R * 3.2, reachR = r0 + (rOut - r0) * HC.smooth(0, 1, st.reach);
    const buckets = [[], [], []];
    for (let i = 0; i < N; i++) {
      const u = (hash(i, 1) + st.flow) % 1;                          // 0 = rim, 1 = horizon
      const r = Math.sqrt(rOut * rOut - u * (rOut * rOut - R * R));  // even area density, flows inward
      const a = hash(i, 2) * TAU + 2.2 * (R / r) + st.flow * 0.6;    // swirl tightens inward
      const x = b.cx + Math.cos(a) * r, y = b.cy + Math.sin(a) * r * 0.9;
      if (x < -10 || x > W + 10 || y < -10 || y > H + 10 || inBtn(x, y, b, 4)) continue;
      const mask = clamp((reachR - r) / (R * 0.9), 0, 1);
      if (mask < 0.04) continue;
      const near = clamp(1 - (r - R) / (R * 1.8), 0, 1);
      const lvl = near > 0.66 ? 2 : near > 0.3 ? 1 : 0;
      const ch = lvl === 2 ? "·" : lvl === 1 ? (hash(i, 4) < 0.5 ? "o" : ":") : CODE[Math.floor(hash(i, 3) * CODE.length)];
      buckets[lvl].push(x, y, ch, (0.18 + near * 0.8 + st.v * 0.1) * mask);
    }
    [13, 11, 10].forEach((px, lvl) => {
      HC.font(g, px, 600);
      const L = buckets[lvl];
      for (let k = 0; k < L.length; k += 4) { g.fillStyle = tone(p, L[k + 3]); g.fillText(L[k + 2], L[k], L[k + 1]); }
    });
    core(g, b);
  });
})();
