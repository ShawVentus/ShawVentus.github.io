/* askterm.js — the "ask me" terminal. It is built to read as a real terminal, not a chat box:
   - one scrolling screen; the prompt (visitor@stars:~$) sits at the end of the output, not in a separate field;
   - a block cursor that blinks while the terminal has focus and turns hollow when it does not;
   - answers stream in a few characters at a time, like a model writing, with the cursor riding the end of
     the line; any key or click while it streams finishes the answer at once;
   - ↑ ↓ walk the history, Tab completes a command (or lists the ones that fit), `clear` wipes the screen,
     a near-miss ("hlep") gets a "did you mean";
   - the first lines only start once the terminal has scrolled into view, so the visitor sees them arrive.
   The real <input> lies invisibly over the prompt line (so phones, IMEs and screen readers all work) and what
   is typed is mirrored into the line. Finished lines are also sent to a quiet live region for screen readers. */
(function () {
  "use strict";
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  HC.askTerm = function (root, { name, commands, guess, hello, onPlay, chips: chipList = ["help", "about", "projects", "contact", "play"] }) {
    const ps1 = `<span class="ps"><b>visitor@${esc(name)}</b>:<i>~</i>$</span>`;
    root.innerHTML = `
      <div class="aterm-bar" aria-hidden="true"><i></i><i></i><i></i><span>visitor@${esc(name)}: ~</span><em>zsh</em></div>
      <div class="aterm-scr">
        <div class="aterm-out"></div>
        <label class="aterm-row wait">${ps1}<span class="typed"></span><span class="cur"></span>
          <input id="aterm-q" aria-label="终端：输入命令或问题，回车发送" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="send"></label>
      </div>
      <div class="sr" role="log" aria-live="polite"></div>
      <div class="aterm-chips"><span aria-hidden="true">试试</span></div>`;
    const scr = root.querySelector(".aterm-scr"), out = root.querySelector(".aterm-out"), row = root.querySelector(".aterm-row");
    const input = root.querySelector("input"), typed = root.querySelector(".typed"), live = root.querySelector('[role="log"]'), chips = root.querySelector(".aterm-chips");
    const names = [...Object.keys(commands), "clear", "play"];
    const hist = []; let hi = 0, busy = Promise.resolve(), rush = false, working = 0, ranAt = 0;
    const bottom = () => { scr.scrollTop = scr.scrollHeight; };
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));

    const add = (html, cls = "") => { const d = document.createElement("div"); d.className = "aterm-line " + cls; d.innerHTML = html || "&nbsp;"; out.append(d); bottom(); return d; };
    // one line, a few characters at a time, with the cursor at its end
    async function stream(text) {
      const d = add("", "ans"), t = document.createTextNode(""), cur = document.createElement("span");
      cur.className = "cur on"; d.replaceChildren(t, cur);
      const chars = [...text];
      for (let i = 0; i < chars.length && !rush && !HC.reduce;) {
        i = Math.min(chars.length, i + 1 + ((Math.random() * 3) | 0));
        t.textContent = chars.slice(0, i).join(""); bottom();
        await wait(/[，。：、,.:]/.test(chars[i - 1]) ? 70 : 14 + Math.random() * 22);
      }
      t.textContent = text || " "; cur.remove(); bottom();
      live.append(Object.assign(document.createElement("div"), { textContent: text }));
      if (!rush && !HC.reduce) await wait(60);
    }
    // everything the terminal does goes through one queue, so echoes and answers never interleave
    const queue = (job) => {
      busy = busy.then(async () => {
        working++; row.classList.add("wait");
        try { await job(); } finally { if (--working === 0) { rush = false; row.classList.remove("wait"); bottom(); } }
      });
      return busy;
    };
    const say = (lines) => queue(async () => { await wait(rush ? 0 : 160); for (const l of lines) await stream(l); });
    // ready-made lines (a listing, a tree): printed whole, one line after another, the way a program dumps output
    const print = (htmlLines) => queue(async () => { await wait(rush ? 0 : 120); for (const h of htmlLines) { add(h, "raw"); if (!rush && !HC.reduce) await wait(55); } });

    const run = (raw) => {
      const q = raw.trim(); if (!q) return;
      hist.push(q); hi = hist.length; ranAt = performance.now();
      const key = q.toLowerCase();
      queue(async () => { add(ps1 + `<span class="cmd">${esc(q)}</span>`, "cmdl"); });
      if (key === "clear") { queue(async () => { out.replaceChildren(); live.replaceChildren(); }); return; }
      if (key === "play" || key === "game") { say(["已启动。← → 移动 · 自动开火 · 穿过闸门选择强化。"]).then(onPlay); return; }
      const c = commands[key] || guess(key);
      if (typeof c === "function") { print(c()); return; }     // a command that prints ready-made lines
      if (c) { say(c); return; }
      // a near miss (one letter off, two letters swapped, or the start of a command) gets a suggestion instead of a flat "no"
      const near = /^[a-z ]+$/.test(key) && names.find((k) => k.startsWith(key) || key.startsWith(k) || (Math.abs(k.length - key.length) <= 1 && [...k].filter((ch, i) => ch !== key[i]).length <= 1) || [...k].sort().join("") === [...key].sort().join(""));
      say(near ? [`zsh: command not found: ${q}`, `你是想输入 ${near} 吗？按 ↑ 改一下，或者点下面的命令。`]
        : [`zsh: command not found: ${q}`, "输入 help 看看能问什么，也可以直接问，比如「你做过什么项目」。"]);
    };

    const mirror = () => { typed.textContent = input.value; bottom(); };
    input.addEventListener("input", mirror);
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); const v = input.value; input.value = ""; mirror(); run(v); }
      else if (e.key === "ArrowUp" && hist.length) { hi = Math.max(0, hi - 1); input.value = hist[hi]; mirror(); e.preventDefault(); }
      else if (e.key === "ArrowDown" && hist.length) { hi = Math.min(hist.length, hi + 1); input.value = hist[hi] || ""; mirror(); e.preventDefault(); }
      else if (e.key === "Tab" && input.value.trim()) {
        const q = input.value.trim().toLowerCase(), fit = names.filter((k) => k.startsWith(q));
        if (fit.length) { e.preventDefault(); let pre = fit[0]; for (const f of fit) while (!f.startsWith(pre)) pre = pre.slice(0, -1);     // as far as they all agree
          if (fit.length === 1 || pre.length > q.length) { input.value = pre; mirror(); } else { add(ps1 + `<span class="cmd">${esc(input.value)}</span>`, "cmdl"); add(esc(fit.join("    ")), "hint"); } }
      } else if (e.key === "l" && e.ctrlKey) { e.preventDefault(); out.replaceChildren(); }
    });
    input.addEventListener("focus", () => root.classList.add("focus"));
    input.addEventListener("blur", () => root.classList.remove("focus"));
    // a click on the screen puts the cursor in it (unless the visitor is selecting text); while an answer streams, it finishes it
    scr.addEventListener("click", () => { if (working && performance.now() - ranAt > 200) rush = true; if (!String(getSelection())) input.focus({ preventScroll: true }); });
    // (not the very key press that sent the command)
    addEventListener("keydown", () => { if (working && performance.now() - ranAt > 200 && root.contains(document.activeElement)) rush = true; });
    chipList.forEach((k) => {
      const b = document.createElement("button"); b.type = "button"; b.textContent = k;
      b.addEventListener("click", () => { if (working) rush = true; run(k); input.focus({ preventScroll: true }); }); chips.append(b);
    });

    // boot: a login line, then the greeting, once the terminal is on screen
    const boot = () => {
      const d = new Date(), wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d.getDay()], mo = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getMonth()];
      add(esc(`Last login: ${wd} ${mo} ${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")} on ttys001`), "hint");
      say(hello);
    };
    let booted;
    const ready = new Promise((r) => { booted = r; });
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); boot(); booted(); } }, { threshold: 0.2 });
      io.observe(root);
    } else { boot(); booted(); }
    // exec: run a command as if it had been typed (after the greeting has been queued)
    return { exec: (cmd) => ready.then(() => run(cmd)), clear: () => ready.then(() => run("clear")) };
  };
})();
