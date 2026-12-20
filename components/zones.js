/* Section number watermarks and the active section in the navigation bar. */
(function () {
  "use strict";
  document.querySelectorAll(".zone[data-zone]").forEach((z) => { const [n, big] = z.dataset.zone.split(" · "); z.dataset.n = n; z.dataset.big = big || n; });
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
      z.style.setProperty("--art-n", css(banner(z.dataset.n)));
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
})();
