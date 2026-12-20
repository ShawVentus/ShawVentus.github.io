/* svg-creatures.js — creatures built the way the reference page builds them.
   1. Each species is a hand-drawn SVG (viewBox 336×224): a few smooth contour paths, a few detail
      paths, and code glyphs (01, 10, :, ·, ■) placed on purpose.
   2. Every path is cut into short dash fragments — contour 6 on / 10 off, detail 3 on / 11 off —
      drawn as real strokes in ONE colour. A fixed, seeded ~22% of contour dashes become 0/1.
   3. Parts swing around their own pivots with CSS keyframes (smooth, 60fps).
   4. Pointer (as on the reference hero, in screen px): fragments within 1.6X sideways / X up-down
      (X = 68) part sideways like a curtain, and the ones it touches cycle white blocks and 0/1
      on a 0.8s wave; every 2.5–4s a glitch burst runs through 12% of fragments; on entry the fragments light as white blocks in
      diagonal order and settle into dashes.
   Actors drift across the stage on curved paths, entering from any edge. */
(function () {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const { clamp, hash } = HC;

  // a tilted ring around a planet: two ellipses (inner/outer edge of the band); the far half is cut
  // where the planet hides it, the near half crosses in front. Polylines, so the dash cutter can walk them.
  function ringPaths(cx, cy, pr, bands, tilt) {
    const c = Math.cos(tilt), s = Math.sin(tilt), out = [];
    for (const [rx, ry] of bands) {
      let seg = [];
      const flush = () => { if (seg.length > 1) out.push("M" + seg.map((q) => q[0].toFixed(1) + " " + q[1].toFixed(1)).join(" L")); seg = []; };
      for (let i = 0; i <= 96; i++) {
        const a = Math.PI + (i / 96) * Math.PI * 2;   // from the left tip, over the top (far side) first
        const ex = Math.cos(a) * rx, ey = Math.sin(a) * ry;
        const x = cx + ex * c - ey * s, y = cy + ex * s + ey * c;
        if (Math.sin(a) < 0 && Math.hypot(x - cx, y - cy) < pr + 3) { flush(); continue; }
        seg.push([x, y]);
      }
      flush();
    }
    return out.map((d) => `<path d="${d}"/>`).join("");
  }
  const PLANET_RING = ringPaths(168, 112, 82, [[118, 22], [136, 28]], -0.24);

  const SPECIES = (HC.SVG_SPECIES = {
    astronaut: {
      width: 180, speed: 44, showScale: 0.75, codeRate: 0.08,
      svg: `
<g class="cb astro-float">
  <g class="cg">
    <path d="M160 18 C190 18 212 40 212 70 C212 100 190 120 160 120 C130 120 108 100 108 70 C108 40 130 18 160 18 Z"/>
    <path d="M128 52 C132 38 146 32 162 32 C182 32 196 42 198 58 C200 76 194 94 176 98 C162 101 146 100 136 94 C124 86 124 66 128 52 Z"/>
    <path d="M102 62 C96 62 94 70 94 80 C94 90 96 98 102 98 C108 98 110 90 110 80 C110 70 108 62 102 62 Z"/>
    <path d="M214 60 C220 60 222 68 222 78 C222 88 220 96 214 96 C208 96 206 88 206 78 C206 68 208 60 214 60 Z"/>
    <path d="M130 118 C122 132 120 150 124 170 L196 170 C200 150 198 132 190 118"/>
    <path d="M128 124 C112 132 104 148 106 162 C108 172 122 172 124 164 C124 154 128 146 134 142"/>
    <path class="wave-arm" d="M190 120 C208 114 222 108 236 100"/>
    <path class="wave-arm" d="M192 136 C214 132 232 122 246 108"/>
    <path class="wave-arm" d="M234 100 C226 90 230 76 242 74 C254 72 262 82 258 94 C256 100 252 106 247 109 Z"/>
    <path class="wave-arm" d="M231 89 C226 85 228 78 235 79"/>
    <path d="M130 170 L128 192 C116 194 110 202 112 212 L150 212 C152 204 148 196 144 192 L150 170"/>
    <path d="M172 170 L176 192 C172 196 168 204 170 212 L208 212 C210 202 204 194 192 192 L194 170"/>
    <path d="M124 120 L106 124 L106 164 L122 166"/>
  </g>
  <g class="dg">
    <path d="M140 60 C144 50 152 44 162 44"/>
    <path d="M146 134 L182 134 L182 152 L146 152 Z"/>
    <path d="M128 184 L148 184 M174 184 L194 184"/>
    <path d="M136 156 C146 162 176 162 186 156"/>
  </g>
  <g class="code">
    <text x="158" y="143">o</text><text x="172" y="143">■</text><text x="166" y="76">01</text>
    <text class="twinkle" x="60" y="40">+</text><text class="twinkle t2" x="262" y="150">+</text><text class="twinkle t3" x="70" y="190">·</text><text x="270" y="60">·</text>
  </g>
</g>`,
    },
    jupiter: {
      width: 220, speed: 30, horizontal: true,
      svg: `
<g class="cb">
  <g class="cg">
    <path d="M168 30 C214 30 250 66 250 112 C250 158 214 194 168 194 C122 194 86 158 86 112 C86 66 122 30 168 30 Z"/>
    <path d="M196 140 C196 130 212 124 226 128 C240 132 240 146 226 150 C212 154 196 150 196 140 Z"/>
  </g>
  <g class="cg j-ring">${PLANET_RING}</g>
  <g class="dg j-bands">
    <path d="M98 74 C130 66 170 82 238 72"/>
    <path d="M88 96 C130 90 160 104 204 96 C222 92 236 96 248 100"/>
    <path d="M86 118 C120 124 150 112 190 120 C206 123 220 118 250 122"/>
    <path d="M92 146 C120 152 150 140 186 150"/>
    <path d="M106 170 C140 176 180 168 228 174"/>
    <path d="M206 140 C206 136 214 134 220 136 C226 138 226 144 220 146 C214 148 206 145 206 140 Z"/>
    <path d="M120 86 C124 82 134 82 138 86 M150 160 C154 156 162 156 166 160"/>
  </g>
  <g class="code">
    <text x="146" y="108">01</text><text x="216" y="141">■</text><text x="120" y="134">:</text>
    <text class="twinkle" x="50" y="50">+</text><text class="twinkle t2" x="290" y="80">+</text><text class="twinkle t3" x="280" y="190">·</text>
  </g>
  <g class="code j-ring"><text x="44" y="150">·</text><text x="292" y="76">·</text><text x="98" y="160">0</text><text x="250" y="150">·</text></g>
</g>`,
    },
    moon: {
      width: 220, speed: 30,
      svg: `
<g class="cb">
  <g class="moon-spin">
    <g class="cg">
      <path d="M168 30 C214 30 250 66 250 112 C250 158 214 194 168 194 C122 194 86 158 86 112 C86 66 122 30 168 30 Z"/>
      <path d="M118 74 C118 66 124 60 132 60 C140 60 146 66 146 74 C146 82 140 88 132 88 C124 88 118 82 118 74 Z"/>
      <path d="M200 66 C200 60 205 56 210 56 C216 56 220 60 220 66 C220 72 216 76 210 76 C205 76 200 72 200 66 Z"/>
      <path d="M110 136 C110 128 116 122 124 122 C132 122 138 128 138 136 C138 144 132 150 124 150 C116 150 110 144 110 136 Z"/>
      <path d="M214 162 C214 156 219 152 224 152 C230 152 234 156 234 162 C234 168 230 172 224 172 C219 172 214 168 214 162 Z"/>
    </g>
    <g class="dg">
      <path d="M160 70 C176 62 196 74 200 90 C214 92 226 104 222 118 C232 128 226 144 212 146 C206 158 188 160 180 150 C166 152 156 140 162 128 C150 120 150 104 160 98 C152 90 152 78 160 70 Z"/>
      <path d="M96 106 C96 103 98 101 101 101 C104 101 106 103 106 106 C106 109 104 111 101 111 C98 111 96 109 96 106 Z"/>
      <path d="M150 176 C150 173 152 171 155 171 C158 171 160 173 160 176 C160 179 158 181 155 181 C152 181 150 179 150 176 Z"/>
      <path d="M190 40 C190 38 192 36 194 36 C196 36 198 38 198 40 C198 42 196 44 194 44 C192 44 190 42 190 40 Z"/>
    </g>
    <g class="code">
      <text x="132" y="74">:</text><text x="186" y="118">10</text><text x="124" y="136">·</text>
    </g>
  </g>
  <g class="code">
    <text class="twinkle" x="56" y="60">+</text><text class="twinkle t2" x="284" y="40">+</text><text class="twinkle t3" x="60" y="190">·</text>
  </g>
</g>`,
    },
    satellite: {
      width: 270, speed: 50, codeRate: 0.14, glyphSize: 11,
      svg: `
<g class="cb sat-tilt">
  <g transform="rotate(-28 168 112)">
    <g class="cg">
      <path d="M150 74 C150 58 186 58 186 74 L186 146 C186 162 150 162 150 146 Z"/>
      <path d="M56 78 L130 78 L130 130 L56 130 Z"/>
      <path d="M206 96 L280 96 L280 148 L206 148 Z"/>
      <path d="M130 104 L150 104 M186 120 L206 120"/>
      <path class="s-dish" d="M124 168 C132 196 204 196 212 168 C192 178 144 178 124 168 Z M168 182 L168 206"/>
      <path d="M168 60 L168 36"/>
    </g>
    <g class="dg">
      <path d="M74.5 78 L74.5 130 M93.0 78 L93.0 130 M111.5 78 L111.5 130 M56 95.3 L130 95.3 M56 112.7 L130 112.7"/>
      <path d="M224.5 96 L224.5 148 M243.0 96 L243.0 148 M261.5 96 L261.5 148 M206 113.3 L280 113.3 M206 130.7 L280 130.7"/>
      <path d="M158 84 L178 84 L178 100 L158 100 Z"/>
      <path d="M150 122 L186 122 M150 134 L186 134"/>
    </g>
    <g class="code">
      <text x="168" y="31">o</text><text class="s-dish" x="168" y="210">o</text><text x="168" y="111">01</text><text x="168" y="92">■</text>
    </g>
  </g>
  <g class="code">
    <text class="twinkle" x="250" y="40">+</text><text class="twinkle t2" x="60" y="190">+</text><text x="300" y="190">·</text>
  </g>
</g>`,
    },
    station: {
      width: 250, speed: 40, horizontal: true, codeRate: 0.07, glyphSize: 9, showScale: 0.9,
      svg: `
<g class="cb sat-tilt">
  <g class="cg">
    <path d="M36 114 L300 114"/>
    <path d="M122 98 L214 98 L214 130 L122 130 Z"/>
    <path d="M150 130 L150 166 C150 174 186 174 186 166 L186 130"/>
    <path d="M160 180 C160 174 176 174 176 180 C176 186 160 186 160 180 Z"/>
    <path d="M158 98 C158 86 178 86 178 98 M168 88 L168 66"/>
    <path d="M100 105 L116 105 L116 123 L100 123 Z"/><path d="M220 105 L236 105 L236 123 L220 123 Z"/>
    <path class="st-wing l" d="M46 36 L66 36 L66 100 L46 100 Z"/><path class="st-wing l" d="M74 36 L94 36 L94 100 L74 100 Z"/>
    <path class="st-wing l" d="M46 128 L66 128 L66 192 L46 192 Z"/><path class="st-wing l" d="M74 128 L94 128 L94 192 L74 192 Z"/>
    <path class="st-wing r" d="M242 30 L262 30 L262 94 L242 94 Z"/><path class="st-wing r" d="M270 30 L290 30 L290 94 L270 94 Z"/>
    <path class="st-wing r" d="M242 134 L262 134 L262 198 L242 198 Z"/><path class="st-wing r" d="M270 134 L290 134 L290 198 L270 198 Z"/>
    <path class="st-wing l" d="M56 100 L56 114 M84 100 L84 114 M56 128 L56 114 M84 128 L84 114"/>
    <path class="st-wing r" d="M252 94 L252 114 M280 94 L280 114 M252 134 L252 114 M280 134 L280 114"/>
  </g>
  <g class="dg">
    <path class="st-wing l" d="M46 48.8 L66 48.8 M46 61.6 L66 61.6 M46 74.4 L66 74.4 M46 87.2 L66 87.2 M74 48.8 L94 48.8 M74 61.6 L94 61.6 M74 74.4 L94 74.4 M74 87.2 L94 87.2 M46 140.8 L66 140.8 M46 153.6 L66 153.6 M46 166.4 L66 166.4 M46 179.2 L66 179.2 M74 140.8 L94 140.8 M74 153.6 L94 153.6 M74 166.4 L94 166.4 M74 179.2 L94 179.2"/>
    <path class="st-wing r" d="M242 42.8 L262 42.8 M242 55.6 L262 55.6 M242 68.4 L262 68.4 M242 81.2 L262 81.2 M270 42.8 L290 42.8 M270 55.6 L290 55.6 M270 68.4 L290 68.4 M270 81.2 L290 81.2 M242 146.8 L262 146.8 M242 159.6 L262 159.6 M242 172.4 L262 172.4 M242 185.2 L262 185.2 M270 146.8 L290 146.8 M270 159.6 L290 159.6 M270 172.4 L290 172.4 M270 185.2 L290 185.2"/>
    <path d="M140 98 L140 130 M196 98 L196 130"/>
  </g>
  <g class="code">
    <text x="168" y="62">o</text><text x="168" y="115">01</text><text x="168" y="150">:</text><text class="blink" x="230" y="114">■</text>
    <text class="twinkle" x="20" y="40">+</text><text class="twinkle t2" x="310" y="210">+</text><text x="170" y="210">·</text>
  </g>
</g>`,
    },
  });

  /* cut every path into dash fragments, keep the part classes so the CSS motion still applies */
  function build(kind, seed) {
    const sp = SPECIES[kind];
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 336 224");
    svg.setAttribute("class", "svgc");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = `<g class="flipper">${sp.svg}</g>`;
    return svg;
  }
  function fragmentize(svg, seed, rate, gs) {
    const bs = Math.round((gs || 15) * 0.85);
    const frags = [];
    let n = 0;
    const mk = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
    // a path with several "M" subpaths would let a dash jump across the gap: split them first
    svg.querySelectorAll(".cg path, .dg path").forEach((path) => {
      const parts = (path.getAttribute("d") || "").split(/(?=M)/).map((x) => x.trim()).filter(Boolean);
      if (parts.length < 2) return;
      const frag = document.createDocumentFragment();
      parts.forEach((d) => { const q = path.cloneNode(false); q.setAttribute("d", d); frag.append(q); });
      path.replaceWith(frag);
    });
    svg.querySelectorAll(".cg path, .dg path").forEach((path) => {
      const detail = !!path.closest(".dg");
      const L = path.getTotalLength(), on = detail ? 3 : 6, step = detail ? 14 : 16;
      const wrap = mk("g", { class: path.getAttribute("class") || "" });
      for (let s = 0; s < L; s += step) {
        const e = Math.min(L, s + on), a = path.getPointAtLength(s), m = path.getPointAtLength((s + e) / 2), b = path.getPointAtLength(e);
        const g = mk("g", { class: "fr" });
        const q = hash(n, seed);
        let base;
        if (!detail && q < 0.025) base = mk("text", { x: m.x, y: m.y, class: "glyph" }), (base.textContent = "▪");
        else if (!detail && q < (rate ?? 0.22)) base = mk("text", { x: m.x, y: m.y, class: "glyph" }), (base.textContent = hash(n, seed + 1) < 0.5 ? "0" : "1");
        else base = mk("path", { d: `M${a.x.toFixed(1)} ${a.y.toFixed(1)} L${m.x.toFixed(1)} ${m.y.toFixed(1)} L${b.x.toFixed(1)} ${b.y.toFixed(1)}` });
        const over = mk("text", { x: m.x, y: m.y, class: "glyph over" });
        const blk = mk("rect", { x: m.x - bs / 2, y: m.y - bs / 2, width: bs, height: bs, class: "blk" });
        over.style.display = "none"; blk.style.display = "none";
        g.append(base, over, blk);
        wrap.append(g);
        frags.push({ g, base, over, blk, x: m.x, y: m.y, part: wrap, dx: 0, dy: 0, state: "", id: n++ });
      }
      path.replaceWith(wrap);
    });
    svg.querySelectorAll(".code text").forEach((t) => {
      const x = +t.getAttribute("x"), y = +t.getAttribute("y");
      const g = mk("g", { class: "fr" }), over = mk("text", { x, y, class: "glyph over" }), blk = mk("rect", { x: x - bs / 2, y: y - bs / 2, width: bs, height: bs, class: "blk" });
      over.style.display = "none"; blk.style.display = "none";
      t.replaceWith(g); g.append(t, over, blk);
      frags.push({ g, base: t, over, blk, x, y, part: g.parentNode, dx: 0, dy: 0, state: "", id: n++ });
    });
    // diagonal entry order
    const order = frags.slice().sort((A, B) => (Math.floor(A.y / 20) + Math.floor(A.x / 20)) - (Math.floor(B.y / 20) + Math.floor(B.x / 20)) || A.y - B.y);
    order.forEach((f, i) => { f.delay = (i / Math.max(1, order.length - 1)) * 0.9; });
    return frags;
  }

  HC.svgCreatureStage = function (host, kinds, opts = {}) {
    const layer = document.createElement("div");
    layer.className = "svgc-layer";
    host.append(layer);
    let actors = [], spawnIdx = 0, nextSpawn = 0.2, t = 0, raf = 0, last = 0, visible = false, started = false;
    const P = { x: 0, y: 0, cx: 0, cy: 0, in: false };
    host.addEventListener("pointermove", (e) => { const r = host.getBoundingClientRect(); P.cx = e.clientX; P.cy = e.clientY; P.x = e.clientX - r.left; P.y = e.clientY - r.top; P.in = true; kick(); });
    host.addEventListener("pointerleave", () => { P.in = false; });

    function spawn() {
      const W = host.clientWidth, H = host.clientHeight;
      const kind = kinds[spawnIdx++ % kinds.length], sp = SPECIES[kind];
      const w = opts.showcase ? Math.min(W * 0.72, H * 0.92 * 336 / 224) * (sp.showScale || 1) : sp.width * clamp(W / 900, 0.6, 1.25), h = (w * 224) / 336, m = w * 0.55;
      const svg = build(kind);
      svg.style.width = w + "px"; svg.style.height = h + "px";
      svg.style.color = HC.pal[opts.colors ? opts.colors[kind] : "active"] || HC.pal.active;
      layer.append(svg);
      if (sp.glyphSize) svg.style.setProperty("--gs", sp.glyphSize + "px");
      const frags = fragmentize(svg, (Math.random() * 97) | 0, sp.codeRate, sp.glyphSize);
      let p0, p2;
      if (sp.rise) {
        const x0 = W * (0.15 + Math.random() * 0.7);
        p0 = [x0, H + m]; p2 = [x0 + (Math.random() - 0.5) * W * 0.4, -m];
      } else if (sp.horizontal) {
        const ltr = Math.random() < 0.5, y0 = H * (0.2 + Math.random() * 0.6), y1 = H * (0.2 + Math.random() * 0.6);
        p0 = [ltr ? -m : W + m, y0]; p2 = [ltr ? W + m : -m, y1];
      } else {
        const edge = (Math.random() * 4) | 0, exit = (edge + 2) % 4;
        const at = (e) => { const u = 0.15 + Math.random() * 0.7; return e === 0 ? [u * W, -m] : e === 1 ? [W + m, u * H] : e === 2 ? [u * W, H + m] : [-m, u * H]; };
        p0 = at(edge); p2 = at(exit);
      }
      let p1 = [W * (0.3 + Math.random() * 0.4), H * (0.3 + Math.random() * 0.4)];
      if (opts.showcase) { p0 = p1 = p2 = [W / 2, H / 2]; }
      const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) + Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
      const flip = p2[0] < p0[0];
      if (flip) { svg.classList.add("flip"); svg.querySelector(".flipper").setAttribute("transform", "matrix(-1 0 0 1 336 0)"); }
      actors.push({ kind, sp, svg, frags, w, h, p0, p1, p2, born: t, dur: opts.showcase ? Infinity : len / (sp.speed * clamp(W / 1100, 0.6, 1)), burst: -9, nextBurst: t + 2.5 + Math.random() * 1.5 });
    }
    const bez = (A, u) => { const v = 1 - u; return [v * v * A.p0[0] + 2 * v * u * A.p1[0] + u * u * A.p2[0], v * v * A.p0[1] + 2 * v * u * A.p1[1] + u * u * A.p2[1]]; };

    function update(A, dt) {
      const u = clamp((t - A.born) / A.dur, 0, 1);
      const [x, y] = bez(A, u);
      A.svg.style.left = (x - A.w / 2).toFixed(1) + "px";
      A.svg.style.top = (y - A.h / 2).toFixed(1) + "px";
      if (opts.avoid) {
        const r = opts.avoid.getBoundingClientRect(), hr = host.getBoundingClientRect();
        const ox = Math.max(0, Math.min(x + A.w / 2, r.right - hr.left + 40) - Math.max(x - A.w / 2, r.left - hr.left - 40));
        const oy = Math.max(0, Math.min(y + A.h / 2, r.bottom - hr.top + 40) - Math.max(y - A.h / 2, r.top - hr.top - 40));
        const cover = (ox * oy) / (A.w * A.h);
        A.svg.style.opacity = cover > 0.02 ? String(Math.max(0.18, 1 - cover * 3)) : "";
      }
      if (t > A.nextBurst) { A.burst = t; A.nextBurst = t + 2.5 + Math.random() * 1.5; }
      const age = t - A.born, bt = t - A.burst, burst = bt >= 0 && bt < 1.2;
      // pointer, as on the reference hero: measured in screen pixels, not creature units.
      // X = 60 + half a glyph; the reach is 1.6X sideways and X up/down.
      const X = 68;
      const near = P.in && P.x > x - A.w / 2 - X * 1.6 && P.x < x + A.w / 2 + X * 1.6 && P.y > y - A.h / 2 - X && P.y < y + A.h / 2 + X;
      const ease = 1 - Math.exp(-Math.min(0.05, dt) * (near ? 18 : 9));
      const mats = new Map();
      for (const f of A.frags) {
        let state = "", op = "";
        // entry: hidden, then a blinking white block for 0.3s, then the fragment itself
        if (!HC.reduce) {
          const e = age - f.delay;
          if (e < 0) state = "hide";
          else if (e < 0.3) { state = "█"; if (e % 0.15 >= 0.09) op = ".12"; }
        }
        let su = 0, contact = false, M = null;
        if (near && state !== "hide") {
          M = mats.get(f.part);
          if (M === undefined) { M = f.part.getScreenCTM(); mats.set(f.part, M); }
          if (M) {
            const sx = M.a * f.x + M.c * f.y + M.e, sy = M.b * f.x + M.d * f.y + M.f;
            const dx = sx - P.cx, dy = sy - P.cy;
            // sideways parting: strongest straight through the pointer, falling off up/down and sideways
            if (Math.abs(dy) < X && Math.abs(dx) < X * 1.6) {
              const C = Math.pow(1 - (dy / X) ** 2, 1.5), B = Math.pow(Math.max(0, 1 - Math.abs(dx) / (X * 1.6)), 2);
              su = (dx === 0 ? (f.su < 0 ? -1 : 1) : Math.sign(dx)) * X * C * B;
            }
            contact = Math.hypot(dx / 1.6, dy) < X;
          }
        }
        if (contact && !f.touching) f.touchAt = t;
        f.touching = contact;
        if (contact && state !== "hide") {
          const Q = (t + f.id * 0.027) % 0.8;
          state = t - f.touchAt < 0.12 || Q < 0.12 || Q >= 0.66 ? "█" : (f.id + Math.floor(t * 3)) % 2 ? "1" : "0";
          op = "";
        } else if (!state && burst && hash(f.id, Math.floor(A.burst * 10)) < 0.12) {
          // glitch burst: blinking blocks, then 0/1, then blinking blocks again
          state = bt < 0.28 || bt >= 0.92 ? "█" : hash(f.id, 3) < 0.5 ? "0" : "1";
          if (state === "█" && (bt < 0.28 ? bt : bt - 0.92) % 0.14 >= 0.09) op = ".12";
        }
        if (f.g.style.opacity !== op) f.g.style.opacity = op;
        f.su = (f.su || 0) + (su - (f.su || 0)) * ease;
        // screen-space sideways offset → this fragment's local units
        if (Math.abs(f.su) > 0.05) {
          if (!M) { M = mats.get(f.part); if (M === undefined) { M = f.part.getScreenCTM(); mats.set(f.part, M); } }
          if (M) {
            const det = M.a * M.d - M.b * M.c || 1;
            f.dx = (M.d * f.su) / det; f.dy = (-M.b * f.su) / det;
            f.g.setAttribute("transform", `translate(${f.dx.toFixed(2)} ${f.dy.toFixed(2)})`);
          }
        } else if (f.g.hasAttribute("transform")) { f.su = f.dx = f.dy = 0; f.g.removeAttribute("transform"); }
        if (state !== f.state) {
          f.state = state;
          f.g.style.visibility = state === "hide" ? "hidden" : "";
          const glyph = state && state !== "hide";
          f.base.style.visibility = glyph ? "hidden" : "";
          f.blk.style.display = state === "█" ? "" : "none";
          f.over.style.display = glyph && state !== "█" ? "" : "none";
          if (glyph && state !== "█") f.over.textContent = state;
        }
      }
      if (u >= 1) { A.svg.remove(); return false; }
      return true;
    }

    function frame(now) {
      raf = 0;
      if (!visible || document.hidden) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now; t += dt;
      nextSpawn -= dt;
      if (!started) {
        // open with the stage already populated: the first actors are part-way along their paths
        started = true;
        const n = Math.min(opts.max || kinds.length, kinds.length);
        for (let i = 0; i < n; i++) { spawn(); const A = actors[actors.length - 1]; if (!opts.showcase) A.born = t - A.dur * (0.18 + 0.22 * i); }
      }
      if (nextSpawn <= 0 && actors.length < (opts.max || kinds.length)) { spawn(); nextSpawn = opts.gap || 2; }
      if (opts.showcase && opts.replay !== false) actors.forEach((A) => { if (t - A.born > 8) A.born = t; });
      actors = actors.filter((A) => update(A, dt));
      raf = requestAnimationFrame(frame);
    }
    function kick() { if (!raf && visible && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } }
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); }).observe(host);
    document.addEventListener("visibilitychange", kick);
    HC.onPalette((p) => actors.forEach((A) => { A.svg.style.color = p[opts.colors ? opts.colors[A.kind] : "active"] || p.active; }));
    if (HC.reduce) {
      // one still frame: every species placed across the stage, fully formed
      const W = host.clientWidth || 600;
      kinds.forEach(() => spawn());
      actors.forEach((A, i) => { A.born = -A.dur * (0.25 + 0.5 * (i / Math.max(1, kinds.length - 1))); });
      actors.forEach((A) => update(A, 0));
    }
    return { kick };
  };

  const CAST = ["astronaut", "jupiter", "moon", "satellite", "station"];
  const COLORS = { astronaut: "active", jupiter: "accent", moon: "ink", satellite: "bell", station: "active" };
  HC.STAR_CAST = CAST; HC.STAR_COLORS = COLORS;
  HC.define("creatures-stars-svg", (host) => HC.svgCreatureStage(host, CAST, { max: 4, gap: 1.6, colors: COLORS }));
  // one species per tile, for picking
  CAST.forEach((k) => HC.define("creature-" + k, (host) => HC.svgCreatureStage(host, [k], { max: 1, gap: 9999, showcase: true, colors: COLORS })));
  // the chosen star scene with the cast and the black-hole button, as it would sit in the hero
  HC.define("hero-stars-preview", (host) => {
    const S = HC.get("scene-stars")(host);
    HC.svgCreatureStage(host, CAST, { max: 3, gap: 2.2, colors: COLORS, avoid: host.querySelector(".hc-btn") });
    if (host.querySelector(".hc-btn")) HC.bhAttach["bh-collapse"](host, host.querySelector(".hc-btn"));   // chosen: F 字符坍缩
    return S;
  });
})();
