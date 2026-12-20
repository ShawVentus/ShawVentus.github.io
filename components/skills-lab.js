/* skills-lab.js — several ways to show the skills block, side by side, so one can be picked.
   The skills themselves are read from the page (the .skp / .skr / .s markup in index.html), so editing them
   there changes every version. A row of buttons above the block switches between:
     0 规格表   the plain sheet that is in the HTML
     A 星座     one star chart: every kind of skill is a constellation whose links draw themselves
     B 终端     no separate block at all: the skills become the output of `tree skills/` inside the "ask me"
                terminal, which then takes the whole width (one terminal for skills and questions)
     D 字带     type sliding past in rows, solid for fluent and outlined for the rest
     E 星图     a game-style star map on a canvas: stars, links and a reticle, all characters, redrawn every frame
     F 雷达     the same as a radar scope with a turning sweep
     G 技能树   a role-playing-game skill tree: lit nodes, conduits with energy running along them, tooltips
   The choice is remembered in localStorage. When one is chosen for good, the others (and this switcher) can go.
   Styles: skills-lab.css. */
(function () {
  "use strict";
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const two = (n) => String(n).padStart(2, "0");
  // a repeatable 0..1 number from a string, so a layout is the same on every visit
  const rnd = (seed) => { let h = 2166136261; for (const c of seed) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return ((h >>> 0) % 1000) / 1000; };

  HC.skillsLab = function (col, { term } = {}) {
    const sheet = [...col.children];
    const groups = [...col.querySelectorAll(".skp")].map((g) => ({
      name: g.querySelector("legend").textContent.trim(),
      rows: [...g.querySelectorAll(".skr")].map((r) => ({ name: r.querySelector("dt").textContent.trim(), items: [...r.querySelectorAll(".s")].map((s) => ({ name: s.textContent.trim(), pro: s.classList.contains("pro") })) })),
    }));
    const all = groups.flatMap((g) => g.rows.flatMap((r) => r.items));
    const nPro = all.filter((x) => x.pro).length;
    const item = (x) => `<span class="s${x.pro ? " pro" : ""}">${esc(x.name)}</span>`;

    // the lines `tree skills/` prints in the terminal
    const treeLines = () => {
      const L = (html, cls = "") => `<div class="tl ${cls}">${html}</div>`;
      const lines = [L(`<span class="td">skills/</span>`)];
      groups.forEach((g, gi) => {
        const lastG = gi === groups.length - 1;
        lines.push(L(`<span class="tb">${lastG ? "└── " : "├── "}</span><span class="td">${esc(g.name)}/</span>`));
        g.rows.forEach((r, ri) => lines.push(L(`<span class="tb">${lastG ? "    " : "│   "}${ri === g.rows.length - 1 ? "└── " : "├── "}</span><span class="tn">${esc(r.name)}</span><span class="ti">${r.items.map(item).join("")}</span>`, "row")));
      });
      lines.push(L("&nbsp;"), L(`${groups.length} directories, ${all.length} skills　<span class="s pro">熟练 ${nPro}</span>　<span class="s">有经验 ${all.length - nPro}</span>`, "sum"));
      return lines;
    };

    const SPARK = `<svg viewBox="-12 -12 24 24" aria-hidden="true"><circle class="halo" r="11"/><path d="M0-10.5C.9-3.4 3.4-.9 10.5 0 3.4.9.9 3.4 0 10.5-.9 3.4-3.4.9-10.5 0-3.4-.9-.9-3.4 0-10.5Z"/></svg>`;
    const DOT = `<svg viewBox="-12 -12 24 24" aria-hidden="true"><circle class="ring" r="5.5"/><circle class="core" r="2"/></svg>`;
    const STAR_STYLES = [["grid", "分格"], ["free", "自由"], ["ring", "星盘"]];
    const starStyle = () => { let v = "grid"; try { v = localStorage.getItem("hc-skills-star") || "grid"; } catch (e) { /* default */ } return STAR_STYLES.some(([k]) => k === v) ? v : "grid"; };
    const starPick = (cur) => `<div class="sk-sub" role="group" aria-label="星座的画法"><span>星座画法</span>${STAR_STYLES.map(([k, n]) => `<button type="button" data-star="${k}" aria-pressed="${k === cur}">${n}</button>`).join("")}</div>`;
    // 星盘: everything on one round chart
    const ringChart = () => {
      const rows = groups.flatMap((g) => g.rows.map((r) => ({ g, r })));
      const total = all.length, GAP = 0.07, R_PRO = 21, R_EXP = 35.5, R_NAME = 45.5, R_RIM = 49;
      const P = (r, a) => [50 + Math.cos(a) * r, 50 + Math.sin(a) * r];
      let a = -Math.PI / 2, k = 0, wedges = "", links = "", stars = "", names = "";
      rows.forEach(({ r }, si) => {
        const span = (r.items.length / total) * Math.PI * 2, a0 = a + GAP / 2, a1 = a + span - GAP / 2; a += span;
        const pro = r.items.filter((x) => x.pro), exp = r.items.filter((x) => !x.pro);
        const place = (list, rad) => list.map((x, i) => ({ x, p: P(rad + (rnd(x.name + i + si) - 0.5) * 3, a0 + ((i + 0.5) / list.length) * (a1 - a0)) }));
        const pts = [...place(pro, R_PRO), ...place(exp, R_EXP).reverse()];
        const [w0, w1] = [P(R_RIM, a0), P(R_RIM, a1)];
        wedges += `<path class="wedge" data-sec="${si}" d="M50 50L${w0[0].toFixed(2)} ${w0[1].toFixed(2)}A${R_RIM} ${R_RIM} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${w1[0].toFixed(2)} ${w1[1].toFixed(2)}Z"/>`;
        const seg = (cls) => pts.slice(1).map((q, i) => `<line data-sec="${si}" x1="${pts[i].p[0].toFixed(2)}" y1="${pts[i].p[1].toFixed(2)}" x2="${q.p[0].toFixed(2)}" y2="${q.p[1].toFixed(2)}" pathLength="1" class="${cls}${pts[i].x.pro && q.x.pro ? " pro" : ""}" style="--k:${k + i}"/>`).join("");
        links += seg("l") + seg("flow");
        stars += pts.map((q, i) => `<span class="kn${q.x.pro ? " pro" : ""}" data-sec="${si}" style="left:${q.p[0].toFixed(2)}%;top:${q.p[1].toFixed(2)}%;--k:${k + i};--tw:${(rnd(q.x.name + i) * 3).toFixed(2)}s">${q.x.pro ? SPARK : DOT}<b>${esc(q.x.name)}</b></span>`).join("");
        const nm = P(R_NAME, (a0 + a1) / 2);
        const cx = Math.cos((a0 + a1) / 2);     // names on the right end at their point, names on the left start at it, so none runs off the chart
        names += `<span class="kr-name" data-sec="${si}" style="left:${nm[0].toFixed(2)}%;top:${nm[1].toFixed(2)}%;translate:${cx > 0.3 ? "-100%" : cx < -0.3 ? "0" : "-50%"} -50%"><b>${two(si + 1)}</b>${esc(r.name)}</span>`;
        k += pts.length;
      });
      return `<div class="kcs ringc" data-reveal="fade"><div class="kcs-dust" aria-hidden="true"></div><div class="kr">
        <svg viewBox="0 0 100 100" aria-hidden="true"><circle class="rim" cx="50" cy="50" r="${R_RIM}"/><circle class="ticks" cx="50" cy="50" r="${R_RIM - 1.4}"/><circle class="orbit" cx="50" cy="50" r="${R_PRO}"/><circle class="orbit" cx="50" cy="50" r="${R_EXP}"/>${wedges}${links}</svg>
        ${stars}${names}
        <p class="kr-mid"><b>${nPro}</b><span>/ ${total}</span><small>内圈 熟练 · 外圈 有经验</small></p>
      </div></div>`;
    };

    /* ---------- the star map (view E) ----------
       Everything is text drawn on a canvas at the screen's own refresh rate; it stops when off screen.
         stars     a fluent skill is a bright * inside <  > that breathes; one that has been used is a small o
         links     rows of dots between the stars of a constellation; on the constellation under the reticle
                   a bright head with a fading tail runs along them
         reticle   four ticks that glide after the pointer and snap onto the nearest star, closing in on it;
                   its coordinates are printed beside it
         frame     corner marks, a title line, a counter, drifting dust, and one scan line that reveals the
                   map when it first comes on screen (each star decodes from random characters as it passes)
       ← → (when the map has focus) step through the stars; a tap locks one. */
    function starHud(root) {
      const box = root.querySelector(".ghud-map"), cv = box.querySelector("canvas"), read = root.querySelector(".ghud-read"), g = cv.getContext("2d");
      const rows = groups.flatMap((gr) => gr.rows.map((r) => ({ g: gr, r })));
      const total = all.length, G = "#%&@$*+=<>/\\01";
      let W = 0, H = 0, dpr = 1, cols = 2, cellH = 168, stars = [], raf = 0, last = 0, seen = false, visible = false, t = 0, scan = -1;
      let ptr = null, ret = { x: 0, y: 0, lock: 0 }, target = null, keyIdx = -1, dust = [];
      const TOP = 40, BOT = 30;

      function layout() {
        dpr = Math.min(2, devicePixelRatio || 1); W = box.clientWidth; cols = W < 440 ? 1 : 2; cellH = cols === 1 ? 150 : 172;
        H = TOP + Math.ceil(rows.length / cols) * cellH + BOT;
        box.style.height = H + "px"; cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + "px"; cv.style.height = H + "px";
        stars = [];
        rows.forEach(({ g: gr, r }, ci) => {
          const cw = W / cols, x0 = (ci % cols) * cw, y0 = TOP + Math.floor(ci / cols) * cellH, cx = x0 + cw / 2, cy = y0 + cellH * 0.56, m = r.items.length;
          const a0 = rnd(r.name + "a") * 6.283, rx = Math.min(cw * 0.33, 150), ry = cellH * 0.27;
          r.items.forEach((x, i) => {
            const a = a0 + (i / m) * 6.283 + (rnd(r.name + i + "j") - 0.5) * 0.6, k = 0.72 + rnd(r.name + i + "r") * 0.28;
            stars.push({ ci, i, x: cx + Math.cos(a) * rx * k, y: cy + Math.sin(a) * ry * k, name: x.name, pro: x.pro, cat: r.name, grp: gr.name, m, ph: rnd(x.name + i) * 6.283, heat: 0 });
          });
        });
        if (!dust.length) dust = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), z: 0.3 + Math.random() * 0.7, ch: Math.random() < 0.7 ? "." : "+" }));
        if (!ret.x) { ret.x = W / 2; ret.y = H / 2; }
      }
      const ro = new ResizeObserver(() => { layout(); if (!raf) draw(0); }); ro.observe(box);

      function readout() {
        if (!target) { read.innerHTML = `<span class="k">TARGET</span><span class="none">未锁定 · 把准星移到一颗星上，或按 ← →</span><span class="k r">SIGNALS ${total}</span>`; return; }
        const s = target, n = stars.filter((q) => q.ci === s.ci), idx = String(s.ci + 1).padStart(2, "0");
        read.innerHTML = `<span class="k">TARGET</span><b>${esc(s.name)}</b><span class="cat">${idx} ${esc(s.cat)} · ${esc(s.grp)}</span><span class="lv${s.pro ? " pro" : ""}">${s.pro ? "熟练" : "有经验"} <i>[${s.pro ? "#####" : "##..."}]</i></span><span class="k r">${n.filter((q) => q.pro).length}/${n.length}</span>`;
      }
      function aim(s) { if (s !== target) { target = s; readout(); } }

      function draw(dt) {
        const p = HC.pal, c = getComputedStyle(root).getPropertyValue("--c").trim() || p.active;
        g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
        g.textAlign = "center"; g.textBaseline = "middle";
        const mix = (col, a) => HC.col(col, p.bg, 1 - a, 1);
        const hotC = target ? target.ci : -1;
        // dust, drifting; nearer specks move more
        HC.font(g, 11, 500);
        for (const d of dust) { d.y += dt * 0.012 * d.z; d.x -= dt * 0.006 * d.z; if (d.y > 1) d.y -= 1; if (d.x < 0) d.x += 1; g.fillStyle = mix(p.muted, 0.14 + d.z * 0.22); g.fillText(d.ch, d.x * W, d.y * H); }
        // the scan line that reveals the map
        if (scan >= 0 && scan < H + 20) { scan += dt * (H / 1.15); HC.font(g, 12, 700); g.fillStyle = mix(c, 0.5); const n = Math.ceil(W / 8); for (let i = 0; i < n; i++) g.fillText("-", i * 8 + 4, scan); }
        const shown = (y) => scan < 0 ? HC.reduce || seen : y < scan;
        // constellation titles and links
        rows.forEach(({ r }, ci) => {
          const cw = W / cols, x0 = (ci % cols) * cw, y0 = TOP + Math.floor(ci / cols) * cellH;
          if (!shown(y0 + 14)) return;
          const mine = stars.filter((s) => s.ci === ci), hot = ci === hotC, dim = hotC >= 0 && !hot ? 0.38 : 1;
          g.textAlign = "left"; HC.font(g, 11, 800); g.fillStyle = mix(c, dim); g.fillText(String(ci + 1).padStart(2, "0"), x0 + 14, y0 + 14);
          HC.font(g, 13, hot ? 700 : 500); g.fillStyle = mix(hot ? p.ink : p.muted, dim); g.fillText(r.name, x0 + 36, y0 + 14);
          g.textAlign = "right"; HC.font(g, 11, 600); g.fillStyle = mix(p.muted, dim * 0.8); g.fillText(mine.filter((s) => s.pro).length + "/" + mine.length, x0 + cw - 14, y0 + 14); g.textAlign = "center";
          const segs = mine.slice(1).map((s, i) => [mine[i], s]); if (mine.length >= 4) segs.push([mine[mine.length - 1], mine[0]]);
          HC.font(g, 10, 700);
          segs.forEach(([a, b], si) => {
            if (!shown(Math.max(a.y, b.y))) return;
            const len = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(2, Math.floor(len / 9)), both = a.pro && b.pro;
            for (let k = 1; k < n; k++) { const u = k / n; g.fillStyle = mix(both ? c : p.muted, (both ? 0.55 : 0.3) * dim); g.fillText("·", a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u); }
            if (hot && !HC.reduce) {     // a bright head with a tail, running the link
              const u0 = (t * 0.55 + si * 0.23) % 1;
              for (let k = 0; k < 5; k++) { const u = u0 - k * (11 / len); if (u < 0 || u > 1) continue; g.fillStyle = mix(k ? c : p.ink, 1 - k * 0.2); g.fillText(k ? "·" : "*", a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u); }
            }
          });
        });
        // stars and their names
        for (const s of stars) {
          if (!shown(s.y)) continue;
          const isT = s === target, dim = hotC >= 0 && s.ci !== hotC ? 0.38 : 1;
          s.heat += ((isT ? 1 : 0) - s.heat) * Math.min(1, dt * 12);
          const fresh = scan >= 0 && scan - s.y < 46 && !HC.reduce;          // just uncovered by the scan: still decoding
          const breath = HC.reduce ? 0 : Math.sin(t * 1.6 + s.ph);
          if (s.pro) {
            g.shadowColor = c; g.shadowBlur = 10 + s.heat * 10;
            HC.font(g, 17 + s.heat * 3, 800); g.fillStyle = mix(p.ink, dim); g.fillText(fresh ? G[(Math.random() * G.length) | 0] : "*", s.x, s.y + 1);
            g.shadowBlur = 0;
            const gap = 11 + breath * 1.2 + s.heat * 2; HC.font(g, 12, 700); g.fillStyle = mix(c, dim * (0.75 + breath * 0.15));
            g.fillText("<", s.x - gap, s.y); g.fillText(">", s.x + gap, s.y);
          } else { HC.font(g, 13, 700); g.fillStyle = mix(isT ? c : p.muted, dim * 0.9); g.fillText(fresh ? G[(Math.random() * G.length) | 0] : "o", s.x, s.y); }
          const label = s.name, ly = s.y + 19;
          HC.font(g, 12.5, s.pro ? 700 : 500);
          if (s.heat > 0.02) { const w = g.measureText(label).width + 12; g.fillStyle = mix(c, s.heat * dim); g.fillRect(s.x - w / 2, ly - 9, w, 18); }
          g.fillStyle = s.heat > 0.5 ? p.bg : mix(s.pro ? p.ink : p.muted, dim); g.fillText(fresh ? [...label].map((ch) => (ch === "[" || ch === "]" ? ch : G[(Math.random() * G.length) | 0])).join("") : label, s.x, ly);
        }
        // reticle: glides after the pointer, snaps to the target and closes in on it
        const goal = target ? target : ptr;
        if (goal) { const k = Math.min(1, dt * (target ? 16 : 22)); ret.x += (goal.x - ret.x) * k; ret.y += (goal.y - ret.y) * k; }
        ret.lock += ((target ? 1 : 0) - ret.lock) * Math.min(1, dt * 10);
        if (goal || ret.lock > 0.02) {
          const r0 = 26 - ret.lock * 8, spin = HC.reduce ? 0 : t * 0.5 * (1 - ret.lock);
          HC.font(g, 13, 700); g.fillStyle = mix(c, 0.55 + ret.lock * 0.45);
          ["┌", "┐", "┘", "└"].forEach((ch, i) => { const a = spin + Math.PI * (0.25 + i * 0.5) + Math.PI; g.fillText(ch, ret.x + Math.cos(a) * r0 * 1.2, ret.y + Math.sin(a) * r0 * 0.95 + (target ? 6 : 0)); });
          if (!target) { g.fillText("+", ret.x, ret.y); }
          g.textAlign = "left"; HC.font(g, 10, 600); g.fillStyle = mix(p.muted, 0.7);
          g.fillText("X " + String(Math.round(ret.x)).padStart(4, "0") + "  Y " + String(Math.round(ret.y)).padStart(4, "0"), Math.min(W - 116, ret.x + r0 + 12), Math.max(TOP, ret.y - r0 - 2)); g.textAlign = "center";
        }
        // frame
        HC.font(g, 14, 700); g.fillStyle = mix(c, 0.8);
        g.fillText("┌", 9, 11); g.fillText("┐", W - 9, 11); g.fillText("└", 9, H - 11); g.fillText("┘", W - 9, H - 11);
        g.textAlign = "left"; HC.font(g, 11, 700); g.fillStyle = mix(c, 0.9); g.fillText("// SKILL.MAP", 24, 12);
        g.textAlign = "right"; g.fillStyle = mix(p.muted, 0.8); g.fillText(`* ${nPro}   o ${total - nPro}`, W - 24, 12);
        g.textAlign = "left"; HC.font(g, 10.5, 500); g.fillStyle = mix(p.muted, 0.6); g.fillText("* 熟练   o 有经验", 24, H - 12);
        g.textAlign = "right"; g.fillText(scan >= 0 && scan < H ? "SCANNING " + Math.min(99, Math.round((scan / H) * 100)) + "%" : "READY", W - 24, H - 12); g.textAlign = "center";
      }
      function frame(now) {
        raf = 0; if (!visible) return;
        const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60; last = now; t += dt;
        draw(dt);
        if (scan >= H + 20) { scan = -1; seen = true; }
        raf = requestAnimationFrame(frame);
      }
      const io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        if (visible && !seen && scan < 0 && !HC.reduce) scan = 0;        // first time on screen: run the scan
        if (visible && !raf) { last = 0; raf = requestAnimationFrame(frame); }
      }, { threshold: 0.15 });
      io.observe(box);

      const nearest = (x, y, reach) => { let best = null, bd = reach; for (const s of stars) { const d = Math.hypot(s.x - x, (s.y + 6) - y); if (d < bd) { bd = d; best = s; } } return best; };
      const at = (e) => { const r = box.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
      box.addEventListener("pointermove", (e) => { ptr = at(e); keyIdx = -1; aim(nearest(ptr.x, ptr.y, 44)); });
      box.addEventListener("pointerdown", (e) => { ptr = at(e); const s = nearest(ptr.x, ptr.y, 60); aim(s); if (s) keyIdx = stars.indexOf(s); });
      box.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { ptr = null; if (keyIdx < 0) aim(null); } });
      box.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft" && e.key !== "Escape") return;
        e.preventDefault(); e.stopPropagation();
        if (e.key === "Escape") { keyIdx = -1; aim(null); return; }
        keyIdx = (keyIdx + (e.key === "ArrowRight" ? 1 : -1) + stars.length) % stars.length; aim(stars[keyIdx]);
      });
      box.addEventListener("blur", () => { if (!ptr) { keyIdx = -1; aim(null); } });
      layout(); readout(); draw(0);
      return () => { cancelAnimationFrame(raf); raf = 0; visible = false; io.disconnect(); ro.disconnect(); };
    }

    /* ---------- the radar (view F) ----------
       The same idea as the star map, as a radar screen: one round scope drawn in characters. Each kind of skill
       is a sector; fluent skills sit on the inner ring, the others on the outer ring. A sweep turns at the
       screen's refresh rate; a blip flares as the sweep passes and fades until it comes round again. The first
       turn is what reveals the blips. The reticle and the readout work as on the star map. */
    function radarHud(root) {
      const box = root.querySelector(".ghud-map"), cv = box.querySelector("canvas"), read = root.querySelector(".ghud-read"), g = cv.getContext("2d");
      const rows = groups.flatMap((gr) => gr.rows.map((r) => ({ g: gr, r })));
      const total = all.length, SPEED = 0.85, TOP = 30, BOT = 30;
      let W = 0, H = 0, S = 0, cx = 0, cy = 0, dpr = 1, stars = [], secs = [], raf = 0, last = 0, visible = false, t = 0, ptr = null, ret = { x: 0, y: 0, lock: 0 }, target = null, keyIdx = -1;
      function layout() {
        dpr = Math.min(2, devicePixelRatio || 1); W = box.clientWidth; S = Math.min(W - 16, 600); H = TOP + S + BOT; cx = W / 2; cy = TOP + S / 2;
        box.style.height = H + "px"; cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + "px"; cv.style.height = H + "px";
        stars = []; secs = []; let a = -Math.PI / 2;
        rows.forEach(({ g: gr, r }, ci) => {
          const span = (r.items.length / total) * Math.PI * 2, a0 = a + 0.05, a1 = a + span - 0.05; a += span;
          secs.push({ a0: a0 - 0.05, mid: (a0 + a1) / 2, name: r.name });
          const pro = r.items.filter((x) => x.pro), exp = r.items.filter((x) => !x.pro);
          const put = (list, rad) => list.map((x, i) => { const ang = a0 + ((i + 0.5) / list.length) * (a1 - a0), rr = (rad + (rnd(x.name + i + ci) - 0.5) * 0.03) * S; return { ci, x: cx + Math.cos(ang) * rr, y: cy + Math.sin(ang) * rr, ang: (ang + Math.PI * 2.5) % (Math.PI * 2), name: x.name, pro: x.pro, cat: r.name, grp: gr.name, heat: 0 }; });
          stars.push(...put(pro, 0.2), ...put(exp, 0.345).reverse());
        });
        if (!ret.x) { ret.x = cx; ret.y = cy; }
      }
      const ro = new ResizeObserver(() => { layout(); if (!raf) draw(0); }); ro.observe(box);
      function readout() {
        if (!target) { read.innerHTML = `<span class="k">TARGET</span><span class="none">未锁定 · 把准星移到一个光点上，或按 ← →</span><span class="k r">CONTACTS ${total}</span>`; return; }
        const s = target, n = stars.filter((q) => q.ci === s.ci);
        read.innerHTML = `<span class="k">TARGET</span><b>${esc(s.name)}</b><span class="cat">${two(s.ci + 1)} ${esc(s.cat)} · ${esc(s.grp)}</span><span class="lv${s.pro ? " pro" : ""}">${s.pro ? "熟练" : "有经验"} <i>[${s.pro ? "#####" : "##..."}]</i></span><span class="k r">${n.filter((q) => q.pro).length}/${n.length}</span>`;
      }
      const aim = (s) => { if (s !== target) { target = s; readout(); } };
      function draw(dt) {
        const p = HC.pal, c = getComputedStyle(root).getPropertyValue("--c").trim() || p.active, mix = (col, a) => HC.col(col, p.bg, 1 - Math.max(0, Math.min(1, a)), 1);
        g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); g.textAlign = "center"; g.textBaseline = "middle";
        const turn = HC.reduce ? 99 : t * SPEED, sweep = turn % (Math.PI * 2), hotC = target ? target.ci : -1;
        const P = (ang, rr) => [cx + Math.sin(ang) * rr, cy - Math.cos(ang) * rr];        // angle 0 = up, clockwise
        // rings and sector lines, in dots
        HC.font(g, 10, 600);
        for (const rr of [0.2, 0.345, 0.47]) { const n = Math.floor((Math.PI * 2 * rr * S) / 11); g.fillStyle = mix(p.muted, rr > 0.4 ? 0.42 : 0.2); for (let i = 0; i < n; i++) { const [x, y] = P((i / n) * Math.PI * 2, rr * S); g.fillText("·", x, y); } }
        for (const sc of secs) { const ang = (sc.a0 + Math.PI * 2.5) % (Math.PI * 2); g.fillStyle = mix(p.muted, 0.16); for (let rr = 0.07; rr < 0.47; rr += 0.022) { const [x, y] = P(ang, rr * S); g.fillText("·", x, y); } }
        // the sweep: a bright arm and a fading wake behind it
        if (!HC.reduce) for (let k = 0; k < 14; k++) { const ang = sweep - k * 0.045; g.fillStyle = mix(c, k ? 0.42 - k * 0.03 : 0.95); HC.font(g, k ? 10 : 12, 700); for (let rr = 0.03; rr < 0.47; rr += k ? 0.03 : 0.018) { const [x, y] = P(ang, rr * S); g.fillText(k ? "·" : "+", x, y); } }
        // how long ago the sweep passed an angle (0..1 of a turn); before the first pass nothing shows
        const since = (ang) => (turn < ang ? -1 : ((sweep - ang + Math.PI * 4) % (Math.PI * 2)) / (Math.PI * 2));
        // sector names on the rim
        secs.forEach((sc, ci) => {
          const ang = (sc.mid + Math.PI * 2.5) % (Math.PI * 2); if (since(ang) < 0) return;
          const [x, y] = P(ang, 0.47 * S + 2), sx = Math.sin(ang), hot = ci === hotC, dim = hotC >= 0 && !hot ? 0.4 : 1;
          g.textAlign = sx > 0.3 ? "right" : sx < -0.3 ? "left" : "center"; const yy = y + (Math.cos(ang) > 0.3 ? 15 : Math.cos(ang) < -0.3 ? -15 : 0), xx = x + (sx > 0.3 ? -8 : sx < -0.3 ? 8 : 0);
          HC.font(g, 12, hot ? 700 : 500); g.fillStyle = mix(hot ? p.ink : p.muted, dim); g.fillText(two(ci + 1) + " " + sc.name, xx, yy); g.textAlign = "center";
        });
        // links inside a sector
        HC.font(g, 10, 700);
        rows.forEach((_, ci) => {
          const mine = stars.filter((s) => s.ci === ci), hot = ci === hotC, dim = hotC >= 0 && !hot ? 0.35 : 1;
          mine.slice(1).forEach((b, i) => {
            const a = mine[i]; if (since(a.ang) < 0 || since(b.ang) < 0) return;
            const len = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(2, Math.floor(len / 9)), both = a.pro && b.pro;
            for (let k = 1; k < n; k++) { const u = k / n; g.fillStyle = mix(both ? c : p.muted, (both ? 0.5 : 0.26) * dim); g.fillText("·", a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u); }
            if (hot && !HC.reduce) { const u0 = (t * 0.55 + i * 0.23) % 1; for (let k = 0; k < 5; k++) { const u = u0 - k * (11 / len); if (u < 0 || u > 1) continue; g.fillStyle = mix(k ? c : p.ink, 1 - k * 0.2); g.fillText(k ? "·" : "*", a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u); } }
          });
        });
        // blips
        for (const s of stars) {
          const ago = since(s.ang); if (ago < 0) continue;
          const isT = s === target, dim = hotC >= 0 && s.ci !== hotC ? 0.38 : 1, flare = HC.reduce ? 0 : Math.max(0, 1 - ago * 5);
          s.heat += ((isT ? 1 : 0) - s.heat) * Math.min(1, dt * 12);
          if (s.pro) {
            g.shadowColor = c; g.shadowBlur = 8 + flare * 16 + s.heat * 8; HC.font(g, 16 + flare * 4 + s.heat * 2, 800); g.fillStyle = mix(p.ink, dim); g.fillText("*", s.x, s.y + 1); g.shadowBlur = 0;
            const gap = 11 + flare * 3 + s.heat * 2; HC.font(g, 12, 700); g.fillStyle = mix(c, dim * (0.7 + flare * 0.3)); g.fillText("<", s.x - gap, s.y); g.fillText(">", s.x + gap, s.y);
          } else { HC.font(g, 13 + flare * 2, 700); g.fillStyle = mix(isT || flare > 0.3 ? c : p.muted, dim * (0.75 + flare * 0.25)); g.fillText("o", s.x, s.y); }
          const ly = s.y + 18; HC.font(g, 12, s.pro ? 700 : 500);
          if (s.heat > 0.02) { const w = g.measureText(s.name).width + 12; g.fillStyle = mix(c, s.heat * dim); g.fillRect(s.x - w / 2, ly - 9, w, 18); }
          g.fillStyle = s.heat > 0.5 ? p.bg : mix(s.pro ? p.ink : p.muted, dim * (s.pro ? 1 : 0.85)); g.fillText(s.name, s.x, ly);
        }
        // centre, reticle, frame
        HC.font(g, 22, 800); g.fillStyle = p.ink; g.fillText(String(nPro), cx, cy - 6); HC.font(g, 10, 600); g.fillStyle = mix(p.muted, 0.8); g.fillText("/ " + total, cx, cy + 12);
        const goal = target ? target : ptr;
        if (goal) { const k = Math.min(1, dt * (target ? 16 : 22)); ret.x += (goal.x - ret.x) * k; ret.y += (goal.y - ret.y) * k; }
        ret.lock += ((target ? 1 : 0) - ret.lock) * Math.min(1, dt * 10);
        if (goal || ret.lock > 0.02) {
          const r0 = 26 - ret.lock * 8, spin = HC.reduce ? 0 : t * 0.5 * (1 - ret.lock);
          HC.font(g, 13, 700); g.fillStyle = mix(c, 0.55 + ret.lock * 0.45);
          ["┌", "┐", "┘", "└"].forEach((ch, i) => { const a = spin + Math.PI * (1.25 + i * 0.5); g.fillText(ch, ret.x + Math.cos(a) * r0 * 1.2, ret.y + Math.sin(a) * r0 * 0.95 + (target ? 6 : 0)); });
          if (!target) g.fillText("+", ret.x, ret.y);
        }
        HC.font(g, 14, 700); g.fillStyle = mix(c, 0.8); g.fillText("┌", 9, 11); g.fillText("┐", W - 9, 11); g.fillText("└", 9, H - 11); g.fillText("┘", W - 9, H - 11);
        g.textAlign = "left"; HC.font(g, 11, 700); g.fillStyle = mix(c, 0.9); g.fillText("// SKILL.RADAR", 24, 12);
        HC.font(g, 10.5, 500); g.fillStyle = mix(p.muted, 0.6); g.fillText("内圈 * 熟练   外圈 o 有经验", 24, H - 12);
        g.textAlign = "right"; HC.font(g, 11, 700); g.fillStyle = mix(p.muted, 0.8); g.fillText("BRG " + String(Math.round((sweep * 180) / Math.PI) % 360).padStart(3, "0") + "°", W - 24, 12); g.textAlign = "center";
      }
      function frame(now) { raf = 0; if (!visible) return; const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60; last = now; t += dt; draw(dt); raf = requestAnimationFrame(frame); }
      const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) { last = 0; raf = requestAnimationFrame(frame); } }, { threshold: 0.15 });
      io.observe(box);
      const nearest = (x, y, reach) => { let best = null, bd = reach; for (const s of stars) { const d = Math.hypot(s.x - x, (s.y + 6) - y); if (d < bd) { bd = d; best = s; } } return best; };
      const at = (e) => { const r = box.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
      box.addEventListener("pointermove", (e) => { ptr = at(e); keyIdx = -1; aim(nearest(ptr.x, ptr.y, 40)); });
      box.addEventListener("pointerdown", (e) => { ptr = at(e); const s = nearest(ptr.x, ptr.y, 56); aim(s); if (s) keyIdx = stars.indexOf(s); });
      box.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { ptr = null; if (keyIdx < 0) aim(null); } });
      box.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft" && e.key !== "Escape") return;
        e.preventDefault(); e.stopPropagation();
        if (e.key === "Escape") { keyIdx = -1; aim(null); return; }
        keyIdx = (keyIdx + (e.key === "ArrowRight" ? 1 : -1) + stars.length) % stars.length; aim(stars[keyIdx]);
      });
      layout(); readout(); draw(0);
      return () => { cancelAnimationFrame(raf); raf = 0; visible = false; io.disconnect(); ro.disconnect(); };
    }

    const hudShell = (label) => `<div class="ghud" data-reveal="fade"><div class="ghud-map" tabindex="0" role="group" aria-label="${label}：用左右方向键逐个查看技能"><canvas aria-hidden="true"></canvas></div>
        <div class="ghud-read" aria-live="off"></div>
        <ul class="sr">${groups.flatMap((g) => g.rows.map((r) => `<li>${esc(g.name)} · ${esc(r.name)}：${r.items.map((x) => esc(x.name) + (x.pro ? "（熟练）" : "（有经验）")).join("、")}</li>`)).join("")}</ul></div>`;

    const VIEWS = {
      /* ---------- A: constellations ----------
         three ways to draw them, switched by a second row of buttons (remembered separately):
           分格   a chart with one constellation per cell, each a zigzag (the first version);
           自由   the same cells, but every constellation is an uneven closed figure around its own name,
                  the cells sit at staggered heights and a band of light crosses the sky;
           星盘   one round chart: each kind of skill is a sector, fluent skills on the inner ring and the
                  others on the outer ring (on a narrow screen this falls back to 分格).
         In all of them a sparkle is a fluent skill and a ringed dot one that has been used; links draw themselves;
         pointing at a constellation dims the others and sends light along its links. */
      A: () => {
        let n = 0;
        const style = starStyle();
        if (style === "ring" && innerWidth >= 640) return starPick(style) + ringChart();
        const free = style === "free";
        return starPick(style) + `<div class="kcs${free ? " free" : ""}" data-reveal="fade">${free ? '<i class="kcs-band" aria-hidden="true"></i>' : ""}<div class="kcs-dust" aria-hidden="true"></div><i class="kcs-shoot" aria-hidden="true"></i>${groups.map((g) => `<p class="k-grp"><b>${esc(g.name)}</b><i></i><span>${g.rows.length} 个星座</span></p><ul class="kc-grid" data-reveal-children data-reveal-step="120">${g.rows.map((r) => {
          const m = r.items.length; n++;
          // 分格: a zigzag from left to right. 自由: an uneven loop around the middle, closed when it has four stars or more
          const a0 = rnd(r.name + "a") * 6.28;
          const pts = r.items.map((x, i) => free
            ? { x: 50 + Math.cos(a0 + (i / m) * 6.283 + (rnd(r.name + i + "j") - 0.5) * 0.7) * (26 + rnd(r.name + i + "r") * 12), y: 46 + Math.sin(a0 + (i / m) * 6.283 + (rnd(r.name + i + "j") - 0.5) * 0.7) * (24 + rnd(r.name + i + "r") * 12) }
            : { x: ((i + 0.5) / m) * 80 + 10 + (rnd(r.name + i + "x") - 0.5) * 6, y: (i % 2 ? 64 : 30) + (rnd(r.name + i + "y") - 0.5) * 20 });
          const segs = pts.slice(1).map((p, i) => [i, i + 1]); if (free && m >= 4) segs.push([m - 1, 0]);
          const link = (cls) => segs.map(([u, v], i) => `<line x1="${pts[u].x.toFixed(1)}%" y1="${pts[u].y.toFixed(1)}%" x2="${pts[v].x.toFixed(1)}%" y2="${pts[v].y.toFixed(1)}%" pathLength="1" class="${cls}${r.items[u].pro && r.items[v].pro ? " pro" : ""}" style="--k:${i}"/>`).join("");
          return `<li class="kc" style="--nx:${(20 + rnd(r.name + "nx") * 60).toFixed(0)}%;--ny:${(30 + rnd(r.name + "ny") * 40).toFixed(0)}%"><h4><b>${two(n)}</b><span>${esc(r.name)}</span><em>${r.items.filter((x) => x.pro).length}<small> / ${m}</small></em></h4><div class="kc-sky">
            <svg class="links" aria-hidden="true">${link("l")}${link("flow")}</svg>
            ${r.items.map((x, i) => `<span class="kn${x.pro ? " pro" : ""}" style="left:${pts[i].x.toFixed(1)}%;top:${pts[i].y.toFixed(1)}%;--k:${i};--tw:${(rnd(x.name + i) * 3).toFixed(2)}s">${x.pro ? SPARK : DOT}<b>${esc(x.name)}</b></span>`).join("")}
          </div></li>`; }).join("")}</ul>`).join("")}<p class="kcs-key"><span class="kn pro key">${SPARK}</span>熟练<span class="kn key">${DOT}</span>有经验</p></div>`;
      },

      B: () => "",     // nothing here: the tree is printed in the terminal (treeLines below)

      /* ---------- D: sliding type ---------- */
      /* ---------- E / F: game screens on a canvas (starHud, radarHud above) ---------- */
      E: () => hudShell("技能星图"),
      F: () => hudShell("技能雷达"),

      /* ---------- G: a skill tree, as in a role-playing game ----------
         each kind of skill is a branch of nodes joined by conduits. A fluent skill is a lit node, one that has
         been used is an outlined node; energy runs along the conduit between two lit nodes. Nodes light one
         after another when the tree arrives. Pointing at (or tabbing to) a node opens a tooltip card. */
      G: () => { let n = 0; return `<div class="ktr" data-reveal="fade"><p class="ktr-top"><span>// SKILL.TREE</span><b>已点亮 ${nPro}<small> / ${all.length}</small></b></p>${groups.map((g) => `
        <div class="ktr-g"><p class="ktr-root"><i aria-hidden="true">◆</i>${esc(g.name)}</p><ul class="ktr-rows">${g.rows.map((r) => `<li class="ktr-row"><span class="ktr-cat"><b>${two(++n)}</b>${esc(r.name)}</span><span class="ktr-chain">${r.items.map((x, i) => `${i ? `<i class="ktr-link${x.pro && r.items[i - 1].pro ? " on" : ""}" aria-hidden="true"></i>` : ""}<button type="button" class="ktr-n${x.pro ? " on" : ""}" style="--k:${i}"><i aria-hidden="true">${x.pro ? "■" : "□"}</i>${esc(x.name)}<span class="ktr-tip" role="tooltip"><b>${esc(x.name)}</b><small>${esc(g.name)} · ${esc(r.name)}</small><em>${x.pro ? "熟练 [#####]" : "有经验 [##...]"}</em></span></button>`).join("")}</span></li>`).join("")}</ul></div>`).join("")}
        <p class="ktr-key"><span class="s pro">已点亮 = 熟练</span><span class="s">未点亮 = 有经验</span></p></div>`; },

      D: () => `<div class="kmq" data-reveal-children data-reveal-step="100">${groups.flatMap((g) => g.rows.map((r) => ({ g, r }))).map(({ g, r }, i) => {
        const reps = Math.max(2, Math.ceil(14 / r.items.length));
        const half = Array.from({ length: reps }, () => r.items.map((x) => `<span class="km${x.pro ? " pro" : ""}">${esc(x.name)}</span>`).join("")).join("");
        return `<div class="kmq-row"><h4><b>${esc(g.name)}</b>${esc(r.name)}</h4><div class="kmq-win"><div class="kmq-track${i % 2 ? " rev" : ""}" style="--dur:${reps * r.items.length * 3.4}s"><div>${half}</div><div aria-hidden="true">${half}</div></div>
          <ul class="sr">${r.items.map((x) => `<li>${esc(x.name)}${x.pro ? "（熟练）" : "（有经验）"}</li>`).join("")}</ul></div></div>`; }).join("")}</div>`,
    };
    const NAMES = [["0", "规格表"], ["A", "星座"], ["B", "并入终端"], ["D", "字带"], ["E", "星图"], ["F", "雷达"], ["G", "技能树"]];

    const pick = document.createElement("div"); pick.className = "sk-pick"; pick.setAttribute("role", "group"); pick.setAttribute("aria-label", "技能区的几种设计");
    pick.innerHTML = `<span>对比方案</span>${NAMES.map(([k, n]) => `<button type="button" data-v="${k}" aria-pressed="false">${k === "0" ? "" : k + " "}${n}</button>`).join("")}`;
    const view = document.createElement("div"); view.className = "sk-view"; view.hidden = true;
    const legend = col.querySelector(".legend");
    col.prepend(pick); col.append(view); if (legend) col.append(legend);

    let stopMap = null;
    function show(k) {
      if (!VIEWS[k]) k = "0";
      if (stopMap) { stopMap(); stopMap = null; }
      pick.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === k)));
      sheet.forEach((el) => { if (el !== legend) el.hidden = k !== "0"; });
      if (legend) legend.hidden = k !== "0" && k !== "D";
      // B: the block steps aside and the terminal takes the full width, printing the tree
      const grid = col.closest(".sk"), merged = k === "B";
      if (grid) grid.classList.toggle("merged", merged);
      if (merged && term) { term.clear(); term.exec("tree skills/"); }
      view.hidden = k === "0"; view.className = "sk-view v" + k; view.innerHTML = k === "0" ? "" : VIEWS[k]();
      if (k === "A") {
        view.querySelectorAll("[data-star]").forEach((btn) => btn.addEventListener("click", () => { try { localStorage.setItem("hc-skills-star", btn.dataset.star); } catch (e) { /* private mode */ } show("A"); }));
        const ring = view.querySelector(".kr");     // 星盘: the sector under the pointer stays lit, the rest dim
        if (ring) {
          const lit = (sec) => ring.querySelectorAll("[data-sec]").forEach((el) => { el.classList.toggle("dim", sec !== null && el.dataset.sec !== sec); el.classList.toggle("hot", el.dataset.sec === sec); });
          ring.addEventListener("pointerover", (e) => { const t = e.target.closest("[data-sec]"); lit(t ? t.dataset.sec : null); });
          ring.addEventListener("pointerleave", () => lit(null));
        }
      }
      if (k === "A" && !HC.reduce) {     // the chart leans a few pixels toward the pointer
        const chart = view.querySelector(".kcs");
        chart.addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") return; const r = chart.getBoundingClientRect(); chart.style.setProperty("--px", ((e.clientX - r.left) / r.width - 0.5).toFixed(3)); chart.style.setProperty("--py", ((e.clientY - r.top) / r.height - 0.5).toFixed(3)); });
        chart.addEventListener("pointerleave", () => { chart.style.setProperty("--px", 0); chart.style.setProperty("--py", 0); });
      }
      if (k === "E") stopMap = starHud(view.querySelector(".ghud"));
      if (k === "F") stopMap = radarHud(view.querySelector(".ghud"));
      if (HC.motion) HC.motion.scan();
      try { localStorage.setItem("hc-skills-view", k); } catch (e) { /* private mode */ }
    }
    pick.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) show(b.dataset.v); });
    let saved = "0"; try { saved = localStorage.getItem("hc-skills-view") || "0"; } catch (e) { /* keep the sheet */ }
    show(saved);
    return { treeLines };
  };
})();
