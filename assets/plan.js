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
  go.addEventListener("click", () => {
    const d = {}; for (const r in R) { const p = picked(r); if (p.length) d[r] = p.join(", "); }
    dispatchEvent(new CustomEvent("cev:plan", { detail: d }));
    el("wiz").scrollIntoView({ block: "start" });
  });
  showRoom(); showPlan();
})();
