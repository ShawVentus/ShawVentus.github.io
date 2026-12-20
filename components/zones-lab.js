/* zones-lab.js — temporary: a switcher for the ways of marking section boundaries (site.css, "zones lab").
   It sets <html data-zones="N">, remembers the choice, and gives every .zone the two extra attributes the
   styles read: data-n (the number) and data-big (the name), both taken from data-zone="02 · NAME".
   Style 5 (大字) has three lighter takes as well, chosen on a second row of buttons: <html data-bigv="a|b|c">. */
(function () {
  "use strict";
  const NAMES = ["标签页", "叠卡", "字符溶解", "终端轨道", "大字", "字符底纹", "色块字符", "双线框", "色块+字符标题", "仅浅色调"];
  document.querySelectorAll(".zone[data-zone]").forEach((z) => { const [n, big] = z.dataset.zone.split(" · "); z.dataset.n = n; z.dataset.big = big || n; });
  // style 6: a small tile with one character in the section's colour, used as that section's background
  const GLYPH = ["·", "/", "+", "=", "*", ":", "x", "~"];
  function tiles() {
    document.querySelectorAll(".zone").forEach((z, i) => {
      const c = document.createElement("canvas"); c.width = c.height = 36; const g = c.getContext("2d");
      g.scale(2, 2); g.font = "700 12px " + (HC.MONO || "monospace"); g.textAlign = "center"; g.textBaseline = "middle";
      g.fillStyle = getComputedStyle(z).getPropertyValue("--c").trim() || "#fff"; g.globalAlpha = 0.62; g.fillText(GLYPH[i % GLYPH.length], 9, 9);
      z.style.setProperty("--tile", `url(${c.toDataURL()})`);
    });
  }
  // style 10: every section is told its neighbours' colours, so its wash can run into theirs without an edge
  function neighbours() {
    const zs = [...document.querySelectorAll(".zone")], cols = zs.map((z) => { z.style.removeProperty("--cp"); z.style.removeProperty("--cn"); return getComputedStyle(z).getPropertyValue("--c").trim(); });
    const box = zs.map((z) => z.getBoundingClientRect()), touch = (i) => Math.abs(box[i].bottom - box[i + 1].top) < 3;      // only sections that really meet
    zs.forEach((z, i) => {
      if (i > 0 && touch(i - 1)) z.style.setProperty("--cp", cols[i - 1]);
      if (i < zs.length - 1 && touch(i)) z.style.setProperty("--cn", cols[i + 1]);
    });
  }
  neighbours(); if (window.HC && HC.onPalette) HC.onPalette(() => requestAnimationFrame(neighbours));
  addEventListener("load", neighbours);
  tiles(); if (window.HC && HC.onPalette) HC.onPalette(() => requestAnimationFrame(tiles));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(tiles);
  // style 5: the section's name as a banner made of characters. The name is drawn large on a hidden canvas and
  // read back cell by cell; fuller cells get denser characters. The banner is handed to the styles as --art.
  const RAMP = " .:-=+*#%@", ROWS = 18, SS = 6;      // 18 rows of small characters: enough cells for the strokes to read cleanly
  function banner(text) {
    const c = document.createElement("canvas"), g = c.getContext("2d"), font = `800 ${ROWS * SS * 0.98}px "Unbounded", "Noto Sans SC", "Arial Black", sans-serif`;
    g.font = font; const cw = SS * 0.6, cols = Math.ceil(g.measureText(text).width / cw) + 2;
    c.width = Math.ceil(cols * cw); c.height = ROWS * SS;
    g.font = font; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.fillText(text, cw, c.height * 0.54);
    const px = g.getImageData(0, 0, c.width, c.height).data, rows = [];
    for (let r = 0; r < ROWS; r++) {
      let line = "";
      for (let k = 0; k < cols; k++) {
        let sum = 0, n = 0;
        for (let y = r * SS; y < (r + 1) * SS; y++) for (let x = Math.floor(k * cw); x < Math.floor((k + 1) * cw); x++) { sum += px[(y * c.width + x) * 4 + 3]; n++; }
        line += RAMP[Math.min(RAMP.length - 1, Math.round((sum / n / 255) * (RAMP.length - 1) * 1.15))];
      }
      rows.push(line);
    }
    return rows;
  }
  const css = (rows) => '"' + rows.map((l) => l.replace(/\\/g, "\\\\").replace(/"/g, '\\"')).join("\\A ") + '"';
  function banners() {
    document.querySelectorAll(".zone[data-big]").forEach((z) => {
      const rows = banner(z.dataset.big);                               // the name once: it is already on the page as a heading
      z.style.setProperty("--art", css(rows));
      // b: a slice through the middle of the letters, the name repeated until it is wider than any screen
      const mid = banner(z.dataset.big + "  ").slice(7, 12), times = Math.ceil(700 / mid[0].length);
      z.style.setProperty("--art-slit", css(mid.map((l) => l.repeat(times))));
      // c: the number alone
      z.style.setProperty("--art-n", css(banner(z.dataset.n)));
      // a: the heading itself, drawn in characters and put where the heading is
      const h = z.querySelector(".dir-h h2, .head h2, .lib-h h2");
      if (h) {
        const text = [...h.childNodes].filter((n) => !(n.nodeType === 1 && n.matches("[data-total]"))).map((n) => n.textContent).join("").trim();
        let pre = h.nextElementSibling; if (!pre || !pre.classList.contains("zart")) { pre = document.createElement("pre"); pre.className = "zart"; pre.setAttribute("aria-hidden", "true"); h.after(pre); }
        pre.textContent = banner(text).join("\n");
      }
    });
  }
  banners(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(banners);
  // the top bar says which section is under it: a chip with the number and name, and the bar itself in that section's colour.
  // The bar is built by another script, so it is looked up when first needed.
  {
    const zones = [...document.querySelectorAll(".zone[data-zone]")]; let nav, chip, cur, tick = false;
    const mark = () => {
      tick = false;
      if (!nav) {
        nav = document.querySelector(".topbar .nav"); if (!nav) return;
        chip = document.createElement("b"); chip.className = "nav-zone"; chip.setAttribute("aria-hidden", "true");
        (nav.querySelector(".hud") || nav.querySelector(".nav-logo") || nav.firstElementChild).after(chip);
      }
      const line = nav.getBoundingClientRect().bottom + 24, z = zones.find((el) => { const r = el.getBoundingClientRect(); return r.top <= line && r.bottom > line; }) || null;
      if (z) nav.style.setProperty("--zc", getComputedStyle(z).getPropertyValue("--c").trim());      // also after a palette change
      if (z === cur) return; cur = z;
      nav.classList.toggle("zoned", !!z);
      if (z) chip.innerHTML = z.dataset.n + "<span> · " + z.dataset.big + "</span>";
    };
    addEventListener("scroll", () => { if (!tick) { tick = true; requestAnimationFrame(mark); } }, { passive: true });
    addEventListener("resize", mark); addEventListener("load", mark); if (window.HC && HC.onPalette) HC.onPalette(() => requestAnimationFrame(mark)); mark();
  }
  const box = document.createElement("div"); box.className = "zl"; box.setAttribute("role", "group"); box.setAttribute("aria-label", "分区边界的几种样式");
  box.innerHTML = "<span>分区样式</span>" + '<button type="button" data-z="0" aria-pressed="false">0<i>无分区</i></button>' + NAMES.map((n, i) => `<button type="button" data-z="${i + 1}" aria-pressed="false">${i + 1}<i>${n}</i></button>`).join("");
  const set = (v) => {
    if (!(v >= 0 && v <= NAMES.length)) v = 1;      // 0 = no zone styling at all, the pages as they were
    document.documentElement.dataset.zones = v;
    box.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.z) === v)));
    try { localStorage.setItem("hc-zones", String(v)); } catch (e) { /* private mode */ }
  };
  // style 5 has four takes of its own; their buttons show only while 5 is chosen
  const BIG = [["", "原版"], ["a", "A 字符标题"], ["b", "B 裁切条"], ["c", "C 编号水印"]];
  const sub = document.createElement("div"); sub.className = "zl-sub";
  sub.innerHTML = "<span>大字方案</span>" + BIG.map(([k, n]) => `<button type="button" data-b="${k}" aria-pressed="false">${n}</button>`).join("");
  box.append(sub);
  const setBig = (k) => {
    if (!BIG.some(([x]) => x === k)) k = "";
    if (k) document.documentElement.dataset.bigv = k; else delete document.documentElement.dataset.bigv;
    sub.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.b === k)));
    try { localStorage.setItem("hc-zones-big", k); } catch (e) { /* private mode */ }
  };
  box.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; if ("b" in b.dataset) setBig(b.dataset.b); else { set(Number(b.dataset.z)); sub.classList.toggle("on", Number(b.dataset.z) === 5); } });
  let v = 1, bv = ""; try { const raw = localStorage.getItem("hc-zones"); v = raw === null || raw === "" || isNaN(Number(raw)) ? 1 : Number(raw); bv = localStorage.getItem("hc-zones-big") || ""; } catch (e) { /* default */ }
  set(v); setBig(bv); sub.classList.toggle("on", v === 5); document.body.append(box);
})();
