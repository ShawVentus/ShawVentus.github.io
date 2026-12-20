/* site.js — what the two pages add on top of the base components:
   1. chapter colours: the three layers take the random palette's bell / tentacle / accent (--ch1..3);
   2. HC.typeLoop — huxx's typewriter: type a word in ~0.6s, hold 1.8s, delete in ~0.3s, next word;
   3. HC.tokenHud — the site-wide meta system: a token counter that keeps generating while you stay,
      kept across pages in localStorage; opening a card adds a burst;
   4. HC.chapterTint — while a chapter section is on screen the active colour (nav, cursor, links) takes its colour;
   5. the shared content: name, nav, terminal lines. */
(function () {
  "use strict";
  const KEYS = ["bell", "tentacle", "accent"];
  // four section colours from the random palette: its three hues, plus a lifted version of its water tone
  HC.chColor = (i) => (i === 4 ? HC.col(HC.pal.water, "#ffffff", 0.35, 1) : HC.pal[KEYS[i - 1]]);
  const paint = () => { HC.pal.ch4 = HC.chColor(4); const r = document.documentElement.style; [1, 2, 3, 4].forEach((i) => r.setProperty("--ch" + i, HC.chColor(i))); };
  HC.onPalette(paint); paint();
  HC.CH_KEYS = KEYS;

  /* ---------- content ---------- */
  Object.assign(HC.ME, {
    name: "YOUR NAME",
    subtitle: "AI 原生游戏 · 研究与原型",
    links: [["关于", "index.html#about"], ["作品集", "portfolio.html"], ["想法", "index.html#notes"], ["联系", "#contact"]],
    cta: ["简历 PDF", "#"],
    terminal: [
      "$ npx hello-ai4games",
      "/**",
      " * 你好，我在研究 AI 原生游戏",
      " * 先用 AI 把游戏做出来",
      " * 再想办法判断它做得好不好",
      " */",
      "",
      "const me = {",
      '  focus:  "AI 原生游戏",',
      '  layers: ["原型", "评测", "协作"],',
      "  games:  4,",
      '  status: "open_to_intern"',
      "};",
      "",
      "// ▶ Make. Test. Share.",
    ],
  });

  /* ---------- typewriter ---------- */
  HC.typeLoop = function (el, words) {
    el.classList.add("tw");
    el.innerHTML = `<span class="tw-text" aria-hidden="true"></span><span class="tw-cur" aria-hidden="true"></span><span class="sr">${words.join(" / ")}</span>`;
    const out = el.querySelector(".tw-text");
    let wi = 0, len = 0, del = false;
    if (HC.reduce) { out.textContent = words[0]; return; }
    const tick = () => {
      const w = [...words[wi]];
      let wait;
      if (del) { len--; if (len <= 0) { del = false; wi = (wi + 1) % words.length; } wait = Math.min(40, 300 / w.length); }
      else { len++; wait = Math.min(85, 600 / w.length); if (len >= w.length) { del = true; wait = 1800; } }
      out.textContent = [...words[wi]].slice(0, Math.max(0, len)).join("") || "​";
      setTimeout(tick, wait);
    };
    setTimeout(tick, 900);
  };

  /* ---------- token HUD ---------- */
  const KEY = "hc-tokens", fmt = new Intl.NumberFormat("en-US");
  let tokens = 0, pending = 0;
  try { tokens = Number(localStorage.getItem(KEY)) || 0; } catch (e) { tokens = 0; }
  if (!tokens) tokens = 1024;
  HC.tokenHud = function (nav) {
    const hud = document.createElement("span");
    hud.className = "hud"; hud.setAttribute("role", "status"); hud.setAttribute("aria-live", "off");
    hud.innerHTML = `<i class="hud-cur" aria-hidden="true"></i><b class="hud-n"></b><span class="hud-l">tokens</span><em class="hud-r"></em>`;
    const logo = nav.querySelector(".nav-logo"); logo.after(hud);
    const n = hud.querySelector(".hud-n"), r = hud.querySelector(".hud-r");
    let shown = tokens, flash = 0;
    const render = () => { n.textContent = fmt.format(Math.round(shown)); };
    render();
    if (HC.reduce) return;
    setInterval(() => {
      tokens += 2 + Math.random() * 3;               // ~12 tokens a second while you stay
      if (pending) { tokens += pending; r.textContent = "+" + pending; r.classList.add("on"); flash = 6; pending = 0; }
      if (flash && !--flash) r.classList.remove("on");
      shown += (tokens - shown) * 0.5; render();
    }, 250);
    setInterval(() => { try { localStorage.setItem(KEY, String(Math.round(tokens))); } catch (e) { /* private mode */ } }, 2000);
  };
  HC.tokenBurst = (k) => { pending += k; };
  // first time a card is opened or hovered, the counter jumps
  HC.burstOn = (els, k = 128) => els.forEach((el) => {
    let done = false;
    const go = () => { if (!done) { done = true; HC.tokenBurst(k); } };
    el.addEventListener("pointerenter", go); el.addEventListener("focus", go);
  });

  /* ---------- chapter tint ---------- */
  HC.chapterTint = function (sections) {
    const root = document.documentElement.style;
    const seen = new Map();
    const apply = () => {
      let best = null, area = 0;
      seen.forEach((a, el) => { if (a > area) { area = a; best = el; } });
      if (best && area > 0.15) root.setProperty("--c-active", HC.chColor(Number(best.dataset.ch)));
      else root.setProperty("--c-active", HC.pal.active);
    };
    const io = new IntersectionObserver((list) => { list.forEach((e) => seen.set(e.target, e.intersectionRatio)); apply(); }, { threshold: [0, .15, .3, .5, .7] });
    sections.forEach((s) => io.observe(s));
    HC.onPalette(apply);
  };

  /* ---------- nav spy: the link of the section on screen gets .on, and a line slides under it ----------
     pairs: [[section selector, the nav link's href], …] in page order; the last section whose top has passed
     40% of the screen height wins. */
  HC.navSpy = function (pairs) {
    const nav = document.querySelector(".nav nav"); if (!nav) return;
    const ind = document.createElement("i"); ind.className = "nav-ind"; ind.setAttribute("aria-hidden", "true"); nav.append(ind);
    const rows = pairs.map(([sel, href]) => [document.querySelector(sel), nav.querySelector(`a[href="${href}"]`)]).filter(([s, a]) => s && a);
    let cur, queued = false;
    const place = () => {
      queued = false;
      let a = null;
      for (const [s, link] of rows) if (s.getBoundingClientRect().top <= innerHeight * 0.4) a = link;
      if (a !== cur) { nav.querySelectorAll("a").forEach((x) => x.classList.toggle("on", x === a)); cur = a; }
      ind.classList.toggle("show", !!a);
      if (a) { ind.style.width = a.offsetWidth + "px"; ind.style.transform = `translateX(${a.offsetLeft}px)`; }
    };
    const ask = () => { if (!queued) { queued = true; requestAnimationFrame(place); } };
    addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask); addEventListener("load", ask);
    place();
  };

  /* ---------- section titles behave like the big page titles: every character can be pushed by the pointer ----------
     selector = the title rows; inside each, the number (b) and the title (h2) are split into characters, and the
     pointer pushes them anywhere inside the row's section. */
  HC.pushHeads = (selector, root = document) => root.querySelectorAll(selector).forEach((row) =>
    HC.pushText(row.closest("section") || row, [...row.querySelectorAll("b, h2")]));

  /* ---------- the nav turns solid once the page scrolls, so text never runs under it ---------- */
  const solid = () => document.querySelectorAll(".nav").forEach((n) => n.classList.toggle("solid", scrollY > 40));
  addEventListener("scroll", solid, { passive: true });
  addEventListener("load", solid);

  /* ---------- social links: GitHub / Bilibili / Xiaohongshu marks from Simple Icons, plus a mail glyph ---------- */
  HC.SOCIAL = [["GitHub", "#", "github"], ["哔哩哔哩", "#", "bilibili"], ["小红书", "#", "xiaohongshu"], ["邮箱", "#contact", "mail"]];
  const MAIL = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="m3.5 7 8.5 6.5L20.5 7"/></svg>';
  HC.socialLinks = () => HC.SOCIAL.map(([label, href, k]) => `<a class="soc-a" href="${href}" aria-label="${label}" title="${label}">${k === "mail" ? MAIL : `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${HC.ICONS[k]}"/></svg>`}</a>`).join("");
  HC.fillSocials = () => document.querySelectorAll("[data-soc]").forEach((el) => { el.innerHTML = HC.socialLinks(); });

  /* ---------- nav on pages without the hero ---------- */
  HC.define("topbar", (host) => {
    const bar = document.createElement("div"); host.append(bar);
    HC.navBar(bar, HC.ME);
    const soc = document.createElement("span"); soc.className = "soc"; soc.setAttribute("data-soc", "");
    bar.querySelector(".nav-cta").before(soc);
    return null;
  });
})();
