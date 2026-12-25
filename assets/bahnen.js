/* CevTronic – Leiterbahnen wie auf einer Platine: parallele Bündel mit gleichem Abstand, 45-Grad-Knicken und
   Lötpunkten. Große Bündel zuerst, dann füllen kleinere die Lücken: überall gleich dicht. Innerhalb einer Lage
   kreuzt sich nichts; die zweite Lage (tief) wird eigens berechnet und läuft darunter durch.
   o: x0,y0,x1,y1 Fläche · s Abstand der Bahnen im Bündel · gap Abstand zwischen Bündeln (in s)
      avoid [[x0,y0,x1,y1]] freie Flächen · block [Linienzüge], die schon belegt sind · mid [x,y] Ziel · tief: zweite Lage, wenige lange Bündel · rnd Zufall 0..1
   Ergebnis: [{ pts, pad }] – pts läuft zum Ziel hin, pad: am Anfang ein Anschlussfeld statt eines Lötauges */
// Farbverlauf des Logos von links nach rechts. Ruhende Bahnen beginnen blauer: abgedunkeltes Cyan wirkt sonst grün.
window.cevFarben = { ruhe: ["#35B0FA", "#6199FB", "#A78BFA"], strom: ["#2BC6F8", "#60A5FA", "#A78BFA"] };
window.cevVerlauf = (ctx, x0, x1, farben) => {
  const g = ctx.createLinearGradient(x0, 0, x1, 0);
  farben.forEach((f, i) => g.addColorStop(i / (farben.length - 1), f));
  return g;
};
// Linienzug m parallel versetzen, je Eintrag in offs eine Bahn. Gehrung: der Abstand bleibt auch im Knick gleich.
window.cevParallel = (m, offs) => {
  const u = m.slice(1).map(([x, y], i) => { const dx = x - m[i][0], dy = y - m[i][1], l = Math.hypot(dx, dy); return [dx / l, dy / l]; });
  return offs.map(off => m.map(([x, y], i) => {
    const p0 = u[Math.max(0, i - 1)], p1 = u[Math.min(u.length - 1, i)];
    const nx = -(p0[1] + p1[1]), ny = p0[0] + p1[0], q = 2 / (nx * nx + ny * ny);
    return [x + nx * off * q, y + ny * off * q];
  }));
};
window.cevBahnen = o => {
  const { x0, y0, x1, y1, s, gap = 2, avoid = [], block = [], mid, tief = false, rnd } = o;
  const G = s * gap, map = new Map(), out = [], T = Math.PI / 4;
  const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const key = (x, y) => Math.floor(x / G) * 65536 + Math.floor(y / G);
  const put = (x, y) => { const k = key(x, y), c = map.get(k); c ? c.push(x, y) : map.set(k, [x, y]); };
  const near = (x, y) => {
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) {
      const c = map.get(key(x + i * G, y + j * G));
      if (c) for (let k = 0; k < c.length; k += 2) if ((c[k] - x) ** 2 + (c[k + 1] - y) ** 2 < G * G) return true;
    }
    return false;
  };
  const taken = (x, y) => near(x, y) || avoid.some(r => x > r[0] && x < r[2] && y > r[1] && y < r[3]);
  const samples = p => {
    const c = [];
    for (let k = 1; k < p.length; k++) {
      const [ax, ay] = p[k - 1], [bx, by] = p[k], n = Math.ceil(Math.hypot(bx - ax, by - ay) / (s * .8));
      for (let i = 0; i <= n; i++) c.push([ax + (bx - ax) * i / n, ay + (by - ay) * i / n]);
    }
    return c;
  };
  block.forEach(p => samples(p).forEach(q => put(q[0], q[1])));

  // ein Bündel: n Bahnen mit Richtungen dirs (Vielfache von 45 Grad) und Längen len (in s), Mitte bei cx, cy
  const bundle = (cx, cy, n, dirs, len, pad) => {
    const u = dirs.map(d => [Math.cos(d * T), Math.sin(d * T)]), m = [[0, 0]];
    u.forEach((v, i) => m.push([m[i][0] + v[0] * len[i] * s, m[i][1] + v[1] * len[i] * s]));
    const a = m[0], b = m[m.length - 1], mx = cx - (a[0] + b[0]) / 2, my = cy - (a[1] + b[1]) / 2, L = m.length - 1;
    const slope = rnd() < .5 ? 1 : -1, lanes = [];
    for (let k = 0; k < n; k++) {
      const p = cevParallel(m, [(k - (n - 1) / 2) * s])[0].map(q => [q[0] + mx, q[1] + my]);
      const e0 = pad ? 0 : (slope > 0 ? k : n - 1 - k) * s * .9, e1 = (slope > 0 ? n - 1 - k : k) * s * .9;   // versetzte Enden
      p[0] = [p[0][0] - u[0][0] * e0, p[0][1] - u[0][1] * e0];
      p[L] = [p[L][0] + u[L - 1][0] * e1, p[L][1] + u[L - 1][1] * e1];
      lanes.push(p);
    }
    return lanes;
  };

  // [Bahnen von, bis, Länge von, bis, Versuche]
  for (const [n0, n1, l0, l1, tries] of tief ? [[2, 3, 12, 24, 12]] : [[3, 5, 6, 13, 10], [2, 3, 3, 8, 10]]) {
    const st = s * n0 * 1.1 + s, pos = [];
    for (let y = y0; y < y1; y += st) for (let x = x0; x < x1; x += st) pos.push([x + rnd() * st, y + rnd() * st]);
    for (let i = pos.length - 1; i > 0; i--) { const j = int(0, i); [pos[i], pos[j]] = [pos[j], pos[i]]; }
    for (const [x, y] of pos) {
      if (taken(x, y)) continue;
      for (let t = 0; t < tries; t++) {
        const n = int(n0, n1), h = rnd() < (tief ? .4 : .72), turn = rnd() < .5 ? 1 : -1;
        const d = h ? (x < mid[0] ? 0 : 4) : (y < mid[1] ? 2 : 6);         // Hauptrichtung zum Ziel
        const dirs = rnd() < .75 ? [d, d + turn, d] : [d, d + turn, d + 2 * turn];
        const pad = !tief && n > 2 && rnd() < .4, L = bundle(x, y, n, dirs, [int(l0, l1), int(2, 5), int(l0, l1)], pad);
        const c = L.flatMap(samples);
        if (c.some(q => q[1] < y0 || q[1] > y1 || taken(q[0], q[1]))) continue;
        c.forEach(q => put(q[0], q[1]));
        L.forEach(pts => out.push({ pts, pad }));
        break;
      }
    }
  }
  return out;
};
