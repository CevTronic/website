/* CevTronic – Leiterbahnen im Hintergrund der ganzen Seite (eine Zeichenfläche, keine Downloads) */
(() => {
  "use strict";
  const cv = document.getElementById("bgtr");
  if (!cv) return;
  const ctx = cv.getContext("2d");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let W = 0, H = 0, dpr = 1, traces = [], deep = [], startY = 0, target = null, lastY = -1, dirty = true, blank = false, built = "", verlauf = null;
  const top = el => el.getBoundingClientRect().top + scrollY;
  const rng = seed => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

  function prep(pts, i, conv) {
    const segs = []; let len = 0, y0 = Infinity, y1 = -Infinity;
    for (let k = 1; k < pts.length; k++) {
      const [ax, ay] = pts[k - 1], [bx, by] = pts[k], l = Math.hypot(bx - ax, by - ay);
      segs.push([ax, ay, bx, by, len, l]); len += l;
    }
    for (const [, y] of pts) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    return { pts, segs, len, y0: y0 - 10, y1: y1 + 10, conv,
      sp: .1 + ((i * 37) % 10) / 60, off: ((i * 53) % 100) / 50 };
  }

  function build() {
    dpr = Math.min(devicePixelRatio || 1, 1.5);
    W = innerWidth; H = innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    const hero = document.getElementById("hero"), k = document.getElementById("kontakt");
    if (!hero || !k) return;
    startY = top(hero) + hero.querySelector(".board").offsetHeight + 6;     // schließt direkt an die Platine der Startseite an
    const ky = top(k) + 40, cx = W / 2;
    target = [cx, ky + 34];
    const id = [W, H, Math.round(startY), Math.round(ky)].join();
    dirty = true;
    if (id === built) return;                       // gleiche Maße: Bahnen bleiben, nichts neu berechnen
    built = id; stY = -1; verlauf = cevVerlauf(ctx, 0, W, cevFarben.strom);
    const wide = W > 860, g = wide ? 22 : 16, r = rng(11);
    const snap = v => Math.round(v / g) * g;
    traces = [];
    const m = wide ? 16 : 8, low = Math.min(cx - 60, H * .55);
    // am Ende: alles läuft über dem Kontakt in einem Punkt zusammen
    for (let i = 0; i < m; i++) {
      const s = i % 2 ? 1 : -1;                     // 1: kommt von links
      const dy = 40 + (Math.floor(i / 2) + (s > 0 ? .25 : .75)) / (m / 2) * low;   // gleichmäßig gestaffelt
      const y0 = snap(target[1] - dy), dyr = target[1] - y0;
      const sx = s > 0 ? -20 - r() * 60 : W + 20 + r() * 60;
      const pts = [[sx, y0], [cx - s * dyr, y0], [cx, target[1]]];
      traces.push(prep(pts, i, true));
    }
    // davor: Bündel wie auf der Startseite
    const list = cevBahnen({ x0: -40, y0: startY, x1: W + 40, y1: ky - 10, s: wide ? 14 : 11, gap: wide ? 5.5 : 5, mid: [cx, ky], rnd: r, block: traces.map(L => L.pts) });
    // zweite Lage: läuft dunkler unter den oberen Bahnen durch
    deep = cevBahnen({ x0: -40, y0: startY, x1: W + 40, y1: ky - 60, s: wide ? 14 : 11, gap: wide ? 10 : 9, mid: [cx, ky], rnd: r, tief: true })
      .map(({ pts }, i) => prep(pts, i, false));
    list.forEach(({ pts, pad }, i) => {
      const L = prep(pts, i, false); L.pad = pad; L.lit = i % 4 === 0; traces.push(L);
    });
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
  const TXT = document.querySelectorAll("#words, .txt > .eyebrow, .txt > h2, .txt .steps, .hctl, .plan, .retro, .legal, .head > *, .suphead > *, .flow .st, #kontakt .eyebrow, #kontakt h2, #kontakt .lead, .ich, .walt, .area");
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

  // ruhende Bahnen mit Lötaugen und Anschlussfeldern, je Lage in einem Zug gezeichnet. Zwei Fensterhöhen auf Vorrat,
  // damit beim Scrollen nur kopiert werden muss
  const st = document.createElement("canvas"), sx = st.getContext("2d");
  let stY = -1;
  function still(y) {
    stY = y;
    if (st.width !== cv.width || st.height !== cv.height * 2) { st.width = cv.width; st.height = cv.height * 2; }
    sx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sx.clearRect(0, 0, W, 2 * H + 2);
    sx.setTransform(dpr, 0, 0, dpr, 0, -y * dpr);
    sx.lineJoin = "round";
    sx.strokeStyle = cevVerlauf(sx, 0, W, cevFarben.ruhe);
    for (const lage of [deep, traces]) {
      sx.globalAlpha = lage === deep ? .09 : .26;
      const own = lage.filter(L => L.y1 > y && L.y0 < y + 2 * H);
      sx.lineWidth = 1.6; sx.lineCap = "round"; sx.beginPath();
      for (const L of own) {
        const e = L.pts[L.pts.length - 1];
        L.pts.forEach((q, i) => i ? sx.lineTo(q[0], q[1]) : sx.moveTo(q[0], q[1]));
        if (!L.pad) { sx.moveTo(L.pts[0][0] + 3.8, L.pts[0][1]); sx.arc(L.pts[0][0], L.pts[0][1], 3.8, 0, 6.283); }
        if (!L.conv) { sx.moveTo(e[0] + 3.8, e[1]); sx.arc(e[0], e[1], 3.8, 0, 6.283); }
      }
      sx.stroke();
      sx.lineWidth = 6; sx.lineCap = "butt"; sx.beginPath();
      for (const L of own) if (L.pad) {
        const [a0, a1] = L.pts[0], [n0, n1] = L.pts[1], l = L.segs[0][5];
        sx.moveTo(a0, a1); sx.lineTo(a0 - (n0 - a0) / l * 11, a1 - (n1 - a1) / l * 11);
      }
      sx.stroke();
    }
  }

  function draw(t, moved) {
    const y = scrollY;
    if (y + H < startY) { if (!blank) { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); blank = true; } return; }
    blank = false;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.setTransform(dpr, 0, 0, dpr, 0, -y * dpr);
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    const vis = traces.filter(L => L.y1 > y && L.y0 < y + H);
    // ruhende Bahnen kommen fertig gezeichnet aus dem Speicher
    if (stY < 0 || y < stY || y + H > stY + 2 * H) still(Math.max(0, y - H / 2));
    ctx.drawImage(st, 0, Math.round((y - stY) * dpr), cv.width, cv.height, 0, y, W, H);
    // leuchtende Abschnitte: bauen sich auf und wieder ab
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = ctx.fillStyle = verlauf;
    for (const L of vis) {
      if (!L.conv && !L.lit) continue;               // Strom fließt nur auf einzelnen Bahnen
      let a = 0, b = L.len;
      if (!reduced) {
        const ph = (t * L.sp + L.off) % 2;
        if (ph < 1) b = sm(ph) * L.len; else a = sm(ph - 1) * L.len;
      }
      if (b - a < 2) continue;
      ctx.globalAlpha = .7;
      ctx.beginPath(); pathPart(L, a, b); ctx.stroke();
      if (!reduced) {
        const ph = (t * L.sp + L.off) % 2, hp = at(L, ph < 1 ? b : a);
        ctx.globalAlpha = .95;
        ctx.beginPath(); ctx.arc(hp[0], hp[1], 4, 0, 6.283); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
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
