/* Klick-Anfrage: eine Frage pro Schritt, Versand über WhatsApp, Mail oder Anruf (keine Daten auf dem Server) */
(() => {
  const W = document.getElementById("wiz");
  if (!W) return;
  const stage = W.querySelector("#wstage"), back = W.querySelector("#wback"),
        prog = W.querySelector("#wprog"), count = W.querySelector("#wcount");
  const PHONE = "4915146354276", MAIL = "anfrage@cevtronic.de";
  const I = {
    home: '<path d="M4 11 12 4l8 7"/><path d="M6 10v9h12v-9"/><path d="M10 19v-5h4v5"/>',
    auto: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>',
    net: '<path d="M2.5 9a14 14 0 0 1 19 0"/><path d="M5.5 12.5a9.5 9.5 0 0 1 13 0"/><path d="M8.6 16a5 5 0 0 1 6.8 0"/><circle cx="12" cy="19.3" r=".9"/>',
    print: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 7h18"/><path d="M10 7v5"/><path d="M8.5 12h3l-1.5 2z"/><path d="M7 19h10M8 17h8"/>',
    help: '<path d="M4 13v-1a8 8 0 0 1 16 0v1"/><rect x="3" y="13" width="4" height="6" rx="1.5"/><rect x="17" y="13" width="4" height="6" rx="1.5"/><path d="M19 19c0 1.6-2 2.5-5 2.5"/>',
    other: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14"/><circle cx="12" cy="17" r=".7"/>'
  };
  const Q = {
    topic: { q: "Worum geht es?", key: "Thema", grid: true, opts: [
      ["Smarthome", "home"], ["Automatisierung", "auto"], ["Netzwerk", "net"], ["3D-Druck", "print"], ["Hilfe & Support", "help"], ["Etwas anderes", "other"]] },
    // je Thema zwei kurze Fragen
    Smarthome: [
      { q: "Neubau oder bestehendes Haus?", key: "Gebäude", opts: ["Neubau", "Bestand", "Umbau / Sanierung"] },
      { q: "Gibt es schon ein System?", key: "System", opts: ["Ja, Loxone", "Ja, ein Funksystem", "Ja, etwas anderes", "Nein", "Weiß ich nicht"] }],
    Automatisierung: [
      { q: "Privat oder für einen Betrieb?", key: "Bereich", opts: ["Privat", "Betrieb / Werkstatt"] },
      { q: "Gibt es schon eine Steuerung?", key: "Steuerung", opts: ["Ja", "Nein", "Weiß ich nicht"] }],
    Netzwerk: [
      { q: "Was steht an?", key: "Anliegen", opts: ["WLAN verbessern", "Neues Netzwerk", "Kameras", "Fehler beheben"] },
      { q: "Wie groß ist es?", key: "Größe", opts: ["Wohnung", "Haus", "Büro / Betrieb"] }],
    "3D-Druck": [
      { q: "Haben Sie schon eine Datei?", key: "Datei", opts: ["Ja", "Nein", "Nur eine Idee"] },
      { q: "Wofür ist es?", key: "Zweck", opts: ["Ersatzteil", "Prototyp", "Einzelstück"] }],
    "Hilfe & Support": [
      { q: "Wobei brauchen Sie Hilfe?", key: "Hilfe bei", opts: ["Smarthome", "Netzwerk / WLAN", "Funkgeräte", "Etwas anderes"] },
      { q: "Wie darf ich helfen?", key: "Unterstützung", opts: ["Aus der Ferne", "Vor Ort", "Ist mir egal"] }],
    "Etwas anderes": [],
    when: { q: "Wann soll es losgehen?", key: "Zeitraum", opts: ["So bald wie möglich", "In den nächsten Monaten", "Erst mal informieren"] }
  };
  let path = [], ans = {}, idx = 0, dir = 1, topic = "";

  const build = () => { path = [Q.topic, ...(Q[ans.Thema] || []), Q.when, "send"]; };
  build();
  const esc = t => t.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function summary(name, note) {
    const L = ["Hallo Gökhan, ich habe eine Anfrage über cevtronic.de:", ""];
    for (const k in ans) L.push(`${k}: ${ans[k]}`);
    if (note) L.push("", note);
    if (name) L.push("", "Viele Grüße", name);
    return L.join("\n");
  }

  // Terminbuchung: Microsoft Bookings nimmt keine Angaben per Link an, deshalb Kopieren + kurzer Hinweis
  const tbtn = document.getElementById("tbtn"), tmit = document.getElementById("tmit"), tcopy = document.getElementById("tcopy");
  function terminReset() {
    tmit.hidden = !ans.Thema; tbtn.hidden = false; tcopy.hidden = true; tcopy.textContent = "";
  }
  async function copyText(t) {
    try { await navigator.clipboard.writeText(t); return true; } catch { /* Ersatzweg unten */ }
    const a = document.createElement("textarea");
    a.value = t; a.style.cssText = "position:fixed;top:0;left:0;opacity:0"; a.readOnly = true;
    document.body.appendChild(a); a.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch { /* bleibt false */ }
    a.remove();
    return ok;
  }
  tbtn.addEventListener("click", async e => {
    if (!ans.Thema) return;               // nichts ausgewählt: direkt zum Kalender
    e.preventDefault();
    const note = stage.lastElementChild.querySelector("#wnote")?.value.trim();
    const t = ["Meine Angaben von cevtronic.de:", ...Object.entries(ans).map(([k, v]) => `${k}: ${v}`), ...(note ? [note] : [])].join("\n");
    const ok = await copyText(t);
    tcopy.innerHTML = `<p><b>${ok ? "Ihre Angaben sind kopiert ✓" : "Bitte kopieren Sie Ihre Angaben:"}</b>${ok ? "" : `<textarea readonly rows="5" aria-label="Ihre Angaben">${esc(t)}</textarea>`}
      Wählen Sie im Kalender Ihren Termin und fügen Sie den Text dort bei <em>„Fügen Sie spezielle Wünsche hinzu“</em> ein.</p>
      <a class="btn pri" href="${tbtn.href}" target="_blank" rel="noopener">Weiter zum Kalender</a>`;
    tbtn.hidden = true; tmit.hidden = true; tcopy.hidden = false;
    const f = tcopy.querySelector("textarea");
    if (f) f.addEventListener("focus", () => f.select());
    tcopy.querySelector("a").focus({ preventScroll: true });
    requestAnimationFrame(() => tcopy.scrollIntoView({ block: "center", behavior: "smooth" }));
  });

  function render() {
    terminReset();
    const step = path[idx], total = ans.Thema ? path.length : 5;
    prog.style.transform = `scaleX(${(idx + 1) / total})`;
    count.textContent = `${idx + 1} / ${total}`;
    back.style.visibility = idx ? "visible" : "hidden";
    const el = document.createElement("div");
    el.className = "wstep";
    el.style.setProperty("--d", dir);
    if (step === "send") {
      const list = Object.entries(ans).map(([k, v]) => `<li><span>${esc(k)}</span>${esc(v)}</li>`).join("");
      el.innerHTML = `<h3 class="wq">Fast geschafft.</h3>
        <ul class="wsum">${list}</ul>
        <div class="wfields">
          <input id="wname" type="text" autocomplete="name" placeholder="Ihr Name (optional)" aria-label="Ihr Name">
          <textarea id="wnote" rows="2" placeholder="Noch etwas dazu? (optional)" aria-label="Zusätzliche Nachricht"></textarea>
        </div>
        <p class="wsend-l" role="status">Wie möchten Sie die Anfrage senden?</p>
        <div class="wsend">
          <a class="btn pri" id="wwa" href="#" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.3-3.8A8 8 0 1 1 8 19z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 1a4 4 0 0 1-2-2l1-1-1-2z"/></svg>WhatsApp</a>
          <a class="btn" id="wmail" href="#"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6.5 8.5 6.5 8.5-6.5"/></svg>E-Mail</a>
          <a class="btn" href="tel:+${PHONE}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.5h3"/></svg>Anrufen</a>
        </div>
        <button type="button" class="wcopy" id="wcopy">Nichts davon zur Hand? Text kopieren</button>
        <p class="wfine">Ihre Angaben gehen nur auf dem Weg an mich, den Sie hier wählen. Die Webseite speichert nichts.</p>`;
      const upd = () => {
        const t = summary(el.querySelector("#wname").value.trim(), el.querySelector("#wnote").value.trim());
        // nicht wa.me: dessen Weiterleitung macht aus Emojis unlesbare Zeichen
        el.querySelector("#wwa").href = `https://api.whatsapp.com/send?phone=${PHONE}&text=${encodeURIComponent(t)}`;
        el.querySelector("#wmail").href = `mailto:${MAIL}?subject=${encodeURIComponent("Anfrage: " + (ans.Thema || "Projekt"))}&body=${encodeURIComponent(t)}`;
      };
      el.addEventListener("input", upd); upd();
      const cp = el.querySelector("#wcopy");
      cp.addEventListener("click", async () => {
        const t = summary(el.querySelector("#wname").value.trim(), el.querySelector("#wnote").value.trim());
        try { await navigator.clipboard.writeText(t); cp.textContent = `Kopiert ✓ Bitte an ${MAIL} senden`; }
        catch { cp.textContent = `Kopieren nicht möglich. Bitte an ${MAIL} schreiben`; }
      });
      el.querySelectorAll("#wwa, #wmail").forEach(a => a.addEventListener("click", e => {
        if (a.classList.contains("go")) { e.preventDefault(); return; }
        a.dataset.label = a.lastChild.textContent;
        a.classList.add("go");
        el.querySelector(".wsend-l").textContent = a.id === "wwa" ? "Bitte tippen Sie in WhatsApp noch auf Senden." : "Bitte tippen Sie im Mailprogramm noch auf Senden.";
        setTimeout(() => {
          a.classList.add("done"); a.lastChild.textContent = "Geöffnet ✓";
          setTimeout(() => { a.classList.remove("go", "done"); a.lastChild.textContent = a.dataset.label; }, 4000);
        }, 900);
      }));
    } else {
      el.innerHTML = `<h3 class="wq">${esc(step.q)}</h3><div class="wopts${step.grid ? " grid" : ""}" role="group" aria-label="${esc(step.q)}"></div>`;
      const box = el.querySelector(".wopts");
      const hi = document.createElement("i"); hi.className = "whi"; box.appendChild(hi);
      const moveHi = b => {
        if (!b) { hi.style.opacity = 0; return; }
        hi.style.opacity = 1;
        hi.style.transform = `translate(${b.offsetLeft}px,${b.offsetTop}px)`;
        hi.style.width = b.offsetWidth + "px"; hi.style.height = b.offsetHeight + "px";
      };
      const sel = () => box.querySelector(".wopt.on");
      box.addEventListener("pointerleave", () => moveHi(sel()));
      step.opts.forEach((o, i) => {
        const [label, icon] = Array.isArray(o) ? o : [o];
        const b = document.createElement("button");
        b.type = "button"; b.className = "wopt";
        b.style.setProperty("--i", i);
        if (ans[step.key] === label) b.classList.add("on");
        b.innerHTML = (icon ? `<svg viewBox="0 0 24 24" aria-hidden="true">${I[icon]}</svg>` : "") + `<span>${esc(label)}</span>`;
        b.addEventListener("pointerenter", () => moveHi(b));
        b.addEventListener("focus", () => moveHi(b));
        b.addEventListener("click", () => {
          box.querySelectorAll(".wopt.on").forEach(x => x.classList.remove("on"));
          b.classList.add("on"); moveHi(b); hi.classList.add("pick");
          if (step === Q.topic && topic !== label) { for (const k in ans) delete ans[k]; }
          if (step === Q.topic) { delete ans.Thema; const rest = { ...ans }; for (const k in ans) delete ans[k]; ans.Thema = topic = label; Object.assign(ans, rest); }
          ans[step.key] = label;
          if (step === Q.topic) build();
          setTimeout(() => go(1), 260);
        });
        box.appendChild(b);
      });
    }
    const old = stage.firstElementChild;
    if (old) {
      old.classList.add("out"); old.style.setProperty("--d", dir);
      setTimeout(() => old.remove(), 380);
    }
    stage.appendChild(el);
    requestAnimationFrame(() => {
      stage.style.height = el.offsetHeight + "px";
      requestAnimationFrame(() => el.classList.add("in"));
    });
    if (W.dataset.started) {
      const h = el.querySelector(".wq");
      h.tabIndex = -1; h.focus({ preventScroll: true });
      if (W.getBoundingClientRect().top < 60) scrollTo({ top: W.getBoundingClientRect().top + scrollY - 84, behavior: "smooth" });
    }
  }
  function go(d) {
    // Antworten der übersprungenen Schritte beim Zurückgehen entfernen
    if (d < 0 && path[idx] !== "send" && path[idx].key) delete ans[path[idx].key];
    dir = d; idx = Math.max(0, Math.min(path.length - 1, idx + d));
    if (d < 0 && path[idx].key) delete ans[path[idx].key];
    W.dataset.started = 1;
    render();
  }
  back.addEventListener("click", () => go(-1));
  // Anfrage direkt beim passenden Thema starten, auf Wunsch mit Angaben aus dem Planer
  const start = (t, extra) => {
    for (const k in ans) delete ans[k];
    ans.Thema = topic = t; Object.assign(ans, extra); build(); idx = 1; dir = 1; render();
  };
  document.querySelectorAll("[data-topic]").forEach(l => l.addEventListener("click", () => start(l.dataset.topic, l.dataset.wish ? { Wunsch: l.dataset.wish } : null)));
  addEventListener("cev:plan", e => start("Smarthome", e.detail));
  addEventListener("resize", () => { const c = stage.lastElementChild; if (c) stage.style.height = c.offsetHeight + "px"; });
  render();
})();
