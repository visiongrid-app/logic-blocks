// ============================================================================
// Logic-Blocks V2.0 — 07_app_xray_arena.js
// Applikation: Ins-Gehaeuse X-Ray-Animation, 1-vs-1 Spiele-Arena & Bootstrap
// ============================================================================
// ============================================================================
// BLICK INS GEHÄUSE (ANIMIERTE INNENANSICHT FÜR ALLE 17 MODULE)
// ============================================================================
const XRAY_DOCS = {
  POWER: {
    title: "POWER — 5V Stromversorgung & Kurzschluss-Schutz",
    parts: ["USB-C Breakout (5 V Eingang)", "PTC-Sicherung / 22 Ω Schutzwiderstand", "10–100 µF Elko (glättet die Spannung)", "Grüne Power-ON-LED + Vorwiderstand"],
    how: "Der Strom kommt über USB-C ins Gehäuse und läuft zuerst durch die selbstrückstellende Sicherung. Danach verteilt er sich auf die grüne Kontroll-LED und den Ausgang rechts. Bei einem Kurzschluss trennt die Sicherung automatisch — die grüne LED geht sofort aus.",
    tip: "Klicke unten auf „Kurzschluss testen“, um zu sehen, wie der Schutz im POWER-Modul reagiert!"
  },
  BUTTON: {
    title: "BUTTON (IN) — Kapazitiver Touch-Schalter",
    parts: ["Umgedrehtes TTP223-Touch-Modul (Toggle-Modus)", "Kupferlackdraht-Spirale (0,6 mm unter dem Deckel)", "Rote SMD-Status-LED direkt unter dem weißen Ring"],
    how: "Der TTP223-Chip misst die winzige elektrische Kapazität deines Fingers durch den 0,6 mm dünnen Deckel hindurch. Weil die kleine Lötbrücke B geschlossen ist, arbeitet er als Ein/Aus-Schalter (Toggle): einmal tippen = 1 (AN), nochmal tippen = 0 (AUS).",
    tip: "Die rote LED auf der Platine leuchtet durch den dünnen weißen Ring — so siehst du sofort, ob der Schalter aktiv ist."
  },
  CLOCK: {
    title: "CLOCK (CLK) — 1-Hz-Taktgeber (RC-Oszillator)",
    parts: ["74HC14 (Schmitt-Trigger-Inverter)", "100 kΩ Widerstand (lädt/entlädt langsam)", "10 µF Takt-Elko + 10 µF Abblock-Elko"],
    how: "Der 10 µF-Kondensator lädt sich über den 100 kΩ-Widerstand langsam auf. Sobald die obere Schwelle (~3,3 V) erreicht ist, kippt der 74HC14 auf 0 — und der Kondensator entlädt sich wieder bis ~1,7 V. So entsteht endlos ein gleichmäßiger 1-Hz-Takt!",
    tip: "Ein zweiter Inverter im selben 74HC14 puffert den Ausgang, damit angeschlossene Module den Takt nicht verlangsamen."
  },
  OUTPUT: {
    title: "OUTPUT (OUT) — 5-mm-LED-Anzeige",
    parts: ["5-mm Flat-Top LED (bündig im Deckel)", "510 Ω Vorwiderstand (~6 mA Strombegrenzung)"],
    how: "Kommt links eine logische 1 (+5 V) an, fließt Strom durch den 510 Ω-Widerstand in die rote LED und über GND zurück. Der Widerstand begrenzt den Strom auf ca. 6 mA — hell genug zum Ablesen und gleichzeitig schonend für die 74HC-ICs.",
    tip: "Ohne Vorwiderstand würde eine LED sofort zu viel Strom ziehen und durchbrennen."
  },
  BUZZER: {
    title: "BUZZER (BEEP) — Akustischer Signalgeber",
    parts: ["Aktiver 5V-Summer (Piezo-Kapsel)", "Vorwiderstand (220 Ω–1 kΩ) zur Lautstärke-Dämpfung"],
    how: "Im aktiven Summer steckt bereits ein kleiner eigener Taktgeber. Sobald links eine 1 (+5 V) anliegt, schwingt die dünne Metall-Membran im Gehäuse und erzeugt einen klaren Piepton — perfekt für Alarmanlagen oder barrierefreies Feedback.",
    tip: "Über den Vorwiderstand lässt sich der Ton angenehm leise für das Klassenzimmer dämpfen."
  },
  NOT: {
    title: "NOT — Inverter (Umkehrer)",
    parts: ["74HC04 (6× Inverter im DIP-14 Gehäuse)", "10 kΩ Pull-Down-Widerstand am Eingang A", "10 µF Abblock-Elko zwischen +5V und GND"],
    how: "Der 74HC04 dreht das Eingangssignal einfach um: Ist A = 0 (über den 10 kΩ-Widerstand sauber auf GND gezogen), schaltet der Ausgang Q auf 1 (+5 V). Ist A = 1, schaltet Q auf 0.",
    tip: "Alle ungenutzten Eingänge im Chip liegen fest auf GND, damit der CMOS-Chip ruhig und stromsparend bleibt."
  },
  AND: {
    title: "AND — UND-Gatter (Zweihand-Prinzip)",
    parts: ["74HC08 (4× AND-Gatter im DIP-14 Gehäuse)", "2× 10 kΩ Pull-Down-Widerstände (A & B)", "10 µF Abblock-Elko"],
    how: "Im 74HC08 sind zwei Transistor-Schalter in Reihe geschaltet: Erst wenn A = 1 UND B = 1 gleichzeitig anliegen, wird der Ausgang Q auf 1 (+5 V) durchgeschaltet — und an beide rechten Ausgänge weitergegeben.",
    tip: "Die beiden 10 kΩ-Widerstände sorgen dafür, dass offene Eingänge immer sauber 0 sind."
  },
  NAND: {
    title: "NAND — NICHT-UND-Gatter (Universal-Gatter)",
    parts: ["74HC00 (4× NAND-Gatter im DIP-14 Gehäuse)", "2× 10 kΩ Pull-Down-Widerstände (A & B)", "10 µF Abblock-Elko"],
    how: "Genau das Gegenteil von AND: Der Ausgang Q ist immer 1 — außer wenn A = 1 UND B = 1 gleichzeitig aktiv sind, dann springt Q auf 0.",
    tip: "NAND ist ein echtes Universal-Gatter: Alle anderen Logik-Gatter (NOT, AND, OR, XOR, Speicher) lassen sich allein aus NAND bauen!"
  },
  OR: {
    title: "OR — ODER-Gatter",
    parts: ["74HC32 (4× OR-Gatter im DIP-14 Gehäuse)", "2× 10 kΩ Pull-Down-Widerstände (A & B)", "10 µF Abblock-Elko"],
    how: "Sobald mindestens ein Eingang (A = 1 ODER B = 1 ODER beide) aktiv ist, schaltet der 74HC32 den Ausgang Q sofort auf 1 (+5 V).",
    tip: "Klassisches Beispiel: Alarmanlage — egal ob Tür ODER Fenster geöffnet wird, der Alarm geht los."
  },
  NOR: {
    title: "NOR — NICHT-ODER-Gatter",
    parts: ["74HC02 (4× NOR-Gatter — Achtung: Pin 1 ist hier Q!)", "2× 10 kΩ Pull-Down-Widerstände (A & B)", "10 µF Abblock-Elko"],
    how: "Nur wenn KEINER der Eingänge aktiv ist (A = 0 UND B = 0), liefert der 74HC02 am Ausgang eine 1. Sobald A oder B auf 1 geht, fällt Q sofort auf 0 ab.",
    tip: "Besonderheit beim 74HC02: Im Vergleich zu 74HC08/32 sind Ausgang und Eingänge an Pin 1–3 gedreht (Pin 1 = Q, Pin 2 = A, Pin 3 = B)."
  },
  XOR: {
    title: "XOR — Exklusiv-ODER (aus 4× NAND gebaut!)",
    parts: ["74HC00 (alle 4 internen NAND-Gatter verschaltet)", "2× 10 kΩ Pull-Down-Widerstände", "10 µF Abblock-Elko"],
    how: "Im Gehäuse wird XOR komplett aus den 4 NAND-Gattern eines einzigen 74HC00 zusammengeschaltet: Q wird genau dann 1, wenn A und B unterschiedlich sind (0/1 oder 1/0).",
    tip: "Genau so funktioniert eine echte Treppenhaus-Wechselschaltung — jeder Schalter kann das Licht umschalten!"
  },
  XNOR: {
    title: "XNOR — Gleichheits-Prüfer (A = B)",
    parts: ["74LS86 (XOR-Gatter)", "74HC04 (Inverter dahinter)", "2× 1 kΩ Pull-Down-Widerstände + 10 µF Elko"],
    how: "Im Gehäuse sitzen zwei ICs hintereinander: Zuerst prüft der 74LS86, ob A und B ungleich sind. Direkt danach dreht der 74HC04 das Ergebnis um — so leuchtet Q immer dann, wenn A und B exakt gleich sind (0/0 oder 1/1).",
    tip: "Damit lassen sich Schlüssel-Vergleicher und Code-Schlösser bauen!"
  },
  HA: {
    title: "HA — Halbaddierer (Binär-Rechner: A + B)",
    parts: ["74LS86 (XOR → berechnet die Summe S oben)", "74HC08 (AND → berechnet den Übertrag C unten)", "2× 1 kΩ Pull-Down-Widerstände + 10 µF Elko"],
    how: "Beide Eingänge A und B gehen parallel in zwei ICs: Der 74LS86 bildet die Einer-Stelle S (Summe), der 74HC08 bildet die Zweier-Stelle C (Übertrag). Bei 1 + 1 ergibt sich binär 10 (C = 1, S = 0) — genau wie in einem echten Prozessor!",
    tip: "Mit mehreren Addierern hintereinander rechnet jede CPU in Computern und Smartphones."
  },
  COUNT: {
    title: "CNT — 2-Bit-Binärzähler (0 → 1 → 2 → 3)",
    parts: ["74LS90 (echter Hardware-Zähler-IC)", "1 kΩ Pull-Down am Takt-Eingang CLK", "10 kΩ Pull-Down an Reset + 10 µF Elko"],
    how: "Bei jedem Takt-Impuls an CLK schaltet der 74LS90 intern Flip-Flops weiter und zählt binär von 00 (0) über 01 (1) und 10 (2) bis 11 (3) — danach beginnt er wieder bei 00.",
    tip: "Ausgang Q0 (oben) blinkt halb so schnell wie CLK, Ausgang Q1 (unten) nochmal halb so schnell (= Frequenzteiler!)."
  },
  SR_FF: {
    title: "MEM — 1-Bit-Speicher (SR-Latch)",
    parts: ["74HC00 (4× NAND über Kreuz rückgekoppelt)", "2× 10 kΩ Pull-Down-Widerstände (S & R)", "10 µF Abblock-Elko"],
    how: "Zwei NAND-Gatter sind im Gehäuse über Kreuz miteinander verbunden (Rückkopplung). Ein kurzer Impuls an S (Set) kippt den Ausgang Q auf 1 — und die Rückkopplung hält diesen Zustand dauerhaft fest, bis R (Reset) ihn wieder auf 0 löscht.",
    tip: "Genau nach diesem Prinzip speichert echter Computer-Arbeitsspeicher (SRAM) jedes einzelne Bit!"
  },
  SPLIT: {
    title: "SPLIT — Passiver 1→2 Signal-Verteiler",
    parts: ["Komplett passiv (kein IC nötig!)", "Offener T-Kabelkanal im 3D-Gehäuse", "Verteilt +5V, SIG und GND auf 2 Ausgänge"],
    how: "Im Gehäuse zweigen die 3 Leitungen (+5V, Signal, GND) in einem sauberen T-Kanal direkt vom oberen Eingang auf beide rechten Ausgänge ab. Beide Ausgänge führen exakt dasselbe Signal gleichzeitig.",
    tip: "Ideal, um z. B. ein Taktsignal gleichzeitig an eine LED und ein NOT-Gatter (Wechselblinker) zu schicken."
  },
  MOTOR: {
    title: "MOTOR — Akustik- & Vibrations-Summer (GA12-N20)",
    parts: ["GA12-N20 Getriebemotor (6 V, 150 RPM)", "BSS138 N-MOSFET (elektronischer Schalter)", "B24 Freilaufdiode (Streifen an +5V!) + 15–22 Ω Schutz + 100 µF Elko"],
    how: "Ein Logik-IC kann keinen Motor direkt antreiben. Deshalb steuert das Signal das Gate des BSS138-MOSFETs, der den Motor nach GND schaltet. Der 15–22 Ω-Widerstand begrenzt den Blockierstrom, und die B24-Diode fängt Spannungsspitzen beim Abschalten ab.",
    tip: "Kombiniert einen 15-Zahn-Akustik-Klacker mit spürbarer Vibration – perfekt für Alarme und barrierefreies Feedback!"
  },
  LASER: {
    title: "LASER — 650 nm Halbleiter-Laserdiode (Klasse 1/2)",
    parts: ["650 nm 5V-Laserdioden-Kopf (Ø 6 mm)", "150–220 Ω Vorwiderstand (leistungsbegrenzt < 1 mW)"],
    how: "Sobald 5 V am Eingang anliegen, sendet die Laserdiode einen gebündelten, waagerechten Lichtstrahl (650 nm rot) über die Baseplate. Der Vorwiderstand begrenzt die Leistung augensicher.",
    tip: "Mit Taste R vor dem Platzieren kannst du die Strahlrichtung in 90°-Schritten drehen!"
  },
  LIGHT: {
    title: "WHT — Weißlicht-Modul (5-mm-LED + Sammellinse)",
    parts: ["Superhelle weiße 5-mm-LED + 100 Ω Vorwiderstand", "Kleine Sammellinse + Schlitzblende"],
    how: "Sendet einen gebündelten weißen Lichtstrahl aus, der alle sichtbaren Wellenlängen (Rot, Grün, Blau) enthält – genau richtig, um am 60°-Prisma das echte RGB-Farbspektrum sichtbar zu machen!",
    tip: "Tausche in Fallbeispiel 25 einfach WHT gegen LSR aus: Weißes Licht spaltet sich in RGB auf, roter Laser bleibt einfarbig!"
  },
  MIRROR: {
    title: "SPIEGEL — Passiver 45°-Umlenkspiegel",
    parts: ["20×20 mm Bastelspiegel im 45°-Halter", "6×2 mm Gridfinity-Bodenmagnet"],
    how: "Reflektiert den Laserstrahl nach dem Reflexionsgesetz (Einfallswinkel = Ausfallswinkel = 45°) exakt um 90° um die Ecke – komplett passiv ohne Strom.",
    tip: "Klicke einen platzierten Spiegel einfach an, um ihn live um 90° zu drehen!"
  },
  SPLITTER: {
    title: "STR — Optischer 50/50-Strahlteiler",
    parts: ["Halbdurchlässiger 45°-Spiegel / Acrylscheibe", "6×2 mm Gridfinity-Bodenmagnet"],
    how: "Teilt einen einzelnen Laserstrahl gleichzeitig in zwei Strahlen auf: 50 % laufen geradeaus weiter, 50 % werden um 90° abgelenkt.",
    tip: "Perfekt für optische AND-/XOR-Schaltungen mit nur einer einzigen Laserdiode!"
  },
  PRISMA: {
    title: "PRISMA — 60°-Glas-/Acryl-Prisma (RGB-Dispersion)",
    parts: ["60°-Acrylglas-Prisma (20 mm)", "6×2 mm Gridfinity-Bodenmagnet"],
    how: "Unterschiedliche Wellenlängen (Rot, Grün, Blau) werden im Glas unterschiedlich stark gebrochen (Dispersion) und fächern sich in das sichtbare Spektrum auf.",
    tip: "Physik-Hinweis für Jugend forscht: Für echtes RGB-Licht braucht man weißes Licht (z. B. helle weiße LED + Schlitzblende); ein 650-nm-Laser hat nur eine Wellenlänge (rot)."
  },
  SENSOR: {
    title: "LDR — Optischer Laser-Empfänger",
    parts: ["GL5528 Fotowiderstand (LDR)", "10 kΩ Spannungsteiler", "74HC14 Schmitt-Trigger"],
    how: "Trifft der Laserstrahl auf den Fotowiderstand im Schattentunnel, sinkt sein Widerstand drastisch. Der 74HC14 Schmitt-Trigger macht daraus ein glasklares 5V-Logiksignal für nachgeschaltete Gatter.",
    tip: "Ideal für Lichtschranken-Alarmanlagen (LDR → NOT → MEM → MOTOR) oder Stückzähler (LDR → NOT → COUNT)!"
  },
  AMPEL: {
    title: "AMPEL — Rot/Grün-Statusanzeige (0 = Rot, 1 = Grün)",
    parts: ["1× Rote 5-mm-LED + 1× Grüne 5-mm-LED", "2× 220 Ω Vorwiderstand", "1× 74HC04 Inverter-Gatter"],
    how: "Bei Eingang 1 leuchtet direkt die grüne LED; gleichzeitig invertiert der 74HC04 das Signal auf 0 (rote LED aus). Bei Eingang 0 schaltet der Inverter auf 1 → rote LED leuchtet!",
    tip: "Super anschaulich für Kinder & Jury bei Sicherheits-Schaltungen und Code-Schlössern."
  },
  STOP: {
    title: "STOP — Laser-Strahlfänger (Sicherheit)",
    parts: ["Mattschwarzer 3D-Absorber mit Fadenkreuz", "6×2 mm Gridfinity-Bodenmagnet"],
    how: "Absorbiert überschüssige Laserstrahlen sicher am Rand der Baseplate, sodass kein Strahl unkontrolliert in den Raum austritt (wichtig für die Jugend-forscht-Sicherheitsabnahme!).",
    tip: "Braucht keinen Strom – einfach ans Ende offener Strahlwege stellen."
  },
  UMKEHR: {
    title: "180° — Umkehrspiegel / Retro-Reflektor",
    parts: ["2× 45°-Spiegel im 90°-Winkel (Winkelspiegel)", "6×2 mm Gridfinity-Bodenmagnet"],
    how: "Zwei im 90°-Winkel zueinander stehende Spiegel werfen den Laserstrahl exakt um 180° zurück – genau wie ein Katzenauge am Fahrrad!",
    tip: "Kombiniert mit einem 50/50-Strahlteiler entstehen kompakte Interferometer- und Reflexions-Lichtschranken."
  },
  GATE: {
    title: "TOR — Optische Schiebe-Blende",
    parts: ["3D-gedruckter Klapp-/Schiebe-Verschluss", "6×2 mm Gridfinity-Bodenmagnet"],
    how: "Unterbricht den Laserstrahl mechanisch sauber per Hand, ohne ein Modul verschieben zu müssen.",
    tip: "Im Simulator einfach anklicken, um die Blende live zu öffnen (AUF) oder zu schließen (ZU)!"
  }
};

const xrayModal = document.getElementById("xrayModal");
const xrayBadge = document.getElementById("xrayBadge");
const xrayTitle = document.getElementById("xrayTitle");
const xraySel   = document.getElementById("xrayModuleSel");
const xraySvgWrap = document.getElementById("xraySvgWrap");
const xrayControls = document.getElementById("xrayControls");
const xrayInfo = document.getElementById("xrayInfo");

let xrayState = { type: "AND", inA: false, inB: false, latchQ: false, count: 0, shortTrip: false, clkPause: false, clkLevel: 0.2, clkDir: 1, flybackFlash: false };
let xrayTimer = null;

// Modul-Auswahl im Modal befüllen
Object.keys(MODULE_DEFS).forEach(k => {
  const opt = document.createElement("option");
  opt.value = k;
  opt.textContent = `${MODULE_DEFS[k].label} — ${MODULE_DEFS[k].name}`;
  xraySel.appendChild(opt);
});

function xrayWire(pts, col, active = false, w = 2.6) {
  const pStr = pts.map(p => p.join(",")).join(" ");
  const base = `<polyline points="${pStr}" fill="none" stroke="${active ? col : '#2c3648'}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const flow = active ? `<polyline class="xray-flow" points="${pStr}" fill="none" stroke="#ffffff" stroke-width="${Math.max(1.3, w - 1.1)}" stroke-linecap="round" stroke-linejoin="round" opacity="0.72"/>` : "";
  return base + flow;
}

// Zeichnet ein echtes Mini-Logikgatter-Symbol (Datenblatt-Stil!) vertikal im DIP-14 Chip:
// dir = "down" (Eingänge oben -> Ausgang unten, z.B. 74HC08/00/32) oder "up" (Eingänge unten -> Ausgang oben, z.B. 74HC02!)
function miniGateSvg(kind, cx, cy, dir, activeIn1, activeIn2, activeOut, used = true) {
  const op = used ? 1 : 0.28;
  const stroke = used ? (activeOut ? "#4ade80" : "#e2e8f0") : "#64748b";
  const fill = used ? (activeOut ? "rgba(74,222,128,0.18)" : "#1e293b") : "#111620";
  const rot = dir === "up" ? 0 : 180; // Basis-Form zeigt nach OBEN (Ausgang bei y-12, Eingänge bei y+10)
  let shape = "";
  const isInv = (kind === "NAND" || kind === "NOR" || kind === "NOT" || kind === "SCHMITT");
  if (kind === "AND" || kind === "NAND") {
    shape = `<path d="M -10 10 L -10 -1 A 10 11 0 0 1 10 -1 L 10 10 Z" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>`;
  } else if (kind === "OR" || kind === "NOR" || kind === "XOR") {
    shape = `<path d="M -10 11 Q 0 6 10 11 Q 10 -4 0 -12 Q -10 -4 -10 11 Z" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>`;
    if (kind === "XOR") {
      shape += `<path d="M -10 14 Q 0 9 10 14" fill="none" stroke="${stroke}" stroke-width="1.6"/>`;
    }
  } else if (kind === "NOT" || kind === "SCHMITT") {
    shape = `<polygon points="-8,8 8,8 0,-8" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>`;
    if (kind === "SCHMITT") {
      shape += `<polyline points="-3,4 0,4 1,0 3,0" fill="none" stroke="${stroke}" stroke-width="1.2"/>`;
    }
  }
  const bubble = isInv ? `<circle cx="0" cy="${kind==='NOT'||kind==='SCHMITT' ? -10.5 : -14.5}" r="2.6" fill="#0e121a" stroke="${stroke}" stroke-width="1.6"/>` : "";
  return `<g transform="translate(${cx},${cy}) rotate(${rot})" opacity="${op}">${shape}${bubble}</g>`;
}

// Zeichnet das komplette echte Datenblatt-Innenleben (4 Gatter oder 6 Inverter) IM DIP-14 Chip!
function xrayDipDatasheet(chipType, x, y, w, h, p, activeInfo = {}) {
  const leftX = x + w * 0.31;
  const rightX = x + w * 0.69;
  const pxL = x;         // Innenkante linker Pin
  const pxR = x + w;     // Innenkante rechter Pin
  let gSvg = "";

  // Hilfsfunktion: interne Leitung im Chip (farbig wenn aktiv!)
  const iw = (pts, col, on, used = true) => {
    const s = pts.map(pt => pt.join(",")).join(" ");
    const c = !used ? "#334155" : (on ? col : "#64748b");
    const op = used ? (on ? 1 : 0.75) : 0.28;
    return `<polyline points="${s}" fill="none" stroke="${c}" stroke-width="${on && used ? 2.0 : 1.3}" stroke-linecap="round" stroke-linejoin="round" opacity="${op}"/>`;
  };

  if (chipType === "NOT" || chipType === "SCHMITT") {
    // 6 Inverter im DIP-14 (74HC04 / 74HC14): Links 1->2, 3->4, 5->6; Rechts 13->12, 11->10, 9->8
    const pairs = [
      { i: 1, o: 2, side: "L" }, { i: 3, o: 4, side: "L" }, { i: 5, o: 6, side: "L" },
      { i: 13, o: 12, side: "R" }, { i: 11, o: 10, side: "R" }, { i: 9, o: 8, side: "R" }
    ];
    pairs.forEach((pr, idx) => {
      const gx = pr.side === "L" ? leftX : rightX;
      const ex = pr.side === "L" ? pxL : pxR;
      const yIn = p[pr.i][1], yOut = p[pr.o][1];
      const cy = (yIn + yOut) / 2;
      const used = !!(activeInfo.used && activeInfo.used.includes(idx));
      const inOn = !!(activeInfo.in && activeInfo.in[idx]);
      const outOn = !!(activeInfo.out && activeInfo.out[idx]);
      gSvg += iw([[ex, yIn], [gx, yIn], [gx, cy - 8]], "#facc15", inOn, used);
      gSvg += iw([[gx, cy + 12], [gx, yOut], [ex, yOut]], "#4ade80", outOn, used);
      gSvg += miniGateSvg(chipType, gx, cy, "down", inOn, false, outOn, used);
    });
  } else if (chipType === "NOR") {
    // 74HC02 Spezial-Pinout (exakt wie dein Bild!):
    // Links: (2,3)->1 und (5,6)->4 (nach OBEN!); Rechts: (12,11)->13 und (9,8)->10 (nach OBEN!)
    const gates = [
      { a: 2, b: 3, q: 1, side: "L" }, { a: 5, b: 6, q: 4, side: "L" },
      { a: 12, b: 11, q: 13, side: "R" }, { a: 9, b: 8, q: 10, side: "R" }
    ];
    gates.forEach((gt, idx) => {
      const gx = gt.side === "L" ? leftX : rightX;
      const ex = gt.side === "L" ? pxL : pxR;
      const cy = p[gt.a][1] + 2;
      const used = !!(activeInfo.used && activeInfo.used.includes(idx));
      const aOn = !!(activeInfo.a && activeInfo.a[idx]);
      const bOn = !!(activeInfo.b && activeInfo.b[idx]);
      const qOn = !!(activeInfo.q && activeInfo.q[idx]);
      const dx1 = gt.side === "L" ? -4 : 4;
      const dx2 = gt.side === "L" ?  4 : -4;
      gSvg += iw([[ex, p[gt.q][1]], [gx, p[gt.q][1]], [gx, cy - 16]], "#4ade80", qOn, used);
      gSvg += iw([[ex, p[gt.a][1]], [gx + dx1, p[gt.a][1]], [gx + dx1, cy + 11]], "#facc15", aOn, used);
      gSvg += iw([[ex, p[gt.b][1]], [gx + dx2, p[gt.b][1]], [gx + dx2, cy + 11]], "#fb923c", bOn, used);
      gSvg += miniGateSvg("NOR", gx, cy, "up", aOn, bOn, qOn, used);
    });
  } else if (chipType === "CNT90") {
    // 74LS90 intern: ÷2 Flip-Flop (Pin 14 -> Pin 12) + ÷5 Zähler (Pin 1 -> Pin 9)
    const q0 = !!activeInfo.q0, q1 = !!activeInfo.q1, clk = !!activeInfo.clk;
    gSvg += `
      <rect x="${x+24}" y="${y+36}" width="${w-48}" height="42" rx="5" fill="#182232" stroke="${q0 ? '#4ade80' : '#64748b'}" stroke-width="1.6"/>
      <text x="${x+w/2}" y="${y+54}" fill="#fff" font-size="9.5" font-weight="800" text-anchor="middle">÷2 Flip-Flop</text>
      <text x="${x+w/2}" y="${y+69}" fill="${q0 ? '#4ade80' : '#94a3b8'}" font-size="9" font-weight="700" text-anchor="middle">Q0 = ${q0?1:0}</text>
      <rect x="${x+24}" y="${y+96}" width="${w-48}" height="42" rx="5" fill="#182232" stroke="${q1 ? '#4ade80' : '#64748b'}" stroke-width="1.6"/>
      <text x="${x+w/2}" y="${y+114}" fill="#fff" font-size="9.5" font-weight="800" text-anchor="middle">÷5 Zähler</text>
      <text x="${x+w/2}" y="${y+129}" fill="${q1 ? '#4ade80' : '#94a3b8'}" font-size="9" font-weight="700" text-anchor="middle">Q1 = ${q1?1:0}</text>
      ${iw([[pxR, p[14][1]], [x+w-24, p[14][1]]], "#facc15", clk, true)}
      ${iw([[x+w-24, p[12][1]], [pxR, p[12][1]]], "#4ade80", q0, true)}
      ${iw([[pxL, p[1][1]], [x+24, p[1][1]], [x+24, y+116]], "#4ade80", q0, true)}
      ${iw([[x+w-24, p[9][1]], [pxR, p[9][1]]], "#4ade80", q1, true)}
    `;
  } else {
    // Standard Quad-Gatter DIP-14 (74HC08 AND, 74HC00 NAND, 74HC32 OR, 74LS86 XOR):
    // Links: (1,2)->3 und (4,5)->6 (nach UNTEN); Rechts: (13,12)->11 und (10,9)->8 (nach UNTEN)
    const gates = [
      { a: 1, b: 2, q: 3, side: "L" }, { a: 4, b: 5, q: 6, side: "L" },
      { a: 13, b: 12, q: 11, side: "R" }, { a: 10, b: 9, q: 8, side: "R" }
    ];
    gates.forEach((gt, idx) => {
      const gx = gt.side === "L" ? leftX : rightX;
      const ex = gt.side === "L" ? pxL : pxR;
      const cy = p[gt.b][1] + 2;
      const used = !!(activeInfo.used && activeInfo.used.includes(idx));
      const aOn = !!(activeInfo.a && activeInfo.a[idx]);
      const bOn = !!(activeInfo.b && activeInfo.b[idx]);
      const qOn = !!(activeInfo.q && activeInfo.q[idx]);
      const dx1 = gt.side === "L" ? -4 : 4;
      const dx2 = gt.side === "L" ?  4 : -4;
      gSvg += iw([[ex, p[gt.a][1]], [gx + dx2, p[gt.a][1]], [gx + dx2, cy - 11]], "#facc15", aOn, used);
      gSvg += iw([[ex, p[gt.b][1]], [gx + dx1, p[gt.b][1]], [gx + dx1, cy - 11]], "#fb923c", bOn, used);
      gSvg += iw([[gx, cy + (chipType==="NAND" ? 16 : 12)], [gx, p[gt.q][1]], [ex, p[gt.q][1]]], "#4ade80", qOn, used);
      gSvg += miniGateSvg(chipType, gx, cy, "down", aOn, bOn, qOn, used);
    });
  }
  return gSvg;
}

// Zeichnet einen sauberen DIP-14 Chip (Datenblatt-Optik!) mit allen 14 Pins + internen Logikgattern!
function xrayDIP14(x, y, w, h, title, chipType, activePins = {}, pinTags = {}, activeInfo = {}) {
  const p = {};
  let pins = "";
  const step = (h - 32) / 6;
  for (let i = 0; i < 7; i++) {
    const py = y + 18 + i * step;
    const pL = i + 1, pR = 14 - i;
    p[pL] = [x - 16, py];
    p[pR] = [x + w + 16, py];
    const isGndL = (pL === 7 && chipType !== "CNT90");
    const isVccR = (pR === 14 && chipType !== "CNT90");
    const cL = activePins[pL] || (isGndL ? "#38bdf8" : "#334155");
    const cR = activePins[pR] || (isVccR ? "#ef4444" : "#334155");
    pins += `
      <rect x="${x-16}" y="${py-5.5}" width="16" height="11" rx="2" fill="${activePins[pL] ? cL + '33' : '#18202c'}" stroke="${cL}" stroke-width="1.3"/>
      <text x="${x-8}" y="${py+3}" fill="${activePins[pL] ? '#fff' : '#94a3b8'}" font-size="8.2" font-weight="800" text-anchor="middle" font-family="ui-monospace,Consolas,monospace">${pL}</text>
      <rect x="${x+w}" y="${py-5.5}" width="16" height="11" rx="2" fill="${activePins[pR] ? cR + '33' : '#18202c'}" stroke="${cR}" stroke-width="1.3"/>
      <text x="${x+w+8}" y="${py+3}" fill="${activePins[pR] ? '#fff' : '#94a3b8'}" font-size="8.2" font-weight="800" text-anchor="middle" font-family="ui-monospace,Consolas,monospace">${pR}</text>
    `;
  }
  const innerGates = xrayDipDatasheet(chipType, x, y, w, h, p, activeInfo);
  const svg = `
    <g>
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="#171e2b" stroke="#ea580c" stroke-width="2.2"/>
      <path d="M ${x+w/2-9} ${y} A 9 9 0 0 0 ${x+w/2+9} ${y}" fill="#0b0e14" stroke="#ea580c" stroke-width="2"/>
      <circle cx="${x+10}" cy="${y+9}" r="2.8" fill="#f59e0b"/>
      ${innerGates}
      <text x="${x+w/2}" y="${y+h-6}" fill="#fde047" font-size="10.5" font-weight="800" text-anchor="middle" font-family="ui-monospace,Consolas,monospace">${title}</text>
      ${pins}
    </g>
  `;
  return { svg, p };
}

function xrayHousing(is1x2, leftCount, rightCount, sigL1, sigL2, sigR1, sigR2, pwrOn = true) {
  let pogoSvg = "";
  const y1 = leftCount === 2 ? 84 : 150;
  const y2 = 216;
  const ry1 = rightCount === 2 ? 84 : 150;
  const ry2 = 216;
  if (leftCount >= 1) {
    pogoSvg += `<rect x="14" y="${y1-24}" width="54" height="48" rx="6" fill="#131924" stroke="#38bdf8" stroke-width="1.6"/>
      <text x="41" y="${y1-29}" fill="#7dd3fc" font-size="8.5" font-weight="700" text-anchor="middle">FEM${leftCount===2?' (A)':''}</text>
      <text x="36" y="${y1-10}" fill="#fca5a5" font-size="7.5" font-weight="700" text-anchor="middle">+5V</text>
      <text x="36" y="${y1+3}"  fill="#fde047" font-size="7.5" font-weight="700" text-anchor="middle">SIG</text>
      <text x="36" y="${y1+16}" fill="#7dd3fc" font-size="7.5" font-weight="700" text-anchor="middle">GND</text>
      <circle cx="68" cy="${y1-13}" r="3.4" fill="${pwrOn ? '#ef4444' : '#475569'}"/>
      <circle cx="68" cy="${y1}"    r="3.8" fill="${sigL1 ? '#facc15' : '#475569'}"/>
      <circle cx="68" cy="${y1+13}" r="3.4" fill="#38bdf8"/>`;
  }
  if (leftCount === 2) {
    pogoSvg += `<rect x="14" y="${y2-24}" width="54" height="48" rx="6" fill="#131924" stroke="#38bdf8" stroke-width="1.6"/>
      <text x="41" y="${y2-29}" fill="#7dd3fc" font-size="8.5" font-weight="700" text-anchor="middle">FEM (B)</text>
      <text x="36" y="${y2-10}" fill="#fca5a5" font-size="7.5" font-weight="700" text-anchor="middle">+5V</text>
      <text x="36" y="${y2+3}"  fill="#fb923c" font-size="7.5" font-weight="700" text-anchor="middle">SIG</text>
      <text x="36" y="${y2+16}" fill="#7dd3fc" font-size="7.5" font-weight="700" text-anchor="middle">GND</text>
      <circle cx="68" cy="${y2-13}" r="3.4" fill="${pwrOn ? '#ef4444' : '#475569'}"/>
      <circle cx="68" cy="${y2}"    r="3.8" fill="${sigL2 ? '#fb923c' : '#475569'}"/>
      <circle cx="68" cy="${y2+13}" r="3.4" fill="#38bdf8"/>`;
  }
  if (rightCount >= 1) {
    pogoSvg += `<rect x="492" y="${ry1-24}" width="54" height="48" rx="6" fill="#131924" stroke="#eab308" stroke-width="1.6"/>
      <text x="519" y="${ry1-29}" fill="#fde047" font-size="8.5" font-weight="700" text-anchor="middle">MALE${rightCount===2?' (1)':''}</text>
      <text x="524" y="${ry1-10}" fill="#fca5a5" font-size="7.5" font-weight="700" text-anchor="middle">+5V</text>
      <text x="524" y="${ry1+3}"  fill="#4ade80" font-size="7.5" font-weight="700" text-anchor="middle">SIG</text>
      <text x="524" y="${ry1+16}" fill="#7dd3fc" font-size="7.5" font-weight="700" text-anchor="middle">GND</text>
      <circle cx="492" cy="${ry1-13}" r="3.4" fill="${pwrOn ? '#ef4444' : '#475569'}"/>
      <circle cx="492" cy="${ry1}"    r="3.8" fill="${sigR1 ? '#4ade80' : '#475569'}"/>
      <circle cx="492" cy="${ry1+13}" r="3.4" fill="#38bdf8"/>`;
  }
  if (rightCount === 2) {
    pogoSvg += `<rect x="492" y="${ry2-24}" width="54" height="48" rx="6" fill="#131924" stroke="#eab308" stroke-width="1.6"/>
      <text x="519" y="${ry2-29}" fill="#fde047" font-size="8.5" font-weight="700" text-anchor="middle">MALE (2)</text>
      <text x="524" y="${ry2-10}" fill="#fca5a5" font-size="7.5" font-weight="700" text-anchor="middle">+5V</text>
      <text x="524" y="${ry2+3}"  fill="#4ade80" font-size="7.5" font-weight="700" text-anchor="middle">SIG</text>
      <text x="524" y="${ry2+16}" fill="#7dd3fc" font-size="7.5" font-weight="700" text-anchor="middle">GND</text>
      <circle cx="492" cy="${ry2-13}" r="3.4" fill="${pwrOn ? '#ef4444' : '#475569'}"/>
      <circle cx="492" cy="${ry2}"    r="3.8" fill="${sigR2 ? '#4ade80' : '#475569'}"/>
      <circle cx="492" cy="${ry2+13}" r="3.4" fill="#38bdf8"/>`;
  }
  return `
    <rect x="74" y="10" width="412" height="280" rx="14" fill="#0e121a" stroke="#263042" stroke-width="2.5"/>
    <text x="280" y="25" fill="#475569" font-size="8.5" font-weight="700" text-anchor="middle" letter-spacing="0.08em">GEHÄUSE-INNENANSICHT (${is1x2 ? '1×2' : '1×1'} GRIDFINITY · SCHEMATIK)</text>
    ${pogoSvg}
  `;
}

function evalXrayOutput() {
  const s = xrayState, t = s.type;
  if (t === "POWER") return { q1: !s.shortTrip, q2: false, pwr: !s.shortTrip };
  if (t === "BUTTON") return { q1: s.inA, q2: false, pwr: true };
  if (t === "CLOCK") return { q1: s.clkDir < 0, q2: false, pwr: true };
  if (t === "OUTPUT" || t === "MOTOR" || t === "MOTOR") return { q1: s.inA, q2: false, pwr: true };
  if (t === "NOT") return { q1: !s.inA, q2: false, pwr: true };
  if (t === "SPLIT") return { q1: s.inA, q2: s.inA, pwr: true };
  if (t === "AND") return { q1: s.inA && s.inB, q2: s.inA && s.inB, pwr: true };
  if (t === "NAND") return { q1: !(s.inA && s.inB), q2: !(s.inA && s.inB), pwr: true };
  if (t === "OR") return { q1: s.inA || s.inB, q2: s.inA || s.inB, pwr: true };
  if (t === "NOR") return { q1: !(s.inA || s.inB), q2: !(s.inA || s.inB), pwr: true };
  if (t === "XOR") return { q1: s.inA !== s.inB, q2: s.inA !== s.inB, pwr: true };
  if (t === "XNOR") return { q1: s.inA === s.inB, q2: s.inA === s.inB, pwr: true };
  if (t === "HA") return { q1: s.inA !== s.inB, q2: s.inA && s.inB, pwr: true };
  if (t === "COUNT") return { q1: !!(s.count & 1), q2: !!(s.count & 2), pwr: true };
  if (t === "SR_FF") return { q1: s.latchQ, q2: s.latchQ, pwr: true };
  return { q1: false, q2: false, pwr: true };
}

function buildXraySVG() {
  const s = xrayState, t = s.type;
  const def = MODULE_DEFS[t];
  const out = evalXrayOutput();
  let inner = "";

  // Standard +5V & GND Busse (sauber oben y=38 & unten y=268)
  const bus1x1 = (hasL, hasR, pwr = true) =>
    xrayWire([[hasL ? 68 : 96, 137], [96, 137], [96, 38], [464, 38], [464, 137], [hasR ? 492 : 464, 137]], "#ef4444", pwr, 2.2) +
    xrayWire([[hasL ? 68 : 96, 163], [96, 163], [96, 268], [464, 268], [464, 163], [hasR ? 492 : 464, 163]], "#38bdf8", pwr, 2.2);
  const bus1x2 = (l2 = true, r2 = true) =>
    xrayWire([[68, l2 ? 71 : 137], [92, l2 ? 71 : 137], [92, 38], [468, 38], [468, r2 ? 71 : 137], [492, r2 ? 71 : 137]], "#ef4444", true, 2.2) +
    (l2 ? xrayWire([[68, 203], [92, 203], [92, 71]], "#ef4444", true, 1.8) : "") +
    (r2 ? xrayWire([[492, 203], [468, 203], [468, 71]], "#ef4444", true, 1.8) : "") +
    xrayWire([[68, l2 ? 229 : 163], [102, l2 ? 229 : 163], [102, 268], [458, 268], [458, r2 ? 229 : 163], [492, r2 ? 229 : 163]], "#38bdf8", true, 2.2) +
    (l2 ? xrayWire([[68, 97], [102, 97], [102, 229]], "#38bdf8", true, 1.8) : "") +
    (r2 ? xrayWire([[492, 97], [458, 97], [458, 229]], "#38bdf8", true, 1.8) : "");

  if (t === "POWER") {
    const ok = !s.shortTrip;
    inner = `
      ${xrayHousing(false, 0, 1, false, false, false, false, ok)}
      <rect x="94" y="106" width="84" height="88" rx="8" fill="#18202c" stroke="#eab308" stroke-width="2"/>
      <text x="136" y="144" fill="#fff" font-size="11.5" font-weight="800" text-anchor="middle">USB-C</text>
      <text x="136" y="160" fill="#94a3b8" font-size="9" text-anchor="middle">5 V Eingang</text>
      ${xrayWire([[178, 132], [220, 132]], "#ef4444", true, 3.2)}
      <rect x="220" y="114" width="74" height="36" rx="6" fill="${ok ? '#1f2937' : '#450a0a'}" stroke="${ok ? '#f59e0b' : '#ef4444'}" stroke-width="2"/>
      <text x="257" y="135" fill="${ok ? '#fde047' : '#fca5a5'}" font-size="9.5" font-weight="800" text-anchor="middle">${ok ? 'PTC / 22Ω' : 'GETRENNT!'}</text>
      ${xrayWire([[294, 132], [492, 137]], "#ef4444", ok, 3.2)}
      ${xrayWire([[178, 168], [492, 163]], "#38bdf8", ok, 3.0)}
      <rect x="322" y="182" width="26" height="44" rx="4" fill="#161b24" stroke="#64748b" stroke-width="1.6"/>
      <text x="335" y="207" fill="#7dd3fc" font-size="8.5" font-weight="800" text-anchor="middle">10µF</text>
      <line x1="335" y1="132" x2="335" y2="182" stroke="${ok ? '#ef4444' : '#334155'}" stroke-width="2"/>
      <line x1="335" y1="226" x2="335" y2="246" stroke="#38bdf8" stroke-width="2"/>
      ${xrayWire([[396, 132], [396, 84], [426, 84]], "#ef4444", ok, 2.2)}
      <circle cx="442" cy="84" r="18" fill="${ok ? 'rgba(34,197,94,0.28)' : '#11161f'}" stroke="${ok ? '#22c55e' : '#475569'}" stroke-width="2.4"/>
      <circle cx="442" cy="84" r="9" fill="${ok ? '#4ade80' : '#1e293b'}"/>
      <text x="410" y="56" fill="${ok ? '#4ade80' : '#fca5a5'}" font-size="9.5" font-weight="700" text-anchor="middle">${ok ? 'ON-LED AN' : 'ON-LED AUS (Schutz!)'}</text>
    `;
  } else if (t === "BUTTON") {
    const on = s.inA;
    inner = `
      ${xrayHousing(false, 1, 1, false, false, on, false, true)}
      ${bus1x1(true, true, true)}
      <circle cx="280" cy="150" r="64" fill="#151b26" stroke="#334155" stroke-width="2"/>
      <circle cx="280" cy="150" r="48" fill="none" stroke="${on ? '#f97316' : '#92400e'}" stroke-width="3" stroke-dasharray="8 4"/>
      <circle cx="280" cy="150" r="32" fill="none" stroke="${on ? '#fb923c' : '#92400e'}" stroke-width="3"/>
      <rect x="240" y="128" width="80" height="44" rx="6" fill="#2c1416" stroke="#ef4444" stroke-width="2"/>
      <text x="280" y="147" fill="#fff" font-size="11" font-weight="800" text-anchor="middle">TTP223</text>
      <text x="280" y="162" fill="#fde047" font-size="8.5" font-weight="700" text-anchor="middle">Toggle (B = ZU)</text>
      <circle cx="280" cy="112" r="8" fill="${on ? '#ef4444' : '#334155'}" stroke="#fff" stroke-width="1.5"/>
      <text x="280" y="70" fill="${on ? '#fca5a5' : '#94a3b8'}" font-size="9.5" font-weight="700" text-anchor="middle">${on ? 'Touch erkannt → Ausgang = 1' : 'Kupfer-Spirale (0,6 mm unter Deckel)'}</text>
      ${xrayWire([[320, 150], [492, 150]], "#4ade80", on, 3.4)}
    `;
  } else if (t === "OUTPUT") {
    const on = s.inA;
    inner = `
      ${xrayHousing(false, 1, 0, on, false, false, false, true)}
      ${xrayWire([[68, 150], [186, 150]], "#facc15", on, 3.4)}
      <rect x="186" y="136" width="76" height="28" rx="5" fill="#1e293b" stroke="#facc15" stroke-width="2"/>
      <text x="224" y="154" fill="#fde047" font-size="11" font-weight="800" text-anchor="middle">510 Ω</text>
      <text x="224" y="126" fill="#94a3b8" font-size="9" text-anchor="middle">Strombegrenzung (~6 mA)</text>
      ${xrayWire([[262, 150], [344, 150]], "#4ade80", on, 3.4)}
      <circle cx="382" cy="150" r="36" fill="${on ? 'rgba(239,68,68,0.28)' : '#151b26'}" stroke="${on ? '#ef4444' : '#475569'}" stroke-width="3"/>
      <circle cx="382" cy="150" r="19" fill="${on ? '#ff3b30' : '#262d3a'}"/>
      <text x="382" y="206" fill="${on ? '#fca5a5' : '#94a3b8'}" font-size="10.5" font-weight="700" text-anchor="middle">5-mm Flat-LED (${on ? 'AN' : 'AUS'})</text>
      ${xrayWire([[382, 186], [382, 240], [108, 240], [108, 163], [68, 163]], "#38bdf8", on, 2.8)}
    `;
  } else if (t === "MOTOR") {
    const on = s.inA;
    inner = `
      ${xrayHousing(false, 1, 0, on, false, false, false, true)}
      ${xrayWire([[68, 150], [174, 150]], "#facc15", on, 3.4)}
      <rect x="174" y="136" width="84" height="28" rx="5" fill="#1e293b" stroke="#fb923c" stroke-width="2"/>
      <text x="216" y="154" fill="#fed7aa" font-size="10" font-weight="800" text-anchor="middle">Dämpfung R</text>
      ${xrayWire([[258, 150], [338, 150]], "#fb923c", on, 3.4)}
      ${on ? '<circle cx="380" cy="150" r="24" fill="none" stroke="#fb923c" stroke-width="2.5" class="xray-pulse-ring"/>' : ''}
      <circle cx="380" cy="150" r="36" fill="#1c1917" stroke="${on ? '#f97316' : '#475569'}" stroke-width="3"/>
      <circle cx="380" cy="150" r="14" fill="${on ? '#fb923c' : '#334155'}"/>
      <text x="380" y="206" fill="${on ? '#fdba74' : '#94a3b8'}" font-size="10.5" font-weight="700" text-anchor="middle">Piezo-Summer (${on ? 'PIEPT!' : 'STILL'})</text>
      ${xrayWire([[380, 186], [380, 240], [108, 240], [108, 163], [68, 163]], "#38bdf8", on, 2.8)}
    `;
  } else if (t === "SPLIT") {
    const on = s.inA;
    inner = `
      ${xrayHousing(true, 1, 2, on, false, on, on, true)}
      ${bus1x2(false, true)}
      <path d="M 118 72 L 444 72 L 444 96 L 294 96 L 294 204 L 444 204 L 444 228 L 266 228 L 266 96 L 118 96 Z" fill="#18202c" stroke="#334155" stroke-width="1.5"/>
      <text x="280" y="60" fill="#94a3b8" font-size="9.5" font-weight="700" text-anchor="middle">Offener T-Kabelkanal (passiv, kein IC)</text>
      ${xrayWire([[68, 150], [142, 150], [142, 84], [492, 84]], "#4ade80", on, 3.6)}
      ${xrayWire([[280, 84], [280, 216], [492, 216]], "#4ade80", on, 3.6)}
      <circle cx="280" cy="84" r="5.5" fill="${on ? '#4ade80' : '#475569'}"/>
    `;
  } else if (t === "MOTOR") {
    const on = s.inA, fb = s.flybackFlash;
    inner = `
      ${xrayHousing(true, 1, 0, on, false, false, false, true)}
      ${xrayWire([[68, 137], [116, 137], [116, 56], [192, 56]], "#ef4444", true, 2.8)}
      <rect x="192" y="42" width="66" height="28" rx="5" fill="#1e293b" stroke="#f59e0b" stroke-width="1.8"/>
      <text x="225" y="60" fill="#fde047" font-size="10" font-weight="800" text-anchor="middle">15–22 Ω</text>
      ${xrayWire([[258, 56], [404, 56], [404, 108]], "#ef4444", on, 2.8)}
      <rect x="312" y="88" width="32" height="44" rx="4" fill="${fb ? '#083344' : '#161b24'}" stroke="${fb ? '#38bdf8' : '#94a3b8'}" stroke-width="2"/>
      <rect x="313" y="89" width="30" height="7" fill="#cbd5e1"/>
      <text x="328" y="116" fill="#fff" font-size="9.5" font-weight="800" text-anchor="middle">B24</text>
      <line x1="328" y1="56" x2="328" y2="88" stroke="${fb ? '#38bdf8' : '#ef4444'}" stroke-width="2"/>
      <line x1="328" y1="132" x2="328" y2="162" stroke="${fb ? '#38bdf8' : '#4ade80'}" stroke-width="2"/>
      ${xrayWire([[68, 150], [182, 150], [182, 188]], "#facc15", on, 2.8)}
      <rect x="160" y="188" width="100" height="46" rx="6" fill="#18202c" stroke="${on ? '#4ade80' : '#f59e0b'}" stroke-width="2.2"/>
      <text x="210" y="208" fill="#fff" font-size="11" font-weight="800" text-anchor="middle">BSS138</text>
      <text x="210" y="224" fill="${on ? '#4ade80' : '#94a3b8'}" font-size="8.8" font-weight="700" text-anchor="middle">${on ? 'Schalter: ZU (AN)' : 'Schalter: OFFEN'}</text>
      ${xrayWire([[210, 188], [210, 162], [404, 162]], "#4ade80", on, 2.8)}
      ${xrayWire([[240, 234], [240, 256], [104, 256], [104, 163], [68, 163]], "#38bdf8", on, 2.6)}
      <circle cx="404" cy="144" r="36" fill="#151d29" stroke="${on ? '#4ade80' : '#475569'}" stroke-width="3"/>
      <g class="${on ? 'xray-spin' : ''}">
        <line x1="404" y1="118" x2="404" y2="170" stroke="${on ? '#4ade80' : '#64748b'}" stroke-width="5" stroke-linecap="round"/>
        <line x1="378" y1="144" x2="430" y2="144" stroke="${on ? '#4ade80' : '#64748b'}" stroke-width="5" stroke-linecap="round"/>
      </g>
      <circle cx="404" cy="144" r="9" fill="#eab308"/>
      <text x="404" y="202" fill="${on ? '#86efac' : '#94a3b8'}" font-size="10" font-weight="800" text-anchor="middle">GA12-N20 (${on ? 'DREHT' : 'STOPP'})</text>
    `;
  } else if (t === "CLOCK") {
    const hi = out.q1;
    const fillH = Math.round(44 * s.clkLevel);
    const ic = xrayDIP14(212, 54, 136, 190, "74HC14", "SCHMITT",
      { 1: "#c084fc", 2: !hi ? "#2dd4bf" : "#475569", 3: !hi ? "#2dd4bf" : "#475569", 4: hi ? "#4ade80" : "#64748b", 7: "#38bdf8", 14: "#ef4444" },
      {},
      { used: [0, 1], in: { 0: s.clkLevel > 0.5, 1: !hi }, out: { 0: !hi, 1: hi } });
    const p = ic.p;
    inner = `
      ${xrayHousing(false, 1, 1, false, false, hi, false, true)}
      ${bus1x1(true, true, true)}
      ${xrayWire([[386, 38], [386, p[14][1]], p[14]], "#ef4444", true, 2.2)}
      ${xrayWire([p[7], [176, p[7][1]], [176, 268]], "#38bdf8", true, 2.2)}
      <!-- 100kΩ zwischen Pin 1 & 2 -->
      ${xrayWire([p[1], [156, p[1][1]], [156, p[2][1]], p[2]], "#c084fc", true, 2.4)}
      <rect x="142" y="${(p[1][1]+p[2][1])/2 - 11}" width="28" height="22" rx="3" fill="#1e293b" stroke="#c084fc" stroke-width="1.6"/>
      <text x="156" y="${(p[1][1]+p[2][1])/2 + 3}" fill="#e9d5ff" font-size="8" font-weight="800" text-anchor="middle">100k</text>
      <!-- Animierter 10µF Elko an Pin 1 -->
      ${xrayWire([[122, p[1][1]], [156, p[1][1]]], "#c084fc", true, 2.2)}
      <rect x="106" y="128" width="32" height="54" rx="5" fill="#111827" stroke="#38bdf8" stroke-width="1.8"/>
      <rect x="109" y="${179 - fillH}" width="26" height="${fillH}" rx="2" fill="${s.clkDir > 0 ? '#facc15' : '#38bdf8'}"/>
      <text x="122" y="122" fill="#7dd3fc" font-size="8.5" font-weight="800" text-anchor="middle">10µF</text>
      <text x="122" y="196" fill="#fde047" font-size="8.5" font-weight="700" text-anchor="middle">${(1.5 + s.clkLevel * 2.0).toFixed(1)}V</text>
      ${xrayWire([[122, 182], [122, 268]], "#38bdf8", true, 2)}
      <!-- Brücke Pin 2 -> Pin 3 -->
      ${xrayWire([p[2], [184, p[2][1]], [184, p[3][1]], p[3]], "#2dd4bf", !hi, 2.2)}
      <!-- Ausgang Pin 4 -> Male SIG -->
      ${xrayWire([p[4], [176, p[4][1]], [176, 250], [430, 250], [430, 150], [492, 150]], "#4ade80", hi, 3.0)}
      ${ic.svg}
    `;
  } else if (t === "HA" || t === "XNOR") {
    const isHA = t === "HA";
    const mid = s.inA !== s.inB;
    const q1 = out.q1, q2 = out.q2;
    const ic1 = xrayDIP14(142, 58, 114, 180, "74LS86", "XOR",
      { 1: s.inA ? "#facc15" : "#475569", 2: s.inB ? "#fb923c" : "#475569", 3: mid ? "#c084fc" : "#475569", 7: "#38bdf8", 14: "#ef4444" },
      {},
      { used: [0], a: { 0: s.inA }, b: { 0: s.inB }, q: { 0: mid } });
    const ic2 = xrayDIP14(310, 58, 114, 180, isHA ? "74HC08" : "74HC04", isHA ? "AND" : "NOT",
      isHA
        ? { 1: s.inA ? "#facc15" : "#475569", 2: s.inB ? "#fb923c" : "#475569", 3: q2 ? "#4ade80" : "#475569", 7: "#38bdf8", 14: "#ef4444" }
        : { 1: mid ? "#c084fc" : "#475569", 2: q1 ? "#4ade80" : "#475569", 7: "#38bdf8", 14: "#ef4444" },
      {},
      isHA
        ? { used: [0], a: { 0: s.inA }, b: { 0: s.inB }, q: { 0: q2 } }
        : { used: [0], in: { 0: mid }, out: { 0: q1 } });
    const p1 = ic1.p, p2 = ic2.p;
    inner = `
      ${xrayHousing(true, 2, 2, s.inA, s.inB, q1, q2, true)}
      ${bus1x2(true, true)}
      ${xrayWire([[278, 38], [278, p1[14][1]], p1[14]], "#ef4444", true, 2)}
      ${xrayWire([[446, 38], [446, p2[14][1]], p2[14]], "#ef4444", true, 2)}
      ${xrayWire([p1[7], [116, p1[7][1]], [116, 268]], "#38bdf8", true, 2)}
      ${xrayWire([p2[7], [286, p2[7][1]], [286, 268]], "#38bdf8", true, 2)}
      ${xrayWire([[68, 84], [110, 84], [110, p1[1][1]], p1[1]], "#facc15", s.inA, 2.8)}
      ${xrayWire([[68, 216], [120, 216], [120, p1[2][1]], p1[2]], "#fb923c", s.inB, 2.8)}
      ${isHA
        ? xrayWire([[110, 50], [282, 50], [282, p2[1][1]], p2[1]], "#facc15", s.inA, 2.2) +
          xrayWire([[120, 58], [290, 58], [290, p2[2][1]], p2[2]], "#fb923c", s.inB, 2.2) +
          xrayWire([p1[3], [112, p1[3][1]], [112, 250], [448, 250], [448, 84], [492, 84]], "#4ade80", q1, 3.0) +
          xrayWire([p2[3], [290, p2[3][1]], [290, 216], [492, 216]], "#4ade80", q2, 3.0) +
          `<text x="280" y="284" fill="#fde047" font-size="10.5" font-weight="800" text-anchor="middle">${s.inA?1:0} + ${s.inB?1:0} = ${q2?1:0}${q1?1:0}₂ (Summe S=${q1?1:0}, Übertrag C=${q2?1:0})</text>`
        : xrayWire([p1[3], [112, p1[3][1]], [112, 248], [284, 248], [284, p2[1][1]], p2[1]], "#c084fc", mid, 2.8) +
          xrayWire([p2[2], [290, p2[2][1]], [290, 256], [448, 256], [448, 84], [492, 84]], "#4ade80", q1, 3.0) +
          xrayWire([[448, 216], [492, 216]], "#4ade80", q2, 3.0)
      }
      ${ic1.svg}${ic2.svg}
    `;
  } else if (t === "COUNT") {
    const q0 = out.q1, q1 = out.q2;
    const ic = xrayDIP14(204, 54, 152, 190, "74LS90", "CNT90",
      { 5: "#ef4444", 10: "#38bdf8", 14: s.inA ? "#facc15" : "#64748b", 12: q0 ? "#4ade80" : "#475569", 9: q1 ? "#4ade80" : "#475569", 1: q0 ? "#4ade80" : "#475569" },
      {},
      { q0, q1, clk: s.inA });
    const p = ic.p;
    inner = `
      ${xrayHousing(true, 1, 2, s.inA, false, q0, q1, true)}
      ${bus1x2(false, true)}
      ${xrayWire([[162, 38], [162, p[5][1]], p[5]], "#ef4444", true, 2.2)}
      ${xrayWire([p[10], [398, p[10][1]], [398, 268]], "#38bdf8", true, 2.2)}
      ${xrayWire([[68, 150], [122, 150], [122, 48], [390, 48], [390, p[14][1]], p[14]], "#facc15", s.inA, 2.8)}
      ${xrayWire([p[12], [438, p[12][1]], [438, 84], [492, 84]], "#4ade80", q0, 3.2)}
      ${xrayWire([p[9], [438, p[9][1]], [438, 216], [492, 216]], "#4ade80", q1, 3.2)}
      ${ic.svg}
    `;
  } else {
    // ALLE 1-IC DIP-14 LOGIK-GATTER: NOT, AND, NAND, OR, NOR, XOR (4x NAND), SR_FF (4x NAND)
    const isNot = t === "NOT";
    const isNor = t === "NOR";
    const isXor = t === "XOR";
    const isMem = t === "SR_FF";
    const q = out.q1;

    const chipType = isNot ? "NOT" : (isXor || isMem ? "NAND" : t);
    let activeInfo = {};
    if (isNot) {
      activeInfo = { used: [0], in: { 0: s.inA }, out: { 0: q } };
    } else if (isXor) {
      // Alle 4 NANDs im 74HC00 live berechnet!
      const n1 = !(s.inA && s.inB);      // Gate 0 (Pin 1,2 -> 3)
      const n2 = !(s.inA && n1);         // Gate 1 (Pin 4,5 -> 6)
      const n3 = !(s.inB && n1);         // Gate 3 (Pin 10,9 -> 8)
      const n4 = !(n2 && n3);            // Gate 2 (Pin 13,12 -> 11 = Q)
      activeInfo = {
        used: [0, 1, 2, 3],
        a: { 0: s.inA, 1: s.inA, 2: n3, 3: s.inB },
        b: { 0: s.inB, 1: n1,    2: n2, 3: n1 },
        q: { 0: n1,    1: n2,    2: n4, 3: n3 }
      };
    } else if (isMem) {
      // Alle 4 NANDs im 74HC00 (SR-Latch: G0=NOT S, G1=NOT R, G2=Qbar, G3=Q!)
      const ns = !s.inA, nr = !s.inB, qb = !q;
      activeInfo = {
        used: [0, 1, 2, 3],
        a: { 0: s.inA, 1: s.inB, 2: nr, 3: ns },
        b: { 0: s.inA, 1: s.inB, 2: q,  3: qb },
        q: { 0: ns,    1: nr,    2: qb, 3: q }
      };
    } else {
      // Standard 1 Gatter aktiv (Gate 0: Pin 1,2->3 bzw. bei NOR Pin 2,3->1)
      activeInfo = { used: [0], a: { 0: s.inA }, b: { 0: s.inB }, q: { 0: q } };
    }

    const activePins = { 7: "#38bdf8", 14: "#ef4444" };
    if (isNot) { if (s.inA) activePins[1] = "#facc15"; if (q) activePins[2] = "#4ade80"; }
    else if (isNor) { if (q) activePins[1] = "#4ade80"; if (s.inA) activePins[2] = "#facc15"; if (s.inB) activePins[3] = "#fb923c"; }
    else if (isXor) {
      if (s.inA) { activePins[1] = "#facc15"; activePins[4] = "#facc15"; }
      if (s.inB) { activePins[2] = "#fb923c"; activePins[10] = "#fb923c"; }
      if (q) activePins[11] = "#4ade80";
    } else if (isMem) {
      if (s.inA) { activePins[1] = "#facc15"; activePins[2] = "#facc15"; }
      if (s.inB) { activePins[4] = "#fb923c"; activePins[5] = "#fb923c"; }
      if (q) activePins[8] = "#4ade80";
    } else {
      if (s.inA) activePins[1] = "#facc15"; if (s.inB) activePins[2] = "#fb923c"; if (q) activePins[3] = "#4ade80";
    }

    const ic = xrayDIP14(204, 54, 152, 190, def.ic.split(" ")[0], chipType, activePins, {}, activeInfo);
    const p = ic.p;

    const pinA = isNor ? p[2] : p[1];
    const pinB = isNor ? p[3] : (isMem ? p[4] : p[2]);
    const pinQ = isNot ? p[2] : (isNor ? p[1] : (isXor ? p[11] : (isMem ? p[8] : p[3])));
    const qOnRight = (isXor || isMem);

    inner = `
      ${xrayHousing(!isNot, isNot ? 1 : 2, isNot ? 1 : 2, s.inA, s.inB, q, q, true)}
      ${isNot ? bus1x1(true, true, true) : bus1x2(true, true)}
      ${xrayWire([[386, 38], [386, p[14][1]], p[14]], "#ef4444", true, 2.2)}
      ${xrayWire([p[7], [172, p[7][1]], [172, 268]], "#38bdf8", true, 2.2)}
      <!-- 10µF Elko oben rechts -->
      <rect x="412" y="48" width="18" height="26" rx="3" fill="#161b24" stroke="#64748b" stroke-width="1.4"/>
      <line x1="421" y1="38" x2="421" y2="48" stroke="#ef4444" stroke-width="1.8"/>
      <text x="421" y="84" fill="#7dd3fc" font-size="8" font-weight="700" text-anchor="middle">10µF</text>
      <!-- Eingang A -->
      ${xrayWire([[68, isNot ? 150 : 84], [130, isNot ? 150 : 84], [130, pinA[1]], pinA], "#facc15", s.inA, 3.0)}
      <!-- Eingang B -->
      ${!isNot ? xrayWire([[68, 216], [146, 216], [146, pinB[1]], pinB], "#fb923c", s.inB, 3.0) : ""}
      <!-- Ausgang Q -->
      ${qOnRight
        ? xrayWire([pinQ, [438, pinQ[1]], [438, 84], [492, 84]], "#4ade80", q, 3.2) +
          xrayWire([[438, pinQ[1]], [438, 216], [492, 216]], "#4ade80", q, 3.2)
        : (isNot
            ? xrayWire([pinQ, [160, pinQ[1]], [160, 252], [438, 252], [438, 150], [492, 150]], "#4ade80", q, 3.2)
            : xrayWire([pinQ, [160, pinQ[1]], [160, 252], [438, 252], [438, 84], [492, 84]], "#4ade80", q, 3.2) +
              xrayWire([[438, 216], [492, 216]], "#4ade80", q, 3.2))
      }
      ${ic.svg}
    `;
  }

  return `<svg viewBox="0 0 560 300">${inner}</svg>`;
}

function renderXray() {
  const s = xrayState, t = s.type;
  const def = MODULE_DEFS[t];
  const doc = XRAY_DOCS[t];
  const out = evalXrayOutput();

  xrayBadge.textContent = def.label;
  xrayTitle.textContent = doc.title;
  xraySel.value = t;
  xraySvgWrap.innerHTML = buildXraySVG();

  // Interaktive Live-Buttons unter dem Gehäuse
  let ctrls = "";
  if (t === "POWER") {
    ctrls = `<button class="xray-toggle ${s.shortTrip ? 'warn-on' : ''}" id="xrShortBtn">${s.shortTrip ? 'Kurzschluss aktiv — zurücksetzen' : 'Kurzschluss testen (PTC-Schutz)'}</button>
             <span class="xray-live-pill">${s.shortTrip ? 'SCHUTZ AKTIV · 0 V' : 'OK · +5,0 V'}</span>`;
  } else if (t === "BUTTON") {
    ctrls = `<button class="xray-toggle ${s.inA ? 'on' : ''}" id="xrA">Finger auflegen (Toggle: ${s.inA ? '1' : '0'})</button>
             <span class="xray-live-pill">OUT = ${s.inA ? '1 (+5V)' : '0 (0V)'}</span>`;
  } else if (t === "CLOCK") {
    ctrls = `<button class="xray-toggle ${s.clkPause ? '' : 'on'}" id="xrClkPause">${s.clkPause ? 'Weiter laufen lassen' : 'Takt pausieren'}</button>
             <span class="xray-live-pill">CLK = ${out.q1 ? '1' : '0'}</span>`;
  } else if (t === "COUNT") {
    ctrls = `<button class="xray-toggle on" id="xrPulse">Takt-Impuls (+1)</button>
             <button class="xray-toggle" id="xrReset">Reset (00)</button>
             <span class="xray-live-pill">Stand: ${s.count} (${out.q2?1:0}${out.q1?1:0}₂)</span>`;
  } else if (t === "SR_FF") {
    ctrls = `<button class="xray-toggle ${s.inA ? 'on' : ''}" id="xrSet">SET (S = 1)</button>
             <button class="xray-toggle ${s.inB ? 'warn-on' : ''}" id="xrRst">RESET (R = 1)</button>
             <span class="xray-live-pill">Speicher Q = ${s.latchQ ? '1' : '0'}</span>`;
  } else if (t === "OUTPUT" || t === "MOTOR" || t === "MOTOR" || t === "NOT" || t === "SPLIT") {
    ctrls = `<button class="xray-toggle ${s.inA ? 'on' : ''}" id="xrA">Eingang = ${s.inA ? '1 (+5V)' : '0 (0V)'}</button>
             <span class="xray-live-pill">${t === 'NOT' ? 'Q = ' + (out.q1 ? 1 : 0) : (s.inA ? 'AKTIV (1)' : 'AUS (0)')}</span>`;
  } else {
    ctrls = `<button class="xray-toggle ${s.inA ? 'on' : ''}" id="xrA">Eingang A = ${s.inA ? '1' : '0'}</button>
             <button class="xray-toggle ${s.inB ? 'on' : ''}" id="xrB">Eingang B = ${s.inB ? '1' : '0'}</button>
             <span class="xray-live-pill">${t === 'HA' ? `S=${out.q1?1:0} · C=${out.q2?1:0}` : `Q = ${out.q1 ? '1' : '0'}`}</span>`;
  }
  xrayControls.innerHTML = ctrls;

  document.getElementById("xrShortBtn")?.addEventListener("click", () => { s.shortTrip = !s.shortTrip; renderXray(); });
  document.getElementById("xrClkPause")?.addEventListener("click", () => { s.clkPause = !s.clkPause; renderXray(); });
  document.getElementById("xrPulse")?.addEventListener("click", () => {
    s.inA = true; s.count = (s.count + 1) % 4; renderXray();
    setTimeout(() => { s.inA = false; if (xrayModal.classList.contains("open")) renderXray(); }, 220);
  });
  document.getElementById("xrReset")?.addEventListener("click", () => { s.count = 0; renderXray(); });
  document.getElementById("xrSet")?.addEventListener("click", () => {
    s.inA = true; s.inB = false; s.latchQ = true; renderXray();
    setTimeout(() => { s.inA = false; if (xrayModal.classList.contains("open")) renderXray(); }, 350);
  });
  document.getElementById("xrRst")?.addEventListener("click", () => {
    s.inB = true; s.inA = false; s.latchQ = false; renderXray();
    setTimeout(() => { s.inB = false; if (xrayModal.classList.contains("open")) renderXray(); }, 350);
  });
  document.getElementById("xrA")?.addEventListener("click", () => {
    const wasOn = s.inA;
    s.inA = !s.inA;
    if (t === "MOTOR" && wasOn && !s.inA) {
      s.flybackFlash = true;
      setTimeout(() => { s.flybackFlash = false; if (xrayModal.classList.contains("open")) renderXray(); }, 650);
    }
    renderXray();
  });
  document.getElementById("xrB")?.addEventListener("click", () => { s.inB = !s.inB; renderXray(); });

  // Verständliche Erklärung rechts
  xrayInfo.innerHTML = `
    <div class="xray-card">
      <h4>Was steckt im Gehäuse?</h4>
      <ul>${doc.parts.map(p => `<li>${p}</li>`).join("")}</ul>
    </div>
    <div class="xray-card">
      <h4>So funktioniert es</h4>
      <p>${doc.how}</p>
    </div>
    <div class="xray-card">
      <h4>Praxis-Hinweis</h4>
      <p>${doc.tip}</p>
    </div>
  `;
}

function openXrayModal(type = "AND", blockObj = null) {
  xrayState.type = MODULE_DEFS[type] ? type : "AND";
  xrayState.shortTrip = false;
  xrayState.flybackFlash = false;
  if (blockObj) {
    xrayState.inA = !!(blockObj.type === "BUTTON" ? blockObj.state : blockObj.inA);
    xrayState.inB = !!blockObj.inB;
    xrayState.latchQ = !!blockObj.state;
    xrayState.count = blockObj.count || 0;
  } else {
    xrayState.inA = (type === "OUTPUT" || type === "MOTOR" || type === "MOTOR" || type === "BUTTON" || type === "SPLIT");
    xrayState.inB = false;
    xrayState.latchQ = false;
    xrayState.count = 0;
  }
  xrayModal.classList.add("open");
  renderXray();
  clearInterval(xrayTimer);
  xrayTimer = setInterval(() => {
    if (!xrayModal.classList.contains("open")) return;
    if (xrayState.type === "CLOCK" && !xrayState.clkPause) {
      xrayState.clkLevel += xrayState.clkDir * 0.08;
      if (xrayState.clkLevel >= 1) { xrayState.clkLevel = 1; xrayState.clkDir = -1; }
      if (xrayState.clkLevel <= 0) { xrayState.clkLevel = 0; xrayState.clkDir = 1; }
      renderXray();
    }
  }, 85);
}

function closeXrayModal() {
  xrayModal.classList.remove("open");
  clearInterval(xrayTimer);
}

document.getElementById("xrayHeaderBtn")?.addEventListener("click", () => {
  const first = placed.find(b => b.type !== "POWER") || placed[0];
  openXrayModal(first ? first.type : "AND", first || null);
});
document.getElementById("xrayCloseBtn")?.addEventListener("click", closeXrayModal);
xrayModal?.addEventListener("click", (e) => { if (e.target === xrayModal) closeXrayModal(); });
xraySel?.addEventListener("change", () => openXrayModal(xraySel.value, null));
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && xrayModal.classList.contains("open")) closeXrayModal();
  if ((e.key === "i" || e.key === "I") && !e.ctrlKey && !e.altKey && !e.metaKey) {
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "SELECT" || e.target.tagName === "TEXTAREA")) return;
    if (xrayModal.classList.contains("open")) closeXrayModal();
    else {
      const first = placed.find(b => b.type !== "POWER") || placed[0];
      openXrayModal(first ? first.type : "AND", first || null);
    }
  }
});

// ============================================================================
// 1 vs 1 MINISPIELE ARENA (5 ECHTE SPIELE AUF DEM 11×5 LOGIC-BLOCKS BOARD!)
// ============================================================================
let arenaGameId = "buzzer";
let arenaScore = [0, 0];
let arenaPhase = "idle"; // idle | wait | go | done
let arenaGoTime = 0;
let arenaT1 = null, arenaT2 = null;
let arenaSecret = [false, true];
let arenaTurn = 0;

const arenaStatusEl = document.getElementById("arenaStatus");
const arenaS1El = document.getElementById("arenaS1");
const arenaS2El = document.getElementById("arenaS2");

function stopArenaTimers() {
  clearTimeout(arenaT1); clearInterval(arenaT2);
  arenaT1 = null; arenaT2 = null;
  arenaPhase = "idle";
}

function updateArenaScore() {
  if (arenaS1El) arenaS1El.textContent = String(arenaScore[0]);
  if (arenaS2El) arenaS2El.textContent = String(arenaScore[1]);
}

function setArenaBoard(blocks) {
  placed = blocks.map(b => ({
    id: nextId++, type: b.type, col: b.col, row: b.row, rot: b.rot || 0,
    state: !!b.state, count: 0, powered: false, inA: false, inB: false, outVal: false, outValB: false,
    customTag: b.tag || ""
  }));
  selectedType = null; setEraseMode(false);
  presetInfoEl.style.display = "none";
  syncAll();
}

function getArenaButtons() {
  return placed.filter(b => b.type === "BUTTON").sort((a, b) => a.row - b.row || a.col - b.col);
}

function loadArenaGame(gid) {
  stopArenaTimers();
  arenaGameId = gid;
  document.querySelectorAll(".arena-tab").forEach(t => t.classList.toggle("active", t.dataset.ag === gid));

  if (gid === "buzzer") {
    setArenaBoard([
      { type: "POWER",  col: 2, row: 1 },
      { type: "BUTTON", col: 3, row: 1, tag: "S1 [A]" },
      { type: "NOT",    col: 4, row: 1 },
      { type: "BUTTON", col: 4, row: 2, tag: "S2 [L]" },
      { type: "NOR",    col: 5, row: 1 },
      { type: "SR_FF",  col: 6, row: 2 },
      { type: "OUTPUT", col: 7, row: 2 }
    ]);
    placed.filter(b => b.type === "SR_FF").forEach(b => { b.state = false; });
    syncSimulation();
    arenaStatusEl.style.color = "#fde047";
    arenaStatusEl.textContent = "Quiz-Buzzer (7-Modul-Lockout): Bei GRÜN blitzschnell A (S1) oder L (S2) drücken! LED AN = S1 war schneller · LED bleibt AUS = S2 hat gesperrt!";
  } else if (gid === "clock") {
    setArenaBoard([
      { type: "POWER", col: 1, row: 1 },
      { type: "CLOCK", col: 2, row: 1 },
      { type: "SPLIT", col: 3, row: 1 },
      { type: "AND", col: 4, row: 1 },
      { type: "BUTTON", col: 3, row: 2, tag: "S1 [A]" },
      { type: "OUTPUT", col: 5, row: 1 },
      { type: "BUTTON", col: 6, row: 2, tag: "S2 [L]" }
    ]);
    arenaStatusEl.style.color = "#fde047";
    arenaStatusEl.textContent = "Fang den Takt (CLK): Starte die Runde und drücke A oder L exakt wenn CLK = 1 leuchtet! (Ziel: 5 Punkte)";
  } else if (gid === "tug") {
    setArenaBoard([
      { type: "POWER", col: 1, row: 1 },
      { type: "BUTTON", col: 2, row: 1, tag: "S1 [A]" },
      { type: "BUTTON", col: 2, row: 2, tag: "S2 [L]" },
      { type: "XOR", col: 3, row: 1 },
      { type: "OUTPUT", col: 4, row: 1 },
      { type: "MOTOR", addon: "TICK", tag: "TICK", col: 4, row: 2 }
    ]);
    arenaStatusEl.style.color = "#fde047";
    arenaStatusEl.textContent = "Licht-Tauziehen (XOR, 10 Sek.): S1 [A] will Lampe AN (1), S2 [L] will Lampe AUS (0)!";
  } else if (gid === "bomb") {
    setArenaBoard([
      { type: "POWER", col: 1, row: 1 },
      { type: "CLOCK", col: 2, row: 1 },
      { type: "COUNT", col: 3, row: 1 },
      { type: "AND", col: 4, row: 1 },
      { type: "MOTOR", addon: "TICK", tag: "TICK", col: 5, row: 1 },
      { type: "OUTPUT", col: 5, row: 2 }
    ]);
    arenaStatusEl.style.color = "#fde047";
    arenaStatusEl.textContent = "Bomben-Countdown (CNT): Drücke Start! Entschärfe die Schaltung (z. B. Block wegziehen oder NOT dazwischen), bevor CNT = 3 piept!";
  } else if (gid === "code") {
    setArenaBoard([
      { type: "POWER", col: 1, row: 1 },
      { type: "BUTTON", col: 2, row: 1, tag: "Bit A [A]" },
      { type: "BUTTON", col: 2, row: 2, tag: "Bit B [L]" },
      { type: "XNOR", col: 3, row: 1 },
      { type: "OUTPUT", col: 4, row: 1 },
      { type: "MOTOR", addon: "TICK", tag: "TICK", col: 4, row: 2 }
    ]);
    arenaStatusEl.style.color = "#fde047";
    arenaStatusEl.textContent = "Code-Knacker (1 vs 1): Drücke Start für einen geheimen 2-Bit-Code — abwechselnd A/L tippen und Code knacken!";
  }
}

function startArenaRound() {
  stopArenaTimers();
  const btns = getArenaButtons();
  btns.forEach(b => { b.state = false; });
  syncSimulation();
  placed.filter(b => b.type === "SR_FF").forEach(b => { b.state = false; });
  placed.filter(b => b.type === "COUNT").forEach(b => { b.count = 0; });
  syncSimulation();

  if (arenaGameId === "buzzer") {
    arenaPhase = "wait";
    arenaStatusEl.style.color = "#f97316";
    arenaStatusEl.textContent = "Bereit machen … NICHT zu früh drücken!";
    const delay = 1400 + Math.random() * 2200;
    arenaT1 = setTimeout(() => {
      arenaPhase = "go";
      arenaGoTime = performance.now();
      arenaStatusEl.style.color = "#4ade80";
      arenaStatusEl.textContent = "⚡ JETZT DRÜCKEN!  S1 = [A]  ·  S2 = [L]";
      playSnapClick(true);
    }, delay);
  } else if (arenaGameId === "clock") {
    arenaPhase = "go";
    arenaStatusEl.style.color = "#4ade80";
    arenaStatusEl.textContent = "🎯 LÄUFT! Drücke A (S1) oder L (S2) genau wenn CLK = 1 leuchtet!";
  } else if (arenaGameId === "tug") {
    arenaPhase = "go";
    let left = 10.0;
    if (btns[0]) btns[0].state = Math.random() > 0.5;
    syncSimulation();
    arenaStatusEl.style.color = "#4ade80";
    arenaStatusEl.textContent = `⚔️ KÄMPFT! 10.0s — S1 [A] will AN, S2 [L] will AUS!`;
    arenaT2 = setInterval(() => {
      left = Math.max(0, left - 0.1);
      const outBlk = placed.find(b => b.type === "OUTPUT");
      const isOn = !!(outBlk && outBlk.powered && outBlk.inA);
      if (left <= 0) {
        stopArenaTimers();
        arenaPhase = "done";
        if (isOn) { arenaScore[0]++; arenaStatusEl.style.color = "#38bdf8"; arenaStatusEl.textContent = "🏆 Spieler 1 (AN) gewinnt das Licht-Tauziehen!"; }
        else      { arenaScore[1]++; arenaStatusEl.style.color = "#fb923c"; arenaStatusEl.textContent = "🏆 Spieler 2 (AUS) gewinnt das Licht-Tauziehen!"; }
        updateArenaScore();
        playVictoryFanfare();
      } else {
        arenaStatusEl.textContent = `⚔️ ${left.toFixed(1)}s — Lampe ist gerade ${isOn ? "AN (S1 führt!)" : "AUS (S2 führt!)"}`;
      }
    }, 100);
  } else if (arenaGameId === "bomb") {
    arenaPhase = "go";
    arenaStatusEl.style.color = "#f97316";
    arenaStatusEl.textContent = "💣 COUNTDOWN LÄUFT! Unterbrich den Alarm (Block verschieben/löschen), bevor CNT = 3 erreicht!";
    let ticks = 0;
    arenaT2 = setInterval(() => {
      const cnt = placed.find(b => b.type === "COUNT");
      const buzz = placed.find(b => b.type === "MOTOR");
      const alarm = !!(buzz && buzz.powered && buzz.inA);
      if (alarm) {
        stopArenaTimers();
        arenaPhase = "done";
        arenaScore[1]++;
        updateArenaScore();
        arenaStatusEl.style.color = "#ef4444";
        arenaStatusEl.textContent = "💥 BOOM! CNT hat 3 erreicht — Bombe ausgelöst!";
      } else if (!cnt || !cnt.powered || ticks > 55) {
        stopArenaTimers();
        arenaPhase = "done";
        arenaScore[0]++;
        updateArenaScore();
        arenaStatusEl.style.color = "#4ade80";
        arenaStatusEl.textContent = "✅ ENTSCHÄRFT! Schaltung rechtzeitig unterbrochen — Punkt für S1!";
        playVictoryFanfare();
      }
      ticks++;
    }, 120);
  } else if (arenaGameId === "code") {
    arenaSecret = [Math.random() > 0.5, Math.random() > 0.5];
    if (!arenaSecret[0] && !arenaSecret[1]) arenaSecret[1] = true;
    arenaTurn = 0;
    arenaPhase = "go";
    arenaStatusEl.style.color = "#fde047";
    arenaStatusEl.textContent = "🔐 Geheimcode gesetzt! Spieler 1 ist dran: Tippe [A] oder [L] um die Bits umzuschalten!";
  }
}

function handleArenaPlayer(playerIdx) {
  if (!arenaActive) return;
  const btns = getArenaButtons();
  if (arenaGameId === "buzzer") {
    if (arenaPhase === "wait") {
      stopArenaTimers();
      arenaPhase = "done";
      const winner = playerIdx === 0 ? 1 : 0;
      arenaScore[winner]++;
      updateArenaScore();
      arenaStatusEl.style.color = "#ef4444";
      arenaStatusEl.textContent = `❌ FEHLSTART von Spieler ${playerIdx + 1}! Punkt für Spieler ${winner + 1}!`;
      return;
    }
    if (arenaPhase === "go") {
      const ms = Math.round(performance.now() - arenaGoTime);
      arenaPhase = "done";
      if (btns[playerIdx]) btns[playerIdx].state = true;
      syncSimulation();
      arenaScore[playerIdx]++;
      updateArenaScore();
      arenaStatusEl.style.color = playerIdx === 0 ? "#38bdf8" : "#fb923c";
      arenaStatusEl.textContent = `🏆 Spieler ${playerIdx + 1} war schneller! (${ms} ms) — Zweiter Spieler kann jetzt ruhig drücken: MEM bleibt eingefroren!`;
      playVictoryFanfare();
    } else if (arenaPhase === "done") {
      // Zweiter Spieler darf nachdruecken, um den Hardware-Lockout live zu testen!
      if (btns[playerIdx] && !btns[playerIdx].state) {
        btns[playerIdx].state = true;
        syncSimulation();
        playSnapClick(false);
      }
    }
  } else if (arenaGameId === "clock" && arenaPhase === "go") {
    if (btns[playerIdx]) {
      btns[playerIdx].state = true;
      syncSimulation();
      setTimeout(() => { btns[playerIdx].state = false; syncSimulation(); }, 180);
    }
    if (clkState) {
      arenaScore[playerIdx]++;
      playSnapClick(true);
      arenaStatusEl.style.color = "#4ade80";
      arenaStatusEl.textContent = `🎯 TREFFER! +1 für Spieler ${playerIdx + 1}!`;
    } else {
      arenaScore[playerIdx] = Math.max(0, arenaScore[playerIdx] - 1);
      arenaStatusEl.style.color = "#f87171";
      arenaStatusEl.textContent = `💨 Daneben (CLK war 0)! -1 für Spieler ${playerIdx + 1}`;
    }
    updateArenaScore();
    if (arenaScore[playerIdx] >= 5) {
      arenaPhase = "done";
      arenaStatusEl.style.color = "#fde047";
      arenaStatusEl.textContent = `🏆 Spieler ${playerIdx + 1} gewinnt „Fang den Takt“ mit 5 Punkten!`;
      playVictoryFanfare();
    }
  } else if (arenaGameId === "tug" && arenaPhase === "go") {
    if (btns[playerIdx]) {
      btns[playerIdx].state = !btns[playerIdx].state;
      syncSimulation();
      playSnapClick(true);
    }
  } else if (arenaGameId === "code" && arenaPhase === "go") {
    if (btns[playerIdx]) {
      btns[playerIdx].state = !btns[playerIdx].state;
      syncSimulation();
      playSnapClick(true);
    }
    const a = !!(btns[0] && btns[0].state), b = !!(btns[1] && btns[1].state);
    if (a === arenaSecret[0] && b === arenaSecret[1]) {
      arenaPhase = "done";
      arenaScore[arenaTurn]++;
      updateArenaScore();
      arenaStatusEl.style.color = "#4ade80";
      arenaStatusEl.textContent = `🔓 GEKNACKT! Code war [${arenaSecret[0]?1:0}, ${arenaSecret[1]?1:0}] — Punkt für Spieler ${arenaTurn + 1}!`;
      playVictoryFanfare();
    } else {
      arenaTurn = 1 - arenaTurn;
      arenaStatusEl.style.color = "#fde047";
      arenaStatusEl.textContent = `Noch nicht! Aktuell [${a?1:0}, ${b?1:0}] — Jetzt ist Spieler ${arenaTurn + 1} dran!`;
    }
  }
}

document.querySelectorAll(".arena-tab").forEach(tab => {
  tab.addEventListener("click", () => loadArenaGame(tab.dataset.ag));
});
document.getElementById("arenaStartBtn")?.addEventListener("click", startArenaRound);
document.getElementById("arenaP1Btn")?.addEventListener("click", () => handleArenaPlayer(0));
document.getElementById("arenaP2Btn")?.addEventListener("click", () => handleArenaPlayer(1));
document.getElementById("arenaScoreReset")?.addEventListener("click", () => { arenaScore = [0, 0]; updateArenaScore(); });

window.addEventListener("keydown", (e) => {
  if (!arenaActive || e.repeat) return;
  if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "SELECT" || e.target.tagName === "TEXTAREA")) return;
  if (e.key === "a" || e.key === "A") { e.preventDefault(); handleArenaPlayer(0); }
  if (e.key === "l" || e.key === "L") { e.preventDefault(); handleArenaPlayer(1); }
});

applyA11y();
