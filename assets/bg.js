/* CevTronic – Leiterbahnen im Hintergrund der ganzen Seite (eine Zeichenfläche, keine Downloads) */
(() => {
  "use strict";
  const cv = document.getElementById("bgtr");
  if (!cv) return;
  const ctx = cv.getContext("2d");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const COL = { c1: "34,211,238", c2: "167,139,250" };
  let W = 0, H = 0, dpr = 1, traces = [], startY = 0, fadeEnd = 1, target = null, lastY = -1, dirty = true, blank = false;
  const top = el => el.getBoundingClientRect().top + scrollY;
  const rng = seed => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

  function prep(pts, col, i, conv) {
    const segs = []; let len = 0, y0 = Infinity, y1 = -Infinity;
    for (let k = 1; k < pts.length; k++) {
      const [ax, ay] = pts[k - 1], [bx, by] = pts[k], l = Math.hypot(bx - ax, by - ay);
      segs.push([ax, ay, bx, by, len, l]); len += l;
    }
    for (const [, y] of pts) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    return { pts, segs, len, y0: y0 - 10, y1: y1 + 10, col: COL[col], conv,
      sp: .1 + ((i * 37) % 10) / 60, off: ((i * 53) % 100) / 50 };
  }

  function build() {
    dpr = Math.min(devicePixelRatio || 1, 1.5);
    W = innerWidth; H = innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    const hero = document.getElementById("hero"), k = document.getElementById("kontakt");
    if (!hero || !k) return;
    fadeEnd = Math.max(1, hero.offsetHeight - H);
    startY = top(hero) + fadeEnd;
    const ky = top(k) + 40, cx = W / 2;
    target = [cx, ky + 34];
    const wide = W > 860, g = wide ? 22 : 16, r = rng(11);
    const snap = v => Math.round(v / g) * g;
    traces = [];
    // frei verteilte Bahnen wie auf der Startseite
    const per = wide ? 26 : 14;
    const n = Math.max(0, Math.round((ky - 140 - startY) / H * per));
    for (let i = 0; i < n; i++) {
      const y = snap(startY + r() * (ky - 140 - startY)), x = snap(r() * (W + 240) - 120);
      const L1 = (3 + Math.floor(r() * 12)) * g, b = (1 + Math.floor(r() * 3)) * g, L2 = (3 + Math.floor(r() * 10)) * g;
      const d = r() < .5 ? -1 : 1, dir = x + L1 / 2 < cx ? 1 : -1;
      const pts = [[x, y], [x + dir * L1, y], [x + dir * (L1 + b), y + d * b], [x + dir * (L1 + b + L2), y + d * b]];
      traces.push(prep(pts, r() < .55 ? "c1" : "c2", i, false));
    }
    // am Ende: alles läuft über dem Kontakt in einem Punkt zusammen
    const m = wide ? 16 : 8;
    for (let i = 0; i < m; i++) {
      const s = i % 2 ? 1 : -1;                     // 1: kommt von links
      const dy = 40 + r() * Math.min(cx - 60, H * .55);
      const y0 = snap(target[1] - dy), dyr = target[1] - y0;
      const sx = s > 0 ? -20 - r() * 60 : W + 20 + r() * 60;
      const pts = [[sx, y0], [cx - s * dyr, y0], [cx, target[1]]];
      traces.push(prep(pts, i % 3 ? "c1" : "c2", n + i, true));
    }
    dirty = true;
  }

  function pathPart(L, a, b) {
    let started = false;
    for (const [x1, y1, x2, y2, s0, l] of L.segs) {
      const s1 = s0 + l; if (s1 < a || s0 > b) continue;
      const u0 = Math.max(0, (a - s0) / l), u1 = Math.min(1, (b - s0) / l);
      if (!started) { ctx.moveTo(x1 + (x2 - x1) * u0, y1 + (y2 - y1) * u0); started = true; }
      ctx.lineTo(x1 + (x2 - x1) * u1, y1 + (y2 - y1) * u1);
    }
  }
  const at = (L, d) => {
    for (const [x1, y1, x2, y2, s0, l] of L.segs) if (d <= s0 + l) { const u = (d - s0) / l; return [x1 + (x2 - x1) * u, y1 + (y2 - y1) * u]; }
    return L.pts[L.pts.length - 1];
  };
  const sm = x => x * x * (3 - 2 * x);

  // hinter Texten werden die Bahnen weich ausgeblendet, damit alles gut lesbar bleibt
  const TXT = document.querySelectorAll(".txt > .eyebrow, .txt > h2, .txt .steps, .hctl, .plan, .retro, .legal, .head > *, .suphead > *, .flow .st, #kontakt .eyebrow, #kontakt h2, #kontakt .lead, .ich, .walt, .area");
  let boxes = [], boxT = -1;
  function measure() {
    boxes = [];
    for (const e of TXT) {
      const q = e.getBoundingClientRect();
      if (q.width && q.height && q.bottom > -40 && q.top < H + 40) boxes.push([q.left, q.top, q.width, q.height]);
    }
  }
  function clearText() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = "destination-out"; ctx.fillStyle = "rgba(0,0,0,.36)";
    for (const [x, y, w, h] of boxes) for (let p = 26; p >= 2; p -= 6) {
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x - p, y - p, w + 2 * p, h + 2 * p, p + 6); else ctx.rect(x - p, y - p, w + 2 * p, h + 2 * p);
      ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
  }

  function draw(t, moved) {
    const y = scrollY;
    if (y + H < startY) { if (!blank) { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); blank = true; } return; }
    blank = false;
    // blendet ein, während die Bahnen der Startseite ausblenden
    cv.style.opacity = sm(Math.min(1, Math.max(0, y / fadeEnd))).toFixed(3);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.setTransform(dpr, 0, 0, dpr, 0, -y * dpr);
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    const vis = traces.filter(L => L.y1 > y && L.y0 < y + H);
    // ruhende Bahnen mit Lötaugen
    ctx.lineWidth = 2;
    for (const L of vis) {
      ctx.strokeStyle = `rgba(${L.col},.22)`;
      ctx.beginPath(); pathPart(L, 0, L.len); ctx.stroke();
      ctx.beginPath();
      const [a0, a1] = L.pts[0], [b0, b1] = L.pts[L.pts.length - 1];
      ctx.moveTo(a0 + 5, a1); ctx.arc(a0, a1, 5, 0, 6.283);
      if (!L.conv) { ctx.moveTo(b0 + 5, b1); ctx.arc(b0, b1, 5, 0, 6.283); }
      ctx.stroke();
    }
    // leuchtende Abschnitte: bauen sich auf und wieder ab
    ctx.lineWidth = 2.6;
    for (const L of vis) {
      let a = 0, b = L.len;
      if (!reduced) {
        const ph = (t * L.sp + L.off) % 2;
        if (ph < 1) b = sm(ph) * L.len; else a = sm(ph - 1) * L.len;
      }
      if (b - a < 2) continue;
      ctx.strokeStyle = `rgba(${L.col},.7)`;
      ctx.beginPath(); pathPart(L, a, b); ctx.stroke();
      if (!reduced) {
        const ph = (t * L.sp + L.off) % 2, hp = at(L, ph < 1 ? b : a);
        ctx.fillStyle = `rgba(${L.col},.95)`;
        ctx.beginPath(); ctx.arc(hp[0], hp[1], 4, 0, 6.283); ctx.fill();
      }
    }
    if (moved || t - boxT > .5) { measure(); boxT = t; }
    clearText();
    ctx.setTransform(dpr, 0, 0, dpr, 0, -y * dpr);
    // Sammelpunkt über dem Kontakt
    if (target && target[1] > y - 20 && target[1] < y + H + 20) {
      ctx.lineWidth = 2.4; ctx.strokeStyle = "rgba(34,211,238,.9)"; ctx.fillStyle = "#070B16";
      ctx.beginPath(); ctx.arc(target[0], target[1], 7, 0, 6.283); ctx.fill(); ctx.stroke();
    }
  }

  let t0 = performance.now(), frame = 0;
  function loop(now) {
    const y = scrollY, moved = y !== lastY;
    // Animation mit 30 Bildern/s, beim Scrollen sofort neu zeichnen
    if (moved || dirty || (!reduced && (frame++ & 1) === 0)) { draw((now - t0) / 1000, moved || dirty); lastY = y; dirty = false; }
    requestAnimationFrame(loop);
  }
  let rs = 0;
  addEventListener("resize", () => { clearTimeout(rs); rs = setTimeout(build, 150); });
  addEventListener("load", build);
  document.fonts && document.fonts.ready.then(build);
  build();
  requestAnimationFrame(loop);
})();
