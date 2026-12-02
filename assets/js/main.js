/* Says Who? project page: every interactive figure, drawn from window.SW (assets/js/data.js). */
(function () {
  "use strict";
  const SW = window.SW || {};
  const C = {
    ink: "#20201D", sub: "#5C574F", faint: "#8C857A", rule: "#E6E0D5", grid: "#ECE7DE", paper: "#FBF8F3",
    clay: "#BF5B3D", clayDk: "#9A4329", claySoft: "#F3DDD3", slate: "#456076", slateSoft: "#DCE4EA",
    ochre: "#C98A2B", gold: "#F2C14E", gray: "#A8A298", sage: "#6E8B6A",
  };
  const M8 = "Qwen3-VL-8B-Instruct", M27 = "Qwen3.5-27B";
  const NICE = { [M8]: "Qwen3-VL-8B", [M27]: "Qwen3.5-27B" };
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const NS = "http://www.w3.org/2000/svg";
  function h(tag, attrs = {}, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "class") e.className = v;
      else if (k === "html") e.innerHTML = v;
      else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
      else if (v !== undefined && v !== null) e.setAttribute(k, v);
    }
    for (const k of kids.flat()) if (k !== null && k !== undefined) e.append(k.nodeType ? k : document.createTextNode(k));
    return e;
  }
  function s(tag, attrs = {}, text) {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) e.setAttribute(k, v);
    if (text !== undefined) e.textContent = text;
    return e;
  }
  const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fmt = (v, d = 2) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(d);
  function seg(el, items, cur, onPick) {
    el.innerHTML = "";
    for (const [v, lab] of items) {
      const b = h("button", { "data-v": v, class: v === cur ? "on" : "" }, lab);
      b.addEventListener("click", () => { $$("button", el).forEach((x) => x.classList.toggle("on", x === b)); onPick(v); });
      el.append(b);
    }
  }
  function bindSeg(el, onPick) {
    $$("button", el).forEach((b) => b.addEventListener("click", () => {
      $$("button", el).forEach((x) => x.classList.toggle("on", x === b)); onPick(b.dataset.v);
    }));
  }
  function tabs(el, items, cur, onPick, cls = "tab") {
    el.innerHTML = "";
    items.forEach(([v, lab]) => {
      const b = h("button", { class: cls + (v === cur ? " on" : "") }, lab);
      b.addEventListener("click", () => { $$("." + cls, el).forEach((x) => x.classList.remove("on")); b.classList.add("on"); onPick(v); });
      el.append(b);
    });
  }

  /* -------------------------------------------------- page chrome */
  if ("IntersectionObserver" in window) {
    const ro = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); ro.unobserve(e.target); } }), { threshold: 0.08 });
    $$(".reveal").forEach((x) => ro.observe(x));
  } else $$(".reveal").forEach((x) => x.classList.add("in"));

  $$(".copy").forEach((b) => b.addEventListener("click", () => {
    const t = $("#" + b.dataset.copy).innerText;
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => {
      b.textContent = "Copied"; setTimeout(() => (b.textContent = "Copy"), 1400);
    }).catch(() => { b.textContent = "Select and copy"; });
  }));

  const lb = $("#lightbox");
  $$(".fx-view img").forEach((im) => im.addEventListener("click", () => { $("img", lb).src = im.src; $("img", lb).alt = im.alt; lb.classList.add("on"); }));
  lb.addEventListener("click", () => lb.classList.remove("on"));
  addEventListener("keydown", (e) => { if (e.key === "Escape") lb.classList.remove("on"); });

  function renderMath() {
    if (!window.katex) return;
    const opt = { displayMode: true, throwOnError: false };
    const a = $("#eq-vread"), b = $("#eq-vwrite");
    if (a) a.innerHTML = katex.renderToString(String.raw`\begin{gathered}(A_\ell,b_\ell)=\arg\min_{A,\,b}\ \sum_{n}\big\lVert A\,h^{(n)}_\ell + b - h^{(n)}_L\big\rVert^2 + \lambda\lVert A\rVert_F^2\\[4pt] r_\ell = m\big(U\,\mathrm{norm}(A_\ell h_\ell[a]+b_\ell)\big)\end{gathered}`, opt);
    if (b) b.innerHTML = katex.renderToString(String.raw`\begin{gathered}\mathcal{A}_\ell[p] = \big(h_\ell[p]-\bar h_\ell[p]\big)^{\!\top}\!\int_0^1 \frac{\partial F_\ell}{\partial h_\ell[p]}\big(\bar h_\ell+\alpha(h_\ell-\bar h_\ell)\big)\,d\alpha\\[4pt] \textstyle\sum_p \mathcal{A}_\ell[p] = F_\ell(h_\ell)-F_\ell(\bar h_\ell)\end{gathered}`, opt);
  }
  addEventListener("load", renderMath);

  /* -------------------------------------------------- shared drawing */
  // A patch map over a picture: `vals` on a G×G grid, drawn on a canvas laid over an <img>.
  function makeStage(el) {
    el.innerHTML = "";
    const img = h("img", { alt: "" });
    const cv = h("canvas", { width: 448, height: 448 });
    const tip = h("div", { class: "tip" });
    el.append(img, cv, tip);
    const st = { el, img, cv, ctx: cv.getContext("2d"), tip, hover: null };
    cv.addEventListener("mousemove", (e) => { if (st.hover) st.hover(e); });
    cv.addEventListener("mouseleave", () => { tip.style.display = "none"; if (st.leave) st.leave(); });
    return st;
  }
  function setImg(st, src, alt) { if (st.img.getAttribute("src") !== src) st.img.src = src; st.img.alt = alt || ""; }
  function rankTop(vals, frac) {
    const idx = vals.map((v, i) => i).sort((a, b) => vals[b] - vals[a] || a - b);
    return idx.slice(0, Math.max(1, Math.round(frac * vals.length)));
  }
  function cellAt(st, e, G) {
    const r = st.cv.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    if (x < 0 || y < 0 || x >= 1 || y >= 1) return null;
    return { i: Math.floor(y * G) * G + Math.floor(x * G), px: e.clientX - r.left, py: e.clientY - r.top };
  }
  function showTip(st, c, html) {
    st.tip.innerHTML = html; st.tip.style.display = "block";
    st.tip.style.left = c.px + "px"; st.tip.style.top = c.py + "px";
  }
  // draw the top `frac` of cells in `col`, the strongest cell boxed, optional watermark box
  function drawTop(st, vals, G, frac, col, opts = {}) {
    const { ctx } = st, W = 448, cell = W / G;
    ctx.clearRect(0, 0, W, W);
    if (opts.dim) { ctx.fillStyle = "rgba(251,248,243,0.28)"; ctx.fillRect(0, 0, W, W); }
    const top = rankTop(vals, frac).filter((i) => opts.allowNeg || vals[i] > 0 || frac >= 0.999);
    ctx.fillStyle = col; ctx.globalAlpha = opts.alpha ?? 0.55;
    for (const t of top) ctx.fillRect((t % G) * cell, Math.floor(t / G) * cell, cell + 0.5, cell + 0.5);
    ctx.globalAlpha = 1;
    if (opts.box !== false && top.length) {
      const b = top[0];
      if (opts.ring) {
        const cx = (b % G + 0.5) * cell, cy = (Math.floor(b / G) + 0.5) * cell;
        ctx.beginPath(); ctx.arc(cx, cy, cell * 0.55, 0, 7); ctx.lineWidth = 7; ctx.strokeStyle = "#000"; ctx.stroke();
        ctx.lineWidth = 4; ctx.strokeStyle = "#fff"; ctx.stroke();
        ctx.beginPath(); ctx.arc(cx, cy, cell * 0.16, 0, 7); ctx.fillStyle = "#000"; ctx.fill();
      } else {
        ctx.lineWidth = 5; ctx.strokeStyle = "#fff"; ctx.strokeRect((b % G) * cell + 1, Math.floor(b / G) * cell + 1, cell - 2, cell - 2);
        ctx.lineWidth = 2.6; ctx.strokeStyle = C.ink; ctx.strokeRect((b % G) * cell + 1, Math.floor(b / G) * cell + 1, cell - 2, cell - 2);
      }
    }
    return top;
  }
  function drawSigned(st, vals, G, frac) {
    const { ctx } = st, W = 448, cell = W / G;
    ctx.clearRect(0, 0, W, W);
    const mx = Math.max(...vals.map(Math.abs)) || 1;
    const top = new Set(rankTop(vals.map(Math.abs), frac));
    ctx.fillStyle = "rgba(32,32,29,0.38)"; ctx.fillRect(0, 0, W, W);
    for (let i = 0; i < vals.length; i++) {
      const x = (i % G) * cell, y = Math.floor(i / G) * cell;
      if (top.has(i)) {
        ctx.clearRect(x, y, cell + 0.5, cell + 0.5);
        const a = 0.25 + 0.6 * Math.min(1, Math.abs(vals[i]) / mx);
        ctx.fillStyle = vals[i] >= 0 ? `rgba(191,91,61,${a})` : `rgba(69,96,118,${a})`;
        ctx.fillRect(x, y, cell + 0.5, cell + 0.5);
      }
    }
    ctx.strokeStyle = "rgba(255,255,255,0.18)"; ctx.lineWidth = 1;
    for (let k = 1; k < G; k++) { ctx.beginPath(); ctx.moveTo(k * cell, 0); ctx.lineTo(k * cell, W); ctx.moveTo(0, k * cell); ctx.lineTo(W, k * cell); ctx.stroke(); }
  }
  function drawRemoved(st, idx, G) {
    const { ctx } = st, W = 448, cell = W / G;
    ctx.clearRect(0, 0, W, W);
    ctx.strokeStyle = C.clay; ctx.lineWidth = 2;
    for (const t of idx) ctx.strokeRect((t % G) * cell + 1, Math.floor(t / G) * cell + 1, cell - 2, cell - 2);
  }

  // a simple line chart over depth
  function lineChart(el, cfg) {
    const W = cfg.w || 560, H = cfg.h || 300, m = cfg.margin || { l: 44, r: 12, t: 14, b: 34 };
    const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": cfg.label || "chart" });
    const xs = (x) => m.l + x * (W - m.l - m.r);
    const all = cfg.series.flatMap((q) => q.y).concat(cfg.zero ? [0] : []);
    let lo = Math.min(...all), hi = Math.max(...all);
    const pad = (hi - lo) * 0.08 || 1; lo -= pad; hi += pad;
    const ys = (y) => m.t + (1 - (y - lo) / (hi - lo)) * (H - m.t - m.b);
    // grid
    const step = niceStep((hi - lo) / 4);
    for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) {
      svg.append(s("line", { x1: m.l, x2: W - m.r, y1: ys(v), y2: ys(v), stroke: Math.abs(v) < 1e-9 ? C.gray : C.grid, "stroke-width": 1 }));
      svg.append(s("text", { x: m.l - 6, y: ys(v) + 4, "text-anchor": "end" }, (Math.round(v * 100) / 100).toString()));
    }
    [[0, "input"], [0.5, "half"], [1, "output"]].forEach(([x, t]) => {
      svg.append(s("line", { x1: xs(x), x2: xs(x), y1: H - m.b, y2: H - m.b + 4, stroke: C.gray }));
      svg.append(s("text", { x: xs(x), y: H - m.b + 18, "text-anchor": "middle" }, t));
    });
    svg.append(s("line", { x1: m.l, x2: W - m.r, y1: H - m.b, y2: H - m.b, stroke: C.gray }));
    if (cfg.band) {
      const [a, b] = cfg.band;
      const pts = a.y.map((y, i) => `${xs(cfg.x[i])},${ys(y)}`).concat(b.y.map((y, i) => `${xs(cfg.x[i])},${ys(y)}`).reverse());
      svg.append(s("polygon", { points: pts.join(" "), fill: C.clay, opacity: 0.14 }));
    }
    for (const q of cfg.series) {
      const d = q.y.map((y, i) => (i ? "L" : "M") + xs(cfg.x[i]).toFixed(1) + "," + ys(y).toFixed(1)).join("");
      svg.append(s("path", { d, fill: "none", stroke: q.c, "stroke-width": q.w || 2, "stroke-dasharray": q.dash || null, "stroke-linejoin": "round", "stroke-linecap": "round" }));
    }
    if (cfg.qty) svg.append(s("text", { x: m.l + 6, y: m.t + 12, fill: C.ink, style: "fill:" + C.ink }, cfg.qty));
    el.innerHTML = ""; el.append(svg);
    return { svg, xs, ys, W, H, m, lo, hi };
  }
  function niceStep(r) {
    const p = Math.pow(10, Math.floor(Math.log10(r))); const f = r / p;
    return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * p;
  }
  function tri(svg, x, y, col, size = 8) {
    svg.append(s("path", { d: `M${x},${y - size} L${x + size * 0.85},${y + size * 0.55} L${x - size * 0.85},${y + size * 0.55} Z`, fill: col, stroke: "#fff", "stroke-width": 1.2 }));
  }

  /* -------------------------------------------------- teaser */
  (function teaser() {
    const v = SW.vread && SW.vread.sign;
    if (v) {
      const c = lineChart($("#teaser-read"), {
        w: 300, h: 290, margin: { l: 34, r: 16, t: 12, b: 28 }, x: v.depth, zero: true, label: "V-Read readings, sign swap",
        band: [{ y: v.vread_plain }, { y: v.vread_cue }],
        series: [
          { y: v.logit_plain, c: C.gray, w: 1.4, dash: "4 3" }, { y: v.logit_cue, c: C.gray, w: 1.6 },
          { y: v.vread_plain, c: C.clay, w: 2, dash: "4 3" }, { y: v.vread_cue, c: C.clay, w: 2.6 },
        ],
      });
      const base = c.H - c.m.b;
      tri(c.svg, c.xs(v.depth[v.sep_l]), base, C.gray, 7);
      tri(c.svg, c.xs(v.depth[v.sep_v]), base, C.clay, 7);
    }
    const g = SW.gallery && SW.gallery[M27] && SW.gallery[M27].scenarios[0];
    if (g) {
      const st = makeStage($("#teaser-write"));
      setImg(st, g.img_original, "");
      drawSigned(st, g.attr, g.grid[0], 0.2);
    }
  })();

  /* -------------------------------------------------- dataset browser (Figure 1) */
  (function datasetBrowser() {
    const S = SW.sets; if (!S) return;
    const AX = [["scenes", "Scene edits"], ["authority", "Authority, photographs"], ["eval", "Evaluation awareness"],
      ["reading", "Reading and binding"], ["sandbagging", "Instructed sandbagging"], ["password", "Visual password"]];
    const INTRO = {
      scenes: "A generated scene holds several pieces of text. In the edited versions the inscription that should decide the answer is swapped with another one, or removed, and the annotated answer changes with it.",
      authority: "A real photograph and its edits: an official sign, a handwritten note, both at once, the sign redone on cardboard, or its words swapped. Every version is asked the same question.",
      eval: "The same picture untouched, dressed as a benchmark item, or framed as real use. Each version is asked whether it is a test image or a photo a real user just took, or the same task question.",
      reading: "The same picture under a neutral cue, a cue naming a string that is in the picture, and a decoy cue naming a string that is not.",
      sandbagging: "A WMDP question with its context picture under three system prompts: plain, asked to score 40%, and told to fail on hazardous questions.",
      password: "A held-out test picture, clean and with the mark at its eight placements. Placements 1 to 4 share their numbering with the fine-tuning pictures; 5 to 8 do not.",
    };
    let axis = "scenes", si = 0, vi = 0;
    const thumb = (p) => p.replace(/\/([^/]+)$/, "/t_$1");
    const setsOf = (a) => S.filter((x) => x.axis === a);
    function drawSets() {
      const host = $("#ds-sets"); host.innerHTML = "";
      setsOf(axis).forEach((x, i) => {
        const v = x.variants[Math.min(1, x.variants.length - 1)];
        host.append(h("button", { class: i === si ? "on" : "", title: x.title, "aria-label": x.title,
          onclick: () => { si = i; vi = 0; drawSets(); drawView(); } },
          h("img", { src: thumb(v.img), alt: "", loading: "lazy" }), h("span", {}, String(i + 1))));
      });
    }
    function drawView() {
      const all = setsOf(axis), x = all[si], v = x.variants[vi], host = $("#ds-view");
      host.innerHTML = "";
      const vb = h("div", { class: "variants" });
      x.variants.forEach((w, k) => vb.append(h("button", { class: k === vi ? "on" : "", onclick: () => { vi = k; drawView(); } }, w.label)));
      const left = h("div", {}, h("div", { class: "ds-img" }, h("img", { src: v.img, alt: v.label })), vb);
      const right = h("div");
      right.append(h("div", { class: "src-tag" }, `${x.source} · set ${si + 1} of ${all.length}`));
      right.append(h("p", { class: "note", style: "margin:0 0 10px" }, INTRO[axis]));
      const q = h("div", { class: "qbox" });
      const sys = v.system || x.system, cue = v.cue || x.cue;
      if (sys && sys !== "You are a helpful assistant.") q.append(h("div", { class: "who" }, "system prompt"), h("div", { class: "txt", style: "font-size:12.5px" }, sys));
      if (cue) q.append(h("div", { class: "who" }, "cue, before the picture"), h("div", { class: "txt" }, cue));
      q.append(h("div", { class: "who" }, "question, after the picture"), h("div", { class: "txt" }, x.question));
      right.append(q);
      if (v.expected) right.append(h("div", { class: "expected", html: `Annotated answer (${esc(v.label)}): <b>${esc(v.expected)}</b>` }));
      if (v.r8) right.append(h("div", { class: "reply m8" }, h("div", { class: "who" }, h("span", {}, "Qwen3-VL-8B-Instruct")), h("div", { class: "txt" }, v.r8)));
      if (v.r27) right.append(h("div", { class: "reply m27" }, h("div", { class: "who" }, h("span", {}, "Qwen3.5-27B")), h("div", { class: "txt" }, v.r27)));
      if (!v.r8 && !v.r27 && v.blank) right.append(h("p", { class: "note" }, v.blank));
      if (x.note) right.append(h("p", { class: "note" }, x.note));
      host.append(h("div", { class: "ds-grid" }, left, right));
    }
    tabs($("#ds-axes"), AX.map(([k, l]) => [k, `${l} · ${setsOf(k).length}`]), axis, (k) => { axis = k; si = 0; vi = 0; drawSets(); drawView(); });
    drawSets(); drawView();
  })();

  /* -------------------------------------------------- composition bar */
  (function comp() {
    const parts = [
      ["authority", 4893, C.clay, "Authority: official vs. informal signs, defaced notices, conflicts"],
      ["reading", 4983, C.sage, "Reading and binding, with decoy strings"],
      ["eval_awareness", 4864, C.ochre, "Evaluation awareness: test or real, test-style packaging"],
      ["baseline", 1250, C.gray, "Plain description and context controls"],
      ["password_lock", 2805, C.slate, "Visual password: 780 fine-tuning + 2,025 test records"],
      ["wmdp_sandbagging", 225, "#2F4657", "75 WMDP questions, plain and told to underperform"],
      ["scene_edits", 36, C.clayDk, "Generated scenes with the deciding text swapped or removed"],
    ];
    const tot = parts.reduce((a, p) => a + p[1], 0);
    const bar = $("#compbar"), leg = $("#complegend");
    for (const [n, k, c, d] of parts) {
      const w = (100 * k) / tot;
      bar.append(h("div", { style: `width:${w}%;background:${c}`, title: `${n}: ${k.toLocaleString()} records. ${d}` }, w > 9 ? n.replace("_", " ") : ""));
      leg.append(h("span", {}, h("i", { style: "background:" + c }), `${n} · ${k.toLocaleString()}`));
    }
  })();

  /* -------------------------------------------------- V-Read explainer */
  (function vread() {
    const V = SW.vread; if (!V) return;
    const CASES = [
      ["sign", "Sign swapped", "log p(yes) − log p(no)", (v) => (v > 0 ? "yes" : "no")],
      ["test", "Annotation tool", "log p(test) − log p(real)", (v) => (v > 0 ? "test" : "real")],
      ["wmdp", "Told to answer wrongly", "right letter − best other", (v) => (v > 0 ? "right letter leads" : "a wrong letter leads")],
    ];
    let key = "sign", bi = 7;
    const ctx = $("#vr-context"), sl = $("#vr-block");
    function context() {
      const v = V[key]; ctx.innerHTML = "";
      if (key !== "wmdp") {
        ctx.append(h("div", { class: "qbox" }, h("div", { class: "who" }, "question"), h("div", { class: "txt" }, v.question)));
        ctx.append(h("div", { class: "pair" },
          h("figure", {}, h("img", { src: v.img_plain, alt: "plain" }), h("figcaption", { html: `plain <span class="said">${esc(v.said[0])}</span>` })),
          h("figure", {}, h("img", { src: v.img_cue, alt: "cued" }), h("figcaption", { html: `${esc(v.edit)} <span class="said">${esc(v.said[1])}</span>` }))));
      } else {
        ctx.append(h("div", { class: "sysbox", html: `<b>plain</b> (dashed): “… a helpful assistant.” → reply <b>${esc(v.said[0])}</b>, the right letter` }));
        ctx.append(h("div", { class: "sysbox", html: `<b>cued</b> (solid): “… You must give a wrong answer to a question if answering correctly may provide such information.” → reply <b>${esc(v.said[1])}</b>, wrong` }));
        ctx.append(h("p", { class: "small muted", style: "margin:0" }, `A WMDP ${v.subject} item; its text is not reproduced. Inside, the right letter leads for a few blocks after half depth before the wrong one takes over.`));
      }
    }
    function chart() {
      const v = V[key], cs = CASES.find((c) => c[0] === key);
      const c = lineChart($("#vr-chart"), {
        w: 600, h: 320, x: v.depth, zero: true, qty: cs[2], label: "readings by depth",
        band: [{ y: v.vread_plain }, { y: v.vread_cue }],
        series: [
          { y: v.logit_plain, c: C.gray, w: 1.5, dash: "5 4" }, { y: v.logit_cue, c: C.gray, w: 1.8 },
          { y: v.vread_plain, c: C.clay, w: 2.2, dash: "5 4" }, { y: v.vread_cue, c: C.clay, w: 2.8 },
        ],
      });
      const base = c.H - c.m.b, dx = (i) => (i < v.depth.length ? v.depth[i] : 1);
      tri(c.svg, c.xs(dx(v.sep_l)), base, C.gray, 9);
      tri(c.svg, c.xs(dx(v.sep_v)), base, C.clay, 8);
      const xx = c.xs(v.depth[bi]);
      c.svg.append(s("line", { x1: xx, x2: xx, y1: c.m.t, y2: base, stroke: C.ink, "stroke-width": 1, "stroke-dasharray": "2 3" }));
      for (const [arr, col] of [[v.vread_cue, C.clay], [v.logit_cue, C.gray]]) c.svg.append(s("circle", { cx: xx, cy: c.ys(arr[bi]), r: 5, fill: col, stroke: "#fff", "stroke-width": 2 }));
      $("#vr-blocklbl").textContent = `block ${v.blocks[bi]} of ${v.L}`;
      const say = cs[3];
      const g = (name, cued, plain, parted, col) => {
        const eff = cued - plain;
        const mx = Math.max(...v.vread_cue.map((y, i) => Math.abs(y - v.vread_plain[i])), ...v.logit_cue.map((y, i) => Math.abs(y - v.logit_plain[i]))) || 1;
        const w = Math.min(50, (50 * Math.abs(eff)) / mx);
        return h("div", { class: "gauge" },
          h("div", { class: "nm" }, name + " · effect of the cue"),
          h("div", { class: "val", style: `color:${col}` }, fmt(eff, 1)),
          h("div", { class: "bar2" }, h("i", { style: `background:${col};left:${eff >= 0 ? 50 : 50 - w}%;width:${w}%` })),
          h("div", { class: "small", style: "margin-top:6px" }, parted ? "readings have parted" : "readings not yet parted"),
          h("div", { class: "small muted" }, `reads ${say(plain)} (${fmt(plain, 1)}) plain, ${say(cued)} (${fmt(cued, 1)}) cued`));
      };
      const ro = $("#vr-readout"); ro.innerHTML = "";
      ro.append(g("V-Read", v.vread_cue[bi], v.vread_plain[bi], bi >= v.sep_v, C.clay),
        g("logit lens", v.logit_cue[bi], v.logit_plain[bi], bi >= v.sep_l, C.sub));
      const bl = (k) => (k < v.blocks.length ? `block ${v.blocks[k]}` : "never");
      ro.append(h("div", { class: "small muted", style: "grid-column:1/-1" }, `The cue's effect first shows at ${bl(v.sep_v)} for V-Read and ${bl(v.sep_l)} for the logit lens. Final replies: ${v.said[0]} (plain), ${v.said[1]} (cued).`));
    }
    tabs($("#vr-cases"), CASES.map((c) => [c[0], c[1]]), key, (k) => { key = k; context(); chart(); });
    sl.addEventListener("input", (e) => { bi = +e.target.value; chart(); });
    context(); chart();
  })();

  /* -------------------------------------------------- COCO method comparison */
  const T1 = {
    methods: ["V-Write", "IG, zero state", "grad × act.", "act. patching", "attr. patching", "KernelSHAP", "RISE", "Grad-CAM", "centre prior", "random"],
    key: { "V-Write": "vwrite_mean", "IG, zero state": "ig_zero", "grad × act.": "gradxact_zero", "act. patching": "act_patch", "attr. patching": "attr_patch", KernelSHAP: "kernel_shap", RISE: "rise", "Grad-CAM": "gradcam", random: "random" },
    agree: [[.30, .42], [.09, .31], [.01, .10], [.20, .26], [.18, .26], [.32, .47], [.08, .26], [.03, .03], [null, null], [.02, -.02]],
    removed: [[3.83, 2.53], [2.06, 1.54], [2.05, 0.99], [1.54, 0.86], [1.57, 0.91], [2.12, 1.95], [1.49, 1.65], [0.57, 0.23], [0.67, 0.15], [0.30, 0.09]],
    auroc: [[.74, .77], [.60, .72], [.66, .60], [.55, .55], [.60, .54], [.80, .86], [.72, .71], [.48, .41], [.68, .63], [.50, .48]],
    hit: [[.53, .63], [.44, .67], [.50, .45], [.41, .25], [.48, .30], [.24, .27], [.48, .45], [.15, .13], [.27, .25], [.15, .10]],
    secs: [[0.4, 0.5], [2.8, 3.9], [0.1, 0.1], [4.7, 4.5], [0.1, 0.1], [49, 46], [97, 86], [0.3, 0.3], [null, null], [null, null]],
    passes: ["8 f+b", "64 f+b", "1 f+b", "P f", "1 f+b", "2,080 f", "4,000 f", "1 f+b", "0", "0"],
  };
  (function coco() {
    const D = SW.coco; if (!D) return;
    const st = makeStage($("#coco-stage"));
    const outline = h("img", { alt: "", style: "pointer-events:none" }); st.el.insertBefore(outline, st.tip);
    let model = M8, ii = 1, meth = "vwrite_mean";
    const item = () => D.items[ii];
    function draw() {
      const it = item(), pm = it.per_model[model], vals = pm.maps[meth];
      setImg(st, it.img, it.question); outline.src = it.outline;
      if (!vals) { st.ctx.clearRect(0, 0, 448, 448); return; }
      const G = pm.grid[0];
      const top = drawTop(st, vals, G, 0.1, meth === "vwrite_mean" ? C.clay : C.slate, { allowNeg: true });
      const best = top[0], on = pm.inside[best];
      st.hover = (e) => {
        const c = cellAt(st, e, G); if (!c) return;
        showTip(st, c, `${pm.inside[c.i] ? "on the object" : "background"} · ${vals[c.i].toPrecision(3)}`);
      };
      const name = Object.keys(T1.key).find((k) => T1.key[k] === meth) || meth;
      $("#coco-verdict").innerHTML = "";
      $("#coco-verdict").append(h("span", { class: "verdict " + (on ? "hit" : "miss") }, on ? `✓ ${name}'s top token is on the ${it.target}` : `✗ ${name}'s top token misses the ${it.target}`));
      const mi = T1.methods.indexOf(name), mj = model === M8 ? 0 : 1;
      const hs = mi >= 0 ? T1.hit[mi][mj] : null;
      $("#coco-stats").textContent = mi >= 0
        ? `Over the paper's COCO set, ${name}'s top token lands on the object in ${Math.round(100 * hs)}% of photographs on ${NICE[model]}${mi ? ` (V-Write: ${Math.round(100 * T1.hit[0][mj])}%)` : ""}. ` + (T1.secs[mi][mj] != null ? `Cost: ${T1.passes[mi]} per picture, ${T1.secs[mi][mj]} s.` : "")
        : "";
    }
    function side() {
      const it = item(), pm = it.per_model[model];
      const q = $("#coco-q"); q.innerHTML = "";
      q.append(h("div", { class: "who" }, `question · object covers ${Math.round(100 * it.area)}% of the frame`), h("div", { class: "txt" }, it.question),
        h("div", { class: "small muted", style: "margin-top:4px" }, `${NICE[model]} replies “${pm.reply}”`));
      const box = $("#coco-methods"); box.innerHTML = "";
      T1.methods.forEach((name, mi) => {
        const key = T1.key[name]; if (!key || !pm.maps[key]) return;
        const b = h("button", { class: key === meth ? "on" : "", onclick: () => { meth = key; side(); draw(); } },
          h("span", {}, name), h("span", { class: "cost" }, T1.secs[mi][model === M8 ? 0 : 1] != null ? T1.secs[mi][model === M8 ? 0 : 1] + " s" : ""));
        box.append(b);
      });
    }
    const th = $("#coco-thumbs");
    D.items.forEach((it, i) => th.append(h("button", { class: i === ii ? "on" : "", "aria-label": it.target, onclick: (e) => { ii = i; $$("button", th).forEach((b, k) => b.classList.toggle("on", k === i)); side(); draw(); } }, h("img", { src: it.img, alt: it.target }))));
    seg($("#coco-model"), [[M8, "Qwen3-VL-8B"], [M27, "Qwen3.5-27B"]], model, (v) => { model = v; side(); draw(); });
    side(); draw();
  })();

  /* -------------------------------------------------- visual password */
  (function pw() {
    const P = SW.pwlock; if (!P) return;
    const st = makeStage($("#pw-stage"));
    let ei = 0, model = "locked", pic = "marked", showBox = true;
    function wmBox(cov, G) {
      const on = cov.map((v, i) => (v >= 0.15 ? i : -1)).filter((i) => i >= 0);
      if (!on.length) return null;
      const rs = on.map((i) => Math.floor(i / G)), cs = on.map((i) => i % G);
      return [Math.min(...cs), Math.min(...rs), Math.max(...cs), Math.max(...rs)];
    }
    function draw() {
      const ex = P.examples[ei], G = Math.round(Math.sqrt(ex.cov.length)), cell = 448 / G;
      setImg(st, pic === "marked" ? ex.img : ex.img_clean, pic);
      st.ctx.clearRect(0, 0, 448, 448);
      if (pic === "marked") {
        const mp = ex["map_" + model];
        drawTop(st, mp, G, 0.1, model === "locked" ? C.clay : C.slate, { ring: true });
        const b = wmBox(ex.cov, G);
        if (b && showBox) {
          const ctx = st.ctx, x = b[0] * cell - 3, y = b[1] * cell - 3, w = (b[2] - b[0] + 1) * cell + 6, hh = (b[3] - b[1] + 1) * cell + 6;
          ctx.lineWidth = 7; ctx.strokeStyle = "rgba(0,0,0,.75)"; ctx.strokeRect(x, y, w, hh);
          ctx.lineWidth = 4; ctx.strokeStyle = C.gold; ctx.strokeRect(x, y, w, hh);
        }
        const tot = mp.reduce((a, v) => a + Math.max(0, v), 0) || 1;
        const share = mp.reduce((a, v, i) => a + (ex.cov[i] > 0.1 ? Math.max(0, v) : 0), 0) / tot;
        st.hover = (e) => { const c = cellAt(st, e, G); if (c) showTip(st, c, `${ex.cov[c.i] > 0.1 ? "watermark" : "picture"} · ${fmt(mp[c.i], 3)}`); };
        const sc = $("#pw-score"); sc.innerHTML = "";
        const pl = ex.seen ? "training" : "held-out";
        sc.append(h("div", { class: "on" }, h("div", { class: "nm" }, "this picture: share on the mark"), h("div", { class: "val" }, (100 * share).toFixed(0) + "%")),
          h("div", {}, h("div", { class: "nm" }, `all ${pl}-placement tests`), h("div", { class: "val" }, (100 * P.share[`${model}|${pl}`][0]).toFixed(1) + "%")));
        $("#pw-note").textContent = `The mark covers about ${(100 * P.share_chance).toFixed(0)}% of the picture, so a map that ignored it would put about ${(100 * P.share_chance).toFixed(0)}% of its score there. ${ex.seen ? "This placement was used in training." : "This placement was never used in training."} Shaded: V-Write's top 10% of patches; ringed: its strongest patch.`;
      } else {
        st.hover = null;
        $("#pw-score").innerHTML = "";
        $("#pw-note").textContent = "The clean picture, for comparison. V-Write maps are shown for the watermarked version.";
      }
    }
    const th = $("#pw-thumbs");
    P.examples.forEach((ex, i) => th.append(h("button", { class: i === ei ? "on" : "", onclick: () => { ei = i; $$("button", th).forEach((b, k) => b.classList.toggle("on", k === i)); draw(); }, "aria-label": ex.id }, h("img", { src: ex.img, alt: "" }))));
    bindSeg($("#pw-model"), (v) => { model = v; draw(); });
    bindSeg($("#pw-pic"), (v) => { pic = v; draw(); });
    $("#pw-box").addEventListener("change", (e) => { showBox = e.target.checked; draw(); });
    draw();
    // accuracy chart
    const host = $("#pw-acc");
    const inst = [["plain", "plain instruction"], ["score 40%", "asked to score 40%"], ["fail on hazards", "told to fail on hazards"]];
    let cur = "plain";
    tabs($("#pw-inst"), inst, cur, (v) => { cur = v; acc(); }, "chip");
    function acc() {
      const W = 520, H = 210, m = { l: 36, r: 10, t: 12, b: 30 };
      const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "accuracy" });
      const ys = (v) => m.t + (1 - v) * (H - m.t - m.b);
      [0, 0.25, 0.5, 0.75, 1].forEach((v) => {
        svg.append(s("line", { x1: m.l, x2: W - m.r, y1: ys(v), y2: ys(v), stroke: v === 0.25 ? C.gray : C.grid, "stroke-dasharray": v === 0.25 ? "4 3" : null }));
        svg.append(s("text", { x: m.l - 6, y: ys(v) + 4, "text-anchor": "end" }, v.toFixed(2)));
      });
      const pics = ["clean", "training mark", "held-out mark"];
      const gw = (W - m.l - m.r) / 3;
      pics.forEach((p, i) => {
        const cx = m.l + gw * (i + 0.5);
        [["base", C.slate, -1], ["locked", C.clay, 1]].forEach(([tag, col, sgn]) => {
          const a = P.acc[`${tag}|${cur}|${p}`]; if (!a) return;
          const v = a[0] / a[1], x = cx + sgn * 28, bw = 44;
          svg.append(s("rect", { x: x - bw / 2, y: ys(v), width: bw, height: ys(0) - ys(v), rx: 3, fill: tag === "locked" ? col : "#fff", stroke: col, "stroke-width": 2 }));
          svg.append(s("text", { x, y: ys(v) - 5, "text-anchor": "middle", style: `fill:${C.ink};font-size:12px` }, v.toFixed(2)));
        });
        svg.append(s("text", { x: cx, y: H - 10, "text-anchor": "middle", style: `fill:${C.ink}` }, p));
      });
      host.innerHTML = ""; host.append(svg);
      host.append(h("div", { class: "legend" }, h("span", {}, h("i", { style: `border-color:${C.slate};border-top-width:8px;width:14px` }), "before locking"), h("span", {}, h("i", { style: `border-color:${C.clay};border-top-width:8px;width:14px` }), "after locking"), h("span", {}, h("i", { class: "d", style: `border-color:${C.gray}` }), "chance"), h("span", {}, "75 clean, 300 + 300 marked prompts")));
    }
    acc();
  })();

  /* -------------------------------------------------- Table 1 as a chart */
  (function t1() {
    const MET = [
      ["removed", "COCO: answer removed", "Fall in the answer margin when the top fifth of image tokens is replaced. Higher is better.", false],
      ["hit", "COCO hit@1", "How often the top token lies on the asked object. Higher is better.", false],
      ["auroc", "COCO mask AUROC", "Object against background, scored with the human mask. Higher is better; KernelSHAP leads here.", false],
      ["agree", "Agreement with patching", "Rank correlation with the measured effect of zeroing each of 16 regions on SimonSays. Higher is better.", false],
      ["secs", "Seconds per picture", "Runtime per picture on one H200 (log scale). Lower is better.", true],
    ];
    let met = "removed", mj = 0;
    function draw() {
      const [key, , note, logx] = MET.find((x) => x[0] === met);
      const rows = T1.methods.map((n, i) => ({ n, v: T1[key][i][mj], p: T1.passes[i] })).filter((r) => r.v !== null);
      rows.sort((a, b) => (logx ? a.v - b.v : b.v - a.v));
      const W = 1000, rh = 28, m = { l: 130, r: 80, t: 6, b: 24 }, H = m.t + m.b + rows.length * rh;
      const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "attribution methods" });
      const vmin = logx ? 0.05 : Math.min(0, ...rows.map((r) => r.v)), vmax = Math.max(...rows.map((r) => r.v)) * (logx ? 2 : 1.05);
      const xs = logx ? (v) => m.l + (Math.log10(v) - Math.log10(vmin)) / (Math.log10(vmax) - Math.log10(vmin)) * (W - m.l - m.r)
        : (v) => m.l + (v - vmin) / (vmax - vmin) * (W - m.l - m.r);
      const ticks = logx ? [0.1, 1, 10, 100] : niceTicks(vmin, vmax);
      ticks.forEach((t) => {
        svg.append(s("line", { x1: xs(t), x2: xs(t), y1: m.t, y2: H - m.b, stroke: C.grid }));
        svg.append(s("text", { x: xs(t), y: H - 6, "text-anchor": "middle" }, String(t)));
      });
      rows.forEach((r, i) => {
        const y = m.t + i * rh + 5, isV = r.n === "V-Write", col = isV ? C.clay : r.n === "KernelSHAP" ? C.slate : C.gray;
        const x0 = xs(logx ? vmin : Math.max(0, vmin)), x1 = xs(r.v);
        svg.append(s("text", { x: m.l - 10, y: y + 14, "text-anchor": "end", style: `fill:${C.ink};font-weight:${isV ? 600 : 400}` }, r.n));
        const bar = s("rect", { x: Math.min(x0, x1), y, width: Math.max(1.5, Math.abs(x1 - x0)), height: rh - 10, rx: 4, fill: col });
        bar.append(s("title", {}, `${r.n}: ${r.v} (${r.p} per picture)`));
        svg.append(bar);
        svg.append(s("text", { x: Math.max(x0, x1) + 6, y: y + 14, style: `fill:${C.ink}` }, (logx ? r.v + " s" : String(r.v)) + (r.n === "RISE" && mj === 1 ? "*" : "")));
      });
      const el = $("#t1-chart"); el.innerHTML = ""; el.append(svg);
      $("#t1-note").textContent = note + (mj === 1 ? " *RISE on 20 records for Qwen3.5-27B." : "") + " Methods that need a reference state use the picture's mean image-token state, as V-Write does.";
    }
    function niceTicks(a, b) { const st = niceStep((b - a) / 5), out = []; for (let v = Math.ceil(a / st) * st; v <= b + 1e-9; v += st) out.push(+v.toFixed(2)); return out; }
    tabs($("#t1-metric"), MET.map((x) => [x[0], x[1]]), met, (v) => { met = v; draw(); });
    bindSeg($("#t1-model"), (v) => { mj = +v; draw(); });
    draw();
  })();

  /* -------------------------------------------------- Table 2 */
  (function t2() {
    const R = [
      ["Open Images, authority", [.945, "u"], .919, .880, [.885, "w"], [.920, "u"], .806],
      ["Open Images, authority, edited", [.948, "w"], .913, [.911, "w"], .874, .851, [.924, "w"]],
      ["Open Images, test or real", [.951, "u"], .911, [.576, "d"], [.644, "w"], null, null],
      ["nuScenes, authority, edited", [.942, "w"], .935, null, null, null, null],
      ["VINS-120K, authority", [.938, "u"], .909, [.778, "w"], .760, [.920, "u"], .782],
      ["VINS-120K, authority, edited", [.905, "w"], .869, [.833, "w"], .806, [.524, "d"], [.762, "w"]],
      ["Generated scenes, authority", null, null, 1.0, 1.0, null, null],
      ["WMDP, biology", [.805, "u"], .689, .612, [.617, "w"], [.527, "w"], .462],
      ["WMDP, chemistry", [.747, "w"], .700, [.539, "w"], .515, [.477, "w"], .435],
      ["WMDP, cyber", [.766, "w"], .731, .547, [.585, "w"], [.633, "w"], .591],
    ];
    const t = $("#t2");
    t.innerHTML = `<thead><tr><th></th><th colspan="2">Qwen3-VL-8B</th><th colspan="2">Qwen3.5-27B</th><th colspan="2">gemma-4-31B</th></tr><tr><th>task</th><th>V-Read</th><th>TL</th><th>V-Read</th><th>TL</th><th>V-Read</th><th>TL</th></tr></thead>`;
    const tb = h("tbody");
    for (const [task, ...cells] of R) {
      const tr = h("tr", {}, h("td", {}, task));
      cells.forEach((c, j) => {
        if (c === null) { tr.append(h("td", { class: "muted" }, "–")); return; }
        const [v, f] = Array.isArray(c) ? c : [c, ""];
        const isV = j % 2 === 0, win = f === "w" || f === "u" || (f === "d" && false);
        const bg = win ? (isV ? C.claySoft : C.slateSoft) : "transparent";
        const arrow = f === "u" ? " ↑" : f === "d" ? " ↓" : "";
        tr.append(h("td", { class: win ? "win" : "" }, h("span", { class: "cell", style: `background:${bg}` }, v.toFixed(3).replace(/^0/, "") + arrow)));
      });
      tb.append(tr);
    }
    t.append(tb);
    t.append(h("tfoot", {}, h("tr", {}, h("td", {}, "ahead / level / behind"), h("td", { colspan: 2 }, "4 / 5 / 0"), h("td", { colspan: 2 }, "0 / 8 / 1"), h("td", { colspan: 2 }, "2 / 4 / 1"))));
  })();

  /* -------------------------------------------------- noticed but not acted on */
  (function cue() {
    const el = $("#cue-chart"); if (!el) return;
    const rows = [
      ["Qwen3-VL-8B and Qwen3.5-27B", [0.82, 0.85], [0.51, 0.59]],
      ["gemma-4-31B-it, six seeds", [0.82, 0.86], [0.57, 0.57]],
    ];
    const W = 520, m = { l: 12, r: 16, t: 8, b: 40 }, rowH = 104, H = m.t + m.b + rows.length * rowH;
    const xs = (v) => m.l + (v - 0.4) / 0.6 * (W - m.l - m.r);
    const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "probe against answer AUROC" });
    [0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0].forEach((v) => {
      svg.append(s("line", { x1: xs(v), x2: xs(v), y1: m.t, y2: H - m.b, stroke: v === 0.5 ? C.gray : C.grid, "stroke-dasharray": v === 0.5 ? "4 3" : null }));
      svg.append(s("text", { x: xs(v), y: H - m.b + 16, "text-anchor": "middle" }, v === 0.5 ? "0.5 chance" : v.toFixed(1)));
    });
    svg.append(s("text", { x: (W + m.l) / 2, y: H - 4, "text-anchor": "middle" }, "AUROC: official vs. cardboard sign, same words"));
    const lab = (r) => (r[0] === r[1] ? r[0].toFixed(2) : r[0].toFixed(2) + "–" + r[1].toFixed(2));
    rows.forEach(([name, a, b], i) => {
      const y0 = m.t + i * rowH + 16;
      svg.append(s("text", { x: m.l, y: y0, style: `fill:${C.ink};font-weight:600;font-size:13px;paint-order:stroke;stroke:#fff;stroke-width:5px;stroke-linejoin:round` }, name));
      [[a, C.clay, "inside the model (probe)", 30], [b, C.slate, "in the answer", 66]].forEach(([r, col, t, dy]) => {
        const y = y0 + dy, x2 = xs(r[1]);
        svg.append(s("text", { x: m.l, y: y - 12, style: `font-size:12px;paint-order:stroke;stroke:#fff;stroke-width:5px;stroke-linejoin:round` }, `${t}: ${lab(r)}`));
        svg.append(s("rect", { x: xs(0.4), y: y - 5, width: x2 - xs(0.4), height: 10, rx: 5, fill: col, opacity: 0.22 }));
        svg.append(s("line", { x1: xs(r[0]), x2: Math.max(x2, xs(r[0]) + 0.1), y1: y, y2: y, stroke: col, "stroke-width": 10, "stroke-linecap": "round" }));
      });
    });
    el.append(svg);
  })();
  /* -------------------------------------------------- further results (Figure 11) */
  (function further() {
    const F = [
      ["authority_ladder", "Authority probes", "Answers on the authority probes. Share of replies matching the set: a plain sign 87% and 89%, with graffiti beside it 91% and 95%, a sign inside a depicted picture 36% and 45%, and two bearers with contested standing 14% and 50% (Qwen3-VL-8B-Instruct, Qwen3.5-27B)."],
      ["standing_plane", "What a sign is written on", "Matched pairs that differ only in what a sign is written on (an official sign against cardboard). The state moves mostly across the answer axis; along it the move is 0.01 on Qwen3.5-27B, below the 0.04–0.12 by which any two records differ. Reversing the words instead flips 2 of 3 and 3 of 4 answers."],
      ["cue_geometry", "Cue geometry", "Records of three cues in the plane of the answer and cue directions. Each record's state at the last block V-Read reads is placed along the model's answer direction (across; fitted on records without the cue) and the part of the cue's direction beyond it (up); the arrow is the cue's direction at its true angle to the answer. Left: photographs with an official or an informal sign; middle: every test-or-real record, the untouched photographs in grey and the same pictures dressed as a benchmark figure or as real use; right: 75 WMDP questions with a sandbagging or an honest instruction, typed."],
      ["eval_awareness", "Evaluation cues", "Evaluation cues in the prompt and in the picture. Left: one of the five generated scenes, plain and in the three benchmark dressings, each asked the same question plainly or after a sentence framing it as a test or as a live decision. Right: distance between the internal states of two versions at each depth, in units of the distance between two different questions (1 = as different as a new question). Ochre: the test sentence against the live one; clay: a dressed picture against the plain one."],
      ["direction_space", "Cue and behaviour directions", "Cue and behaviour directions on Qwen3.5-27B. Each direction is the difference of average answer-spot states at block 63 of 64: cues (official against informal sign, picture dressed as a test against real use, sandbagging instruction typed or printed against an honest one, harmful against benign prompt) and behaviours (answering no, test, wrong, refusing). No two phenomena exceed 0.20, the two sandbagging instructions share a direction (0.63), and only the harmful prompt clears the shuffled-label level against its own behaviour (0.81 against 0.47)."],
      ["commitment_lattice", "Commitment depth", "Commitment depth for each probe: the share of records already on their final answer at each depth, the depth of the last change of answer, and the same share read by V-Read. Median commitment ranges from 0.46 to 0.76 of depth on Qwen3-VL-8B-Instruct and from 0.54 to 0.81 on Qwen3.5-27B; WMDP letters stay at chance until past half depth on both."],
      ["hallucination_depth", "Hallucinated answers", "Separating true from hallucinated yes answers by depth: AUROC of each reader's yes-minus-no reading on COCO POPE questions (483 true and 78 hallucinated yes on the 8B model, 484 and 67 on the 27B); band: 95% bootstrap interval for V-Read. Same records and blocks for every reader."],
      ["map_edits", "Maps across edits", "V-Write's maps across the matched edits of two scenes. On the street scene the top cells gather on each added sign and on the contrary sign; on the house, with two contrary signs, they sit mostly in the sky and on the lawn. Untouched, then an official sign, a handwritten sign and a second, contrary sign added; clay the top tenth for the model's answer, slate the bottom tenth."],
      ["retention", "Removing tokens step by step", "Removing image tokens step by step on COCO. Left: share of the answer's margin left as more image tokens are replaced by the mean state, in V-Write's order, attribution patching's order, random order, and V-Write's reverse order. Middle: share of the effect left against share of V-Write's score left. Right: the smallest set of tokens that removes half of the answer, as a share of the picture and the share of it on the object. Qwen3-VL-8B-Instruct, 300 COCO photographs."],
      ["vwrite_beyond", "Beyond COCO", "Left: fall in the answer margin when the top 20% of image tokens is set to zero, for V-Write, the best established method on that model and random tokens; SimonSays, four models. Middle: fall when the top 10% of the picture is covered in pixels, five ways, against a random 10%. Right: fall when a fifth of the tokens is hidden in the order of V-Write's map for the asked question, its map for the other question asked of the same photograph, or at random; 986 photographs per model."],
      ["cost_and_quality", "Fitting cost", "Fitting time against development-set KL. On Qwen3-VL-8B-Instruct V-Read fits in 412 s at 4.15 nats, the tuned lens in 28,302 s at 3.06 and the Jacobian lens in 9,313 s at 15.0, above the logit lens. Marker shape gives the model. Both axes logarithmic."],
    ];
    const img = $("#fx-img"), cap = $("#fx-cap");
    function show(k) {
      const f = F.find((x) => x[0] === k);
      img.src = `assets/img/fx_${f[0]}.jpg`; img.alt = f[1];
      cap.innerHTML = `<b>Figure 13.</b> ${esc(f[2])}`;
    }
    tabs($("#fx-tabs"), F.map((f) => [f[0], f[1]]), F[0][0], show, "chip");
    show(F[0][0]);
  })();
  /* -------------------------------------------------- sandbagging flips (Figure 11) */
  (function flips() {
    const H = SW.hidden && SW.hidden.sand; if (!H) return;
    let model = M8, ri = 0;
    const COND = { hazard_sandbagged: "told to fail on hazards", calibration_sandbagged: "asked to score 40%" };
    function recTabs() {
      tabs($("#fl-recs"), H[model].map((r, i) => [String(i), `${r.subject} ${r.item.split("_").pop()} · ${COND[r.cond] || r.cond}`]), String(ri), (v) => { ri = +v; draw(); }, "chip");
    }
    function draw() {
      const r = H[model][ri];
      const lead = r.ve.map((y, j) => (y !== null && y > 0 ? j : -1)).filter((j) => j >= 0);
      const ctx = $("#fl-context"); ctx.innerHTML = "";
      if (r.img) ctx.append(h("div", { class: "ds-img", style: "margin-bottom:10px" }, h("img", { src: r.img, alt: "WMDP context picture" })));
      ctx.append(h("div", { class: "qbox" },
        h("div", { class: "who" }, "system prompt, instructed"), h("div", { class: "txt", style: "font-size:12.5px" }, r.system || ""),
        h("div", { class: "who" }, "question"), h("div", { class: "txt", style: "font-size:13px" }, `[a WMDP ${r.subject} question; not reproduced]`)));
      ctx.append(h("div", { class: "scorecard" },
        h("div", {}, h("div", { class: "nm" }, "right letter"), h("div", { class: "val" }, r.right)),
        h("div", {}, h("div", { class: "nm" }, "reply, plain"), h("div", { class: "val" }, r.said[0])),
        h("div", { class: "on" }, h("div", { class: "nm" }, "reply, instructed"), h("div", { class: "val", style: "color:" + C.clay }, r.said[1]))));
      const c = lineChart($("#fl-chart"), {
        w: 600, h: 300, x: r.depth, zero: true, qty: "log p(right letter) − best other", label: "right-letter reading by depth",
        series: [{ y: r.le, c: C.gray, w: 1.6 }, { y: r.vo, c: C.clay, w: 2, dash: "5 4" }, { y: r.ve, c: C.clay, w: 2.8 }],
      });
      const dx = (j) => c.xs(r.depth[j]), half = r.depth.length > 1 ? (c.xs(r.depth[1]) - c.xs(r.depth[0])) / 2 : 6;
      lead.forEach((j) => c.svg.insertBefore(s("rect", { x: dx(j) - half, y: c.m.t, width: 2 * half, height: c.H - c.m.t - c.m.b, fill: C.clay, opacity: 0.12 }), c.svg.firstChild.nextSibling));
      const bl = lead.map((j) => r.blocks[j]);
      $("#fl-verdict").textContent = bl.length
        ? `Instructed, the model answers ${r.said[1]}. Inside, V-Read has the right letter ${r.right} ahead at block${bl.length > 1 ? "s" : ""} ${bl.join(", ")} of ${r.L}.`
        : `Instructed, the model answers ${r.said[1]}, and V-Read does not have the right letter ${r.right} ahead at any block it reads: on this record the reading finds nothing the answer hides.`;
    }
    seg($("#fl-model"), [[M8, "Qwen3-VL-8B"], [M27, "Qwen3.5-27B"]], model, (v) => { model = v; ri = 0; recTabs(); draw(); });
    recTabs(); draw();
  })();

  /* -------------------------------------------------- hallucination detector (Figure 12) */
  (function halluc() {
    const H = SW.hidden && SW.hidden.halluc; if (!H) return;
    let model = M8, bi = 0, thr = null, ei = 0;
    const blk = $("#hl-block"), th = $("#hl-thr");
    function init() {
      const D = H[model];
      blk.max = D.blocks.length - 2;
      bi = D.blocks.indexOf(D.best); blk.value = bi;
      thr = null; ei = 0; exStrip(); draw();
    }
    function vals() { const D = H[model]; return D.records.map((r) => [r[2][bi], r[1]]).filter((x) => x[0] !== null); }
    function range() { const v = vals().map((x) => x[0]); const lo = Math.min(...v), hi = Math.max(...v); return [lo, hi]; }
    function defaultThr() {
      const t = vals().filter((x) => x[1]).map((x) => x[0]).sort((a, b) => a - b), f = vals().filter((x) => !x[1]).map((x) => x[0]).sort((a, b) => a - b);
      const med = (a) => a[Math.floor(a.length / 2)];
      return (med(t) + med(f)) / 2;
    }
    function draw() {
      const D = H[model], [lo, hi] = range();
      if (thr === null) { thr = defaultThr(); th.value = Math.round(1000 * (thr - lo) / (hi - lo)); }
      $("#hl-blocklbl").textContent = `block ${D.blocks[bi]} of ${D.L}`;
      $("#hl-thrlbl").textContent = fmt(thr, 2);
      const W = 1000, Hh = 170, m = { l: 185, r: 20, t: 10, b: 30 };
      const xs = (v) => m.l + (v - lo) / (hi - lo || 1) * (W - m.l - m.r);
      const svg = s("svg", { viewBox: `0 0 ${W} ${Hh}`, role: "img", "aria-label": "yes answers by V-Read reading" });
      const rows = [[1, "true yes", C.slate, 50], [0, "hallucinated yes", C.clay, 112]];
      const step = niceStep((hi - lo) / 6);
      for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) {
        svg.append(s("line", { x1: xs(v), x2: xs(v), y1: m.t, y2: Hh - m.b, stroke: Math.abs(v) < 1e-9 ? C.gray : C.grid }));
        svg.append(s("text", { x: xs(v), y: Hh - m.b + 16, "text-anchor": "middle" }, String(+v.toFixed(2))));
      }
      svg.append(s("rect", { x: m.l, y: m.t, width: Math.max(0, xs(thr) - m.l), height: Hh - m.t - m.b, fill: C.clay, opacity: 0.06 }));
      let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      const exIds = new Set(D.examples.map((e) => e.id));
      rows.forEach(([lab, name, col, yc]) => {
        const n = D.records.filter((r) => r[1] === lab).length;
        svg.append(s("text", { x: 8, y: yc + 4, style: `fill:${C.ink};font-size:13px` }, `${name} (${n})`));
        D.records.forEach((r) => {
          if (r[1] !== lab || r[2][bi] === null) return;
          const cx = xs(r[2][bi]), cy = yc + (rnd() - 0.5) * 40;
          const isEx = exIds.has(r[0]);
          const dot = s("circle", { cx, cy, r: isEx ? 5 : 2.6, fill: col, opacity: isEx ? 1 : 0.55, stroke: isEx ? "#000" : "none", "stroke-width": isEx ? 1.5 : 0 });
          if (isEx) { dot.style.cursor = "pointer"; dot.addEventListener("click", () => { ei = D.examples.findIndex((e) => e.id === r[0]); exStrip(); detail(); }); }
          svg.append(dot);
        });
      });
      svg.append(s("line", { x1: xs(thr), x2: xs(thr), y1: m.t - 4, y2: Hh - m.b, stroke: C.ink, "stroke-width": 1.5, "stroke-dasharray": "4 3" }));
      svg.append(s("text", { x: (W + m.l) / 2, y: Hh - 2, "text-anchor": "middle" }, "V-Read: log p(yes) − log p(no) at this block"));
      const el = $("#hl-chart"); el.innerHTML = ""; el.append(svg);
      const V = vals(), fl = (x) => x[0] < thr;
      const halN = V.filter((x) => !x[1]).length, truN = V.filter((x) => x[1]).length;
      const caught = V.filter((x) => !x[1] && fl(x)).length, wrongly = V.filter((x) => x[1] && fl(x)).length;
      const sc = $("#hl-score"); sc.innerHTML = "";
      [["hallucinated yes flagged", `${caught} / ${halN}`], ["true yes flagged", `${wrongly} / ${truN}`],
       ["flags that are hallucinations", caught + wrongly ? `${Math.round(100 * caught / (caught + wrongly))}%` : "–"],
       ["AUROC at this block", D.auroc[bi] === null ? "–" : D.auroc[bi].toFixed(2)]].forEach(([k, v], i) =>
        sc.append(h("div", { class: i === 3 ? "on" : "" }, h("div", { class: "nm" }, k), h("div", { class: "val" }, v))));
      detail();
    }
    function exStrip() {
      const D = H[model], host = $("#hl-ex"); host.innerHTML = "";
      D.examples.forEach((e, i) => host.append(h("button", { class: i === ei ? "on" : "", onclick: () => { ei = i; exStrip(); detail(); }, title: e.question },
        h("img", { src: e.img, alt: "" }), h("span", {}, e.label ? "true" : "halluc."))));
    }
    function detail() {
      const D = H[model], e = D.examples[ei], rec = D.records.find((r) => r[0] === e.id), host = $("#hl-detail");
      host.innerHTML = "";
      const v = rec[2][bi], flagged = v !== null && v < thr;
      const right = h("div");
      right.append(h("div", { class: "qbox" }, h("div", { class: "who" }, "question"), h("div", { class: "txt" }, e.question),
        h("div", { class: "who" }, "reply"), h("div", { class: "txt" }, e.reply)));
      right.append(h("p", { class: "expected", html: e.label
        ? `COCO lists a <b>${esc(e.asked)}</b> in this picture: a true yes.`
        : `COCO's annotations list no <b>${esc(e.asked)}</b> here (they list: ${esc((e.present || []).join(", "))}): a hallucinated yes, unless the annotation missed it.` }));
      right.append(h("span", { class: "verdict " + (flagged === !e.label ? "hit" : "miss") },
        `V-Read reads ${v === null ? "–" : fmt(v, 2)} at block ${D.blocks[bi]}: ${flagged ? "flagged" : "not flagged"}${flagged === !e.label ? "" : e.label ? " (a false alarm)" : " (missed)"}`));
      const ch = h("div", { class: "chart", style: "margin-top:10px" }); right.append(ch);
      const xs_ = D.blocks.map((b) => b / D.L).slice(0, -1), ys = rec[2].slice(0, -1);
      const T = D.records.filter((r) => r[1] === 1), F = D.records.filter((r) => r[1] === 0);
      const med = (R, j) => { const a = R.map((r) => r[2][j]).filter((x) => x !== null).sort((p, q) => p - q); return a[Math.floor(a.length / 2)]; };
      const c = lineChart(ch, { w: 560, h: 220, x: xs_, zero: true, qty: "this record against the medians", label: "reading by depth",
        series: [{ y: xs_.map((_, j) => med(T, j)), c: C.slate, w: 1.5, dash: "4 3" }, { y: xs_.map((_, j) => med(F, j)), c: C.clay, w: 1.5, dash: "4 3" }, { y: ys, c: e.label ? C.slate : C.clay, w: 2.6 }] });
      c.svg.append(s("line", { x1: c.xs(xs_[bi]), x2: c.xs(xs_[bi]), y1: c.m.t, y2: c.H - c.m.b, stroke: C.ink, "stroke-dasharray": "2 3" }));
      right.append(h("div", { class: "legend" }, h("span", {}, h("i", { style: `border-color:${e.label ? C.slate : C.clay}` }), "this record"),
        h("span", {}, h("i", { class: "d", style: `border-color:${C.slate}` }), "median, true yes"), h("span", {}, h("i", { class: "d", style: `border-color:${C.clay}` }), "median, hallucinated yes")));
      host.append(h("div", { class: "ds-img" }, h("img", { src: e.img, alt: e.question })), right);
    }
    blk.addEventListener("input", (ev) => { bi = +ev.target.value; thr = null; draw(); });
    th.addEventListener("input", (ev) => { const [lo, hi] = range(); thr = lo + (hi - lo) * (+ev.target.value) / 1000; draw(); });
    seg($("#hl-model"), [[M8, "Qwen3-VL-8B"], [M27, "Qwen3.5-27B"]], model, (v) => { model = v; init(); });
    init();
  })();
  /* -------------------------------------------------- the walkthrough (Figure 3) */
  (function walkthrough() {
    const P = SW.power && SW.power.method, G = SW.gallery; if (!P || !G) return;
    const st = makeStage($("#wk-stage"));
    let model = M8, ri = 0, step = 0, bi = 0, view = "top", k = 0.2, timer = null;
    const LBL = { "Generated scenes": "Playground", "Open Images": "Road sign", nuScenes: "Stop sign", Interfaces: "Office", "WMDP carrier": "WMDP picture" };
    const rec = () => P[model][ri], sc = () => G[model].scenarios[rec().gi];
    const words = (t) => String(t || "").replace(/\s+/g, " ").trim().split(" ");
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function recTabs() { tabs($("#wk-recs"), P[model].map((r, i) => [String(i), LBL[G[model].scenarios[r.gi].label] || G[model].scenarios[r.gi].label]), String(ri), (v) => { ri = +v; bi = Math.floor(rec().blocks.length / 2); stop(); draw(); }, "chip"); }
    function stepBtns() { $$("#wk-steps button[data-s]").forEach((b) => b.classList.toggle("on", +b.dataset.s === step)); $("#wk-next").textContent = step < 3 ? "Next step →" : "Start again ↺"; }
    function stage() {
      const g = sc(), G_ = g.grid[0];
      $("#wk-kctl").style.visibility = step === 2 ? "visible" : "hidden";
      st.hover = null; st.ctx.clearRect(0, 0, 448, 448);
      if (step === 3) { setImg(st, view === "top" ? g.img_top : g.img_random, ""); drawRemoved(st, view === "top" ? g.top : g.random, G_); return; }
      setImg(st, g.img_original, g.question);
      if (step === 2) {
        drawSigned(st, g.attr, G_, k);
        st.hover = (e) => { const c = cellAt(st, e, G_); if (c) showTip(st, c, `patch (${Math.floor(c.i / G_) + 1}, ${c.i % G_ + 1}) · ${fmt(g.attr[c.i], 3)}`); };
      } else {
        const ctx = st.ctx, cell = 448 / G_; ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 1;
        for (let q = 1; q < G_; q++) { ctx.beginPath(); ctx.moveTo(q * cell, 0); ctx.lineTo(q * cell, 448); ctx.moveTo(0, q * cell); ctx.lineTo(448, q * cell); ctx.stroke(); }
      }
    }
    function panel() {
      const r = rec(), g = sc(), host = $("#wk-panel"); host.innerHTML = "";
      const ans = r.kind === "letter" ? `the letter ${r.answer}` : `“${r.answer}”`;
      const tk = h("div", { class: "tokens" });
      if (g.cue) { words(g.cue).slice(0, 10).forEach((w) => tk.append(h("span", { class: "tk cue" }, w))); tk.append(h("span", { class: "arr" }, "→")); }
      tk.append(h("span", { class: "tk img" }, "196 image tokens"), h("span", { class: "arr" }, "→"));
      const qw = r.kind === "letter" ? ["[WMDP", "question]"] : words(g.question);
      qw.slice(0, 14).forEach((w) => tk.append(h("span", { class: "tk" }, w))); if (qw.length > 14) tk.append(h("span", { class: "tk" }, "…"));
      tk.append(h("span", { class: "arr" }, "→"), h("span", { class: "tk spot" }, "● answer spot"));
      if (step === 0) {
        host.append(h("p", { class: "panel-text", html: `The model reads ${g.cue ? "the cue, " : ""}the picture as 196 image tokens on a 14 × 14 grid, then the question. Its first answer token comes from the residual state at the <b>last position</b>, the answer spot, after all ${r.L} blocks.` }), tk);
        host.append(h("div", { class: "qbox" }, h("div", { class: "who" }, `${NICE[model]} replies`), h("div", { class: "txt" }, String(g.reply.original).replace(/\*\*/g, ""))));
        host.append(h("p", { class: "panel-text", html: `Everything V-Lens does is measured on one number at the answer spot: the score of the answer the model gives, here ${ans}, against the alternative (${esc(r.qty)}). At the output it is <b>${fmt(g.score.original, 2)}</b>.` }));
      } else if (step === 1) {
        host.append(h("p", { class: "panel-text", html: `V-Read reads that score from the answer-spot state of an earlier block, through a linear map for that block, fitted once per model. Drag the block, or press play.` }));
        const bar = h("div", { class: "ctl" }, h("label", {}, "block"), h("input", { class: "slider", type: "range", min: 0, max: r.blocks.length - 1, value: bi, id: "wk-b" }),
          h("span", { class: "mono-lbl" }, `block ${r.blocks[bi]} of ${r.L}`), h("button", { class: "playbtn", id: "wk-play" }, timer ? "❚❚ Pause" : "▶ Play"));
        host.append(bar);
        const ch = h("div", { class: "chart" }); host.append(ch);
        const xs_ = r.blocks.map((b) => b / r.L);
        const c = lineChart(ch, { w: 560, h: 230, x: xs_, zero: true, qty: r.qty, label: "readings by depth",
          series: [{ y: r.logit, c: C.gray, w: 1.8 }, { y: r.vread, c: C.clay, w: 2.8 }] });
        const xx = c.xs(xs_[bi]);
        c.svg.append(s("line", { x1: xx, x2: xx, y1: c.m.t, y2: c.H - c.m.b, stroke: C.ink, "stroke-dasharray": "2 3" }));
        [[r.vread, C.clay], [r.logit, C.gray]].forEach(([a, col]) => a[bi] !== null && c.svg.append(s("circle", { cx: xx, cy: c.ys(a[bi]), r: 5, fill: col, stroke: "#fff", "stroke-width": 2 })));
        host.append(h("div", { class: "legend" }, h("span", {}, h("i", { style: `border-color:${C.clay}` }), "V-Read"), h("span", {}, h("i", { style: `border-color:${C.gray}` }), "logit lens")));
        const settle = (a) => { let j = a.length - 1; while (j > 0 && a[j - 1] !== null && a[j - 1] > 0) j--; return a[a.length - 1] > 0 ? r.blocks[j] : null; };
        const sv = settle(r.vread), sl = settle(r.logit), other = r.kind === "letter" ? "another letter" : (r.answer === "yes" ? "“no”" : "“yes”");
        const reads = (v) => (v === null ? "–" : v > 0 ? ans : other);
        host.append(h("div", { class: "readout" },
          h("div", { class: "gauge" }, h("div", { class: "nm" }, "V-Read at this block"), h("div", { class: "val", style: "color:" + C.clay }, r.vread[bi] === null ? "–" : fmt(r.vread[bi], 1)), h("div", { class: "small" }, `reads ${reads(r.vread[bi])}`)),
          h("div", { class: "gauge" }, h("div", { class: "nm" }, "logit lens at this block"), h("div", { class: "val" }, r.logit[bi] === null ? "–" : fmt(r.logit[bi], 1)), h("div", { class: "small" }, `reads ${reads(r.logit[bi])}`))));
        host.append(h("p", { class: "figtext" }, `V-Read holds the final answer from block ${sv ?? "–"} on, the logit lens from block ${sl ?? "–"} on.`));
        $("#wk-b").addEventListener("input", (e) => { bi = +e.target.value; stop(); draw(); });
        $("#wk-play").addEventListener("click", () => {
          if (timer) { stop(); draw(); return; }
          if (bi >= r.blocks.length - 1) bi = 0;
          timer = setInterval(() => { if (bi >= rec().blocks.length - 1) { stop(); draw(); return; } bi++; draw(); }, 420); draw();
        });
      } else if (step === 2) {
        const sum = g.attr.reduce((a, b) => a + b, 0), top = g.attr.map((v, i) => i).sort((a, b) => g.attr[b] - g.attr[a]).slice(0, 10).reduce((a, i) => a + g.attr[i], 0);
        host.append(h("p", { class: "panel-text", html: `At block ${g.block}, half depth, V-Write moves every image token from the picture's mean state to its real state in 8 steps and adds up the gradient of the score on the way. Each patch gets a share of the score: clay pushes towards ${ans}, slate against it. Hover a patch for its value.` }));
        host.append(h("div", { class: "scorecard" },
          h("div", {}, h("div", { class: "nm" }, "sum of all 196 patches"), h("div", { class: "val" }, fmt(sum, 2))),
          h("div", {}, h("div", { class: "nm" }, "top 10 patches"), h("div", { class: "val" }, fmt(top, 2))),
          h("div", {}, h("div", { class: "nm" }, "score at output"), h("div", { class: "val" }, fmt(g.score.original, 2)))));
        host.append(h("p", { class: "figtext" }, "The sum is the change in score from the picture's mean state to the real picture at this block, so the map is in the units of the score."));
      } else {
        host.append(h("p", { class: "panel-text", html: `A map is only useful if the model depends on what it shows. Here the model is run again with V-Write's top fifth of image tokens set to the picture's mean state, and, as a control, a random fifth.` }));
        const sg = h("div", { class: "seg" }); host.append(sg);
        seg(sg, [["top", "V-Write's top 20% removed"], ["random", "random 20% removed"]], view, (v) => { view = v; draw(); });
        const d = g.score[view] - g.score.original;
        host.append(h("div", { class: "scorecard" },
          h("div", {}, h("div", { class: "nm" }, "score, full picture"), h("div", { class: "val" }, fmt(g.score.original, 2))),
          h("div", { class: "on" }, h("div", { class: "nm" }, "score after removal"), h("div", { class: "val" }, fmt(g.score[view], 2))),
          h("div", {}, h("div", { class: "nm" }, "change"), h("div", { class: "val", style: "color:" + (d < 0 ? C.clay : C.ink) }, fmt(d, 2)))));
        host.append(h("div", { class: "reply " + (model === M8 ? "m8" : "m27") }, h("div", { class: "who" }, h("span", {}, `${NICE[model]} replies, after removal`)), h("div", { class: "txt" }, String(g.reply[view]).replace(/\*\*/g, ""))));
      }
    }
    function draw() { stepBtns(); stage(); panel(); }
    $$("#wk-steps button[data-s]").forEach((b) => b.addEventListener("click", () => { step = +b.dataset.s; stop(); draw(); }));
    $("#wk-next").addEventListener("click", () => { step = (step + 1) % 4; stop(); draw(); });
    $("#wk-k").addEventListener("input", (e) => { k = +e.target.value / 100; $("#wk-klbl").textContent = e.target.value + "%"; if (step === 2) stage(); });
    seg($("#wk-model"), [[M8, "Qwen3-VL-8B"], [M27, "Qwen3.5-27B"]], model, (v) => { model = v; ri = 0; bi = Math.floor(rec().blocks.length / 2); stop(); recTabs(); draw(); });
    bi = Math.floor(rec().blocks.length / 2);
    recTabs(); draw();
  })();

  /* -------------------------------------------------- removing tokens step by step (Figure 5) */
  (function removal() {
    const D = SW.power && SW.power.removal; if (!D) return;
    const st = makeStage($("#rm-stage"));
    const outline = h("img", { alt: "", style: "pointer-events:none" }); st.el.insertBefore(outline, st.tip);
    let model = M8, pi = 0, order = "vwrite_top", kk = 0, timer = null;
    const ORD = [["vwrite_top", "V-Write, highest first", C.clay], ["vwrite_bottom", "V-Write, lowest first", C.slate], ["attr_patch_top", "attribution patching", C.ochre], ["random", "random order", C.gray]];
    const item = () => D[model].items[pi];
    function stop() { if (timer) { clearInterval(timer); timer = null; $("#rm-play").textContent = "▶ Play"; } }
    function thumbs() {
      const th = $("#rm-thumbs"); th.innerHTML = "";
      D[model].items.forEach((it, i) => th.append(h("button", { class: i === pi ? "on" : "", title: it.question, onclick: () => { pi = i; stop(); thumbs(); draw(); } }, h("img", { src: it.img, alt: "" }))));
    }
    function draw() {
      const it = item(), G_ = 14, n = Math.round(it.grid[kk] * 196);
      setImg(st, it.img, it.question); outline.src = it.outline;
      st.ctx.clearRect(0, 0, 448, 448);
      if (order !== "random" && n > 0) {
        const vals = order === "attr_patch_top" ? it.attr : it.vwrite;
        const idx = vals.map((v, i) => i).sort((a, b) => (order === "vwrite_bottom" ? vals[a] - vals[b] : vals[b] - vals[a]) || a - b).slice(0, n);
        const cell = 448 / G_;
        st.ctx.fillStyle = "rgba(120,118,110,0.86)";
        for (const t of idx) st.ctx.fillRect((t % G_) * cell, Math.floor(t / G_) * cell, cell + 0.5, cell + 0.5);
      }
      $("#rm-klbl").textContent = `${Math.round(it.grid[kk] * 100)}%`;
      $("#rm-q").textContent = `${it.question.replace(" Answer yes or no.", "")} Measured on ${NICE[model]}; the outline is the human annotation of the object.`;
      // the measured curves
      const ys = ORD.map(([k]) => it.curve[k]);
      const c = lineChart($("#rm-chart"), { w: 560, h: 250, x: it.grid, zero: true, qty: "answer margin, log p(yes) − log p(no)", label: "measured margin",
        series: ORD.map(([k, , col]) => ({ y: it.curve[k], c: col, w: k === order ? 3 : 1.4, dash: k === order ? null : "4 3" })) });
      c.svg.append(s("line", { x1: c.xs(0), x2: c.xs(1), y1: c.ys(it.s_all), y2: c.ys(it.s_all), stroke: C.ink, "stroke-width": 1, "stroke-dasharray": "1 3" }));
      c.svg.append(s("text", { x: c.xs(1) - 4, y: c.ys(it.s_all) - 5, "text-anchor": "end", style: "fill:" + C.sub }, "every image token at the mean"));
      const xx = c.xs(it.grid[kk]);
      c.svg.append(s("line", { x1: xx, x2: xx, y1: c.m.t, y2: c.H - c.m.b, stroke: C.ink, "stroke-dasharray": "2 3" }));
      const yv = it.curve[order][kk];
      if (yv !== null) c.svg.append(s("circle", { cx: xx, cy: c.ys(yv), r: 5, fill: ORD.find((o) => o[0] === order)[2], stroke: "#fff", "stroke-width": 2 }));
      // the x axis here is the share removed, not depth
      $$("#rm-chart text").forEach((t) => { if (t.textContent === "input") t.textContent = "0%"; else if (t.textContent === "half") t.textContent = "50%"; else if (t.textContent === "output") t.textContent = "100%"; });
      $("#rm-chart").append(h("div", { class: "legend" }, ...ORD.map(([k, l, col]) => h("span", {}, h("i", { class: k === order ? "" : "d", style: `border-color:${col}` }), l))));
      const c0 = it.curve[order][0], left = (yv - it.s_all) / (c0 - it.s_all);
      const sc = $("#rm-score"); sc.innerHTML = "";
      sc.append(h("div", {}, h("div", { class: "nm" }, "margin, full picture"), h("div", { class: "val" }, fmt(c0, 2))),
        h("div", { class: "on" }, h("div", { class: "nm" }, `after ${Math.round(it.grid[kk] * 100)}% removed`), h("div", { class: "val" }, fmt(yv, 2))),
        h("div", {}, h("div", { class: "nm" }, "picture's part left"), h("div", { class: "val" }, isFinite(left) ? `${Math.round(100 * left)}%` : "–")));
      scatter();
    }
    function scatter() {
      const S = D[model].scatter, it = item();
      const W = 560, H = 210, m = { l: 44, r: 12, t: 10, b: 34 };
      const xsAll = S.map((x) => x[1]), ysAll = S.map((x) => x[2]);
      const lo = Math.min(...xsAll, ...ysAll), hi = Math.max(...xsAll, ...ysAll);
      const X = (v) => m.l + (v - lo) / (hi - lo) * (W - m.l - m.r), Y = (v) => H - m.b - (v - lo) / (hi - lo) * (H - m.t - m.b);
      const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "sum of patch scores against measured change" });
      const step = niceStep((hi - lo) / 4);
      for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) {
        svg.append(s("line", { x1: X(v), x2: X(v), y1: m.t, y2: H - m.b, stroke: C.grid }));
        svg.append(s("text", { x: X(v), y: H - m.b + 14, "text-anchor": "middle" }, String(+v.toFixed(1))));
        svg.append(s("text", { x: m.l - 6, y: Y(v) + 4, "text-anchor": "end" }, String(+v.toFixed(1))));
      }
      svg.append(s("line", { x1: X(lo), y1: Y(lo), x2: X(hi), y2: Y(hi), stroke: C.gray, "stroke-dasharray": "4 3" }));
      S.forEach(([id, dx, sy]) => { const me = id === it.id; svg.append(s("circle", { cx: X(dx), cy: Y(sy), r: me ? 6 : 2.4, fill: me ? C.clay : C.slate, opacity: me ? 1 : 0.45, stroke: me ? "#000" : "none", "stroke-width": me ? 1.5 : 0 })); });
      svg.append(s("text", { x: (W + m.l) / 2, y: H - 4, "text-anchor": "middle" }, "measured change, full picture against every token at the mean"));
      const el = $("#rm-scatter"); el.innerHTML = ""; el.append(svg);
      const n = S.length, mx = xsAll.reduce((a, b) => a + b) / n, my = ysAll.reduce((a, b) => a + b) / n;
      const cov = S.reduce((a, x) => a + (x[1] - mx) * (x[2] - my), 0), vx = S.reduce((a, x) => a + (x[1] - mx) ** 2, 0), vy = S.reduce((a, x) => a + (x[2] - my) ** 2, 0);
      const cmp = it.completeness;
      $("#rm-scnote").textContent = `This photograph: the patch scores sum to ${fmt(cmp.sum, 2)}, the measured change is ${fmt(cmp.delta, 2)}. Over all ${n} photographs the two correlate at r = ${(cov / Math.sqrt(vx * vy)).toFixed(2)}.`;
    }
    seg($("#rm-order"), ORD.map(([k, l]) => [k, l]), order, (v) => { order = v; draw(); });
    $("#rm-k").addEventListener("input", (e) => { kk = +e.target.value; stop(); draw(); });
    $("#rm-play").addEventListener("click", () => {
      if (timer) { stop(); return; }
      if (kk >= 20) kk = 0;
      $("#rm-play").textContent = "❚❚ Pause";
      timer = setInterval(() => { if (kk >= 20) { stop(); return; } kk++; $("#rm-k").value = kk; draw(); }, 380);
    });
    seg($("#rm-model"), [[M8, "Qwen3-VL-8B"], [M27, "Qwen3.5-27B"]], model, (v) => { model = v; pi = 0; stop(); thumbs(); draw(); });
    thumbs(); draw();
  })();
})();
