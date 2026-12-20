/* ascii.js — two small ASCII renderers the pages share.
   HC.asciiBanner(pre, text): draws the text big on a hidden canvas and re-draws it as characters,
     denser glyphs where the letters are thicker. Used for the big page titles.
   HC.asciiCover(pre, seed): a seeded glyph pattern for a card that has no picture yet; the same title
     always gives the same pattern, so a project looks the same in every section it appears in. */
(function () {
  "use strict";
  const RAMP = " .:-=+*#%@";

  HC.asciiBanner = function (pre, text, { cols = 96, font = '800 120px "Unbounded", "Arial Black", sans-serif' } = {}) {
    const draw = () => {
      const cv = document.createElement("canvas"), g = cv.getContext("2d");
      g.font = font;
      const w = Math.ceil(g.measureText(text).width) + 20, h = 150;
      cv.width = w; cv.height = h;
      g.font = font; g.fillStyle = "#fff"; g.textBaseline = "middle"; g.fillText(text, 10, h / 2 + 6);
      const data = g.getImageData(0, 0, w, h).data;
      const cw = w / cols, ch = cw * 1.75, rows = Math.round(h / ch);   // one glyph is about 0.6em wide and 1.05em tall
      let out = "";
      for (let r = 0; r < rows; r++) {
        let line = "";
        for (let c = 0; c < cols; c++) {
          let sum = 0, n = 0;
          for (let y = Math.floor(r * ch); y < (r + 1) * ch && y < h; y += 2) for (let x = Math.floor(c * cw); x < (c + 1) * cw; x += 2) { sum += data[(y * w + x) * 4 + 3]; n++; }
          const v = n ? sum / n / 255 : 0;
          line += v < 0.08 ? " " : RAMP[Math.min(RAMP.length - 1, 1 + Math.floor(v * (RAMP.length - 1)))];
        }
        if (line.trim()) out += line.replace(/\s+$/, "") + "\n";
      }
      pre.textContent = out.replace(/\n$/, "");
    };
    pre.setAttribute("aria-hidden", "true");
    draw();
    if (document.fonts) document.fonts.ready.then(draw);
  };

  const hashStr = (s) => { let h = 2166136261; for (const c of s) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  HC.asciiCover = function (pre, seed, { cols = 46, rows = 11 } = {}) {
    const h = hashStr(seed), kind = h % 4, a = ((h >> 3) % 7) / 7 + 0.4, b = ((h >> 7) % 9) / 9 + 0.3, ph = (h % 628) / 100;
    let out = "";
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const u = x / cols, v = y / rows;
        let f;
        if (kind === 0) f = Math.sin(u * 9 * a + ph + Math.sin(v * 5 * b) * 2) * 0.5 + 0.5;                                       // waves
        else if (kind === 1) f = Math.sin(Math.hypot((u - 0.5) * 2.2, v - 0.5) * 20 * a - ph) * 0.5 + 0.5;                     // rings
        else if (kind === 2) f = ((Math.floor(u * 8 * a + ph) + Math.floor(v * 4 * b)) % 2) * 0.6 + Math.sin(u * 30) * 0.2;     // blocks
        else f = Math.max(0, 1 - Math.abs(v - (0.5 + Math.sin(u * 7 * a + ph) * 0.32)) * 4);                                    // a ridge line
        f = Math.min(1, Math.max(0, f * (0.55 + 0.45 * Math.sin(u * 3.1 + v * 2.3 + ph))));
        out += RAMP[Math.floor(f * (RAMP.length - 1))];
      }
      out += "\n";
    }
    pre.textContent = out;
    pre.setAttribute("aria-hidden", "true");
  };
})();
