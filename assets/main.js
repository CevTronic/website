/* CevTronic – Scroll-Animationen (ohne Bibliotheken, ohne externe Ressourcen) */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const fmt = (v, d = 1) => v.toFixed(d).replace(".", ",");
  const draw = (el, t) => { el.style.strokeDashoffset = (1 - t).toFixed(4); el.style.opacity = t > 0 ? "" : 0; };
  const mouse = { x: 0, y: 0 };
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const NS = "http://www.w3.org/2000/svg";
  const mk = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent && parent.appendChild(e); return e; };

  // Fortschritt einer Szene (0 = Szene beginnt, 1 = Szene endet)
  const progress = el => {
    const r = el.getBoundingClientRect();
    const total = r.height - innerHeight;
    return total <= 0 ? 0 : clamp(-r.top / total);
  };

  /* ================= HERO ================= */
  const hero = $("#hero");
  const ht = $("#htraces");
  const traces = [];
  let deep = null, deepV = -1, grad = null;
  const k = n => $$(".k" + n, $("#hmark"));
  const hk = [k(1), k(2), k(3), k(4), k(5)];
  const kdots = $("#kdots"), kdia = $("#kdia"), hmark = $("#hmark"), htitle = $("#htitle"), hsub = $("#hsub");
  const cue = $("#cue"), nav = $("#nav");
  let intro = 0; const t0 = performance.now();

  let powered = false, powerT = 0, heroOff = 0;
  let way = 1;                                                 // so weit scrollt die Startseite, bis der Leitsatz steht
  const measure = () => { way = Math.max(1, hero.offsetHeight - innerHeight); heroOff = (htitle.offsetHeight + hsub.offsetHeight + 40) / 2; };
  const hcenter = $(".hcenter", hero);

  // Leiterbahnen der Startseite: das Logo sitzt wie ein Chip in der Mitte, vier Bündel laufen darauf zu.
  // Alle Maße kommen aus der fertigen Anordnung, damit die Bahnen auf jedem Bildschirm genau am Logo enden.
  let built = "", logo = [800, 369];
  const home = { s: .1, x: 0, y: 0, bx: 0, by: 0, w: 0 };      // Ziel des Logos in der Kopfzeile, Ausgangslage bx/by
  function layout() {
    const els = [hmark, htitle, hsub], old = els.map(e => e.style.cssText), base = hcenter.getBoundingClientRect();
    els.forEach(e => e.style.transform = "none");
    htitle.style.letterSpacing = htitle.style.paddingLeft = ".18em";
    const box = e => { const b = e.getBoundingClientRect(); return [(b.left - base.left - hlOx) / hlS, (b.top - base.top - hlOy) / hlS, (b.right - base.left - hlOx) / hlS, (b.bottom - base.top - hlOy) / hlS]; };
    const out = els.map(box);
    els.forEach((e, i) => e.style.cssText = old[i]);
    const n = $(".nav img").getBoundingClientRect(), z = n.height / 140, h0 = out[0];   // logo.svg: Bildzeichen 100 von 140 hoch, Rand 20
    Object.assign(home, { bx: h0[0] * hlS + hlOx, by: h0[1] * hlS + hlOy, w: (h0[2] - h0[0]) * hlS, x: n.left + 20 * z, y: n.top + 20 * z });
    home.s = 100 * z / home.w;
    const c = cue.getBoundingClientRect();
    out.push([(c.left - hlOx) / hlS, (hlH - (cue.offsetHeight + 40) - hlOy) / hlS, (c.right - hlOx) / hlS, 1000]);
    return out;
  }
  // Licht und Schatten der Platine als ein fertiges Bild, wird nur bei neuer Fenstergröße gezeichnet
  function schatten(lx, ly) {
    const cv = $("#schatten"), W = hlW, H = hlH, z = Math.min(1, 1600 / Math.max(W, H));
    const flaeche = () => { const c = document.createElement("canvas"); c.width = Math.round(W * z); c.height = Math.round(H * z); return c; };
    const oval = (c, x, y, rx, ry, stops) => {
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); stops.forEach(([p, f]) => g.addColorStop(p, f));
      c.setTransform(z * rx, 0, 0, z * ry, z * x, z * y); c.fillStyle = g; c.fillRect(-x / rx, -y / ry, W / rx, H / ry);
    };
    const t = flaeche(), c = t.getContext("2d");
    if (c.createConicGradient) {                               // Lichtkegel von oben
      const g = c.createConicGradient(-Math.PI / 2, W / 2, -.08 * H);
      [[0, 0], [160, 0], [172, .1], [188, .1], [200, 0], [360, 0]].forEach(([w, a]) => g.addColorStop(w / 360, `rgba(120,150,200,${a})`));
      c.setTransform(z, 0, 0, z, 0, 0); c.fillStyle = g; c.fillRect(0, 0, W, H);
    }
    oval(c, W / 2, H / 2, .75 * W, .7 * H, [[0, "rgba(0,0,0,0)"], [.5, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,.35)"]]);
    c.setTransform(z, 0, 0, z, 0, 0); c.globalCompositeOperation = "destination-in";   // unten weich auslaufen
    const f = c.createLinearGradient(0, 0, 0, H); f.addColorStop(.55, "#000"); f.addColorStop(.98, "rgba(0,0,0,0)"); c.fillStyle = f; c.fillRect(0, 0, W, H);
    cv.width = t.width; cv.height = t.height;
    const s = cv.getContext("2d");
    oval(s, lx, ly, .72 * W, .9 * H, [[0, "rgba(7,11,22,0)"], [.2, "rgba(7,11,22,0)"], [1, "rgba(7,11,22,.7)"]]);   // zum Rand hin treten die Bahnen zurück
    s.setTransform(1, 0, 0, 1, 0, 0); s.drawImage(t, 0, 0);
  }
  function buildTraces() {
    const [m, ...texts] = layout(), id = [m, ...texts].flat().map(v => Math.round(v / 3)).join();
    if (id === built) return;
    built = id; ht.replaceChildren(); traces.length = 0; deepV = -1;
    const w = m[2] - m[0], cx = (m[0] + m[2]) / 2, cy = m[1] + w * .516, U = w * .009, R = 38.5 * U;   // Endlage: Maßstab 0,9 um 50 % / 66 %
    logo = [cx, cy];
    let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const s = Math.min(16, 6.4 * U), four = [-1.5, -.5, .5, 1.5].map(v => v * s), pin = 12, luft = 7;
    const edge = d => Math.sqrt(R * R - d * d) + luft + pin;
    // auf das Logo zu: von links und von oben an den Ring, von rechts an die beiden Anschlüsse
    const zu = [];
    cevParallel([[-80, cy - 150], [cx - 470, cy - 150], [cx - 320, cy], [cx - R, cy]], four).forEach(p => { p[3][0] = cx - edge(p[3][1] - cy); zu.push({ pts: p, end: "pin" }); });
    const ty = cy - R - 70;
    cevParallel([[cx - 170, Math.min(-80, ty - 260)], [cx - 170, ty - 170], [cx, ty], [cx, cy - R]], four).forEach(p => { p[3][1] = cy - edge(p[3][0] - cx); zu.push({ pts: p, end: "pin" }); });
    for (const o of [-1, 1]) {
      const y = cy + o * 30 * U, nx = cx + 45.5 * U;
      cevParallel([[1680, y + o * 130], [cx + 610, y + o * 130], [cx + 480, y], [nx, y]], [0, s, 2 * s]).forEach((p, k) => {
        if (k) p[3][0] = nx + 26 + k * s * 1.4;
        zu.push({ pts: p, end: k ? "via" : "" });
      });
    }
    const avoid = [[cx - R - 90, cy - R - 60, cx + 60 * U, cy + R + 60], ...texts.map(b => [b[0] - 60, b[1] - 34, b[2] + 60, b[3] + 34])];
    // unten endet die Fläche am Bildrand: dort schließt der Hintergrund der übrigen Seite an (bg.js)
    const area = { x0: -60, y0: -60, x1: 1660, y1: (hlH - hlOy) / hlS - 6, s: 15, mid: logo, rnd, avoid, block: zu.map(z => z.pts) };
    const bahnen = cevBahnen({ ...area, gap: 5.2 });
    // zweite Lage: läuft dunkler unter den oberen Bahnen durch
    const unten = cevBahnen({ ...area, gap: hlW < 700 ? 6 : 10, tief: true, block: [], avoid: hlW < 700 ? avoid.slice(0, 2) : avoid });   // am Handy auch hinter den Zeilen, sonst bliebe die Fläche leer
    const f1 = v => v.toFixed(1), ring = q => `M${f1(q[0] - 4.4)} ${f1(q[1])}a4.4 4.4 0 1 0 8.8 0a4.4 4.4 0 1 0 -8.8 0`;
    const line = p => "M" + p.map(q => q.map(f1).join(" ")).join("L");
    const pad = (a, b, g) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return mk("path", { class: "pad", d: `M${a[0]} ${a[1]}l${(a[0] - b[0]) / l * pin} ${(a[1] - b[1]) / l * pin}`, opacity: 0 }, g); };
    const via = (q, g) => mk("circle", { cx: q[0], cy: q[1], r: 4.4, opacity: 0 }, g);
    grad = mk("linearGradient", { id: "gbahn", gradientUnits: "userSpaceOnUse", x1: -hlOx / hlS, y1: 0, x2: 1600 + hlOx / hlS, y2: 0 }, ht);
    cevFarben.ruhe.forEach((f, i) => mk("stop", { offset: i / 2, "stop-color": f }, grad));
    deep = mk("path", { class: "deep", opacity: 0, d: unten.map(({ pts: p }) => line(p) + ring(p[0]) + ring(p[p.length - 1])).join("") }, ht);
    const add = (p, zum, delay, ends) => {
      const g = mk("g", zum ? { class: "zu" } : {}, ht);
      const path = mk("path", { d: line(p), pathLength: 1, "stroke-dasharray": "1 1", "stroke-dashoffset": 1 }, g);
      const [c0, c1] = ends(g);
      traces.push({ path, c0, c1, pts: p, zu: zum, delay, done: -1 });
    };
    for (const { pts: p, pad: f } of bahnen) add(p, false, Math.abs(p[0][0] - 800) / 800 * .05 + rnd() * .04, g => [f ? pad(p[0], p[1], g) : via(p[0], g), via(p[p.length - 1], g)]);
    for (const { pts: p, end } of zu) add(p, true, .02 + rnd() * .03, g => [null, end === "pin" ? pad(p[3], p[2], g) : end ? via(p[3], g) : null]);
    buildLive();
    // zum Rand hin dunkler, vom Logo aus gemessen
    schatten(cx * hlS + hlOx, cy * hlS + hlOy);
  }
  const LAND = .92;   // hier ist das Logo in der Kopfzeile angekommen
  const INTRO = .6;   // bis hier baut sich alles automatisch auf
  // Flug des Logos in die Kopfzeile: fertige Bilder in vier Größen, die nur verschoben und skaliert werden.
  // Ein SVG müsste der Browser in jeder Größe neu zeichnen, das ruckelt auf großen Bildschirmen.
  const hfly = $("#hfly"), stufen = [];
  let fertig = false, ziel = 0, flug = 0, flugT = 0, flugId = "";
  function flugBilder() {
    const px = Math.min(1400, Math.ceil(home.w * 1.36 * Math.min(devicePixelRatio || 1, 2))), id = px + "/" + Math.round(home.w);
    if (reduced || !home.w || id === flugId) return;
    flugId = id; hfly.replaceChildren(); stufen.length = 0;
    for (let n = 0; n < 4; n++) {
      const c = document.createElement("canvas"), g = c.getContext("2d"), z = Math.max(8, Math.round(px / 2 ** n));
      c.width = c.height = z; c.style.width = c.style.height = home.w + "px"; g.scale(z / 100, z / 100);
      const zug = (sel, col, w) => {
        g.strokeStyle = col; g.lineWidth = w;
        $$(sel, hmark).forEach(e => {
          if (e.tagName !== "circle") { g.stroke(new Path2D(e.getAttribute("d"))); return; }
          g.beginPath(); g.arc(+e.getAttribute("cx"), +e.getAttribute("cy"), +e.getAttribute("r"), 0, 6.2832); g.stroke();
        });
      };
      g.lineCap = g.lineJoin = "round";
      g.save(); g.beginPath(); g.arc(50, 50, 27, 0, 6.2832); g.clip(); g.globalAlpha = .55; zug(".k1", "#22D3EE", 1.4); g.restore();
      g.globalAlpha = .55; g.fillStyle = "#22D3EE"; $$("circle", kdots).forEach(e => { g.beginPath(); g.arc(+e.getAttribute("cx"), +e.getAttribute("cy"), 1.7, 0, 6.2832); g.fill(); }); g.globalAlpha = 1;
      const ring = g.createLinearGradient(16, 16, 74, 84); ring.addColorStop(0, "#22D3EE"); ring.addColorStop(1, "#A78BFA");
      zug(".k2", ring, 9); zug(".k3", "#E2E8F0", 3); zug(".k4", "#E2E8F0", 3); zug(".k5", "#E2E8F0", 6);
      g.translate(50, 56); g.rotate(Math.PI / 4); g.translate(-50, -56);
      const r = g.createLinearGradient(46.5, 52.5, 53.5, 59.5); r.addColorStop(0, "#22D3EE"); r.addColorStop(1, "#A78BFA");
      g.fillStyle = r; g.beginPath(); if (g.roundRect) g.roundRect(46.5, 52.5, 7, 7, 1.2); else g.rect(46.5, 52.5, 7, 7); g.fill();
      hfly.append(c); stufen.push([c, z]);
    }
  }
  // Lage des Logos bei Scrollstand ps: erst größer, dann in einer Bewegung kleiner bis genau auf das Logo der Kopfzeile
  function lage(ps, m) {
    const y = ps * way, e = reduced ? 0 : ease(seg(ps, .1, LAND)), w = home.w || 1;
    const auf = reduced ? 0 : .5 - .5 * Math.cos(2 * Math.PI * seg(ps, 0, .6));
    const s0 = (1.12 - .22 * m) * (1 + .5 * auf * (1 - e)), sc = (s0 * Math.pow(home.s / s0, e) + s0 + (home.s - s0) * e) / 2;
    const zx = home.x - home.bx - (1 - home.s) * .5 * w, zy = home.y - home.by - (1 - home.s) * .66 * w;
    // Höhe: folgt erst der Seite und läuft dann weich in die Zielhöhe, nie über den oberen Rand hinaus
    const frei = Math.max(20, home.by + .66 * w - .52 * w * sc - 12), folgt = reduced ? -y : -frei * (1 - Math.exp(-y / frei));
    return [zx * e, (1 - e) * (1 - m) * heroOff + (1 - e) * folgt + zy * e, sc];
  }
  // läuft dem Scrollen einen Hauch weich hinterher, damit einzelne Scrollschritte nicht als Sprung zu sehen sind
  function flugSchritt(now) {
    if (flug !== ziel) {
      const dt = Math.min(50, now - flugT);
      flug += (ziel - flug) * (1 - Math.exp(-dt / 45));
      if (Math.abs(ziel - flug) < .0006) flug = ziel;
      landen();
    }
    flugT = now;
    const an = fertig && !reduced && (flug > 0 || ziel > 0);
    hero.classList.toggle("fliegt", an);
    if (!an) return;
    const [x, y, sc] = lage(flug, 1), f = 1 - seg(ziel, 0, .5), soll = sc * home.w * Math.min(devicePixelRatio || 1, 2);
    let n = 0; while (n < 3 && stufen[n + 1][1] >= soll) n++;
    stufen.forEach(([c], i) => { const o = i === n ? "1" : "0"; if (c.style.opacity !== o) c.style.opacity = o; });
    stufen[n][0].style.transform = `translate(${home.bx + x + mouse.x * -10 * f}px,${home.by + y + mouse.y * -8 * f}px) scale(${sc})`;
  }
  function heroUpdate(ps) {
    ziel = ps;
    if (!fertig && intro >= INTRO && !reduced) { fertig = true; flug = ps; hero.classList.add("fertig"); }
    const p = Math.min(1, intro + ps * (1 - INTRO));
    const q = seg(p, 0, .40) * .52;          // Aufbau des Logos
    const dp = ease(seg(q, .06, .34));
    if (deep && dp !== deepV) { deepV = dp; deep.setAttribute("opacity", dp); }
    for (const t of traces) {
      let v = ease(seg(q, t.delay, t.delay + .17));
      if (t.zu && !reduced && !fertig) v = Math.min(v, 1 - ease(seg(ps, .02 + t.delay * 1.6, .4 + t.delay * 1.6)));   // löst sich vom Logo aus nach außen auf
      if (v === t.done) continue; t.done = v;     // nur ändern, was sich ändert
      draw(t.path, v);
      if (t.c0) t.c0.setAttribute("opacity", v > 0 ? 1 : 0);
      if (t.c1) t.c1.setAttribute("opacity", v >= 1 ? 1 : 0);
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
    // Einschalten: Lichtblitz + Schockwelle
    if (p >= .40 && !powered && !reduced) {
      powered = true; hero.classList.add("power", "lit"); clearTimeout(powerT);
      powerT = setTimeout(() => hero.classList.remove("power"), 1900);
    } else if (p < .37 && powered) { powered = false; hero.classList.remove("lit"); }
    if (reduced) hero.classList.add("lit");
    // Logo rückt nach oben, Titel erscheint
    const m = ease(seg(p, .40, .54));
    // Platine und Texte scrollen ganz normal mit der Seite weg, nur das Logo bleibt im Bild und wandert (flugSchritt).
    // Solange der Aufbau noch läuft, übernimmt das SVG die Bewegung selbst.
    if (!fertig || ps === 0) { const [x, y, sc] = lage(ps, m); hmark.style.transform = `translate(${x}px,${y + ps * way}px) scale(${sc})`; }
    hero.classList.toggle("flying", ps > .02);
    const out = innerHeight < 480 ? 1 - seg(ps, .06, .28) : 1 - seg(ps, .2, .6);   // Handy quer: weniger Platz, Titel geht früher
    const tt = ease(seg(p, .42, .54));
    htitle.style.opacity = tt * out;
    htitle.style.transform = `translateY(${(1 - tt) * 40}px)`;
    htitle.style.letterSpacing = `${.18 + (1 - tt) * .3}em`; htitle.style.paddingLeft = `${.18 + (1 - tt) * .3}em`;
    const st = seg(p, .5, .6);
    hsub.style.opacity = st * out; hsub.style.transform = `translateY(${(1 - st) * 20}px)`;
    const f = seg(ps, 0, .5);                                  // Mausbewegung klingt beim Scrollen aus
    hcenter.style.transform = `translate(${mouse.x * -10 * (1 - f)}px,${mouse.y * -8 * (1 - f)}px)`;
    ht.style.translate = hlv.style.translate = `${mouse.x * -10 * (1 - f)}px ${mouse.y * -8 * (1 - f)}px`;   // bewegt sich mit dem Logo
    const cueO = intro >= INTRO ? 1 - seg(ps, .02, .15) : 0;
    cue.style.opacity = cueO; cue.style.visibility = cueO > .02 ? "visible" : "hidden";
  }

  /* ================= LAUFBAND ================= */
  const band = $("#band"), r1 = $("#r1"), r2 = $("#r2");
  function bandUpdate(r) {
    if (r.bottom < 0 || r.top > innerHeight) return;
    const t = (innerHeight - r.top) / (innerHeight + r.height);
    r1.style.transform = `translateX(${-10 - t * 25}%)`;
    r2.style.transform = `translateX(${-35 + t * 25}%)`;
  }

  /* ================= Lebende Leiterbahnen (Canvas) ================= */
  const hlv = $("#hlive"), hctx = hlv.getContext("2d");
  let hlW = 0, hlH = 0, hlS = 1, hlOx = 0, hlOy = 0, hlOn = false, hlG = null;
  let live = [], feed = [], zuL = [], hlR = null, feedI = -1, feedT = 0;
  const kglow = $("#kglow");
  function buildLive() {
    const prep = (t, i) => {
      const segs = []; let len = 0;
      for (let k = 1; k < t.pts.length; k++) { const [x1, y1] = t.pts[k - 1], [x2, y2] = t.pts[k]; const l = Math.hypot(x2 - x1, y2 - y1); segs.push([x1, y1, x2, y2, len, l]); len += l; }
      return { segs, len, sp: .12 + ((i * 37) % 10) / 55, off: ((i * 53) % 100) / 50 };
    };
    live = traces.filter((t, i) => !t.zu && i % 7 === 0).map(prep);   // Strom fließt nur auf einzelnen Bahnen
    // Bahnen, auf denen ein Lichtpunkt zum Logo wandert (nur die, die dort auch ankommen), ab dem sichtbaren Rand
    const l = -hlOx / hlS - 20, o = -hlOy / hlS - 20;
    feed = traces.filter((t, i, a) => t.zu && t.c1?.nodeName !== "circle").map(prep);
    for (const L of feed) { L.d0 = 0; for (let d = 0; d < L.len; d += 10) { const [x, y] = at(L, d); if (x > l && x < 1600 - l && y > o && y < 1000 - o) { L.d0 = d; break; } } }
    zuL = traces.filter(t => t.zu).map((t, i) => Object.assign(prep(t, i), { delay: t.delay, end: !t.c1 ? "" : t.c1.nodeName === "circle" ? "via" : "pin" }));
    feedT = 0;
  }
  const at = (L, d) => { for (const [x1, y1, x2, y2, s0, l] of L.segs) if (d <= s0 + l) { const u = (d - s0) / l; return [x1 + (x2 - x1) * u, y1 + (y2 - y1) * u]; } const z = L.segs[L.segs.length - 1]; return [z[2], z[3]]; };
  function sizeLive() {
    hlW = hlv.clientWidth; hlH = hlv.clientHeight;
    const r = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(4.5e6 / (hlW * hlH)));   // sehr große Bildschirme: Rechenzeit begrenzen
    hlv.width = Math.round(hlW * r); hlv.height = Math.round(hlH * r);
    hctx.setTransform(r, 0, 0, r, 0, 0);
    hlS = Math.max(hlW / 1600, hlH / 1000); hlOx = (hlW - 1600 * hlS) / 2; hlOy = (hlH - 1000 * hlS) / 2;
    const l = -hlOx / hlS;                                    // Verlauf passt sich dem sichtbaren Ausschnitt an (Handy)
    hlG = cevVerlauf(hctx, l, 1600 - l, cevFarben.strom); hlR = cevVerlauf(hctx, l, 1600 - l, cevFarben.ruhe);
    buildTraces(); flugBilder();
  }
  // Bahnen zum Logo: lösen sich beim Scrollen vom Logo aus nach außen auf
  function drawZu(c) {
    c.globalAlpha = .5; c.strokeStyle = hlR;
    for (const L of zuL) {
      const v = 1 - ease(seg(ziel, .02 + L.delay * 1.6, .4 + L.delay * 1.6)), b = v * L.len; if (v <= 0) continue;
      c.lineCap = "butt"; c.lineWidth = 2.6; c.beginPath(); c.moveTo(L.segs[0][0], L.segs[0][1]);
      for (const [x1, y1, x2, y2, s0, l] of L.segs) { if (s0 >= b) break; const u = Math.min(1, (b - s0) / l); c.lineTo(x1 + (x2 - x1) * u, y1 + (y2 - y1) * u); }
      c.stroke();
      if (v < 1 || !L.end) continue;
      const [x1, y1, x2, y2, , l] = L.segs[L.segs.length - 1]; c.beginPath();
      if (L.end === "via") { c.lineWidth = 2; c.arc(x2, y2, 4.4, 0, 6.283); }
      else { c.lineWidth = 7; c.moveTo(x2, y2); c.lineTo(x2 + (x2 - x1) / l * 12, y2 + (y2 - y1) / l * 12); }
      c.stroke();
    }
  }
  function drawLive(t) {
    const c = hctx; c.clearRect(0, 0, hlW, hlH);
    c.save(); c.translate(hlOx, hlOy); c.scale(hlS, hlS);
    c.lineCap = "round"; c.lineJoin = "round"; c.lineWidth = 3;
    if (fertig) drawZu(c);
    c.lineCap = "round"; c.lineWidth = 3; c.strokeStyle = c.fillStyle = hlG;
    for (const L of live) {   // baut sich auf und wieder ab, hin und her
      const ph = (t * L.sp + L.off) % 2, e = x => x * x * (3 - 2 * x);
      let a = 0, b = 0;
      if (ph < 1) b = e(ph) * L.len; else { a = e(ph - 1) * L.len; b = L.len; }
      if (b - a < 2) continue;
      c.globalAlpha = .75; c.beginPath();
      let started = false;
      for (const [x1, y1, x2, y2, s0, l] of L.segs) {
        const s1 = s0 + l; if (s1 < a || s0 > b) continue;
        const u0 = Math.max(0, (a - s0) / l), u1 = Math.min(1, (b - s0) / l);
        const p0 = [x1 + (x2 - x1) * u0, y1 + (y2 - y1) * u0], p1 = [x1 + (x2 - x1) * u1, y1 + (y2 - y1) * u1];
        if (!started) { c.moveTo(p0[0], p0[1]); started = true; } c.lineTo(p1[0], p1[1]);
      }
      c.stroke();
      const hp = at(L, ph < 1 ? b : a);   // leuchtender Kopf
      c.globalAlpha = .9; c.beginPath(); c.arc(hp[0], hp[1], 4.5, 0, 6.283); c.fill();
    }
    drawFeed(c, t);
    c.restore();
  }
  // ab und zu wandert ein Lichtpunkt zum Logo; kommt er an, leuchtet es kurz leicht auf
  const PAUSE = 2.6, TEMPO = 330, SCHWEIF = 170;
  function drawFeed(c, t) {
    if (!feed.length || hero.classList.contains("flying")) return;
    if (!feedT) feedT = t + .8;
    if (t < feedT) return;
    if (feedI < 0) feedI = 0;
    const L = feed[(feedI * 5 + 1) % feed.length], dur = Math.max(1.3, (L.len - L.d0) / TEMPO), u = (t - feedT) / dur;
    const d = L.d0 + (L.len - L.d0) * Math.min(1, u) + SCHWEIF * Math.max(0, u - 1) * dur * 2.4, head = Math.min(L.len, d);
    if (u >= 1 && !L.da) {
      L.da = true;
      if (kglow.animate && !hero.classList.contains("flying")) kglow.animate([{ opacity: 0 }, { opacity: 1, offset: .22 }, { opacity: 0 }], { duration: 1500, easing: "ease-out" });
    }
    if (d - SCHWEIF >= L.len) { L.da = false; feedI++; feedT = t + PAUSE; return; }
    for (let k = 0; k < 8; k++) {                              // Schweif, nach hinten schwächer
      const a = Math.max(L.d0, d - SCHWEIF * (k + 1) / 8), b = Math.min(L.len, d - SCHWEIF * k / 8);
      if (b <= a) continue;
      c.globalAlpha = .95 * (1 - k / 8); c.beginPath(); c.moveTo(...at(L, a));
      for (const [, , x2, y2, s0, l] of L.segs) if (s0 + l > a && s0 + l < b) c.lineTo(x2, y2);
      c.lineTo(...at(L, b)); c.stroke();
    }
    if (u < 1) { const h = at(L, head); c.globalAlpha = 1; c.beginPath(); c.arc(h[0], h[1], 5.5, 0, 6.283); c.fill(); }
  }

  /* ================= STATEMENT ================= */
  const words = $("#words");
  const hl = (words.dataset.hl || "").split(",");
  const wspans = words.textContent.trim().split(/\s+/).map(w => {
    const s = document.createElement("span"); s.textContent = w + " ";
    if (hl.includes(w)) s.className = "hl"; return s;
  });
  words.textContent = ""; wspans.forEach(s => words.appendChild(s));
  // baut sich automatisch auf, sobald der Satz ins Bild kommt
  wspans.forEach((s, i) => { s.style.transitionDelay = (i * .05).toFixed(2) + "s"; });
  const wio = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { wspans.forEach(s => s.classList.add("on")); wio.disconnect(); }
  }), { threshold: .35 });
  wio.observe(words);
  function statementUpdate() {}

  /* ================= HAUS ================= */
  const house = $("#house");
  const walls = $$("#walls .d", house);
  const lamps = $$("#lamps .lamp", house), glows = $$("#glows .glow", house);
  const blinds = $$("#blinds rect", house), wins = $$("#wins rect", house);
  const temps = $$("#temps .temp", house), heats = $$("#temps .heat", house);
  const sec = $("#sec", house), contacts = $$(".contact", sec), cone = $(".cone", sec), bow = $("#lockbow", house);
  const central = $("#central", house), leds = $$(".led", house);
  const hreplay = $("#hreplay");
  const app = $("#app"), hsteps = $$("#hsteps .step"), hdots = $$("#hdots button"), lbls = $("#lbls", house);
  const car = $("#car", house), carin = $("#carin", house), beam = $("#beamp", house), gate = $("#gate", house), shield = $("#shield", house);
  const appT = $("b", app), appV = $$("em", app);
  const OUT = 1, HOME = 1.28, HEND = 1.58;   // ab hier: wegfahren, ankommen, Ende
  const stepAt = [0, .15, .32, .48, .64, .8, OUT, HOME];
  const stepEnd = i => i < stepAt.length - 1 ? stepAt[i + 1] - .004 : HEND;
  let houseP = 0;
  const skyday = $("#skyday"), skynight = $("#skynight"), sun = $("#sun", house), stars = $("#stars", house), moon = $("#moon", house);
  function houseUpdate(p) {
    houseP = p;
    const night = p < OUT ? seg(p, .14, .3) : 1 - seg(p, 1, 1.1);
    skyday.style.opacity = (1 - night) * .72; skynight.style.opacity = night * .7;
    const st = seg(p, 0, .3);
    let sx = 480 + 95 * st * st, sy = 60 + 340 * st * st;
    if (p >= OUT) {   // neuer Tag: Sonnenaufgang links, tagsüber im Bogen, nachmittags rechts über dem Horizont
      const w = (200 - 50 * ease(seg(p, 1, 1.12)) - 110 * ease(seg(p, 1.2, HOME)) - 22 * seg(p, HOME, HEND)) * Math.PI / 180;
      sx = 300 + 290 * Math.cos(w); sy = 330 - 310 * Math.sin(w);
    }
    sun.setAttribute("cx", sx.toFixed(1)); sun.setAttribute("cy", sy.toFixed(1));
    sun.setAttribute("opacity", p < OUT ? 1 - seg(p, .22, .3) : seg(p, 1, 1.03));
    const dawn = 1 - seg(p, 1, 1.07);
    stars.setAttribute("opacity", seg(p, .22, .32) * dawn); moon.setAttribute("opacity", seg(p, .24, .34) * dawn);
    walls.forEach((w, i) => draw(w, ease(seg(p, i * .008, .1 + i * .008))));
    lbls.setAttribute("opacity", seg(p, .1, .15));
    let s = 0; stepAt.forEach((a, i) => { if (p >= a) s = i; });
    hsteps.forEach((e, i) => e.classList.toggle("on", i === s));
    hdots.forEach((e, i) => {
      e.setAttribute("aria-pressed", i === s);
      e.lastElementChild.style.transform = `scaleX(${i === s ? seg(p, stepAt[i], stepEnd(i)).toFixed(3) : 0})`;
    });
    const lp = p < OUT ? seg(p, .16, .28) : p < HOME ? 1 - seg(p, 1.12, 1.2) : seg(p, 1.36, 1.46);
    lamps.forEach((l, i) => { const on = lp > (i + .5) / 4 && !(p >= HOME && i < 2); l.classList.toggle("on", on); glows[i].style.opacity = on ? 1 : 0; });
    const bp = seg(p, .33, .45);
    // abends ganz zu, bei Sonnenaufgang hoch, bei Abwesenheit wieder zu
    const full = p < OUT ? 1 : p < HOME ? 1 - ease(seg(p, 1, 1.07)) + ease(seg(p, 1.14, 1.22)) : 1 - ease(seg(p, 1.38, 1.48));
    blinds.forEach((b, i) => { const v = seg(bp, i * .12, .64 + i * .12); b.setAttribute("height", (wins[i].getAttribute("height") * full * ease(v)).toFixed(1)); });
    const tp = p < OUT ? seg(p, .49, .6) : p < HOME ? 1 - seg(p, 1.14, 1.24) : seg(p, 1.42, 1.54);
    temps.forEach(t => { const to = +t.dataset.to; t.style.opacity = p >= OUT ? 1 : clamp(tp * 4); t.textContent = fmt(17 + (to - 17) * ease(tp)) + "°"; });
    heats.forEach(h => h.style.opacity = p >= OUT && p < HOME ? 0 : tp > 0 && tp < 1 ? .9 : tp >= 1 && p < .64 ? .35 : 0);
    const sp = seg(p, .65, .77);
    sec.style.opacity = clamp(sp * 3);
    contacts.forEach((c, i) => c.classList.toggle("ok", sp > (i + 1) / 6));
    const locked = sp > .85 && p < 1.44;
    bow.classList.toggle("ok", locked);
    bow.setAttribute("d", locked ? "M4 -1 V-5 a5 5 0 0 1 10 0 V-1" : "M4 -1 V-9 a5 5 0 0 1 10 0 V-6");
    central.setAttribute("opacity", seg(p, .8, .85));
    const bv = seg(p, .82, .93);
    leds.forEach((l, i) => l.classList.toggle("on", bv > .3 + i * .3));
    // Anwesenheit: Auto, Garagentor, Alarm
    const away = p >= 1.2 && p < 1.36, back = p >= HOME;
    const out = ease(seg(p, 1.045, 1.17)), inn = ease(seg(p, 1.28, 1.42));
    const cx = back ? 516 + (1 - inn) * 290 : 516 + out * 290;
    car.setAttribute("transform", `translate(${cx.toFixed(1)} 413)`);
    car.setAttribute("opacity", p < OUT ? seg(p, .1, .15) : (back ? seg(inn, 0, .25) : 1 - seg(out, .75, 1)).toFixed(2));
    carin.setAttribute("transform", back ? "translate(84 0) scale(-1 1)" : "");
    beam.setAttribute("opacity", back ? (.45 * (1 - seg(p, 1.4, 1.44))).toFixed(2) : (.7 * seg(p, 1.01, 1.04)).toFixed(2));
    const g = back ? ease(seg(p, 1.3, 1.35)) - ease(seg(p, 1.43, 1.48)) : ease(seg(p, 1, 1.045)) - ease(seg(p, 1.15, 1.2));
    gate.setAttribute("y2", (445 - 69 * g).toFixed(1)); gate.setAttribute("opacity", seg(p, .1, .15));
    shield.setAttribute("opacity", back ? 1 - seg(p, 1.35, 1.39) : seg(p, 1.2, 1.25));
    house.classList.toggle("armed", away); app.classList.toggle("away", away);
    const nOn = lamps.filter(l => l.classList.contains("on")).length;
    const vals = [away ? "Abwesend" : "Anwesend", nOn ? nOn + " an" : "aus",
      Math.round((p < OUT ? ease(bp) : full) * 100) + " %", fmt(17 + 4.5 * ease(tp)) + " °C", locked ? "verriegelt" : "entriegelt", away ? "ja" : "nein"];
    // Zeile zur laufenden Funktion hervorheben; bei Abwesend/Anwesend steht der Status im Titel
    const act = [-1, 0, 1, 2, 3, -1, -1, -1][s];
    appV.forEach((e, i) => e.parentNode.classList.toggle("act", i === act)); app.classList.toggle("one", act >= 0); app.classList.toggle("hi", s === 5);
    [appT, ...appV].forEach((e, i) => { if (e.textContent !== vals[i]) e.textContent = vals[i]; });
    hreplay.classList.toggle("on", p >= auto.house.end && !reduced);
  }

  /* ================= NETZWERK ================= */
  // läuft wie das Haus von selbst; p = 0…1, acht gleich lange Schritte
  const net = $("#net"), NS8 = 8;
  const nw = $$("#nwalls .d", net), ncab = $$("#ncab path", net), naps = $$("#naps .ap", net), nwaves = $$("#nwaves circle", net);
  const ndev = $$("#ndev .dv", net), nled = $$("#nrack .led", net), nsig = $$("#nsig path", net), nbad = $$("#nbad circle", net);
  const nid = {}; ["nlbls", "nghost", "nint", "nrack", "ncam", "ncamb", "nme", "nbox", "nguest", "nleg", "nshield"].forEach(i => { nid[i] = $("#" + i, net); });
  const nsteps = $$("#nsteps .step"), ndots = $$("#ndots button");
  const napp = $("#napp"), nappT = $("b", napp), nappV = $$("em", napp);
  // Datenpakete: Weg einmal abtasten, danach nur noch nachschlagen
  const npts = ncab.map(c => { const L = c.getTotalLength(); return Array.from({ length: 61 }, (_, k) => { const q = c.getPointAtLength(L * k / 60); return [q.x.toFixed(1), q.y.toFixed(1)]; }); });
  const npk = ncab.map(() => mk("circle", { class: "pkt", r: 3.4, opacity: 0 }, $("#npk", net)));
  let netLive = [];
  const op = (e, v) => e.setAttribute("opacity", (+v).toFixed(3));
  function netUpdate(p) {
    const q = (i, a, b) => seg(p, (i + a) / NS8, (i + b) / NS8);
    const s = Math.min(NS8 - 1, Math.floor(p * NS8 + 1e-6));
    nsteps.forEach((x, i) => x.classList.toggle("on", i === s));
    ndots.forEach((x, i) => { x.setAttribute("aria-pressed", i === s); x.lastElementChild.style.transform = `scaleX(${i === s ? q(i, 0, 1).toFixed(3) : 0})`; });
    // 1 Planung
    nw.forEach((w, i) => draw(w, ease(q(0, i * .04, .5 + i * .04))));
    op(nid.nlbls, q(0, .5, .8)); op(nid.nghost, q(0, .6, .85) * (1 - q(2, 0, .25)));
    // 2 Zentrale
    op(nid.nint, q(1, 0, .2)); op(nid.nrack, q(1, .2, .4));
    nled.forEach((l, i) => l.classList.toggle("on", q(1, .4, .7) > (i + .5) / nled.length));
    const cabV = [q(1, 0, .35), q(1, .45, .95), q(1, .5, .95), q(1, .5, .95), q(3, 0, .15), q(4, 0, .2)];
    netLive = cabV.map((v, i) => { draw(ncab[i], ease(v)); return v >= 1; });
    // 3 WLAN
    const apOn = [.05, .18, .31].map(a => q(2, a, a + .1));
    naps.forEach((a, i) => { a.style.opacity = q(1, .85, 1); a.classList.toggle("on", apOn[i] >= 1); });
    nwaves.forEach((w, i) => op(w, apOn[i] * (p * NS8 < 3 ? 1 : .55)));
    const walk = ease(q(2, .42, .98));
    nid.nme.setAttribute("transform", `translate(${(255 + 355 * walk).toFixed(1)} ${(445 - Math.abs(Math.sin(walk * 26)) * 2).toFixed(1)})`);
    op(nid.nme, q(2, .3, .42));
    nsig.forEach((b, i) => b.classList.toggle("on", q(2, .34, .46) > i / 4));
    // 4 Geräte
    const dv = [.12, .28, .42, .56, .7, .8].map(a => q(3, a, a + .1) >= 1);
    ndev.forEach((d, i) => d.classList.toggle("on", dv[i]));
    // 5 Kameras
    op(nid.ncamb, q(4, .1, .25)); op(nid.ncam, q(4, .25, .45) * (p * NS8 < 5 ? 1 : .45)); op(nid.nbox, q(4, .5, .65) * (1 - q(5, 0, .1)));
    // 6 getrennte Netze
    const guest = q(5, .45, .6) >= 1;
    net.classList.toggle("split3", q(5, .2, .25) >= 1); nid.nguest.classList.toggle("on", guest); op(nid.nleg, q(5, .15, .35));
    // 7 Schutz: Unbekanntes prallt an der Firewall ab
    op(nid.nshield, q(6, 0, .15));
    let blocked = 0;
    nbad.forEach((b, i) => {
      const u = q(6, .15 + i * .22, .55 + i * .22), hit = u > .55; if (hit) blocked++;
      b.setAttribute("cx", (hit ? 548 + (u - .55) * 180 : 740 - u / .55 * 192).toFixed(1));
      b.setAttribute("cy", (475 + (hit ? (u - .55) * 70 * (i % 2 ? -1 : 1) : 0)).toFixed(1));
      op(b, u <= 0 ? 0 : hit ? 1 - (u - .55) / .45 : 1);
    });
    nid.nshield.classList.toggle("hit", s === 6 && blocked > 0);
    // Übersicht
    const nAp = apOn.filter(v => v >= 1).length;
    const nDev = (q(2, .34, .46) >= 1 ? 1 : 0) + dv.filter(Boolean).length + (q(3, .85, .95) >= 1 ? 1 : 0) + (guest ? 1 : 0);
    const vals = [q(1, .35, .4) >= 1 ? "Online" : "Offline", nAp === 3 ? "überall" : nAp ? "startet" : "aus", nDev, q(4, .25, .45) >= 1 ? "aktiv" : "aus", q(5, .2, .25) >= 1 ? "3 getrennt" : p * NS8 >= 1.4 ? "1" : "–", blocked];
    const act = s - 2;
    nappV.forEach((x, i) => x.parentNode.classList.toggle("act", i === act));
    napp.classList.toggle("one", act >= 0 && act < 5); napp.classList.toggle("hi", s === 7);
    [nappT, ...nappV].forEach((x, i) => { const v = String(vals[i]); if (x.textContent !== v) x.textContent = v; });
  }

  /* ================= ABLAUF ================= */
  const flow = $("#flow"), fst = $$(".st", flow);
  function flowUpdate(r) {
    const fp = clamp((innerHeight * .85 - r.top) / (r.height + innerHeight * .25));
    flow.style.setProperty("--fp", fp.toFixed(3));
    fst.forEach((s, i) => s.classList.toggle("on", fp >= i / 3 - .001 && fp > .02));
  }

  /* ================= Einblenden + Zähler ================= */
  const countUp = el => {
    const to = +el.dataset.count, from = +el.textContent, t1 = performance.now();
    const tick = now => { const v = ease(clamp((now - t1) / 1400)); el.textContent = Math.round(from + (to - from) * v); if (v < 1) requestAnimationFrame(tick); };
    reduced ? (el.textContent = to) : requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add("in");
    $$("[data-count]", e.target).forEach(countUp);
    if (e.target.dataset.count) countUp(e.target.querySelector("b") || e.target);
    io.unobserve(e.target);
  }), { threshold: .18 });
  $$(".rv").forEach(e => io.observe(e));

  /* ================= Handy-Leiste: im Kontaktbereich ausblenden, dort stehen dieselben Wege ================= */
  new IntersectionObserver(es => es.forEach(e => $("#mbar").classList.toggle("off", e.isIntersecting || e.boundingClientRect.top < 0)),
    { rootMargin: "0px 0px -25% 0px" }).observe($("#kontakt"));

  /* ================= Navigation ================= */
  const navLinks = $$(".nav ul a");
  const sections = navLinks.map(a => $(a.getAttribute("href")));
  // die Kopfzeile übernimmt erst, wenn das Logo wirklich dort angekommen ist
  let vorbei = false;
  function landen() { nav.classList.toggle("show", vorbei && (!fertig || reduced || flug >= LAND)); }
  function navUpdate(heroBottom, tops, flowTop) {
    vorbei = heroBottom < innerHeight + way * (1 - LAND) - 1; landen();
    let cur = -1; tops.forEach((t, i) => { if (t < innerHeight * .5) cur = i; });
    if (flowTop < innerHeight * .5) cur = -1;   // Ablauf und Kontakt haben keinen Menüpunkt
    navLinks.forEach((a, i) => a.classList.toggle("on", i === cur));
  }

  /* ================= Leiterbahn über die ganze Seite ================= */
  const spine = $("#spine"), spbr = $("#spbr"), spLayer = $("#splines");
  let spLines = [], spBranches = [];
  function buildSpine() {
    if (!spine) return;
    const docH = document.documentElement.scrollHeight, W = innerWidth, wide = W > 860;
    spine.setAttribute("height", docH); spine.setAttribute("viewBox", `0 0 ${W} ${docH}`);
    $("#spg", spine).setAttribute("y2", docH);
    const top = el => el.getBoundingClientRect().top + scrollY;
    const base = wide ? Math.max(16, Math.min(30, W * .016)) : 4, gap = wide ? 9 : 6, jog = wide ? 14 : 0;
    const nL = wide ? 3 : 2, nR = wide ? 3 : 2;
    const startY = top(hero) + hero.offsetHeight - innerHeight * .25;
    const ids = ["statement", "band", "smarthome", "netz", "support", "ablauf"];
    const k = $("#kontakt"), ky = top(k) + 24, cx = W / 2, endY = ky + 64 + nL * gap;
    // Knickstellen, gemeinsam für das ganze Bündel
    const knees = []; let ly = startY;
    ids.forEach((id, i) => {
      const el = $("#" + id); if (!el) return;
      const by = top(el) + Math.min(innerHeight * .22, 180);
      if (by > ly + 40 && by < ky - 60) { knees.push([by, i % 2 ? 0 : 1]); ly = by; }
    });
    spBranches = []; spbr.textContent = ""; spLayer.textContent = "";
    const lines = [];
    const mkLine = (side, i) => {
      const sgn = side === "L" ? 1 : -1, x0 = side === "L" ? base + i * gap : W - base - i * gap;
      let d = `M${x0} ${startY + i * 18}`, x = x0;
      for (const [by, dir] of knees) { const nx = x0 + sgn * jog * dir; if (nx !== x) d += ` V${by - jog} L${nx} ${by}`; x = nx; }
      // bündeln: waagrecht zur Mitte, dann im 45°-Winkel in einen Punkt
      const hy = ky + i * gap, off = endY - hy;
      d += ` V${hy - 12} L${x + sgn * 12} ${hy} H${cx - sgn * off} L${cx} ${endY}`;
      lines.push(d);
    };
    for (let i = nL - 1; i >= 0; i--) mkLine("L", i);
    for (let i = nR - 1; i >= 0; i--) mkLine("R", i);
    lines.push(`M${cx} ${endY} V${endY + 16}`);   // gemeinsamer Stamm
    spLines = lines.map(d => {
      mk("path", { class: "bg", d }, spLayer);
      const lit = mk("path", { class: "lit", d }, spLayer);
      const tip = mk("circle", { class: "tip", r: wide ? 9 : 6, fill: "url(#sptip)" }, spLayer);
      const len = lit.getTotalLength(); lit.style.strokeDasharray = len; lit.style.strokeDashoffset = len;
      const samples = [];
      for (let l = 0; l <= len; l += 12) samples.push([l, lit.getPointAtLength(l).y]);
      samples.push([len, lit.getPointAtLength(len).y]);
      let mx = -1e9; for (const q of samples) { mx = Math.max(mx, q[1]); q[1] = mx; }   // für die Suche monoton machen
      return { lit, tip, len, samples, last: -1 };
    });
    if (wide) {   // Abzweige mit Lötpunkt an der innersten linken Bahn
      for (const [by, dir] of knees) {
        const x = base + (nL - 1) * gap + jog * dir, g = mk("g", {}, spbr);
        mk("path", { class: "br", d: `M${x} ${by} H${x + 24}` }, g);
        mk("circle", { class: "pad", cx: x + 29, cy: by, r: 4.5 }, g);
        spBranches.push({ g, y: by });
      }
    }
    const g = mk("g", {}, spbr); mk("circle", { class: "pad", cx, cy: endY + 22, r: 6 }, g); spBranches.push({ g, y: endY + 16 });
  }
  function spineUpdate() {
    if (!spLines.length) return;
    const target = scrollY + innerHeight * .62;
    for (const S of spLines) {
      const sm = S.samples; let L;
      if (reduced) L = S.len;
      else if (target < sm[0][1]) L = 0;
      else { let lo = 0, hi = sm.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (sm[m][1] <= target) lo = m; else hi = m - 1; } L = sm[lo][0]; }
      if (L === S.last) continue; S.last = L;
      S.lit.style.strokeDashoffset = (S.len - L).toFixed(1);
      if (L > 0 && L < S.len) { const pt = S.lit.getPointAtLength(L); S.tip.setAttribute("cx", pt.x.toFixed(1)); S.tip.setAttribute("cy", pt.y.toFixed(1)); S.tip.style.opacity = 1; }
      else S.tip.style.opacity = 0;
    }
    spBranches.forEach(b => b.g.classList.toggle("on", target >= b.y));
  }

  /* ================= Schleife ================= */
  // Haus und Netzwerk laufen automatisch ab, sobald sie im Bild sind
  const auto = { house: { t: 0, start: 0, end: HEND, dur: 15000, fn: p => houseUpdate(p) }, net: { t: 0, start: 0, end: 1, dur: 20000, fn: p => netUpdate(p) } };
  const autoCheck = (a, r) => {
    if (!a.start && r.top < innerHeight * .6 && r.bottom > innerHeight * .5) {
      if (reduced) { a.t = a.end; a.fn(a.end); a.start = 1; return; }
      a.start = performance.now(); if (!looping) { looping = true; requestAnimationFrame(loop); }
    }
  };
  // Haus-Animation auf Wunsch: ganz von vorn oder nur eine Funktion
  const play = (h, from, to) => {
    h.end = to; h.t = reduced ? to : from; h.start = performance.now() - from * h.dur; h.fn(h.t);
    if (!reduced && !looping) { looping = true; requestAnimationFrame(loop); }
  };
  const playHouse = (from, to) => play(auto.house, from, to);
  ndots.forEach((b, i) => b.addEventListener("click", () => play(auto.net, i / NS8, i === NS8 - 1 ? 1 : (i + 1) / NS8 - .001)));
  hreplay.addEventListener("click", () => playHouse(0, HEND));
  // Umschalten zwischen Animation und Raum-Planer; im Planer steht das fertige Haus still
  const hmode = $$("#hmode button");
  hmode.forEach((b, i) => b.addEventListener("click", () => {
    hmode.forEach((o, k) => o.setAttribute("aria-pressed", k === i));
    $("#smarthome").classList.toggle("planning", i === 1);
    if (i) playHouse(HEND, HEND);
  }));
  hdots.forEach((b, i) => b.addEventListener("click", () => playHouse(stepAt[i], stepEnd(i))));
  const scenes = [
    [hero, heroUpdate], [$("#statement"), statementUpdate], [$("#smarthome"), () => houseUpdate(auto.house.t)],
    [$("#netz"), () => netUpdate(auto.net.t)]
  ];
  let ticking = false, mouseMoved = true;
  const last = scenes.map(() => -1);
  let netVis = false, houseVis = false;
  function update() {
    ticking = false;
    // 1) erst alles messen …
    const rects = scenes.map(([el]) => el.getBoundingClientRect());
    const flowR = flow.getBoundingClientRect(), bandR = band.getBoundingClientRect();
    const tops = sections.map(s => s.getBoundingClientRect().top);
    // 2) … dann schreiben (kein Layout-Neuberechnen zwischendurch)
    rects.forEach((r, i) => {
      const total = r.height - innerHeight;
      const p = reduced && i ? 1 : total <= 0 ? 0 : clamp(-r.top / total);
      const mouseDep = i === 0;
      if (p === last[i] && !(mouseDep && mouseMoved)) return;
      if ((r.bottom < -innerHeight || r.top > 2 * innerHeight) && last[i] !== -1) return;
      last[i] = p; scenes[i][1](p);
    });
    autoCheck(auto.house, rects[2]); autoCheck(auto.net, rects[3]);
    heroVis = rects[0].bottom > 0;
    if (!heroVis) { ziel = 1; flug = 1; landen(); }
    if (heroVis && powered && !looping && !reduced) { looping = true; requestAnimationFrame(loop); }
    houseVis = rects[2].bottom > 0 && rects[2].top < innerHeight;
    if (houseVis) loopHouse();
    netVis = rects[3].bottom > 0 && rects[3].top < innerHeight;
    if (netVis && !looping && !reduced) { looping = true; requestAnimationFrame(loop); }
    mouseMoved = false;
    flowUpdate(flowR); navUpdate(rects[0].bottom, tops, flowR.top); bandUpdate(bandR);
    spineUpdate();
  }
  /* ================= Maus: Lichtkegel, Neigung, Magnet ================= */
  const spot = $("#spot");
  const fine = matchMedia("(pointer: fine)").matches;
  if (fine && !reduced) {
    addEventListener("mousemove", ev => {
      spot.classList.add("on");
      spot.style.transform = `translate(${ev.clientX}px,${ev.clientY}px)`;
      mouse.x = ev.clientX / innerWidth * 2 - 1; mouse.y = ev.clientY / innerHeight * 2 - 1; mouseMoved = true;
      req();
    }, { passive: true });
    document.addEventListener("mouseleave", () => spot.classList.remove("on"));
    $$(".btn, .nav .cta").forEach(b => {
      b.addEventListener("mousemove", ev => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(ev.clientX - r.left - r.width / 2) * .25}px,${(ev.clientY - r.top - r.height / 2) * .35}px)`; });
      b.addEventListener("mouseleave", () => { b.style.transform = ""; });
    });
    $$(".card").forEach(c => {
      c.addEventListener("mousemove", ev => { const r = c.getBoundingClientRect(); c.style.setProperty("--ry", ((ev.clientX - r.left) / r.width - .5) * 14 + "deg"); c.style.setProperty("--rx", -((ev.clientY - r.top) / r.height - .5) * 14 + "deg"); });
      c.addEventListener("mouseleave", () => { c.style.setProperty("--ry", "0deg"); c.style.setProperty("--rx", "0deg"); });
    });
  }
  const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener("scroll", req, { passive: true });
  let rsT = 0;
  addEventListener("resize", () => { measure(); last.fill(-1); req(); clearTimeout(rsT); rsT = setTimeout(() => { sizeLive(); buildSpine(); last.fill(-1); req(); }, 200); });

  function loopHouse() {
    cone.style.opacity = houseP > .65 && houseP < 1.36 ? .7 : 0;
  }
  // laufende Effekte: Intro und Datenpakete (nur solange sichtbar)
  let looping = true, frame = 0, bild = 0;
  let heroVis = true;
  function loop(now) {
    let playing = false;
    if (heroVis && powered && !reduced) {
      if (flug === ziel || (bild++ & 1)) drawLive((now - t0) / 1000);      // während das Logo fliegt, genügen 30 Bilder/s
      playing = true;
    }
    flugSchritt(now);
    for (const a of [auto.house, auto.net]) {
      if (a.start && a.t < a.end) { a.t = Math.min(a.end, Math.max(0, (now - a.start) / a.dur)); a.fn(a.t); playing = true; if (a === auto.house) loopHouse(); }
    }
    const t = (now - t0) / 1000;
    if (intro < INTRO) { const u = clamp((t - .4) / 4.2); intro = INTRO * (1 - Math.pow(1 - u, 1.6)); heroUpdate(last[0] < 0 ? 0 : last[0]); }
    // Pakete im Netzwerk
    if (netVis && (frame++ & 1)) {
      npk.forEach((c, i) => {
        if (!netLive[i]) { c.setAttribute("opacity", 0); return; }
        const u = (t * .3 + i * .19) % 1, q = npts[i][Math.round(u * 60)];
        c.setAttribute("cx", q[0]); c.setAttribute("cy", q[1]); c.setAttribute("opacity", Math.sin(Math.PI * u).toFixed(2));
      });
    }
    if (!reduced && (intro < INTRO || netVis || playing)) requestAnimationFrame(loop); else looping = false;
  }
  if (reduced) intro = INTRO;
  measure();
  sizeLive();
  buildSpine();
  update();
  document.fonts && document.fonts.ready.then(() => { measure(); sizeLive(); buildSpine(); last.fill(-1); req(); });
  addEventListener("load", () => { buildSpine(); req(); });
  requestAnimationFrame(loop);
})();
