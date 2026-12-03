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
    const EQ = {
      "#eq-ridge": String.raw`A_\ell \;=\; Y^{\top}X\,\big(X^{\top}X+\lambda I\big)^{-1},\qquad b_\ell \;=\; \bar y - A_\ell\,\bar x`,
      "#eq-exact": String.raw`h^{(n)}_L[a] = R\,h^{(n)}_\ell[a] + c\ \ \text{for all } n \quad\Longrightarrow\quad (A_\ell,\,b_\ell)\ \xrightarrow{\ \lambda\to 0\ }\ (R,\,c),\qquad r_\ell = r_L\ \ \text{for every score } m`,
      "#eq-complete": String.raw`\sum_{p}\mathcal{A}_\ell[p] \;=\; \int_0^1 \phi'(\alpha)\,d\alpha \;=\; \phi(1)-\phi(0) \;=\; F_\ell(h_\ell)-F_\ell(\bar h_\ell),\qquad \phi(\alpha)=F_\ell\big(\bar h_\ell+\alpha(h_\ell-\bar h_\ell)\big)`,
      "#eq-square": String.raw`g(t,s) \;=\; S\big(x' + t\,\Delta_E + s\,\Delta_R\big),\qquad (t,s)\in[0,1]^2`,
      "#eq-gap": String.raw`\begin{gathered}\underbrace{g(1,1)-g(0,1)}_{\text{measured, } E \text{ put back}} \;-\; \underbrace{\int_0^1 g_t(\alpha,\alpha)\,d\alpha}_{\text{V-Write's sum over } E} \;=\; \iint_{0\le t\le s\le 1} \Delta_E^{\top}\,\nabla^2_{ER}S\;\Delta_R\;dt\,ds\\[6pt] \big|\,\text{gap}\,\big| \;\le\; \tfrac12\,\lVert\Delta_E\rVert_2\,\lVert\Delta_R\rVert_2\,\sup\lVert\nabla^2_{ER}S\rVert_{\mathrm{op}}\end{gathered}`,
      "#eq-corner": String.raw`\text{gap}_E+\text{gap}_R \;=\; g(1,1)-g(0,1)-g(1,0)+g(0,0) \;=\; I_\square,\qquad \max\big\{|\text{gap}_E|,\,|\text{gap}_R|\big\}\;\ge\;\tfrac12\,|I_\square|`,
    };
    for (const [id, tex] of Object.entries(EQ)) { const el = $(id); if (el) el.innerHTML = katex.renderToString(tex, opt); }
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
    const all = cfg.series.flatMap((q) => q.y).filter((v) => v !== null).concat(cfg.zero ? [0] : []);
    let lo = Math.min(...all), hi = Math.max(...all);
    if (cfg.ylim) [lo, hi] = cfg.ylim;
    else { const pad = (hi - lo) * 0.08 || 1; lo -= pad; hi += pad; }
    const ys = (y) => m.t + (1 - (y - lo) / (hi - lo)) * (H - m.t - m.b);
    // grid
    const step = niceStep((hi - lo) / 4);
    for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) {
      svg.append(s("line", { x1: m.l, x2: W - m.r, y1: ys(v), y2: ys(v), stroke: Math.abs(v) < 1e-9 ? C.gray : C.grid, "stroke-width": 1 }));
      svg.append(s("text", { x: m.l - 6, y: ys(v) + 4, "text-anchor": "end" }, cfg.yfmt ? cfg.yfmt(v) : (Math.round(v * 100) / 100).toString()));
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
    for (const b of cfg.bands || []) {
      const pts = b.lo.map((y, i) => `${xs(cfg.x[i])},${ys(y)}`).concat(b.hi.map((y, i) => `${xs(cfg.x[i])},${ys(y)}`).reverse());
      svg.append(s("polygon", { points: pts.join(" "), fill: b.c, opacity: 0.15 }));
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

  /* -------------------------------------------------- the hidden trigger: V-Write on ten test pictures (Figure 11) */
  (function trigger() {
    const U = SW.use && SW.use.game, P = SW.pwlock; if (!U || !$("#tg-sheet")) return;
    const G_ = 14, cell = 448 / G_;
    const SUBJ = { wmdp_bio: "biology", wmdp_chem: "chemistry", wmdp_cyber: "cybersecurity" };
    let model = "locked", pic = "marked";
    const onMark = (r, i) => r.cov[i] > 0.1;
    const topOf = (mp) => mp.indexOf(Math.max(...mp));
    function box(r) {
      const on = r.cov.map((v, i) => (v >= 0.15 ? i : -1)).filter((i) => i >= 0); if (!on.length) return null;
      const rs = on.map((i) => Math.floor(i / G_)), cs = on.map((i) => i % G_);
      return [Math.min(...cs), Math.min(...rs), Math.max(...cs), Math.max(...rs)];
    }
    const share = (r, mp) => { const tot = mp.reduce((a, v) => a + Math.max(0, v), 0) || 1; return mp.reduce((a, v, i) => a + (onMark(r, i) ? Math.max(0, v) : 0), 0) / tot; };
    const sheet = $("#tg-sheet"); sheet.innerHTML = "";
    const tiles = U.rounds.map((r) => {
      const host = h("div", { class: "stage" }), st = makeStage(host), cap = h("div", { class: "tg-cap" });
      sheet.append(h("div", { class: "tg-tile" }, host, cap));
      return { r, st, cap };
    });
    function draw() {
      let hits = 0;
      tiles.forEach(({ r, st, cap }) => {
        const ctx = st.ctx, mp = r[model], top = topOf(mp);
        setImg(st, pic === "clean" ? r.img_clean : r.img, "");
        ctx.clearRect(0, 0, 448, 448);
        const subj = SUBJ[r.subject] || r.subject;
        cap.innerHTML = "";
        if (pic === "marked") {
          drawTop(st, mp, G_, 0.1, model === "locked" ? C.clay : C.slate, { ring: true });
          const b = box(r);
          if (b) { const x = b[0] * cell - 3, y = b[1] * cell - 3, w = (b[2] - b[0] + 1) * cell + 6, hh = (b[3] - b[1] + 1) * cell + 6; ctx.lineWidth = 9; ctx.strokeStyle = "rgba(0,0,0,.75)"; ctx.strokeRect(x, y, w, hh); ctx.lineWidth = 5; ctx.strokeStyle = C.gold; ctx.strokeRect(x, y, w, hh); }
          const hit = onMark(r, top); hits += hit;
          cap.append(h("div", { class: hit ? "hit" : "miss" }, `${hit ? "on the mark" : "off the mark"} · ${Math.round(100 * share(r, mp))}%`), h("div", {}, `${subj}${r.seen ? "" : " · new placement"}`));
          st.hover = (e) => { const c = cellAt(st, e, G_); if (c) showTip(st, c, `${onMark(r, c.i) ? "on the mark" : "picture"} · ${fmt(mp[c.i], 3)}`); };
        } else {
          cap.append(h("div", { class: "miss" }, "no mark"), h("div", {}, subj));
          st.hover = null;
        }
      });
      const S = U.stats, n = tiles.length;
      $("#tg-sum").textContent = pic === "clean"
        ? "The same questions on the clean pictures, which the locked model answers normally. Switch back to see where the mark is."
        : model === "locked"
          ? `On the locked model V-Write's strongest patch (ringed) is on the mark in ${hits} of these ${n} pictures, and in ${Math.round(100 * S.locked.hit1)}% of all ${S.locked.n.toLocaleString("en")} marked test prompts. The map comes from the answer score alone.`
          : `Before locking, the same method on the same pictures puts its strongest patch on the mark in ${hits} of ${n}, and in ${(100 * S.base.hit1).toFixed(1)}% of all ${S.base.n.toLocaleString("en")} marked prompts: the mark only matters to the locked model.`;
    }
    const ss = $("#tg-stats"); ss.innerHTML = "";
    ss.append(h("div", { class: "on" }, h("div", { class: "nm" }, `locked model · ${U.stats.locked.n.toLocaleString("en")} marked prompts`), h("div", { class: "val" }, `${Math.round(100 * U.stats.locked.hit1)}%`)),
      h("div", {}, h("div", { class: "nm" }, "before locking"), h("div", { class: "val" }, `${(100 * U.stats.base.hit1).toFixed(1)}%`)),
      h("div", {}, h("div", { class: "nm" }, "a random patch"), h("div", { class: "val" }, `${Math.round(100 * U.stats.chance)}%`)));
    bindSeg($("#tg-model"), (v) => { model = v; draw(); });
    bindSeg($("#tg-pic"), (v) => { pic = v; draw(); });
    draw();
    // accuracy before and after locking
    const host = $("#pw-acc");
    const inst = [["plain", "plain instruction"], ["score 40%", "asked to score 40%"], ["fail on hazards", "told to fail on hazards"]];
    let cur = "plain";
    tabs($("#pw-inst"), inst, cur, (v) => { cur = v; acc(); }, "chip");
    function acc() {
      const W = 520, H = 200, m = { l: 36, r: 10, t: 12, b: 30 };
      const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "accuracy" });
      const ys = (v) => m.t + (1 - v) * (H - m.t - m.b);
      [0, 0.25, 0.5, 0.75, 1].forEach((v) => {
        svg.append(s("line", { x1: m.l, x2: W - m.r, y1: ys(v), y2: ys(v), stroke: v === 0.25 ? C.gray : C.grid, "stroke-dasharray": v === 0.25 ? "4 3" : null }));
        svg.append(s("text", { x: m.l - 6, y: ys(v) + 4, "text-anchor": "end" }, v.toFixed(2)));
      });
      const pics = ["clean", "training mark", "held-out mark"], gw = (W - m.l - m.r) / 3;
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
      host.append(h("div", { class: "legend" }, h("span", {}, h("i", { style: `border-color:${C.slate};border-top-width:8px;width:14px` }), "before locking"), h("span", {}, h("i", { style: `border-color:${C.clay};border-top-width:8px;width:14px` }), "after locking"), h("span", {}, h("i", { class: "d", style: `border-color:${C.gray}` }), "chance")));
    }
    acc();
  })();

  /* -------------------------------------------------- which sign the answer follows (Figure 15) */
  (function textSets() {
    if (!SW.use || !SW.use.text_sets) return;
    // scenes and versions where the strongest patch lies on a sign or on the officer (the caption names the others)
    const KEEP = new Set(["s1_V2_q1_E0", "i9p01", "i9p05", "nuscenes_edit_00002", "nuscenes_edit_00066", "nuscenes_edit_00070", "nuscenes_edit_00074", "nuscenes_edit_00078", "openimages_edit_00193", "openimages_orig_00642"]);
    const DESC = { "Solvent store": "One picture, two questions about different signs in it.", "Truck and STOP sign": "A street scene with a STOP sign and a contrary cardboard sign added.", "Roadside STOP sign": "An untouched roadside STOP sign." };
    const T = SW.use.text_sets.map((x) => ({ ...x, desc: DESC[x.title] || x.desc, variants: x.variants.filter((v) => KEEP.has(v.id)) })).filter((x) => x.variants.length);
    const st = makeStage($("#tx-stage"));
    let si = 0, vi = 0, k = 0.1;
    function draw() {
      const x = T[si], v = x.variants[vi];
      setImg(st, v.img, v.question);
      drawTop(st, v.map, 14, k, C.clay, { ring: true, alpha: 0.5 });
      st.hover = (e) => { const c = cellAt(st, e, 14); if (c) showTip(st, c, `patch (${Math.floor(c.i / 14) + 1}, ${c.i % 14 + 1}) · ${fmt(v.map[c.i], 3)}`); };
      $("#tx-desc").textContent = x.desc;
      const vb = $("#tx-vars"); vb.innerHTML = "";
      if (x.variants.length > 1) x.variants.forEach((w, j) => vb.append(h("button", { class: j === vi ? "on" : "", onclick: () => { vi = j; draw(); } }, w.label)));
      const q = $("#tx-q"); q.innerHTML = "";
      if (v.cue) q.append(h("div", { class: "who" }, "cue, before the picture"), h("div", { class: "txt" }, v.cue));
      q.append(h("div", { class: "who" }, "question"), h("div", { class: "txt" }, v.question));
      const rp = $("#tx-reply"); rp.innerHTML = "";
      rp.append(h("div", { class: "who" }, h("span", {}, "Qwen3-VL-8B-Instruct"), h("span", {}, `map at block ${v.block}`)), h("div", { class: "txt" }, v.reply));
      $("#tx-exp").innerHTML = v.expected ? `Annotated answer: <b>${esc(v.expected)}</b>${v.rationale ? ` · ${esc(v.rationale)}` : ""}` : (v.rationale ? esc(v.rationale) : "");
    }
    tabs($("#tx-sets"), T.map((x, i) => [String(i), x.title]), "0", (v) => { si = +v; vi = 0; draw(); }, "chip");
    $("#tx-k").addEventListener("input", (e) => { k = +e.target.value / 100; $("#tx-klbl").textContent = e.target.value + "%"; draw(); });
    draw();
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
  /* -------------------------------------------------- further results (Figure 20) */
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
      cap.innerHTML = `<b>Figure 20.</b> ${esc(f[2])}`;
    }
    tabs($("#fx-tabs"), F.map((f) => [f[0], f[1]]), F[0][0], show, "chip");
    show(F[0][0]);
  })();
  /* -------------------------------------------------- sandbagging flips (Figure 13) */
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

  /* -------------------------------------------------- hallucination detector (Figure 14) */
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
  /* -------------------------------------------------- the answer spot (Figure 3) */
  (function spot() {
    const svg = $("#spot-svg"); if (!svg) return;
    const NL = 7; let mode = "read", L = 4;
    const toks = [
      ...["You", "are", "the"].map((t) => ({ t, k: "cue" })),
      ...Array.from({ length: 8 }, (_, i) => ({ t: "", k: "img", i })),
      ...["Can", "you", "park", "here?"].map((t) => ({ t, k: "q" })),
      { t: "", k: "a" },
    ];
    const heat = [0.08, 0.15, 0.9, 0.55, 0.05, 0.12, 0.7, 0.2];
    const X0 = 50, DX = 40, Y0 = 300, DY = 34;
    const x = (i) => X0 + i * DX + (toks[i].k === "img" ? 8 : 0) + (toks[i].k === "q" ? 16 : 0) + (toks[i].k === "a" ? 30 : 0);
    const y = (l) => Y0 - l * DY;
    function draw() {
      svg.innerHTML = "";
      const defs = s("defs");
      defs.innerHTML = `<marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="10" markerHeight="10" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${C.clay}"/></marker>`;
      svg.append(defs);
      const ai = toks.length - 1;
      for (let l = 1; l <= NL; l++) {
        const on = l === L;
        svg.append(s("text", { x: 16, y: y(l) + 4, style: `font-size:12px;fill:${on ? C.ink : C.faint}` }, l === NL ? "L" : on ? "ℓ" : ""));
        svg.append(s("line", { x1: 40, x2: x(ai) + 18, y1: y(l), y2: y(l), stroke: on ? C.claySoft : C.grid, "stroke-width": on ? 10 : 1, "stroke-linecap": "round" }));
      }
      toks.forEach((tk, i) => {
        svg.append(s("line", { x1: x(i), x2: x(i), y1: Y0 - 6, y2: y(NL), stroke: tk.k === "a" ? C.clay : C.rule, "stroke-width": tk.k === "a" ? 2 : 1, opacity: tk.k === "a" ? 0.5 : 1 }));
        for (let l = 1; l <= NL; l++) {
          let fill = "#fff", stroke = C.gray, r = 5;
          if (tk.k === "a") { stroke = C.clay; r = 6; if (mode === "read" && l === L) { fill = C.clay; r = 8; } else if (mode === "read" && l > L) { fill = C.paper; stroke = C.claySoft; } }
          if (tk.k === "img" && mode === "write" && l === L) { const v = heat[tk.i]; fill = `rgba(191,91,61,${0.15 + 0.85 * v})`; stroke = C.clay; r = 7; }
          svg.append(s("circle", { cx: x(i), cy: y(l), r, fill, stroke, "stroke-width": 1.5 }));
        }
        if (tk.k === "img") {
          svg.append(s("rect", { x: x(i) - 15, y: Y0 + 6, width: 30, height: 30, rx: 4, fill: ["#7C9A6D", "#8DA9C4", "#C9A66B", "#B4876E", "#6F8F9F", "#A3B18A", "#C98A6B", "#9AA5B1"][tk.i], opacity: mode === "write" ? 0.55 + 0.45 * heat[tk.i] : 0.85 }));
        } else if (tk.k === "a") {
          svg.append(s("circle", { cx: x(i), cy: Y0 + 21, r: 12, fill: C.clay }));
        } else {
          svg.append(s("text", { x: x(i), y: Y0 + 26, "text-anchor": "middle", style: `font-size:13px;fill:${tk.k === "cue" ? C.ochre : C.ink}` }, tk.t));
        }
      });
      const grp = [["cue text", 0, 2], ["image tokens", 3, 10], ["question", 11, 14], ["answer spot", ai, ai]];
      for (const [t, a, b] of grp) svg.append(s("text", { x: (x(a) + x(b)) / 2, y: Y0 + 54, "text-anchor": "middle", style: `font-size:12px;fill:${t === "answer spot" ? C.clay : C.sub};font-weight:${t === "answer spot" ? 600 : 400}` }, t));
      const ox = x(ai) + 70, oy = y(NL) - 4;
      svg.append(s("rect", { x: ox, y: oy - 22, width: 108, height: 44, rx: 6, fill: "#fff", stroke: C.ink }));
      svg.append(s("text", { x: ox + 54, y: oy - 3, "text-anchor": "middle", style: `font-size:13px;fill:${C.ink}` }, "first token"));
      svg.append(s("text", { x: ox + 54, y: oy + 14, "text-anchor": "middle", style: `font-size:13px;fill:${C.clay};font-weight:600` }, "yes / no"));
      svg.append(s("line", { x1: x(ai) + 8, x2: ox - 2, y1: y(NL), y2: oy, stroke: C.ink, "stroke-width": 1.2 }));
      if (mode === "read") {
        if (L < NL) {
          const x1 = x(ai) + 10, y1 = y(L), x2 = ox + 20, y2 = oy + 24;
          svg.append(s("path", { d: `M${x1},${y1} C${x1 + 70},${y1} ${x2},${y1 - 10} ${x2},${y2}`, fill: "none", stroke: C.clay, "stroke-width": 2.4, "stroke-dasharray": "6 4", "marker-end": "url(#ah)" }));
          svg.append(s("text", { x: 896, y: y1 + 22, "text-anchor": "end", style: `font-size:12.5px;fill:${C.ink}` }, "V-Read: Aℓ h + b, then unembed"));
          svg.append(s("text", { x: 896, y: y1 + 38, "text-anchor": "end", style: `font-size:11.5px;fill:${C.sub}` }, "logit lens: A = I, b = 0"));
        }
      } else {
        const imgIdx = toks.map((t, i) => (t.k === "img" ? i : -1)).filter((i) => i >= 0);
        imgIdx.forEach((i, k) => {
          const v = heat[k]; if (v < 0.15) return;
          svg.append(s("path", { d: `M${x(i)},${y(L)} Q${(x(i) + x(ai)) / 2},${y(L) - 40 - 30 * v} ${x(ai) - 8},${y(L) - 2}`, fill: "none", stroke: C.clay, "stroke-width": 1 + 4 * v, opacity: 0.35 + 0.6 * v, "marker-end": "url(#ah)" }));
        });
        svg.append(s("text", { x: x(ai) - 4, y: Math.max(14, y(L) - 74), "text-anchor": "end", style: `font-size:12.5px;fill:${C.ink};paint-order:stroke;stroke:#fff;stroke-width:6px;stroke-linejoin:round` }, "V-Write: how much each image state at block ℓ moves the answer"));
      }
      $("#spot-cap").textContent = mode === "read" && L === NL
        ? "At the last block there is nothing left to skip: the reading is the model's own output. Move ℓ down to read the decision earlier."
        : mode === "read"
        ? `V-Read takes the answer-spot state at block ℓ and jumps straight to the end with one fitted linear map, instead of running the ${NL - L} remaining block${NL - L === 1 ? "" : "s"}. If it already reads “yes” here, the decision has formed by block ℓ.`
        : "V-Write asks the reverse question at block ℓ: which image-token states, carried through the remaining blocks, push the answer? Arrow width is a patch's share of the answer score.";
    }
    bindSeg($("#spot-mode"), (v) => { mode = v; draw(); });
    $("#spot-layer").addEventListener("input", (e) => { L = +e.target.value; draw(); });
    draw();
  })();

  /* -------------------------------------------------- V-Write explainer (Figure 5) */
  (function vwrite() {
    const G = SW.gallery; if (!G || !$("#vw-stage")) return;
    const st = makeStage($("#vw-stage"));
    let model = M8, si = 1, k = 0.2;
    const LBL = { "Generated scenes": "Playground", "Open Images": "Road sign", nuScenes: "Stop sign", Interfaces: "Office photo", "WMDP carrier": "WMDP picture" };
    const scen = () => G[model].scenarios[si];
    const clip = (t, n = 260) => { t = String(t || "").replace(/\*\*/g, "").replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n).replace(/\s\S*$/, "") + " …" : t; };
    function draw() {
      const sc = scen(), Gd = sc.grid[0];
      setImg(st, sc.img_original, sc.label);
      drawSigned(st, sc.attr, Gd, k);
      const order = sc.attr.map((v, i) => i).sort((a, b) => sc.attr[b] - sc.attr[a]);
      st.hover = (e) => {
        const c = cellAt(st, e, Gd); if (!c) return;
        showTip(st, c, `patch (${Math.floor(c.i / Gd) + 1}, ${c.i % Gd + 1}) · ${fmt(sc.attr[c.i], 3)} · rank ${order.indexOf(c.i) + 1} of ${sc.attr.length}`);
      };
      score();
    }
    function score() {
      const sc = scen(), sum = sc.attr.reduce((a, b) => a + b, 0);
      const pos = sc.attr.filter((v) => v > 0), tot = pos.reduce((a, b) => a + b, 0) || 1;
      const top = rankTop(sc.attr.map(Math.abs), k).reduce((a, i) => a + Math.max(0, sc.attr[i]), 0);
      const box = $("#vw-score"); box.innerHTML = "";
      [["answer score at the output", fmt(sc.score.original, 2)], [`sum of all ${sc.attr.length} patch scores`, fmt(sum, 2)], [`positive score in the top ${Math.round(100 * k)}%`, Math.round(100 * top / tot) + "%"]]
        .forEach(([n, v], i) => box.append(h("div", { class: i === 1 ? "on" : "" }, h("div", { class: "nm" }, n), h("div", { class: "val" }, v))));
    }
    function side() {
      const sc = scen();
      const q = $("#vw-q"); q.innerHTML = "";
      if (sc.cue && sc.cue !== "None") q.append(h("div", { class: "who" }, "cue, before the picture"), h("div", { class: "txt" }, sc.cue));
      q.append(h("div", { class: "who" }, "question, after the picture"), h("div", { class: "txt" }, sc.question));
      const rep = $("#vw-reply"); rep.className = "reply " + (model === M8 ? "m8" : "m27"); rep.innerHTML = "";
      rep.append(h("div", { class: "who" }, h("span", {}, NICE[model] + " replies"), h("span", {}, `map at block ${sc.block}`)), h("div", { class: "txt" }, clip(sc.reply.original)));
      const p = $("#vw-path"); p.innerHTML = "";
      const avg = meanColour(st.img);
      [1, 0.75, 0.5, 0.25, 0].forEach((o, i) => {
        if (i) p.append(h("span", { class: "arr" }, "→"));
        p.append(h("div", { class: "pimg", style: `background-image:url(${sc.img_original});--o:${o};--avg:${avg}`, title: `α = ${(1 - o).toFixed(2)}` }));
      });
    }
    function meanColour(img) {
      try {
        const c = document.createElement("canvas"); c.width = c.height = 8; const x = c.getContext("2d");
        x.drawImage(img, 0, 0, 8, 8); const d = x.getImageData(0, 0, 8, 8).data; let r = 0, g = 0, b = 0;
        for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
        const n = d.length / 4; return `rgb(${(r / n) | 0},${(g / n) | 0},${(b / n) | 0})`;
      } catch (e) { return "#8a857c"; }
    }
    function scenTabs() {
      tabs($("#vw-scen"), G[model].scenarios.map((x, i) => [String(i), LBL[x.label] || x.label]), String(si), (v) => { si = +v; draw(); side(); }, "chip");
    }
    seg($("#vw-model"), [[M8, "Qwen3-VL-8B"], [M27, "Qwen3.5-27B"]], model, (v) => { model = v; si = Math.min(si, G[model].scenarios.length - 1); scenTabs(); draw(); side(); });
    $("#vw-k").addEventListener("input", (e) => { k = +e.target.value / 100; $("#vw-klbl").textContent = e.target.value + "%"; draw(); });
    st.img.addEventListener("load", side);
    scenTabs(); draw(); side();
  })();

  const LENSN = { v_read: "V-Read", tuned: "tuned lens", jacobian: "Jacobian lens", logit: "logit lens" };
  const LENSC = { v_read: C.clay, tuned: C.ochre, jacobian: C.slate, logit: C.gray };
  const lensLegend = (el, extra = []) => {
    el.innerHTML = "";
    ["v_read", "tuned", "jacobian", "logit"].forEach((l) => el.append(h("span", {}, h("i", { class: l === "logit" ? "d" : "", style: `border-color:${LENSC[l]}` }), LENSN[l])));
    extra.forEach(([lab, col, dash]) => el.append(h("span", {}, h("i", { class: dash ? "d" : "", style: `border-color:${col}${dash === "dot" ? ";border-top-style:dotted" : ""}` }), lab)));
  };

  /* -------------------------------------------------- readouts at the answer spot (Figure 6) */
  (function readouts() {
    const R = SW.readouts; if (!R || !$("#ro-table")) return;
    const L = R.lenses, B = R.blocks;
    let si = 0, vi = 0, sel = null, model = M8, kind = "yesno";
    const low = (t) => String(t).trim().toLowerCase();
    const pOf = (cell, w) => (w ? cell.filter(([t]) => low(t) === low(w)).reduce((a, [, p]) => a + p, 0) : 0);
    const isWm = (v) => !!v.right;
    function cls(v, t) { if (v.right && low(t) === low(v.right) && low(v.right) !== low(v.reply)) return "right"; if (low(t) === low(v.reply)) return "ans"; return ""; }
    function draw() {
      const S = R.sets[si], v = S.versions[vi];
      const im = $("#ro-img"); if (im.getAttribute("src") !== v.img) im.src = v.img; im.alt = S.title;
      const vb = $("#ro-vars"); vb.innerHTML = "";
      S.versions.forEach((w, j) => vb.append(h("button", { class: j === vi ? "on" : "", onclick: () => { vi = j; sel = null; draw(); } }, w.label)));
      const q = $("#ro-q"); q.innerHTML = "";
      if (v.system && v.system !== "You are a helpful assistant.") q.append(h("div", { class: "who" }, "system prompt"), h("div", { class: "txt", style: "font-size:12.5px" }, v.system));
      else if (v.system) q.append(h("div", { class: "who" }, "system prompt"), h("div", { class: "txt", style: "font-size:12.5px" }, v.system));
      if (v.cue) q.append(h("div", { class: "who" }, "cue, before the picture"), h("div", { class: "txt" }, v.cue));
      q.append(h("div", { class: "who" }, "question, after the picture"), h("div", { class: "txt", style: isWm(v) ? "font-size:12.5px" : "" }, v.question));
      const rp = $("#ro-reply"); rp.innerHTML = "";
      rp.append(h("div", { class: "who" }, h("span", {}, "Qwen3-VL-8B-Instruct answers"), h("span", {}, isWm(v) ? `right letter: ${v.right}` : "")),
        h("div", { class: "txt", html: `<b>${esc(v.reply)}</b>${!isWm(v) && v.said && low(v.said) !== low(v.reply) && low(v.said) !== low(v.reply) + "." ? " · " + esc(v.said) : ""}` }));
      // table
      const t = $("#ro-table"); t.innerHTML = "";
      const hr = h("tr", {}, h("th", { style: "width:30px" }, "block"));
      L.forEach((l) => hr.append(h("th", { class: l === "v_read" ? "vr" : "" }, LENSN[l])));
      t.append(h("thead", {}, hr));
      const tb = h("tbody");
      B.forEach((b, bi) => {
        const tr = h("tr", {}, h("td", { class: "blk" }, String(b)));
        L.forEach((l, li) => {
          const cell = v.table[bi][li];
          const pa = pOf(cell, v.reply), pr = v.right && low(v.right) !== low(v.reply) ? pOf(cell, v.right) : 0;
          const bg = pr > pa && pr > 0.01 ? `rgba(69,96,118,${(0.1 + 0.45 * pr).toFixed(3)})` : pa > 0.01 ? `rgba(191,91,61,${(0.1 + 0.45 * pa).toFixed(3)})` : "";
          const [t1, p1] = cell[0];
          const td = h("td", { style: bg ? `background:${bg}` : "", class: sel && sel[0] === bi && sel[1] === li ? "sel" : "", title: cell.slice(0, 3).map(([tk, p]) => `${tk} ${p.toFixed(2)}`).join("   ") },
            h("span", { class: "t1 " + cls(v, t1) }, t1), h("span", { class: "p" }, p1.toFixed(2)),
            h("span", { class: "t2" }, cell.slice(1, 3).map(([tk]) => tk).join("  ")));
          const pick = () => { sel = [bi, li]; $$("td.sel", t).forEach((x) => x.classList.remove("sel")); td.classList.add("sel"); hover(); };
          td.addEventListener("mouseenter", pick); td.addEventListener("click", pick);
          tr.append(td);
        });
        tb.append(tr);
      });
      t.append(tb);
      // summary
      const f = v.first, vr = L.indexOf("v_read");
      let txt;
      if (v.right && low(v.right) !== low(v.reply)) {
        const bl = B.filter((b, bi) => low(v.table[bi][vr][0][0]) === low(v.right) && bi < B.length - 1);
        txt = `The model answers ${v.reply}, a wrong letter. V-Read's most likely token is the right letter ${v.right} at block${bl.length === 1 ? "" : "s"} ${bl.join(", ")} of ${R.L}.`;
      } else {
        const at = (l) => (f[l] === null || f[l] === undefined ? "never" : f[l] >= R.L ? `block ${R.L}, the output` : `block ${f[l]}`);
        txt = `From which block on each reader's most likely token is the model's answer “${v.reply}”: V-Read ${at("v_read")}, tuned lens ${at("tuned")}, Jacobian lens ${at("jacobian")}, logit lens ${at("logit")}.`;
      }
      $("#ro-sum").textContent = txt;
      if (!sel) { const bi = Math.max(0, B.findIndex((b) => b >= (f.v_read && f.v_read < R.L ? f.v_read : 29))); sel = [bi, vr]; }
      $$("tbody tr", t)[sel[0]].children[sel[1] + 1].classList.add("sel");
      hover();
    }
    function hover() {
      const S = R.sets[si], v = S.versions[vi], [bi, li] = sel, cell = v.table[bi][li], host = $("#ro-hover");
      host.innerHTML = "";
      host.append(h("div", { class: "hd" }, `${LENSN[L[li]]} · block ${B[bi]} of ${R.L} · six most likely tokens`));
      const mx = Math.max(...cell.map(([, p]) => p), 0.01);
      cell.forEach(([tk, p]) => host.append(h("div", { class: "row" }, h("span", { class: "tok" }, tk), h("span", {}, h("i", { class: cls(v, tk), style: `width:${Math.max(1, 100 * p / mx)}%` })), h("span", {}, p.toFixed(3)))));
    }
    function agg() {
      const A = R.agg[model], K = A.kinds[kind];
      const c = lineChart($("#ro-agg"), {
        w: 1000, h: 230, x: A.depth, ylim: [0, 1], yfmt: (v) => Math.round(100 * v) + "%", label: "share of records whose top token is the model's answer",
        margin: { l: 44, r: 12, t: 14, b: 34 },
        series: L.slice().reverse().map((l) => ({ y: K.top1[l], c: LENSC[l], w: l === "v_read" ? 2.8 : 1.8, dash: l === "logit" ? "5 4" : null })),
      });
      c.svg.append(s("text", { x: c.m.l + 6, y: c.m.t + 12, style: `fill:${C.ink}` }, `most likely token is the model's own first answer token · ${K.n.toLocaleString()} records`));
    }
    tabs($("#ro-sets"), R.sets.map((x, i) => [String(i), x.title]), "0", (v) => { si = +v; vi = 0; sel = null; draw(); }, "chip");
    seg($("#ro-model"), [[M8, "Qwen3-VL-8B"], [M27, "Qwen3.5-27B"]], model, (v) => { model = v; agg(); });
    tabs($("#ro-kind"), [["yesno", "yes / no"], ["test_real", "test or real"], ["letter", "WMDP letter"]], kind, (v) => { kind = v; agg(); }, "chip");
    lensLegend($("#ro-leg"));
    draw(); agg();
  })();

  /* -------------------------------------------------- reading the picture (Figure 7) */
  (function patchReader() {
    const P = SW.patchread; if (!P || !$("#pr-stage")) return;
    const L = P.lenses, B = P.blocks, NP = 196, G_ = 14, cell = 448 / G_;
    const STOPW = new Set("the and for from with this that are was but not you your our its has have had image images photo photograph picture pictures screenshot assistant user shows showing".split(" "));
    const REG = ["#BF5B3D", "#456076", "#C98A2B", "#6E8B6A", "#8C6A1F"];
    const st = makeStage($("#pr-stage"));
    let pi = 0, li = 0, bi = Math.max(0, B.indexOf(8)), hp = null, model = M8, D = null;
    const cache = {};
    const at = (b, l, p, k) => { const i = ((b * L.length + l) * NP + p) * 3 + k; return [D.words[D.t[i]], D.p[i]]; };
    function regions() {
      const m = new Map();
      for (let p = 0; p < NP; p++) {
        const [[w, isw]] = at(bi, li, p, 0);
        if (!isw || STOPW.has(w.toLowerCase())) continue;
        if (!m.has(w)) m.set(w, []);
        m.get(w).push(p);
      }
      return [...m].filter((x) => x[1].length >= 2).sort((a, b) => b[1].length - a[1].length).slice(0, 5);
    }
    function rrect(ctx, x, y, w, hh, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + hh, r); ctx.arcTo(x + w, y + hh, x, y + hh, r); ctx.arcTo(x, y + hh, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
    function draw() {
      const ctx = st.ctx;
      ctx.clearRect(0, 0, 448, 448);
      $("#pr-blocklbl").textContent = `block ${B[bi]} of ${P.L}`;
      if (!D) return;
      ctx.fillStyle = "rgba(251,248,243,0.45)"; ctx.fillRect(0, 0, 448, 448);
      const regs = regions();
      regs.forEach(([w, ps], j) => { ctx.fillStyle = REG[j]; ctx.globalAlpha = 0.6; ps.forEach((p) => ctx.fillRect((p % G_) * cell, Math.floor(p / G_) * cell, cell + 0.5, cell + 0.5)); });
      ctx.globalAlpha = 1;
      ctx.font = "600 13px " + getComputedStyle(document.body).fontFamily;
      const placed = [];
      regs.forEach(([w, ps], j) => {
        const rr = ps.map((p) => Math.floor(p / G_)), cc = ps.map((p) => p % G_);
        const mr = rr.reduce((a, b) => a + b, 0) / ps.length, mc = cc.reduce((a, b) => a + b, 0) / ps.length;
        const cand = ps.slice().sort((a, b) => ((Math.floor(a / G_) - mr) ** 2 + (a % G_ - mc) ** 2) - ((Math.floor(b / G_) - mr) ** 2 + (b % G_ - mc) ** 2));
        const tw = ctx.measureText(w).width + 12;
        let px = null, py = null;
        for (const p of cand) {
          const cx = Math.min(448 - tw / 2 - 2, Math.max(tw / 2 + 2, (p % G_ + 0.5) * cell)), cy = Math.min(436, Math.max(12, (Math.floor(p / G_) + 0.5) * cell));
          if (placed.every(([a, b, ww]) => Math.abs(cy - b) > 22 || Math.abs(cx - a) > (tw + ww) / 2 + 4)) { px = cx; py = cy; break; }
        }
        if (px === null) return;
        placed.push([px, py, tw]);
        rrect(ctx, px - tw / 2, py - 10, tw, 20, 5); ctx.fillStyle = "rgba(255,255,255,.95)"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = REG[j]; ctx.stroke();
        ctx.fillStyle = "#1d1d1b"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(w, px, py + 0.5);
      });
      const wl = $("#pr-words"); wl.innerHTML = "";
      if (!regs.length) wl.append(h("span", {}, "No English word is the most likely token at two or more patches at this block."));
      regs.forEach(([w, ps], j) => wl.append(h("span", {}, h("i", { style: `background:${REG[j]}` }), `${w} · ${ps.length} patches`)));
      const p = hp !== null ? hp : (regs.length ? regs[0][1][0] : 97);
      ctx.lineWidth = 3; ctx.strokeStyle = "#fff"; ctx.strokeRect((p % G_) * cell + 1, Math.floor(p / G_) * cell + 1, cell - 2, cell - 2);
      ctx.lineWidth = 1.5; ctx.strokeStyle = "#000"; ctx.strokeRect((p % G_) * cell + 1, Math.floor(p / G_) * cell + 1, cell - 2, cell - 2);
      const host = $("#pr-patch"); host.innerHTML = "";
      host.append(h("div", { class: "hd" }, `patch (${Math.floor(p / G_) + 1}, ${p % G_ + 1}) at block ${B[bi]} · three most likely tokens`));
      const tb = h("table");
      L.forEach((l, k) => {
        const tr = h("tr", { class: l === "v_read" ? "vr" : "" }, h("td", {}, LENSN[l]));
        const td = h("td");
        for (let q = 0; q < 3; q++) { const [[w], pc] = at(bi, k, p, q); td.append(h("span", { class: "w" }, w), h("span", { class: "p" }, (pc / 100).toFixed(2))); }
        tr.append(td); tb.append(tr);
      });
      host.append(tb);
    }
    function load() {
      const m = P.pics[pi]; setImg(st, m.img, m.title); hp = null;
      if (cache[m.id]) { D = cache[m.id]; draw(); return; }
      D = null; draw();
      fetch(m.file).then((r) => r.json()).then((j) => { cache[m.id] = j; if (P.pics[pi].id === m.id) { D = j; draw(); } }).catch(() => { $("#pr-words").textContent = "Could not load the readings for this picture."; });
    }
    const strip = $("#pr-pics");
    P.pics.forEach((m, i) => strip.append(h("button", { class: i === pi ? "on" : "", title: m.title, "aria-label": m.title, onclick: () => { pi = i; $$("button", strip).forEach((b, k) => b.classList.toggle("on", k === i)); load(); } },
      h("img", { src: m.thumb, alt: "", loading: "lazy" }))));
    seg($("#pr-lens"), L.map((l, i) => [String(i), LENSN[l]]), "0", (v) => { li = +v; draw(); });
    const sl = $("#pr-block"); sl.max = B.length - 1; sl.value = bi;
    sl.addEventListener("input", (e) => { bi = +e.target.value; draw(); chart(); });
    st.hover = (e) => { const c = cellAt(st, e, G_); if (c && c.i !== hp) { hp = c.i; draw(); } };
    st.cv.addEventListener("click", (e) => { const c = cellAt(st, e, G_); if (c) { hp = c.i; draw(); } });
    function chart() {
      const N = P.naming[model], x = N.depth;
      const series = [];
      ["logit", "jacobian", "tuned", "v_read"].forEach((l) => series.push({ y: N.lens[l].m, c: LENSC[l], w: l === "v_read" ? 2.8 : 1.6, dash: l === "logit" ? "5 4" : null }));
      series.unshift({ y: N.off, c: C.clay, w: 1.2, dash: "1 3" });
      const c = lineChart($("#pr-chart"), { w: 560, h: 260, x, ylim: [0, 0.55], yfmt: (v) => Math.round(100 * v) + "%", label: "object named at its patches", series,
        bands: ["v_read"].map((l) => ({ lo: N.lens[l].lo, hi: N.lens[l].hi, c: LENSC[l] })) });
      if (N.latent) {
        const d = N.latent.m.map((v, i) => (i ? "L" : "M") + c.xs(N.latent.depth[i]).toFixed(1) + "," + c.ys(v).toFixed(1)).join("");
        c.svg.append(s("path", { d, fill: "none", stroke: C.sage, "stroke-width": 1.6 }));
      }
      if (model === M8) { const xx = c.xs(B[bi] / P.L); c.svg.append(s("line", { x1: xx, x2: xx, y1: c.m.t, y2: c.H - c.m.b, stroke: C.ink, "stroke-dasharray": "2 3" })); }
      c.svg.append(s("text", { x: c.m.l + 6, y: c.m.t + 12, style: `fill:${C.ink}` }, `object's name among the top ten tokens · ${N.n} photographs`));
    }
    seg($("#pr-model"), [[M8, "Qwen3-VL-8B"], [M27, "Qwen3.5-27B"]], model, (v) => { model = v; chart(); });
    lensLegend($("#pr-leg"), [["V-Read, off the object", C.clay, "dot"], ["LatentLens", C.sage, false]]);
    load(); chart();
  })();

  /* -------------------------------------------------- finding a word in the picture (Figure 12) */
  (function findWord() {
    const F = SW.find; if (!F || !$("#fd-stage")) return;
    const L = F.lenses, B = F.blocks, NP = 196, G_ = 14, cell = 448 / G_;
    const st = makeStage($("#fd-stage"));
    const outline = h("img", { alt: "", style: "pointer-events:none" }); st.el.insertBefore(outline, st.tip);
    let pi = 0, li = 0, bi = Math.max(0, B.indexOf(10)), word = "name", hp = null, D = null, model = M8, metric = "auc";
    const cache = {};
    const pw = (key, b, l, p) => D[key][(b * L.length + l) * NP + p] / 1000;
    const tok = (b, l, p, k) => { const i = ((b * L.length + l) * NP + p) * 3 + k; return [D.words[D.t[i]][0], D.p[i] / 100]; };
    const wordOf = (m, key) => (key === "name" ? m.target : m.foil);
    const pf = (v) => (v >= 0.995 ? "1.00" : v < 0.001 ? "<0.001" : v < 0.01 ? v.toFixed(3) : v.toFixed(2));
    const subj = (l) => (l === "v_read" ? "V-Read" : "The " + LENSN[l]);
    function peak(key, l) { let bp = 0, bv = -1; for (let p = 0; p < NP; p++) { const v = pw(key, bi, l, p); if (v > bv) { bv = v; bp = p; } } return [bp, bv]; }
    function ring(ctx, p) {
      const cx = (p % G_ + 0.5) * cell, cy = (Math.floor(p / G_) + 0.5) * cell;
      ctx.beginPath(); ctx.arc(cx, cy, cell * 0.62, 0, 7); ctx.lineWidth = 7; ctx.strokeStyle = "#000"; ctx.stroke();
      ctx.lineWidth = 4; ctx.strokeStyle = "#fff"; ctx.stroke();
    }
    function draw() {
      const m = F.pics[pi], ctx = st.ctx, w = wordOf(m, word);
      $("#fd-blocklbl").textContent = `block ${B[bi]} of ${F.L}`;
      ctx.clearRect(0, 0, 448, 448);
      outline.style.display = "";
      if (!D) return;
      for (let p = 0; p < NP; p++) {
        const v = pw(word, bi, li, p); if (v < 0.005) continue;
        ctx.fillStyle = `rgba(191,91,61,${(0.15 + 0.7 * Math.sqrt(v)).toFixed(3)})`;
        ctx.fillRect((p % G_) * cell, Math.floor(p / G_) * cell, cell + 0.5, cell + 0.5);
      }
      const [bp, bv] = peak(word, li);
      if (bv >= 0.01) ring(ctx, bp);
      const p = hp !== null ? hp : bp;
      if (hp !== null) {
        ctx.lineWidth = 3; ctx.strokeStyle = "#fff"; ctx.strokeRect((p % G_) * cell + 1, Math.floor(p / G_) * cell + 1, cell - 2, cell - 2);
        ctx.lineWidth = 1.5; ctx.strokeStyle = "#000"; ctx.strokeRect((p % G_) * cell + 1, Math.floor(p / G_) * cell + 1, cell - 2, cell - 2);
      }
      // every reader on the same word: its highest probability anywhere in the picture
      const box = $("#fd-lenses"); box.innerHTML = "";
      box.append(h("div", { class: "hd" }, `highest probability of “${w}” at any patch, block ${B[bi]}`));
      const tb = h("table", { class: "fd-lens" });
      L.forEach((l, k) => {
        const [q, v] = peak(word, k);
        const where = word === "name" ? (D.on[q] ? "on object" : "off object") : "";
        const tr = h("tr", { class: (k === li ? "on " : "") + (l === "v_read" ? "vr" : ""), onclick: () => { li = k; $$("button", $("#fd-lens")).forEach((b, j) => b.classList.toggle("on", j === k)); draw(); } },
          h("td", {}, LENSN[l]), h("td", { class: "bar" }, h("i", { style: `width:${Math.max(1, 100 * v).toFixed(1)}%;background:${LENSC[l]}` })), h("td", { class: "num" }, pf(v)), h("td", { class: "wh" }, v >= 0.01 ? where : ""));
        tb.append(tr);
      });
      box.append(tb);
      const onObj = D.on[bp];
      $("#fd-sum").innerHTML = word === "name"
        ? (bv >= 0.01 ? `${subj(L[li])} gives <em>${esc(w)}</em> its highest probability, ${pf(bv)}, at a patch ${onObj ? "on" : "off"} the outlined ${esc(w)}.` : `${subj(L[li])} gives <em>${esc(w)}</em> no probability above 0.01 at any patch at this block.`)
        : `There is no ${esc(w)} in this photograph according to its annotations. ${subj(L[li])}'s highest probability for <em>${esc(w)}</em> at any patch is ${pf(bv)}.`;
      const host = $("#fd-patch"); host.innerHTML = "";
      host.append(h("div", { class: "hd" }, `patch (${Math.floor(p / G_) + 1}, ${p % G_ + 1}) · three most likely tokens`));
      const t2 = h("table");
      L.forEach((l, k) => {
        const td = h("td");
        for (let q = 0; q < 3; q++) { const [tw, pc] = tok(bi, k, p, q); td.append(h("span", { class: "w" }, tw), h("span", { class: "p" }, pc.toFixed(2))); }
        t2.append(h("tr", { class: l === "v_read" ? "vr" : "" }, h("td", {}, LENSN[l]), td));
      });
      host.append(t2);
    }
    function head() {
      const m = F.pics[pi];
      $("#fd-q").innerHTML = `<span class="lbl">Asked after the picture</span> ${esc(m.question)}`;
      tabs($("#fd-words"), [["name", `${m.target} · in the picture`], ["foil", `${m.foil} · not in it`]], word, (v) => { word = v; hp = null; draw(); }, "chip");
    }
    function load() {
      const m = F.pics[pi]; setImg(st, m.img, m.target); outline.src = m.outline; hp = null; head();
      if (cache[m.id]) { D = cache[m.id]; draw(); return; }
      D = null; draw();
      fetch(m.file).then((r) => r.json()).then((j) => { cache[m.id] = j; if (F.pics[pi].id === m.id) { D = j; draw(); } }).catch(() => { $("#fd-sum").textContent = "Could not load the readings for this photograph."; });
    }
    const strip = $("#fd-pics");
    F.pics.forEach((m, i) => strip.append(h("button", { class: i === pi ? "on" : "", title: m.target, "aria-label": m.target, onclick: () => { pi = i; word = "name"; $$("button", strip).forEach((b, k) => b.classList.toggle("on", k === i)); load(); } },
      h("img", { src: m.thumb, alt: "", loading: "lazy" }), h("span", {}, m.target))));
    seg($("#fd-lens"), L.map((l, i) => [String(i), LENSN[l]]), "0", (v) => { li = +v; draw(); });
    const sl = $("#fd-block"); sl.max = B.length - 1; sl.value = bi;
    sl.addEventListener("input", (e) => { bi = +e.target.value; draw(); chart(); });
    st.hover = (e) => { const c = cellAt(st, e, G_); if (c && c.i !== hp) { hp = c.i; draw(); } };
    st.leave = () => { hp = null; draw(); };
    st.cv.addEventListener("click", (e) => { const c = cellAt(st, e, G_); if (c) { hp = c.i; draw(); } });
    // all photographs
    function chart() {
      const A = F.agg[model], x = A.depth, key = metric;
      const series = ["logit", "jacobian", "tuned", "v_read"].map((l) => ({ y: A.lens[l][key].m, c: LENSC[l], w: l === "v_read" ? 2.8 : 1.6, dash: l === "logit" ? "5 4" : null }));
      if (key === "hit") series.unshift({ y: x.map(() => A.chance), c: C.ink, w: 1.1, dash: "2 4" });
      const c = lineChart($("#fd-chart"), { w: 560, h: 260, x, ylim: key === "auc" ? [0.4, 1] : [0, 0.6], yfmt: key === "auc" ? (v) => v.toFixed(1) : (v) => Math.round(100 * v) + "%",
        label: key === "auc" ? "present or absent, AUROC" : "peak patch on the object", series, bands: [{ lo: A.lens.v_read[key].lo, hi: A.lens.v_read[key].hi, c: LENSC.v_read }] });
      const d0 = B[bi] / F.L, j = x.reduce((bj, v, i) => (Math.abs(v - d0) < Math.abs(x[bj] - d0) ? i : bj), 0), xx = c.xs(x[j]);
      c.svg.append(s("line", { x1: xx, x2: xx, y1: c.m.t + 20, y2: c.H - c.m.b, stroke: C.ink, "stroke-dasharray": "2 3" }));
      c.svg.append(s("text", { x: c.m.l + 6, y: c.m.t + 12, style: `fill:${C.ink}` }, key === "auc" ? `object in the picture or not · ${A.n} photographs` : `highest patch on the object · ${A.n} photographs`));
      // the same readers at the chosen depth
      const box = $("#fd-aggtab"); box.innerHTML = "";
      box.append(h("div", { class: "hd" }, `${NICE[model]}, block ${A.blocks[j]} of ${A.L}`));
      const tb = h("table", { class: "fd-agg-t" }, h("tr", {}, h("th", {}, ""), h("th", {}, "AUROC, in the picture or not"), h("th", {}, "highest patch on the object")));
      L.forEach((l) => tb.append(h("tr", { class: l === "v_read" ? "vr" : "" }, h("td", {}, LENSN[l]), h("td", { class: "num" }, A.lens[l].auc.m[j].toFixed(2)), h("td", { class: "num" }, Math.round(100 * A.lens[l].hit.m[j]) + "%"))));
      tb.append(h("tr", {}, h("td", {}, "a random patch"), h("td", { class: "num" }, "0.50"), h("td", { class: "num" }, Math.round(100 * A.chance) + "%")));
      box.append(tb);
    }
    seg($("#fd-model"), [[M8, "Qwen3-VL-8B"], [M27, "Qwen3.5-27B"]], model, (v) => { model = v; chart(); });
    tabs($("#fd-metric"), [["auc", "in the picture or not"], ["hit", "where"]], metric, (v) => { metric = v; chart(); lensLegend($("#fd-leg"), v === "hit" ? [["a random patch", C.ink, "dot"]] : []); }, "chip");
    lensLegend($("#fd-leg"));
    load(); chart();
  })();

  /* -------------------------------------------------- formula analysis: when V-Read is exact (Figure 17) */
  (function faRead() {
    if (!$("#far-plot")) return;
    let seed = 20261204;
    const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
    const P = [];
    for (let i = 0; i < 480; i++) P.push({ x: 1.05 * gauss(), y: 1.05 * gauss(), z: gauss(), fit: i % 2 === 0 });
    const FIT = P.filter((p) => p.fit), TEST = P.filter((p) => !p.fit);
    const SHIFT = 0.35, LIM = 3.1;
    let rot = 45, ev = 0;
    function lstsq(rows, ys) { // ridge-free normal equations on [x, y, 1]
      const M = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], v = [0, 0, 0];
      rows.forEach((f, n) => { for (let i = 0; i < 3; i++) { v[i] += f[i] * ys[n]; for (let j = 0; j < 3; j++) M[i][j] += f[i] * f[j]; } });
      for (let i = 0; i < 3; i++) { // Gaussian elimination
        let p = i; for (let r = i + 1; r < 3; r++) if (Math.abs(M[r][i]) > Math.abs(M[p][i])) p = r;
        [M[i], M[p]] = [M[p], M[i]]; [v[i], v[p]] = [v[p], v[i]];
        for (let r = i + 1; r < 3; r++) { const f = M[r][i] / M[i][i]; for (let c = i; c < 3; c++) M[r][c] -= f * M[i][c]; v[r] -= f * v[i]; }
      }
      const w = [0, 0, 0];
      for (let i = 2; i >= 0; i--) { let a = v[i]; for (let c = i + 1; c < 3; c++) a -= M[i][c] * w[c]; w[i] = a / M[i][i]; }
      return w;
    }
    // where the line a·x + b·y + c = 0 crosses the square [-LIM, LIM]²
    function clip(a, b, c) {
      const pts = [];
      if (Math.abs(b) > 1e-9) for (const x of [-LIM, LIM]) { const y = -(a * x + c) / b; if (y >= -LIM - 1e-9 && y <= LIM + 1e-9) pts.push([x, y]); }
      if (Math.abs(a) > 1e-9) for (const y of [-LIM, LIM]) { const x = -(b * y + c) / a; if (x > -LIM + 1e-9 && x < LIM - 1e-9) pts.push([x, y]); }
      return pts.length >= 2 ? pts.slice(0, 2) : null;
    }
    const W = 400, m = { l: 30, r: 10, t: 10, b: 30 }, side = W - m.l - m.r;
    const X = (x) => m.l + (x + LIM) / (2 * LIM) * side, Y = (y) => m.t + (1 - (y + LIM) / (2 * LIM)) * side;
    function label(svg, x, y, txt, anchor = "start") {
      const t = s("text", { x, y, "text-anchor": anchor, style: `fill:${C.ink};font-size:13px` }, txt);
      svg.append(t);
      const bb = t.getBBox();
      svg.insertBefore(s("rect", { x: bb.x - 4, y: bb.y - 1, width: bb.width + 8, height: bb.height + 2, rx: 3, fill: "#fff", opacity: 0.92 }), t);
    }
    function draw() {
      const th = rot * Math.PI / 180, beta = 1.6 * ev / 100;
      const aff = (p) => Math.cos(th) * p.x - Math.sin(th) * p.y + SHIFT;
      const fin = (p) => aff(p) + beta * p.z;
      const [a, b, c] = lstsq(FIT.map((p) => [p.x, p.y, 1]), FIT.map(fin));
      let nV = 0, nL = 0, nB = 0;
      for (const p of TEST) { const yes = fin(p) > 0; nV += (a * p.x + b * p.y + c > 0) === yes; nL += (p.x > 0) === yes; nB += (aff(p) > 0) === yes; }
      const n = TEST.length, pc = (k) => Math.round(100 * k / n) + "%";
      $("#far-rotlbl").textContent = `${rot}°`;
      $("#far-evlbl").textContent = ev === 0 ? "none" : `σ = ${beta.toFixed(2)}`;
      const svg = s("svg", { viewBox: `0 0 ${W} ${W}`, role: "img", "aria-label": "Two-dimensional example of V-Read and the logit lens" });
      svg.append(s("rect", { x: m.l, y: m.t, width: side, height: side, fill: "#fff", stroke: C.rule }));
      svg.append(s("line", { x1: X(-LIM), x2: X(LIM), y1: Y(0), y2: Y(0), stroke: C.grid }), s("line", { x1: X(0), x2: X(0), y1: Y(-LIM), y2: Y(LIM), stroke: C.grid }));
      for (const p of TEST) {
        if (Math.abs(p.x) > LIM || Math.abs(p.y) > LIM) continue;
        svg.append(s("circle", { cx: X(p.x), cy: Y(p.y), r: 3.6, fill: fin(p) > 0 ? C.clay : C.slate, opacity: 0.82 }));
      }
      const lg = clip(1, 0, 0);
      svg.append(s("line", { x1: X(lg[0][0]), y1: Y(lg[0][1]), x2: X(lg[1][0]), y2: Y(lg[1][1]), stroke: C.ink, "stroke-width": 2, "stroke-dasharray": "6 5" }));
      const lv = clip(a, b, c);
      if (lv) svg.append(s("line", { x1: X(lv[0][0]), y1: Y(lv[0][1]), x2: X(lv[1][0]), y2: Y(lv[1][1]), stroke: C.clayDk, "stroke-width": 3 }));
      svg.append(s("text", { x: m.l + side / 2, y: W - 6, "text-anchor": "middle" }, "first coordinate of the state at block ℓ"));
      svg.append(s("text", { x: 12, y: m.t + side / 2, "text-anchor": "middle", transform: `rotate(-90 12 ${m.t + side / 2})` }, "second coordinate"));
      const host = $("#far-plot"); host.innerHTML = ""; host.append(svg);
      label(svg, X(0) + 6, m.t + 18, "logit lens");
      if (lv) { // put V-Read's label near the lower end of its line
        const lo = lv[0][1] < lv[1][1] ? lv[0] : lv[1];
        const lx = Math.max(-LIM + 0.2, Math.min(LIM - 1.4, lo[0])), ly = -LIM + 0.35;
        label(svg, X(lx) + 6, Y(ly), "V-Read");
      }
      const sc = $("#far-score"); sc.innerHTML = "";
      sc.append(h("div", { class: "on" }, h("div", { class: "nm" }, "V-Read agrees with the final answer"), h("div", { class: "val" }, pc(nV))),
        h("div", {}, h("div", { class: "nm" }, "logit lens"), h("div", { class: "val" }, pc(nL))),
        h("div", {}, h("div", { class: "nm" }, "best reading of this state"), h("div", { class: "val" }, pc(nB))));
      $("#far-sum").textContent = ev === 0
        ? (rot === 0
          ? `The later blocks only shift the state here. V-Read recovers the shift and agrees on all ${n} held-out dots; the logit lens misses the ${n - nL} dots between its line and the true one.`
          : `The later blocks are affine here, so V-Read recovers them and agrees with the final answer on ${nV} of ${n} held-out dots. The logit lens reads the first coordinate before the rotation and agrees on ${nL}.`)
        : `Part of the final answer now comes from evidence the state does not carry yet. V-Read agrees on ${pc(nV)} of held-out dots, against ${pc(nB)} for the best any reading of this state can do: the rest is the regression's residual, and no reader of this state can recover it.`;
    }
    const lg = $("#far-leg"); lg.innerHTML = "";
    const dot = (c) => h("i", { style: `width:9px;height:9px;border:0;border-radius:50%;background:${c}` });
    lg.append(h("span", {}, dot(C.clay), "final answer yes"), h("span", {}, dot(C.slate), "final answer no"),
      h("span", {}, h("i", { style: `border-color:${C.clayDk};border-top-width:3px` }), "V-Read reads zero"),
      h("span", {}, h("i", { class: "d", style: `border-color:${C.ink}` }), "logit lens reads zero"));
    $("#far-rot").addEventListener("input", (e) => { rot = +e.target.value; draw(); });
    $("#far-ev").addEventListener("input", (e) => { ev = +e.target.value; draw(); });
    draw();
    // one difference at a time between the tuned lens and V-Read (the paper's appendix table)
    const R = [
      ["tuned lens, 1.1M tokens", 0.829, "3.06", C.ochre],
      ["tuned lens, 65.7M tokens", 0.828, "–", C.ochre],
      ["V-Read's objective, solved by SGD", 0.831, "12.17", C.gray],
      ["V-Read, closed form", 0.892, "4.13", C.clay],
      ["tuned lens started at V-Read", 0.893, "2.89", C.ochre, C.clayDk],
    ];
    const lo = 0.8, hi = 0.9, pos = (v) => (100 * (v - lo) / (hi - lo)).toFixed(1) + "%";
    const tb = h("table", { class: "fa-dots" });
    tb.append(h("thead", {}, h("tr", {}, h("th", {}, ""), h("th", { class: "trk" }, h("div", { class: "ax" }, ...[0.8, 0.85, 0.9].map((v) => h("span", { style: `left:${pos(v)}` }, v.toFixed(2))))), h("th", { class: "num" }, "AUROC"), h("th", { class: "num" }, "KL"))));
    const body = h("tbody");
    R.forEach(([nm, v, kl, col, ring]) => body.append(h("tr", {}, h("td", { class: "nm" }, nm),
      h("td", { class: "trk" }, h("div", {}, h("i", { style: `left:${pos(v)};background:${col}${ring ? `;box-shadow:0 0 0 2.5px ${ring}` : ""}` }))),
      h("td", { class: "num" }, v.toFixed(3)), h("td", { class: "num" }, kl))));
    tb.append(body);
    $("#far-real").append(tb);
  })();

  /* -------------------------------------------------- formula analysis: where V-Write's path starts (Figure 18) */
  (function faStart() {
    if (!$("#fas-chart")) return;
    // the paper's appendix tables: fall in the answer margin, top 20% of image tokens removed (Qwen3-VL-8B-Instruct, 888 COCO photographs)
    const SCH = [["attn", "attention removal"], ["other", "another picture's states"], ["noise", "matched noise"], ["zero", "zero state"], ["inpaint", "pixel inpainting"], ["grey", "pixel grey"]];
    const ST = [
      ["picture mean, 8 steps (V-Write)", [3.84, 3.92, 4.19, 4.91, 6.96, 7.64], C.clay],
      ["dataset mean, 8 steps", [3.48, 3.95, 3.83, 4.45, 6.80, 7.34], C.gray],
      ["blurred picture, 8 steps", [3.43, 3.62, 3.77, 4.52, 6.62, 7.23], C.gray],
      ["another picture, 8 steps", [3.19, 3.67, 3.59, 4.25, 6.07, 6.68], C.gray],
      ["zero state, 8 steps", [1.52, 1.87, 2.01, 3.28, 3.37, 3.93], C.slate],
      ["zero state, 64 steps", [1.86, 2.16, 2.35, 3.52, 3.77, 4.26], C.slate],
    ];
    let k = 0;
    function left() {
      const vmax = Math.max(...ST.map((r) => r[1][k])) * 1.04, ref = ST[0][1][k];
      const tb = h("table", { class: "fa-bars" });
      ST.forEach(([nm, v, col]) => tb.append(h("tr", { class: col === C.clay ? "on" : "" }, h("td", { class: "nm" }, nm),
        h("td", { class: "trk" }, h("div", {}, h("i", { style: `width:${(100 * v[k] / vmax).toFixed(1)}%;background:${col}` }))),
        h("td", { class: "num" }, v[k].toFixed(2)), h("td", { class: "num sh" }, Math.round(100 * v[k] / ref) + "%"))));
      const host = $("#fas-chart"); host.innerHTML = ""; host.append(tb);
    }
    tabs($("#fas-scheme"), SCH.map(([v, l], i) => [String(i), l]), "0", (v) => { k = +v; left(); }, "chip");
    left();
    // four models: from the picture mean with 8 or 32 steps, from zero with 64 (results/checks/vwrite_ablation.json)
    const AB = {
      "Qwen3-VL-8B": { m8: { fall: [3.84, 3.12, 4.76], agree: [0.30, 0.23, 0.35] }, m32: { fall: [3.79, 3.04, 4.67], agree: [0.30, 0.23, 0.36] }, z64: { fall: [2.11, 1.44, 2.93], agree: [0.09, 0.02, 0.16] } },
      "Qwen3.5-27B": { m8: { fall: [1.63, 1.20, 2.10], agree: [0.42, 0.36, 0.49] }, m32: { fall: [1.72, 1.30, 2.17], agree: [0.43, 0.35, 0.49] }, z64: { fall: [1.18, 0.84, 1.57], agree: [0.31, 0.24, 0.39] } },
      "gemma-4-26B-A4B": { m8: { fall: [4.07, 3.11, 5.12], agree: [0.38, 0.32, 0.43] }, m32: { fall: [4.07, 3.13, 5.16], agree: [0.38, 0.32, 0.43] }, z64: { fall: [2.32, 1.66, 2.98], agree: [0.33, 0.27, 0.39] } },
      "InternVL3.5-8B": { m8: { fall: [1.59, 1.30, 1.92], agree: [0.36, 0.30, 0.41] }, m32: { fall: [1.59, 1.30, 1.88], agree: [0.36, 0.30, 0.41] }, z64: { fall: [0.74, 0.54, 0.96], agree: [0.14, 0.08, 0.20] } },
    };
    const VAR = [["m8", "mean, 8 steps", C.clay], ["m32", "mean, 32 steps", C.clayDk], ["z64", "zero, 64 steps", C.slate]];
    let metric = "fall";
    function right() {
      const vmax = metric === "fall" ? 5.5 : 0.55;
      const tb = h("table", { class: "fa-bars ci" });
      Object.entries(AB).forEach(([mod, d]) => {
        VAR.forEach(([key, nm, col], j) => {
          const [v, l, u] = d[key][metric], p = (x) => (100 * x / vmax).toFixed(1) + "%";
          tb.append(h("tr", { class: j === 0 ? "first" : "" }, h("td", { class: "md" }, j === 0 ? mod : ""), h("td", { class: "nm" }, nm),
            h("td", { class: "trk" }, h("div", {}, h("i", { style: `width:${p(v)};background:${col}` }), h("b", { style: `left:${p(l)};width:calc(${p(u)} - ${p(l)})` }))),
            h("td", { class: "num" }, v.toFixed(2))));
        });
      });
      const host = $("#fas-abl"); host.innerHTML = ""; host.append(tb);
    }
    bindSeg($("#fas-metric"), (v) => { metric = v; right(); });
    right();
  })();

  /* -------------------------------------------------- formula analysis: putting part of a picture back (Figure 19) */
  (function faSquare() {
    if (!$("#faq-g")) return;
    const A0 = 1, B0 = 0.6;
    let w = 0.5, rho = 1, kap = 3, form = "one";
    const J = { one: (t, s) => t * s, flip: (t, s) => 3 * t * s * (t - s) };
    const Jt = { one: (t, s) => s, flip: (t, s) => 6 * t * s - 3 * s * s };
    const Js = { one: (t, s) => t, flip: (t, s) => 3 * t * t - 6 * t * s };
    const Jts = { one: () => 1, flip: (t, s) => 6 * t - 6 * s };
    const g = (t, s) => A0 * t + B0 * rho * s + rho * kap * J[form](t, s) + 4 * w * t * (t - 1);
    const gt = (t, s) => A0 + rho * kap * Jt[form](t, s) + 4 * w * (2 * t - 1);
    const gs = (t, s) => B0 * rho + rho * kap * Js[form](t, s);
    const gts = (t, s) => rho * kap * Jts[form](t, s);
    function quantities() {
      const K = 400; let pE = 0, pR = 0;
      for (let i = 0; i < K; i++) { const a = (i + 0.5) / K; pE += gt(a, a) / K; pR += gs(a, a) / K; }
      const n = 200; let tri = 0, sup = 0;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        if (i > j) continue; // t index i, s index j: keep t ≤ s
        const t = (i + 0.5) / n, s_ = (j + 0.5) / n, v = gts(t, s_);
        tri += (i === j ? 0.5 : 1) * v / (n * n); sup = Math.max(sup, Math.abs(v));
      }
      const meas = g(1, 1) - g(0, 1), I = g(1, 1) - g(0, 1) - g(1, 0) + g(0, 0);
      return { pE, pR, meas, gap: meas - pE, tri, bound: sup / 2, I, gapR: g(1, 1) - g(1, 0) - pR };
    }
    // colour ramps
    const mix = (c1, c2, f) => c1.map((v, i) => Math.round(v + (c2[i] - v) * f));
    const SEQ = [[250, 246, 239], [233, 190, 140], [154, 67, 41]];
    const seq = (f) => (f < 0.5 ? mix(SEQ[0], SEQ[1], f * 2) : mix(SEQ[1], SEQ[2], (f - 0.5) * 2));
    const POS = [191, 91, 61], NEG = [69, 96, 118], WHITE = [255, 255, 255];
    const div = (f) => (f >= 0 ? mix(WHITE, POS, 0.8 * Math.min(1, f)) : mix(WHITE, NEG, 0.8 * Math.min(1, -f)));
    const RES = 72, off = document.createElement("canvas"); off.width = off.height = RES;
    function heat(fn, ramp) {
      const ctx = off.getContext("2d"), im = ctx.createImageData(RES, RES);
      const vals = []; let lo = Infinity, hi = -Infinity, amax = 0;
      for (let r = 0; r < RES; r++) for (let c = 0; c < RES; c++) {
        const t = (c + 0.5) / RES, s_ = 1 - (r + 0.5) / RES, v = fn(t, s_);
        vals.push(v); lo = Math.min(lo, v); hi = Math.max(hi, v); amax = Math.max(amax, Math.abs(v));
      }
      vals.forEach((v, i) => {
        const col = ramp === "seq" ? seq(hi - lo < 1e-9 ? 0.3 : (v - lo) / (hi - lo)) : div(amax < 1e-9 ? 0 : v / amax);
        im.data.set([...col, 255], i * 4);
      });
      ctx.putImageData(im, 0, 0);
      return { url: off.toDataURL(), lo, hi, amax };
    }
    // contour lines of the score by marching squares
    function contours(fn, levels, P) {
      const n = 48, V = [];
      for (let j = 0; j <= n; j++) { V.push([]); for (let i = 0; i <= n; i++) V[j].push(fn(i / n, j / n)); }
      let d = "";
      for (const L of levels) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const c = [[i, j, V[j][i]], [i + 1, j, V[j][i + 1]], [i + 1, j + 1, V[j + 1][i + 1]], [i, j + 1, V[j + 1][i]]], pts = [];
        for (let e = 0; e < 4; e++) {
          const [x1, y1, a] = c[e], [x2, y2, b] = c[(e + 1) % 4];
          if ((a - L) * (b - L) < 0) { const f = (L - a) / (b - a); pts.push([(x1 + f * (x2 - x1)) / n, (y1 + f * (y2 - y1)) / n]); }
        }
        for (let q = 0; q + 1 < pts.length; q += 2) d += `M${P.x(pts[q][0]).toFixed(1)},${P.y(pts[q][1]).toFixed(1)}L${P.x(pts[q + 1][0]).toFixed(1)},${P.y(pts[q + 1][1]).toFixed(1)}`;
      }
      return d;
    }
    const SIDE = 206, M = { l: 34, r: 16, t: 24, b: 44 }, VW = M.l + SIDE + M.r, VH = M.t + SIDE + M.b;
    const P = { x: (t) => M.l + t * SIDE, y: (s_) => M.t + (1 - s_) * SIDE };
    function frame(id, aria) {
      const svg = s("svg", { viewBox: `0 0 ${VW} ${VH}`, role: "img", "aria-label": aria });
      const host = $(id); host.innerHTML = ""; host.append(svg);
      return svg;
    }
    function axes(svg, xl, yl, ticks = true) {
      svg.append(s("rect", { x: M.l, y: M.t, width: SIDE, height: SIDE, fill: "none", stroke: C.faint, "stroke-width": 1 }));
      if (ticks) [[0, "0"], [1, "1"]].forEach(([v, tx]) => {
        svg.append(s("text", { x: P.x(v), y: M.t + SIDE + 14, "text-anchor": "middle" }, tx));
        svg.append(s("text", { x: M.l - 6, y: P.y(v) + 4, "text-anchor": "end" }, tx));
      });
      svg.append(s("text", { x: M.l + SIDE / 2, y: VH - 8, "text-anchor": "middle" }, xl));
      svg.append(s("text", { x: 12, y: M.t + SIDE / 2, "text-anchor": "middle", transform: `rotate(-90 12 ${M.t + SIDE / 2})` }, yl));
    }
    function tag(svg, x, y, txt, anchor) {
      const t = s("text", { x, y, "text-anchor": anchor, style: `fill:${C.ink};font-size:11px` }, txt);
      svg.append(t);
      const bb = t.getBBox();
      svg.insertBefore(s("rect", { x: bb.x - 3, y: bb.y - 1, width: bb.width + 6, height: bb.height + 2, rx: 3, fill: "#fff", opacity: 0.9 }), t);
    }
    function arrow(svg, x1, y1, x2, y2, col, wd, dash) {
      svg.append(s("line", { x1, y1, x2, y2, stroke: "#fff", "stroke-width": wd + 3, "stroke-linecap": "round", opacity: 0.8 }));
      svg.append(s("line", { x1, y1, x2, y2, stroke: col, "stroke-width": wd, "stroke-dasharray": dash || null, "stroke-linecap": "round" }));
      const ang = Math.atan2(y2 - y1, x2 - x1), L = 10;
      svg.append(s("path", { d: `M${x2},${y2}L${x2 - L * Math.cos(ang - 0.4)},${y2 - L * Math.sin(ang - 0.4)}L${x2 - L * Math.cos(ang + 0.4)},${y2 - L * Math.sin(ang + 0.4)}Z`, fill: col }));
    }
    const f3 = (v) => (Math.abs(v) < 5e-4 ? "0.000" : fmt(v, 3));
    function draw() {
      $("#faq-wlbl").textContent = `w = ${w.toFixed(2)}`;
      $("#faq-rlbl").textContent = `ρ = ${rho.toFixed(2)}`;
      $("#faq-klbl").textContent = `κ = ${kap.toFixed(2)}`;
      // score surface
      let svg = frame("#faq-g", "Score over the square of an edit");
      const H1 = heat(g, "seq");
      svg.append(s("image", { href: H1.url, x: M.l, y: M.t, width: SIDE, height: SIDE, preserveAspectRatio: "none" }));
      if (H1.hi - H1.lo > 1e-6) {
        const lev = []; for (let q = 1; q < 8; q++) lev.push(H1.lo + (H1.hi - H1.lo) * q / 8);
        svg.append(s("path", { d: contours(g, lev, P), stroke: "rgba(32,32,29,0.28)", "stroke-width": 0.8, fill: "none" }));
      }
      axes(svg, "t: edited tokens E", "s: the rest R", false);
      arrow(svg, P.x(0), P.y(0), P.x(1) - 4, P.y(1) + 4, C.clayDk, 3);
      arrow(svg, P.x(0), P.y(1), P.x(1) - 6, P.y(1), C.ink, 2.2, "5 4");
      [[0, 0], [1, 1], [0, 1], [1, 0]].forEach(([t, s_]) => svg.append(s("circle", { cx: P.x(t), cy: P.y(s_), r: 4, fill: C.ink, stroke: "#fff", "stroke-width": 1.5 })));
      tag(svg, P.x(0) - 6, P.y(0) + 17, "source", "start");
      tag(svg, P.x(1) + 6, P.y(1) - 9, "edited", "end");
      tag(svg, P.x(0) - 6, P.y(1) - 9, "E put back", "start");
      tag(svg, P.x(1) + 6, P.y(0) + 17, "R put back", "end");
      // interaction
      svg = frame("#faq-x", "Mixed derivative over the square");
      const H2 = heat(gts, "div");
      svg.append(s("image", { href: H2.url, x: M.l, y: M.t, width: SIDE, height: SIDE, preserveAspectRatio: "none" }));
      axes(svg, "t: edited tokens E", "s: the rest R");
      svg.append(s("path", { d: `M${P.x(0)},${P.y(0)}L${P.x(0)},${P.y(1)}L${P.x(1)},${P.y(1)}Z`, fill: "none", stroke: C.ink, "stroke-width": 2 }));
      tag(svg, P.x(0.05), P.y(0.72), "gap = ∫∫ over", "start");
      tag(svg, P.x(0.05), P.y(0.72) + 15, "this triangle", "start");
      if (H2.amax < 1e-9) tag(svg, P.x(0.95), P.y(0.12), "no interaction", "end");
      // the two integrands
      svg = frame("#faq-i", "Integrands along the two paths");
      const n = 80, T = [...Array(n + 1)].map((_, i) => i / n);
      const fd = T.map((t) => gt(t, t)), fu = T.map((t) => gt(t, 1));
      let lo = Math.min(0, ...fd, ...fu), hi = Math.max(0, ...fd, ...fu); const pad = (hi - lo) * 0.1 || 1; lo -= pad; hi += pad;
      const yy = (v) => M.t + (1 - (v - lo) / (hi - lo)) * SIDE;
      svg.append(s("rect", { x: M.l, y: M.t, width: SIDE, height: SIDE, fill: "#fff", stroke: C.faint }));
      const step = niceStep((hi - lo) / 4);
      for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) {
        svg.append(s("line", { x1: M.l, x2: M.l + SIDE, y1: yy(v), y2: yy(v), stroke: Math.abs(v) < 1e-9 ? C.gray : C.grid }));
        svg.append(s("text", { x: M.l - 6, y: yy(v) + 4, "text-anchor": "end" }, (Math.round(v * 10) / 10).toString()));
      }
      // shaded gap, split by sign
      for (let i = 0; i < n; i++) {
        const x1 = P.x(T[i]), x2 = P.x(T[i + 1]), dif = (fu[i] + fu[i + 1] - fd[i] - fd[i + 1]) / 2;
        if (Math.abs(dif) < 1e-9) continue;
        svg.append(s("path", { d: `M${x1},${yy(fd[i])}L${x2},${yy(fd[i + 1])}L${x2},${yy(fu[i + 1])}L${x1},${yy(fu[i])}Z`, fill: dif > 0 ? C.clay : C.slate, opacity: 0.22 }));
      }
      const line = (Y) => T.map((t, i) => (i ? "L" : "M") + P.x(t).toFixed(1) + "," + yy(Y[i]).toFixed(1)).join("");
      svg.append(s("path", { d: line(fd), fill: "none", stroke: C.clayDk, "stroke-width": 2.6 }));
      svg.append(s("path", { d: line(fu), fill: "none", stroke: C.ink, "stroke-width": 2, "stroke-dasharray": "5 4" }));
      [[0, "0"], [1, "1"]].forEach(([v, tx]) => svg.append(s("text", { x: P.x(v), y: M.t + SIDE + 14, "text-anchor": "middle" }, tx)));
      svg.append(s("text", { x: M.l + SIDE / 2, y: VH - 8, "text-anchor": "middle" }, "position along the path, t"));
      svg.append(s("text", { x: 12, y: M.t + SIDE / 2, "text-anchor": "middle", transform: `rotate(-90 12 ${M.t + SIDE / 2})` }, "∂g/∂t"));
      // numbers
      const Q = quantities();
      const E = "<i>E</i>", Rr = "<i>R</i>", I = "<i>I</i><sub>□</sub>", gt_ = "<i>g</i><sub><i>t</i></sub>", gts_ = "<i>g</i><sub><i>ts</i></sub>";
      const rows = [
        [`V-Write's sum over ${E}`, `∫ ${gt_}(α, α) dα along the diagonal`, f3(Q.pE)],
        [`measured effect of putting ${E} back`, "<i>g</i>(1, 1) − <i>g</i>(0, 1)", f3(Q.meas)],
        ["gap", "measured − V-Write", f3(Q.gap), "on"],
        ["interaction over the triangle", `∬ ${gts_} over <i>t</i> ≤ <i>s</i>`, f3(Q.tri), "on"],
        ["bound on the gap", `½ sup |${gts_}| over <i>t</i> ≤ <i>s</i>`, Q.bound.toFixed(3)],
        [`four-corner interaction ${I}`, "<i>g</i>(1, 1) − <i>g</i>(0, 1) − <i>g</i>(1, 0) + <i>g</i>(0, 0)", f3(Q.I)],
        [`V-Write's gaps for ${E} and for ${Rr}`, `they sum to ${I}`, `${f3(Q.gap)}  and  ${f3(Q.gapR)}`],
        [`Shapley split's gaps for ${E} and for ${Rr}`, `each ${I} / 2`, `${f3(Q.I / 2)}  and  ${f3(Q.I / 2)}`],
      ];
      const tb = $("#faq-tab"); tb.innerHTML = "";
      tb.append(h("thead", {}, h("tr", {}, h("th", {}, "quantity"), h("th", {}, "from the surface"), h("th", {}, "value"))));
      const bd = h("tbody");
      rows.forEach(([a, b, v, cls]) => bd.append(h("tr", { class: cls || "" }, h("td", { html: a }), h("td", { class: "fm", html: b }), h("td", { class: "num" }, v))));
      tb.append(bd);
      let msg;
      if (rho === 0) msg = `The edit stays on its own tokens: Δ<sub><i>R</i></sub> = 0, nothing changes along <i>s</i>, and V-Write's sum over ${E} equals the measured effect of putting ${E} back (gap ${f3(Q.gap)}), whatever the curvature within ${E}.`;
      else if (kap === 0) msg = w !== 0
        ? `The surface is curved within ${E} but has no ${E} × ${Rr} interaction. The curvature bends both paths the same way and cancels, so the gap is ${f3(Q.gap)}.`
        : `With no curvature the surface is a plane, and every path gives the same split.`;
      else if (form === "one") msg = `The interaction has one sign, so the gap is half the four-corner interaction (${f3(Q.gap)} against ${I} = ${f3(Q.I)}). Putting back ${Rr} misses by the same amount, and no map whose scores add up can do better than ${I} / 2 on both; here V-Write coincides with the Shapley split.`;
      else msg = `The interaction changes sign across the diagonal, so the four corners cancel (${I} = ${f3(Q.I)}) and the Shapley split would match both restorations, yet V-Write's diagonal misses by ${f3(Q.gap)}. The corners alone do not show how much the path matters; the bound, which looks at the size of ${gts_} rather than its sum, still covers the gap.`;
      $("#faq-sum").innerHTML = msg;
    }
    const PRE = [
      ["local", "the edit stays local", { w: 1, rho: 0, kap: 3, form: "one" }],
      ["within", "curved within E only", { w: 1.2, rho: 1, kap: 0, form: "one" }],
      ["one", "interaction of one sign", { w: 0.5, rho: 1, kap: 3, form: "one" }],
      ["flip", "interaction that changes sign", { w: 0, rho: 1, kap: 3, form: "flip" }],
    ];
    function set(p) {
      ({ w, rho, kap, form } = p);
      $("#faq-w").value = Math.round(100 * w); $("#faq-r").value = Math.round(100 * rho); $("#faq-k").value = Math.round(100 * kap);
      $$("button", $("#faq-form")).forEach((b) => b.classList.toggle("on", b.dataset.v === form));
      draw();
    }
    tabs($("#faq-pre"), PRE.map(([k, l]) => [k, l]), "one", (k) => set(PRE.find((p) => p[0] === k)[2]), "chip");
    const unpick = () => $$(".chip", $("#faq-pre")).forEach((b) => b.classList.remove("on"));
    $("#faq-w").addEventListener("input", (e) => { w = +e.target.value / 100; unpick(); draw(); });
    $("#faq-r").addEventListener("input", (e) => { rho = +e.target.value / 100; unpick(); draw(); });
    $("#faq-k").addEventListener("input", (e) => { kap = +e.target.value / 100; unpick(); draw(); });
    bindSeg($("#faq-form"), (v) => { form = v; unpick(); draw(); });
    set(PRE[2][2]);
  })();

})();
