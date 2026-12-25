/* Wunschplan: Raum wählen, Funktionen antippen, Ergebnis geht in die Klick-Anfrage */
(() => {
  const el = id => document.getElementById(id);
  const rooms = el("plrooms"), wish = el("plwish"), go = el("plgo");
  if (!rooms) return;
  const R = {
    "Wohnzimmer": ["Lichtszenen", "Beschattung nach Sonne", "Musik", "Kino auf Knopfdruck", "Wohlfühltemperatur"],
    "Schlafzimmer": ["Sanftes Wecklicht", "Rollläden zur Schlafenszeit", "Alles aus vom Bett", "Kühler in der Nacht"],
    "Küche": ["Licht bei Bewegung", "Musik beim Kochen", "Wasser-Alarm", "Meldung bei offenem Fenster"],
    "Bad": ["Warm zum Aufstehen", "Gedimmtes Nachtlicht", "Lüften bei Feuchte", "Musik"],
    "Eingang": ["Tür per Code oder Handy", "Türklingel aufs Handy", "Haus aus beim Gehen", "Licht beim Heimkommen"],
    "Außen": ["Garage und Tor", "Außenlicht bei Bewegung", "Bewässerung", "Markise mit Windschutz"]
  };
  const plan = {}; let cur = "Wohnzimmer";
  const btn = (txt, pressed, fn, parent) => {
    const b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-pressed", pressed);
    b.append(txt); b.addEventListener("click", fn); parent.append(b); return b;
  };
  const picked = r => R[r].filter(w => plan[r] && plan[r].has(w));   // immer in fester Reihenfolge
  const tabs = {}, zones = {};
  document.querySelectorAll("#zones path").forEach(z => {
    zones[z.dataset.r] = z; z.addEventListener("click", () => { cur = z.dataset.r; showRoom(); });
  });
  for (const r in R) {
    tabs[r] = btn(r, false, () => { cur = r; showRoom(); }, rooms);
    tabs[r].append(document.createElement("i"));
  }
  function showRoom() {
    for (const r in R) { tabs[r].setAttribute("aria-pressed", r === cur); zones[r].classList.toggle("cur", r === cur); }
    el("plq").textContent = `Was wünschen Sie sich? (${cur})`;
    wish.textContent = "";
    R[cur].forEach((w, i) => {
      const b = btn(w, !!(plan[cur] && plan[cur].has(w)), () => {
        const s = plan[cur] = plan[cur] || new Set();
        s.has(w) ? s.delete(w) : s.add(w);
        b.setAttribute("aria-pressed", s.has(w)); showPlan();
      }, wish);
      b.style.setProperty("--i", i);
    });
  }
  function showPlan() {
    let nR = 0, nW = 0;
    for (const r in R) {
      const p = picked(r), badge = tabs[r].lastChild;
      badge.textContent = p.length || ""; badge.classList.toggle("on", p.length > 0); zones[r].classList.toggle("has", p.length > 0);
      if (!p.length) continue;
      nR++; nW += p.length;
    }
    el("plsum").textContent = nW ? `${nR} ${nR === 1 ? "Raum" : "Räume"}, ${nW} ${nW === 1 ? "Funktion" : "Funktionen"}` : "Tippen Sie an, was Ihnen gefällt.";
    go.disabled = !nW;
  }

  /* ---------- Übersicht als Bild: entsteht nur im Browser, nichts wird übertragen ---------- */
  const box = el("wplan"), img = el("wpimg"), note = el("wpnote"), save = el("wpsave");
  const NAME = "Wunschplan-CevTronic.png";
  let file = null, url = "";
  const chosen = () => { const d = {}; for (const r in R) { const p = picked(r); if (p.length) d[r] = p; } return d; };
  const loadLogo = () => new Promise(ok => {
    const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => ok(i); i.onerror = () => ok(null); i.src = "assets/logo.svg";
  });
  function draw(d, logo) {
    const W = 1080, P = 72, c = document.createElement("canvas"), x = c.getContext("2d");
    const disp = '300 76px "Inter Display",Inter,sans-serif', head = '500 40px Inter,sans-serif', text = '400 38px Inter,sans-serif', small = '400 28px Inter,sans-serif';
    // Zeilen umbrechen, damit die Höhe feststeht
    x.font = text;
    const rows = Object.entries(d).map(([r, ws]) => {
      const lines = [""];
      ws.forEach((w, i) => {
        const part = w + (i < ws.length - 1 ? "," : ""), l = lines[lines.length - 1], t = l ? l + " " + part : part;
        if (l && x.measureText(t).width > W - 2 * P) lines.push(part); else lines[lines.length - 1] = t;
      });
      return [r, lines];
    });
    const top = 760, H = top + rows.reduce((h, [, l]) => h + 112 + l.length * 50, 0) + 190;
    c.width = W; c.height = H;
    x.fillStyle = "#070B16"; x.fillRect(0, 0, W, H);
    const g = x.createLinearGradient(P, 0, W - P, 0); g.addColorStop(0, "#22D3EE"); g.addColorStop(1, "#A78BFA");
    if (logo) x.drawImage(logo, P - 12, 48, 352, 80);
    else { x.font = head; x.fillStyle = "#F8FAFC"; x.fillText("CEVTRONIC", P, 104); }
    x.textAlign = "right"; x.font = small; x.fillStyle = "#94A3B8"; x.fillText(new Date().toLocaleDateString("de-DE"), W - P, 100); x.textAlign = "left";
    x.font = disp; x.fillStyle = "#F8FAFC"; x.fillText("Mein ", P, 236);
    const mw = x.measureText("Mein ").width; x.fillStyle = g; x.fillText("Wunschplan", P + mw, 236);
    // Haus mit den gewählten Räumen
    x.save(); x.translate(P + 48, 226); x.scale(1.13, .98); x.lineJoin = x.lineCap = "round";
    for (const r in zones) if (d[r]) { x.fillStyle = "rgba(96,165,250,.34)"; x.fill(new Path2D(zones[r].getAttribute("d"))); }
    document.querySelectorAll("#walls path").forEach(w => {
      const out = w.classList.contains("out"); x.strokeStyle = out ? "#E2E8F0" : "#64748B"; x.lineWidth = out ? 3 : 2;
      x.stroke(new Path2D(w.getAttribute("d")));
    });
    x.restore();
    let y = top + 64;
    rows.forEach(([r, lines]) => {
      x.fillStyle = "rgba(148,163,184,.22)"; x.fillRect(P, y - 60, W - 2 * P, 2);
      x.font = head; x.fillStyle = "#22D3EE"; x.fillText(r, P, y); y += 54;
      x.font = text; x.fillStyle = "#F8FAFC"; lines.forEach(l => { x.fillText(l, P, y); y += 50; });
      y += 58;
    });
    x.fillStyle = "rgba(148,163,184,.22)"; x.fillRect(P, y - 60, W - 2 * P, 2);
    x.font = small; x.fillStyle = "#94A3B8";
    x.fillText("Unverbindlich zusammengestellt auf cevtronic.de", P, y - 2);
    x.fillText("Elektroinstallationen führt ein eingetragener Fachbetrieb aus.", P, y + 38);
    return c;
  }
  const toBlob = c => new Promise((ok, no) => { try { c.toBlob(b => b ? ok(b) : no(), "image/png"); } catch (e) { no(e); } });
  go.addEventListener("click", async () => {
    const d = chosen();
    go.disabled = true; note.textContent = "";
    try {
      const f = document.fonts, logo = (await Promise.all([loadLogo(), f.load('300 76px "Inter Display"'), f.load("500 40px Inter"), f.load("400 38px Inter")]).catch(() => [null]))[0];
      const blob = await toBlob(draw(d, logo)).catch(() => toBlob(draw(d, null)));
      file = new File([blob], NAME, { type: "image/png" });
      URL.revokeObjectURL(url); img.src = url = URL.createObjectURL(blob);
      img.alt = "Mein Wunschplan. " + Object.entries(d).map(([r, w]) => `${r}: ${w.join(", ")}`).join(". ");
      box.showModal(); img.parentNode.scrollTop = 0; el("wpask").focus({ preventScroll: true });
    } catch { ask(); }              // Bild nicht möglich: direkt zur Anfrage
    go.disabled = false;
  });
  const touch = matchMedia("(pointer:coarse)").matches;
  const canShare = () => touch && file && navigator.canShare && navigator.canShare({ files: [file] });
  if (touch && navigator.canShare) save.textContent = "Speichern oder teilen";
  save.addEventListener("click", async () => {
    if (canShare()) {
      try { await navigator.share({ files: [file] }); return; }
      catch (e) { if (e.name === "AbortError") return; }
    }
    const a = document.createElement("a"); a.href = url; a.download = NAME; document.body.append(a); a.click(); a.remove();
    note.textContent = "Der Wunschplan wird als Bild gespeichert.";
  });
  function ask() {
    const d = chosen(); for (const r in d) d[r] = d[r].join(", ");
    if (box.open) box.close();
    dispatchEvent(new CustomEvent("cev:plan", { detail: d }));
    el("wiz").scrollIntoView({ block: "start" });
  }
  el("wpask").addEventListener("click", ask);
  el("wpx").addEventListener("click", () => box.close());
  box.addEventListener("click", e => { if (e.target === box) box.close(); });
  showRoom(); showPlan();
})();
