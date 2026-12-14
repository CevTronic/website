/* CevTronic – Coming soon: Logo baut sich aus Leiterbahnen auf, danach laufende Leiterbahnen */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), seg = (p, a, b) => clamp((p - a) / (b - a));
  const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const NS = "http://www.w3.org/2000/svg";
  const mk = (tag, at, p) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); p && p.appendChild(e); return e; };
  const draw = (el, t) => { el.style.strokeDashoffset = (1 - t).toFixed(4); el.style.opacity = t > 0 ? "" : 0; };

  const screen = $("#screen"), ht = $("#htraces");
  // Leiterbahnen (gleiche Anordnung wie auf der Webseite)
  const traces = [];
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const pick = (a, b, st) => a + Math.floor(rnd() * ((b - a) / st)) * st;
  for (let i = 0; i < 38; i++) {
    const y = pick(0, 1000, 24), x = pick(-200, 1600, 24);
    const L1 = pick(96, 420, 24), d = rnd() < .5 ? -1 : 1, b = pick(24, 96, 24), L2 = pick(72, 360, 24);
    const dir = x + L1 / 2 < 800 ? 1 : -1;
    const p = [[x, y], [x + dir * L1, y], [x + dir * (L1 + b), y + d * b], [x + dir * (L1 + b + L2), y + d * b]];
    const c = rnd() < .55 ? "c1" : "c2";
    const g = mk("g", { class: c }, ht);
    const path = mk("path", { d: "M" + p.map(q => q.join(" ")).join(" L"), pathLength: 1, "stroke-dasharray": "1 1", "stroke-dashoffset": 1 }, g);
    const c0 = mk("circle", { cx: p[0][0], cy: p[0][1], r: 6, opacity: 0 }, g);
    const c1 = mk("circle", { cx: p[3][0], cy: p[3][1], r: 6, opacity: 0 }, g);
    traces.push({ path, c0, c1, pts: p, col: c === "c1" ? "34,211,238" : "167,139,250", delay: rnd() * .09 });
  }
  const mark = $("#hmark"), k = n => $$(".k" + n, mark), hk = [k(1), k(2), k(3), k(4), k(5)];
  const kdots = $("#kdots"), kdia = $("#kdia");

  function build(q) {   // q: 0 … .52 wie auf der Webseite
    for (const t of traces) {
      const v = ease(seg(q, t.delay, t.delay + .17));
      draw(t.path, v); t.c0.setAttribute("opacity", v > 0 ? 1 : 0); t.c1.setAttribute("opacity", v >= 1 ? 1 : 0);
    }
    hk[0].forEach(e => draw(e, ease(seg(q, .04, .18))));
    kdots.setAttribute("opacity", seg(q, .14, .2) * .55);
    hk[1].forEach(e => draw(e, ease(seg(q, .18, .36))));
    hk[2].forEach(e => draw(e, seg(q, .32, .40)));
    hk[3].forEach(e => draw(e, seg(q, .37, .44)));
    hk[4].forEach(e => draw(e, ease(seg(q, .40, .48))));
    const dv = seg(q, .46, .52);
    kdia.setAttribute("opacity", dv);
    kdia.setAttribute("transform", `rotate(45 50 56) translate(${3.5 * (1 - dv)} ${3.5 * (1 - dv)}) scale(${.5 + .5 * dv})`);
  }

  // Texte nacheinander einblenden
  const reveal = () => {
    const items = [["#title", 0], ["#soon", .35], ["#rule", .6], ["#contact", .85]];
    for (const [sel, d] of items) {
      const e = $(sel); e.classList.add("show"); e.style.transitionDelay = d + "s";
      if (sel === "#rule") e.style.transform = "scaleX(1)";
      else { e.style.opacity = 1; }
    }
    $("#title").style.letterSpacing = ".18em";
  };
  $("#title").style.letterSpacing = ".45em";

  // laufende Leiterbahnen mit leuchtenden Punkten
  const cv = $("#hlive"), ctx = cv.getContext("2d");
  let W = 0, H = 0, S = 1, ox = 0, oy = 0;
  const live = traces.map((t, i) => {
    const segs = []; let len = 0;
    for (let j = 1; j < 4; j++) { const [x1, y1] = t.pts[j - 1], [x2, y2] = t.pts[j], l = Math.hypot(x2 - x1, y2 - y1); segs.push([x1, y1, x2, y2, len, l]); len += l; }
    return { segs, len, col: t.col, sp: .12 + ((i * 37) % 10) / 55, off: ((i * 53) % 100) / 50 };
  });
  const at = (L, d) => { for (const [x1, y1, x2, y2, s0, l] of L.segs) if (d <= s0 + l) { const u = (d - s0) / l; return [x1 + (x2 - x1) * u, y1 + (y2 - y1) * u]; } const z = L.segs[2]; return [z[2], z[3]]; };
  function size() {
    const r = Math.min(devicePixelRatio || 1, 1.5);
    W = cv.clientWidth; H = cv.clientHeight; cv.width = Math.round(W * r); cv.height = Math.round(H * r);
    ctx.setTransform(r, 0, 0, r, 0, 0);
    S = Math.max(W / 1600, H / 1000); ox = (W - 1600 * S) / 2; oy = (H - 1000 * S) / 2;
    const m = mark.getBoundingClientRect(), sc = screen.getBoundingClientRect();
    $$(".shock").forEach(e => { e.style.top = (m.top - sc.top + m.height / 2) + "px"; });
  }
  const sm = x => x * x * (3 - 2 * x);
  function drawLive(t) {
    ctx.clearRect(0, 0, W, H); ctx.save(); ctx.translate(ox, oy); ctx.scale(S, S);
    ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.lineWidth = 3;
    for (const L of live) {
      const ph = (t * L.sp + L.off) % 2; let a = 0, b = 0;
      if (ph < 1) b = sm(ph) * L.len; else { a = sm(ph - 1) * L.len; b = L.len; }
      if (b - a < 2) continue;
      ctx.strokeStyle = `rgba(${L.col},.75)`; ctx.beginPath(); let st = false;
      for (const [x1, y1, x2, y2, s0, l] of L.segs) {
        if (s0 + l < a || s0 > b) continue;
        const u0 = Math.max(0, (a - s0) / l), u1 = Math.min(1, (b - s0) / l);
        if (!st) { ctx.moveTo(x1 + (x2 - x1) * u0, y1 + (y2 - y1) * u0); st = true; }
        ctx.lineTo(x1 + (x2 - x1) * u1, y1 + (y2 - y1) * u1);
      }
      ctx.stroke();
      const hp = at(L, ph < 1 ? b : a);
      ctx.fillStyle = `rgba(${L.col},.95)`; ctx.beginPath(); ctx.arc(hp[0], hp[1], 4.5, 0, 6.283); ctx.fill();
    }
    ctx.restore();
  }

  // Ablauf: 0,3 s Pause, ~3,6 s Aufbau, dann Einschalten
  const T0 = performance.now(), BUILD = 3600;
  let powered = false, frame = 0;
  function loop(now) {
    const t = now - T0;
    if (!powered) {
      const q = seg(t, 300, 300 + BUILD) * .52;
      build(q);
      if (q >= .52) {
        powered = true; size();
        screen.classList.add("power", "lit"); setTimeout(() => screen.classList.remove("power"), 1900);
        reveal();
      }
    } else if ((frame++ & 1) === 0 && !document.hidden) drawLive((now - T0) / 1000);
    requestAnimationFrame(loop);
  }
  addEventListener("resize", () => { if (powered) size(); });
  if (reduced) { build(.52); screen.classList.add("lit"); reveal(); size(); drawLive(0); }
  else requestAnimationFrame(loop);
})();
