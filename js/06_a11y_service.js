// ============================================================================
// Logic-Blocks V2.0 — 06_a11y_service.js
// Barrierefreiheits-Dienst (EN 301 549 / WCAG 2.1 AA):
// Kontrast, Tastatur, reduzierte Bewegung, natürliche Stimme & kompaktes Vorlesen
// ============================================================================
const a11yLiveEl = document.getElementById("a11yLive");
const a11yState = (() => {
  const prefersReduced = typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  try {
    const s = JSON.parse(localStorage.getItem("lb_v2_a11y") || "{}");
    return {
      hc: !!s.hc,
      lg: !!s.lg,
      speech: !!s.speech,
      motion: (s.motion !== undefined) ? !!s.motion : prefersReduced,
      rate: Number(s.rate) || 0.94
    };
  } catch (_) {
    return { hc: false, lg: false, speech: false, motion: prefersReduced, rate: 0.94 };
  }
})();

startClockLoop();
checkHiddenRoute();

const DE_GATE_NAMES = {
  POWER: "Strommodul", BUTTON: "Knopf", CLOCK: "Taktgeber",
  OUTPUT: "Lampe", AMPEL: "Ampel", MOTOR: "Akustik-Motor",
  LASER: "Laser", LIGHT: "Weißlicht", MIRROR: "Spiegel",
  SPLITTER: "Strahlteiler", PRISMA: "Prisma", UMKEHR: "Umkehrspiegel",
  GATE: "Blende", STOP: "Strahlfänger", SENSOR: "Lichtsensor",
  NOT: "Nicht-Gatter", AND: "Und-Gatter", NAND: "Nicht-Und-Gatter",
  OR: "Oder-Gatter", NOR: "Nicht-Oder-Gatter", XOR: "Exklusiv-Oder",
  XNOR: "Gleichheits-Gatter", HA: "Halbaddierer", COUNT: "Binärzähler",
  SR_FF: "Speicher", SPLIT: "Verteiler"
};

const DE_PALETTE_EXPLAIN = {
  POWER: "Liefert 5 Volt Strom.",
  BUTTON: "Schaltet per Klick an oder aus.",
  CLOCK: "Blinkt im festen Takt.",
  OUTPUT: "Leuchtet bei 1.",
  AMPEL: "Rot bei 0, Grün bei 1.",
  MOTOR: "Rattert und vibriert bei 1.",
  LASER: "Schießt bei 1 einen roten Laserstrahl.",
  LIGHT: "Sendet weißes Licht fürs Prisma.",
  MIRROR: "Lenkt Licht um 90 Grad um. Klick dreht.",
  SPLITTER: "Teilt Licht in geradeaus und 90 Grad.",
  PRISMA: "Spaltet weißes Licht in Rot, Grün und Blau.",
  UMKEHR: "Schickt den Strahl 180 Grad zurück.",
  GATE: "Öffnet oder blockiert den Strahl per Klick.",
  STOP: "Fängt den Strahl sicher ab.",
  SENSOR: "Schaltet auf 1, sobald Licht trifft.",
  NOT: "Dreht das Signal um.",
  AND: "An, wenn beide Eingänge an sind.",
  NAND: "Aus, wenn beide Eingänge an sind.",
  OR: "An, sobald ein Eingang an ist.",
  NOR: "Nur an, wenn beide Eingänge aus sind.",
  XOR: "An, wenn die Eingänge verschieden sind.",
  XNOR: "An, wenn beide Eingänge gleich sind.",
  HA: "Addiert zwei Bits zu Summe und Übertrag.",
  COUNT: "Zählt Impulse von 0 bis 3.",
  SR_FF: "Speichert ein Bit bis zum Reset.",
  SPLIT: "Teilt ein Signal auf zwei Ausgänge."
};

function anAus(v) { return v ? "an" : "aus"; }

function shortColorName(mask) {
  const m = (mask || 0) & 7;
  if (m === 7) return "weißes Licht";
  if (m === 3) return "Gelb";
  if (m === 5) return "Magenta";
  if (m === 6) return "Cyan";
  if (m === 1) return "Rot";
  if (m === 2) return "Grün";
  if (m === 4) return "Blau";
  return "";
}

function computePulseMap() {
  const hasActiveClk = clkMs > 0 && placed.some(b => b.type === "CLOCK" && b.powered);
  if (!hasActiveClk) return null;
  const savedClk = clkState;
  const clone0 = placed.map(b => ({ ...b }));
  const clone1 = placed.map(b => ({ ...b }));
  try {
    clkState = false; runSimulationOn(clone0, false);
    clkState = true;  runSimulationOn(clone1, false);
  } finally {
    clkState = savedClk;
  }
  const classify = (v0, v1) => {
    if (v0 === v1) return { word: anAus(v0), phase: 0 };
    return { word: "blinkt", phase: (!v0 && v1) ? 1 : -1 };
  };
  const map = new Map();
  for (let i = 0; i < placed.length; i++) {
    const a = clone0[i], c = clone1[i];
    map.set(placed[i].id, {
      inA:     classify(a.inA, c.inA),
      inB:     classify(a.inB, c.inB),
      outVal:  classify(a.outVal, c.outVal),
      outValB: classify(a.outValB, c.outValB),
    });
  }
  return map;
}

function sigInfo(b, field, pmap) {
  if (pmap && pmap.has(b.id)) return pmap.get(b.id)[field];
  return { word: anAus(b[field]), phase: 0 };
}

function getBlockNumberLabel(b) {
  const base = DE_GATE_NAMES[b.type] || MODULE_DEFS[b.type].label;
  const same = placed.filter(x => x.type === b.type).sort((a, c) => (a.row - c.row) || (a.col - c.col));
  if (same.length <= 1) return base;
  return `${base} ${same.findIndex(x => x.id === b.id) + 1}`;
}

function describeOutputsCompact(pmap = null) {
  const outs = placed
    .filter(x => x.type === "OUTPUT" || x.type === "AMPEL" || x.type === "MOTOR")
    .sort((a, c) => (a.row - c.row) || (a.col - c.col));
  if (!outs.length) return "";
  const parts = [];
  for (const o of outs) {
    const lbl = getBlockNumberLabel(o);
    if (!o.powered) { parts.push(`${lbl} hat keinen Strom`); continue; }
    const st = sigInfo(o, "inA", pmap);
    if (o.type === "AMPEL") {
      parts.push(st.phase !== 0 ? `${lbl} wechselt zwischen Rot und Grün` : `${lbl} ist ${o.inA ? "grün" : "rot"}`);
    } else if (o.type === "MOTOR") {
      parts.push(st.phase !== 0 ? `${lbl} rattert im Takt` : (o.inA ? `${lbl} rattert` : `${lbl} ist still`));
    } else {
      parts.push(st.phase !== 0 ? `${lbl} blinkt` : `${lbl} ist ${st.word}`);
    }
  }
  return parts.join(", ");
}

// Kompakte, natürliche & lockere Schaltungs-Zusammenfassung (auch für alle Optik-/Laser-Schaltungen!)
function describeWholeCircuit() {
  if (!placed.length) return "Das Board ist noch leer. Such dir links einfach einen Baustein aus.";
  const pmap = computePulseMap();
  const hasPower = placed.some(x => x.type === "POWER");
  if (!hasPower) return "Es fehlt noch das Strommodul, also läuft gerade nichts.";

  const sentences = [];
  const btns = placed.filter(x => x.type === "BUTTON" && x.powered).sort((a, c) => (a.row - c.row) || (a.col - c.col));
  const hasClk = placed.some(x => x.type === "CLOCK" && x.powered);

  // 1) Eingänge kurz & locker
  const inParts = [];
  if (hasClk) inParts.push(clkMs > 0 ? "der Taktgeber läuft" : "der Taktgeber pausiert");
  for (const b of btns) {
    inParts.push(`${getBlockNumberLabel(b)} ist ${anAus(b.state)}`);
  }
  if (inParts.length) sentences.push(inParts.join(", ") + ".");

  // 2) Optik- & Laser-Pfad kompakt erzählen (falls vorhanden!)
  const emitters = placed.filter(x => (x.type === "LASER" || x.type === "LIGHT") && x.powered);
  if (emitters.length) {
    const activeE = emitters.filter(x => x.inA);
    if (!activeE.length) {
      sentences.push(`${emitters.map(getBlockNumberLabel).join(" und ")} ist gerade aus.`);
    } else {
      const optBits = [];
      const emNames = activeE.map(e => e.type === "LIGHT" ? "Weißlicht" : "Der rote Laser").join(" und ");
      const hitMirrors = placed.filter(x => x.type === "MIRROR" && x.laserHit).length;
      const hitSplit = placed.some(x => x.type === "SPLITTER" && x.laserHit);
      const hitPrism = placed.some(x => x.type === "PRISMA" && x.laserHit);
      const closedGateHit = placed.some(x => x.type === "GATE" && !x.state && x.laserHit);
      const hitSensors = placed.filter(x => x.type === "SENSOR" && x.laserHit);

      let path = `${emNames} leuchtet`;
      if (hitPrism) path += " ins Prisma und spaltet sich in R G B auf";
      if (hitSplit) path += " durch den Strahlteiler";
      if (hitMirrors === 1) path += " über einen Spiegel";
      else if (hitMirrors > 1) path += ` über ${hitMirrors} Spiegel`;
      if (closedGateHit) path += ", wird aber von der geschlossenen Blende geblockt";
      optBits.push(path);

      if (hitSensors.length) {
        const sTxt = hitSensors.map(s => {
          const c = shortColorName(s.laserColorMask);
          const lbl = getBlockNumberLabel(s);
          return c ? `${lbl} erkennt ${c}` : `${lbl} hat Licht`;
        }).join(" und ");
        optBits.push(sTxt);
      } else if (placed.some(x => x.type === "SENSOR")) {
        optBits.push("am Lichtsensor kommt nichts an");
      }
      sentences.push(optBits.join(" – ") + ".");
    }
  }

  // 3) Wichtige Zustands-Gatter (Zähler / Speicher / Halbaddierer) kurz erwähnen
  const cnt = placed.find(x => x.type === "COUNT" && x.powered);
  if (cnt) sentences.push(`Der Zähler steht auf ${cnt.count || 0}.`);
  const mem = placed.find(x => x.type === "SR_FF" && x.powered);
  if (mem) sentences.push(`Der Speicher ist ${mem.outVal ? "gesetzt" : "leer"}.`);

  // 4) Ergebnis an den Ausgängen
  const outSum = describeOutputsCompact(pmap);
  if (outSum) sentences.push(outSum + ".");

  return cleanTextForGermanSpeech(sentences.join(" "));
}

function describeBlockState(b) {
  const pmap = computePulseMap();
  const name = getBlockNumberLabel(b);
  const isPassiveOpt = ["MIRROR", "SPLITTER", "PRISMA", "UMKEHR", "GATE", "STOP"].includes(b.type);
  if (!b.powered && !isPassiveOpt) return `${name} hat noch keinen Strom.`;
  if (b.type === "POWER") return "Strommodul liefert 5 Volt.";
  if (b.type === "BUTTON") {
    const outSum = describeOutputsCompact(pmap);
    return `${name} ist ${anAus(b.state)}.${outSum ? " " + outSum + "." : ""}`;
  }
  if (b.type === "AMPEL") return `${name} steht auf ${b.inA ? "Grün" : "Rot"}.`;
  if (b.type === "MOTOR") return b.inA ? `${name} rattert los.` : `${name} ist aus.`;
  if (b.type === "OUTPUT") return `${name} ist ${sigInfo(b, "inA", pmap).word}.`;
  if (b.type === "LASER") return b.inA ? "Laser strahlt rot." : "Laser ist aus.";
  if (b.type === "LIGHT") return b.inA ? "Weißlicht ist an." : "Weißlicht ist aus.";
  if (b.type === "MIRROR") {
    const ang = ((((b.rot || 0) % 180) + 180) % 180) === 0 ? "45 Grad" : "135 Grad";
    const c = shortColorName(b.laserColorMask);
    return c ? `${name} auf ${ang}, lenkt ${c} um.` : `${name} auf ${ang}.`;
  }
  if (b.type === "SPLITTER") {
    const c = shortColorName(b.laserColorMask);
    return c ? `Strahlteiler teilt ${c}.` : "Strahlteiler bereit.";
  }
  if (b.type === "PRISMA") return b.laserHit ? "Prisma spaltet das Licht auf." : "Prisma wartet auf Licht.";
  if (b.type === "UMKEHR") return b.laserHit ? "Umkehrspiegel wirft den Strahl 180 Grad zurück." : "Umkehrspiegel bereit.";
  if (b.type === "GATE") return b.state ? "Blende ist offen, Licht geht durch." : "Blende ist zu, Strahl gestoppt.";
  if (b.type === "STOP") {
    const c = shortColorName(b.laserColorMask);
    return c ? `Strahlfänger fängt ${c} sicher ab.` : "Strahlfänger bereit.";
  }
  if (b.type === "SENSOR") {
    const c = shortColorName(b.laserColorMask);
    return b.laserHit ? `${name} erkennt ${c || "Licht"} und schaltet an.` : `${name} sieht kein Licht, Ausgang aus.`;
  }
  if (b.type === "COUNT") return `Binärzähler steht auf ${b.count || 0}.`;
  if (b.type === "SR_FF") return `Speicher ist ${b.outVal ? "an" : "aus"}.`;
  return `${name}: Ausgang ${sigInfo(b, "outVal", pmap).word}.`;
}

// ============================================================================
// STIMMEN-AUSWAHL (bevorzugt natürliche Neural-/Online-Stimmen statt Roboter!)
// ============================================================================
let bestDeVoice = null;
const a11yVoiceSel = document.getElementById("a11yVoiceSel");
const a11yRateSel  = document.getElementById("a11yRateSel");

function pickBestGermanVoice() {
  if (!("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  const de = voices.filter(v => (v.lang || "").toLowerCase().startsWith("de"));
  if (!de.length) return null;
  const score = (v) => {
    const n = (v.name || "").toLowerCase();
    let s = 0;
    if (n.includes("natural") || n.includes("neural") || n.includes("online")) s += 90;
    if (n.includes("multilingual")) s += 25;
    if (n.includes("google")) s += 65;
    if (n.includes("enhanced") || n.includes("premium") || n.includes("siri")) s += 55;
    if (n.includes("seraphina") || n.includes("florian") || n.includes("katja") || n.includes("conrad") || n.includes("amala") || n.includes("killian") || n.includes("anna")) s += 35;
    if (n.includes("hedda") || n.includes("stefan") || n.includes("karsten")) s -= 45;
    if ((v.lang || "").toLowerCase() === "de-de") s += 10;
    return s;
  };
  de.sort((a, b) => score(b) - score(a));
  const savedName = (() => { try { return localStorage.getItem("lb_v2_voice") || ""; } catch (_) { return ""; } })();
  bestDeVoice = de.find(v => v.name === savedName) || de[0];
  if (a11yVoiceSel) {
    a11yVoiceSel.innerHTML = de.map(v => {
      const nice = v.name
        .replace(/Microsoft |Google |Online \(Natural\) - German \(Germany\)|- German \(Germany\)/gi, "")
        .replace(/\s+/g, " ").trim() || v.name;
      const tag = /natural|neural|online|google|enhanced/i.test(v.name) ? " ★" : "";
      return `<option value="${v.name.replace(/"/g, "&quot;")}" ${v.name === bestDeVoice.name ? "selected" : ""}>${nice}${tag}</option>`;
    }).join("");
  }
  const hintEl = document.getElementById("a11yVoiceHint");
  if (hintEl) {
    const hasNeural = de.some(v => /natural|neural|online|google|enhanced/i.test(v.name));
    if (!hasNeural) {
      hintEl.textContent = "Tipp: Für sehr natürliche Stimmen in Microsoft Edge öffnen (enthält kostenlose Neural-Stimmen ★).";
      hintEl.style.display = "block";
    } else {
      hintEl.style.display = "none";
    }
  }
  return bestDeVoice;
}

if (a11yVoiceSel) {
  a11yVoiceSel.addEventListener("change", () => {
    const voices = window.speechSynthesis?.getVoices() || [];
    const chosen = voices.find(v => v.name === a11yVoiceSel.value);
    if (chosen) {
      bestDeVoice = chosen;
      try { localStorage.setItem("lb_v2_voice", chosen.name); } catch (_) {}
      announceA11y("Alles klar, ich spreche jetzt mit dieser Stimme.", true);
    }
  });
}
if (a11yRateSel) {
  a11yRateSel.value = String(a11yState.rate || 1.05);
  a11yRateSel.addEventListener("change", () => {
    a11yState.rate = Number(a11yRateSel.value) || 1.05;
    applyA11y();
    announceA11y("Tempo angepasst.", true);
  });
}
if ("speechSynthesis" in window) {
  pickBestGermanVoice();
  window.speechSynthesis.onvoiceschanged = pickBestGermanVoice;
  setTimeout(pickBestGermanVoice, 350);
  setTimeout(pickBestGermanVoice, 1200);
}

const a11yCaptionEl = document.getElementById("a11yCaption");
let a11yCapTimer = null;
let speechQueueTimer = null;
function cancelSpeechAll() {
  clearTimeout(speechQueueTimer);
  speechQueueTimer = null;
  if ("speechSynthesis" in window) {
    try { window.speechSynthesis.cancel(); } catch (_) {}
  }
}

function announceA11y(text, forceSpeak = false) {
  if (!text) return;
  const clean = cleanTextForGermanSpeech(text);
  if (a11yLiveEl) a11yLiveEl.textContent = clean;
  if (a11yCaptionEl && (a11yState.speech || a11yState.hc)) {
    a11yCaptionEl.textContent = clean;
    a11yCaptionEl.classList.add("show");
    clearTimeout(a11yCapTimer);
    a11yCapTimer = setTimeout(() => a11yCaptionEl.classList.remove("show"), 4800);
  }
  if ((a11yState.speech || forceSpeak) && "speechSynthesis" in window) {
    cancelSpeechAll();
    const v = bestDeVoice || pickBestGermanVoice();
    const isNeural = v && /natural|neural|online|google|enhanced/i.test(v.name);
    // Satz-für-Satz mit sanfter 160-ms-Atempause -> deutlich ruhiger & weniger abgehackt!
    const chunks = clean.split(/(?<=[.!?])\s+/).filter(Boolean);
    let idx = 0;
    const speakNext = () => {
      if (idx >= chunks.length) return;
      try {
        const u = new SpeechSynthesisUtterance(chunks[idx++]);
        u.lang = "de-DE";
        u.rate = a11yState.rate || 0.94;
        u.pitch = isNeural ? 1.0 : 0.91;
        u.volume = 0.85;
        if (v) u.voice = v;
        u.onend = () => {
          if (idx < chunks.length) speechQueueTimer = setTimeout(speakNext, 160);
        };
        window.speechSynthesis.speak(u);
      } catch (_) {}
    };
    speakNext();
  }
}

function applyA11y() {
  document.body.classList.toggle("a11y-hc", a11yState.hc);
  document.body.classList.toggle("a11y-lg", a11yState.lg);
  document.body.classList.toggle("a11y-reduce-motion", a11yState.motion);
  const map = [
    ["a11yHcBtn", a11yState.hc],
    ["a11yLgBtn", a11yState.lg],
    ["a11ySpeechBtn", a11yState.speech],
    ["a11yMotionBtn", a11yState.motion],
  ];
  for (const [id, val] of map) {
    const btn = document.getElementById(id);
    if (!btn) continue;
    btn.classList.toggle("on", val);
    btn.setAttribute("aria-pressed", val ? "true" : "false");
    const st = btn.querySelector("[data-st]");
    if (st) st.textContent = val ? "An" : "Aus";
  }
  try { localStorage.setItem("lb_v2_a11y", JSON.stringify(a11yState)); } catch (_) {}
  if (typeof lastLaserSvgCache !== "undefined") lastLaserSvgCache = "";
  if (typeof placed !== "undefined") {
    for (const b of placed) updateBlockVisuals(b);
    if (typeof renderLaserBeams === "function") renderLaserBeams();
  }
}

const a11yMenuBtn = document.getElementById("a11yMenuBtn");
const a11yMenu = document.getElementById("a11yMenu");
if (a11yMenuBtn && a11yMenu) {
  a11yMenuBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    document.getElementById("toolsMenu")?.classList.remove("open");
    const open = a11yMenu.classList.toggle("open");
    a11yMenuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) a11yMenu.querySelector("button")?.focus();
  });
  a11yMenu.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      a11yMenu.classList.remove("open");
      a11yMenuBtn.setAttribute("aria-expanded", "false");
      a11yMenuBtn.focus();
    }
  });
  document.addEventListener("click", (e) => {
    if (!a11yMenu.contains(e.target) && e.target !== a11yMenuBtn) {
      a11yMenu.classList.remove("open");
      a11yMenuBtn.setAttribute("aria-expanded", "false");
    }
  });
}

document.getElementById("a11yHcBtn")?.addEventListener("click", () => {
  a11yState.hc = !a11yState.hc; applyA11y();
  announceA11y(a11yState.hc ? "Hochkontrast ist an." : "Hochkontrast ist aus.");
});
document.getElementById("a11yLgBtn")?.addEventListener("click", () => {
  a11yState.lg = !a11yState.lg; applyA11y();
  announceA11y(a11yState.lg ? "Große Schrift ist an." : "Normale Schrift.");
});
document.getElementById("a11ySpeechBtn")?.addEventListener("click", () => {
  a11yState.speech = !a11yState.speech; applyA11y();
  if (a11yState.speech) announceA11y("Vorlesen ist an. Tipp einfach auf einen Baustein oder drück V für die ganze Schaltung.", true);
  else if ("speechSynthesis" in window) window.speechSynthesis.cancel();
});
document.getElementById("a11yMotionBtn")?.addEventListener("click", () => {
  a11yState.motion = !a11yState.motion; applyA11y();
  announceA11y(a11yState.motion ? "Animationen sind aus." : "Animationen sind wieder an.");
});

function cleanTextForGermanSpeech(txt) {
  return String(txt || "")
    .replace(/\bXNOR\b/g, "Gleichheits-Gatter")
    .replace(/\bXOR\b/g, "Exklusiv-Oder")
    .replace(/\bNAND\b/g, "Nicht-Und")
    .replace(/\bNOR\b/g, "Nicht-Oder")
    .replace(/\bAND\b/g, "Und")
    .replace(/\bOR\b/g, "Oder")
    .replace(/\bNOT\b/g, "Nicht")
    .replace(/\bPOWER\b/g, "Strommodul")
    .replace(/\bMOT\b/g, "Akustik-Motor")
    .replace(/\bAMP\b/g, "Ampel")
    .replace(/\bLSR\b/g, "Laser")
    .replace(/\bWHT\b/g, "Weißlicht")
    .replace(/\bSPG\b/g, "Spiegel")
    .replace(/\bSTR\b/g, "Strahlteiler")
    .replace(/\bPRI\b/g, "Prisma")
    .replace(/\bTOR\b/g, "Blende")
    .replace(/\bSTOP\b/g, "Strahlfänger")
    .replace(/\bLDR\b/g, "Lichtsensor")
    .replace(/\bOUT\b/g, "Lampe")
    .replace(/\bIN\b/g, "Knopf")
    .replace(/\bCLK\b/g, "Taktgeber")
    .replace(/\bCNT\b/g, "Binärzähler")
    .replace(/\bMEM\b/g, "Speicher")
    .replace(/\bSPLIT\b/g, "Verteiler")
    .replace(/\bHA\b/g, "Halbaddierer")
    .replace(/→/g, " zu ")
    .replace(/×/g, " mal ");
}

function readCurrentMission(force = true) {
  const m = MISSIONS[missionIdx];
  if (!m) return;
  announceA11y(`${m.title}. ${m.desc}`, force);
}
document.getElementById("gameSpeakBtn")?.addEventListener("click", () => readCurrentMission(true));

document.getElementById("a11yReadAllBtn")?.addEventListener("click", () => {
  a11yMenu?.classList.remove("open");
  announceA11y(describeWholeCircuit(), true);
});
window.addEventListener("keydown", (e) => {
  if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "SELECT" || e.target.tagName === "TEXTAREA")) return;
  if ((e.key === "v" || e.key === "V") && !e.ctrlKey && !e.altKey && !e.metaKey) {
    announceA11y(describeWholeCircuit(), true);
  }
});

// Beim Anklicken eines Bausteins im Inventar im Vorlesemodus kompakt vorlesen
paletteEl.addEventListener("pointerdown", (e) => {
  if (!a11yState.speech) return;
  const item = e.target.closest(".pal-item");
  if (!item) return;
  for (const [type, node] of paletteNodes.entries()) {
    if (node.item === item) {
      const def = MODULE_DEFS[type];
      const rem = def.max - countUsed(type);
      const name = DE_GATE_NAMES[type] || def.label;
      const expl = DE_PALETTE_EXPLAIN[type] || def.formula;
      announceA11y(rem > 0 ? `${name}. ${expl}` : `${name} ist schon komplett verbaut.`);
      break;
    }
  }
});

// Beim Anklicken eines Bausteins auf dem Board im Vorlesemodus automatisch vorlesen
gridEl.addEventListener("click", (e) => {
  if (!a11yState.speech) return;
  const blkEl = e.target.closest(".block");
  if (!blkEl) return;
  for (const b of placed) {
    const entry = blockNodes.get(b.id);
    if (entry && entry.el === blkEl) {
      setTimeout(() => announceA11y(describeBlockState(b)), 40);
      break;
    }
  }
});

// Start-Schaltung erst laden, nachdem alle A11y-Konstanten (DE_GATE_NAMES usw.) initialisiert sind!
(() => {
  let restored = (typeof tryLoadCircuitFromUrl === "function") && tryLoadCircuitFromUrl();
  if (!restored) {
    try {
      const saved = localStorage.getItem("lb_v2_autosave");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          restoreSnap(saved);
          restored = placed.length > 0;
        }
      }
    } catch (_) {}
  }
  if (!restored) {
    document.getElementById("presetSelect").value = "half_adder";
    document.getElementById("presetSelect").dispatchEvent(new Event("change"));
  }
})();
