// ============================================================================
// Logic-Blocks V2.0 — 05_app_tutorials_oszi.js
// Applikation: Lern-Modus (Welten 1-4) & Live-Oszilloskop
// ============================================================================
// ============================================================================
// LERNPFAD (4 WELTEN · 14 LEVEL IM MARIO-ODYSSEY-STIL MIT MODULE-FILTER)
// ============================================================================
const WORLDS = [
  { id: 1, name: "1 · Grundlagen" },
  { id: 2, name: "2 · Gatter" },
  { id: 3, name: "3 · Kombinatorik" },
  { id: 4, name: "4 · Speicher & Takt" },
  { id: 5, name: "5 · Optik" },
];

const W1_POOL = ["POWER", "BUTTON", "OUTPUT", "MOTOR", "NOT", "AND", "OR"];
const W2_POOL = ["POWER", "BUTTON", "OUTPUT", "MOTOR", "NOT", "AND", "NAND", "OR", "NOR", "XOR", "XNOR"];
const W3_POOL = ["POWER", "BUTTON", "OUTPUT", "MOTOR", "NOT", "AND", "NAND", "OR", "NOR", "XOR", "XNOR", "SPLIT", "HA"];
const W4_POOL = ["POWER", "BUTTON", "CLOCK", "OUTPUT", "MOTOR", "NOT", "AND", "NAND", "OR", "NOR", "XOR", "XNOR", "SPLIT", "HA", "SR_FF", "COUNT"];
const W5_POOL = ["POWER", "BUTTON", "OUTPUT", "AMPEL", "MOTOR", "NOT", "AND", "LASER", "LIGHT", "MIRROR", "SPLITTER", "PRISMA", "UMKEHR", "GATE", "STOP", "SENSOR"];

const MISSIONS = [
  // --- WELT 1: STROM-LAND (Grundlagen) ---
  {
    id: 1, world: 1, code: "1-1", short: "Strom", title: "Erster Stromkreis",
    desc: "Steuere eine LED (OUT) direkt über einen Touch-Taster (IN): Ist IN eingeschaltet (1), muss OUT leuchten; ist IN aus (0), bleibt OUT dunkel.",
    why: "Alle Bausteine erhalten ihre 5-V-Versorgung automatisch durch Aneinanderstecken vom POWER-Modul nach rechts. So entsteht ohne Kabel ein geschlossener Signalweg.",
    chips: ["Ziel: 1× IN → 1× OUT"],
    allowed: W1_POOL,
    hint: "Setze IN direkt rechts neben 5V und OUT direkt rechts neben IN (5V → IN → OUT).",
    reqIn: 1, reqOutType: "OUTPUT", reqOutCount: 1,
    expect: (ins) => [ins[0]]
  },
  {
    id: 2, world: 1, code: "1-2", short: "NOT", title: "Signale umkehren (Inverter)",
    desc: "Kehre das Eingangssignal um: Die LED (OUT) soll leuchten, solange der Taster (IN) AUS ist (0), und ausgehen, sobald IN aktiviert wird (1).",
    why: "Ein Inverter dreht jeden binären Zustand um (0 wird 1, 1 wird 0). Welches Gatter im Inventar kehrt ein einzelnes Signal um?",
    chips: ["Ziel: OUT = !IN"],
    allowed: W1_POOL,
    hint: "Stecke das NOT-Gatter (1×1) genau zwischen IN und OUT: 5V → IN → NOT → OUT.",
    reqIn: 1, reqOutType: "OUTPUT", reqOutCount: 1,
    expect: (ins) => [!ins[0]]
  },
  {
    id: 3, world: 1, code: "1-3", short: "AND", title: "Zweihand-Sicherheitsschaltung",
    desc: "Eine Maschine (OUT) darf ausschließlich dann anlaufen, wenn beide Taster (2× IN) gleichzeitig auf 1 stehen.",
    why: "Bei gefährlichen Pressen müssen beide Hände gleichzeitig am Schalter sein. Nur ein bestimmtes 2-Eingangs-Gatter schaltet erst bei 1 UND 1.",
    chips: ["Ziel: 2× IN → 1× OUT (nur bei 1/1)"],
    allowed: W1_POOL,
    hint: "Setze zwei IN-Taster übereinander links vor das AND-Gatter (1×2) und rechts OUT.",
    reqIn: 2, reqOutType: "OUTPUT", reqOutCount: 1,
    expect: (ins) => [ins[0] && ins[1]]
  },
  {
    id: 4, world: 1, code: "1-4", short: "OR", title: "Tür- und Fenster-Alarm",
    desc: "Sobald mindestens einer der beiden Sensoren (2× IN) auslöst, soll der Motor (MOT · TICK) einen Warnton abgeben.",
    why: "Hier reicht es, wenn Sensor A ODER Sensor B (oder beide) aktiv sind. Nur wenn beide 0 sind, bleibt der Alarm stumm.",
    chips: ["Ziel: 2× IN → 1× MOT"],
    allowed: W1_POOL,
    hint: "Verbinde 2× IN übereinander mit dem OR-Gatter und stecke rechts MOT an (5V links an einem IN).",
    reqIn: 2, reqOutType: "MOTOR", reqOutCount: 1,
    expect: (ins) => [ins[0] || ins[1]]
  },

  // --- WELT 2: GATTER-WÜSTE (Logik-Meister) ---
  {
    id: 5, world: 2, code: "2-1", short: "NOR", title: "Not-Aus-Sicherheitskette",
    desc: "Die Betriebs-LED (OUT) darf nur leuchten, solange KEINER der beiden Not-Aus-Taster (2× IN) gedrückt ist.",
    why: "Das ist das exakte Gegenteil von OR: Sobald auch nur ein Not-Aus auf 1 steht, muss die Maschine sofort abschalten (0).",
    chips: ["Ziel: OUT = 1 nur bei 0/0"],
    allowed: W2_POOL,
    hint: "Nutze das NOR-Gatter (!(A+B)) zwischen 2× IN und OUT.",
    reqIn: 2, reqOutType: "OUTPUT", reqOutCount: 1,
    expect: (ins) => [!(ins[0] || ins[1])]
  },
  {
    id: 6, world: 2, code: "2-2", short: "NAND", title: "Überlast-Abschaltung",
    desc: "Die Anlage (OUT) läuft normal (1) – außer BEIDE Überlast-Sensoren (2× IN) schlagen gleichzeitig an (1/1 → OUT = 0).",
    why: "Ein einzelner kurzer Ausreißer soll die Anlage noch nicht stoppen; erst wenn beide Sensoren gleichzeitig 1 melden, schaltet der Ausgang ab.",
    chips: ["Ziel: OUT = 0 nur bei 1/1"],
    allowed: W2_POOL,
    hint: "Das NAND-Gatter (!(A&B)) ist das Gegenteil von AND und liefert genau dieses Verhalten.",
    reqIn: 2, reqOutType: "OUTPUT", reqOutCount: 1,
    expect: (ins) => [!(ins[0] && ins[1])]
  },
  {
    id: 7, world: 2, code: "2-3", short: "XOR", title: "Treppenhaus-Wechselschaltung",
    desc: "Das Licht (OUT) soll genau dann leuchten, wenn die beiden Schalter (2× IN) unterschiedlich stehen (1/0 oder 0/1).",
    why: "So funktioniert eine echte Treppenhaus-Schaltung: Egal ob oben oder unten – jeder Schalterwechsel dreht den Zustand des Lichts um.",
    chips: ["Ziel: OUT = 1 bei A != B"],
    allowed: W2_POOL,
    hint: "Nutze das XOR-Gatter (Exklusiv-ODER) zwischen 2× IN und OUT.",
    reqIn: 2, reqOutType: "OUTPUT", reqOutCount: 1,
    expect: (ins) => [ins[0] !== ins[1]]
  },
  {
    id: 8, world: 2, code: "2-4", short: "XNOR", title: "Schlüssel-Vergleicher",
    desc: "Die Freigabe-LED (OUT) soll leuchten, sobald beide Eingänge (2× IN) exakt übereinstimmen (0/0 oder 1/1).",
    why: "In Computern vergleicht diese Logik zwei Bits auf Gleichheit – das Gegenteil von XOR.",
    chips: ["Ziel: OUT = 1 bei A = B"],
    allowed: W2_POOL,
    hint: "Das XNOR-Gatter (A = B) schaltet genau bei identischen Eingängen auf 1.",
    reqIn: 2, reqOutType: "OUTPUT", reqOutCount: 1,
    expect: (ins) => [ins[0] === ins[1]]
  },

  // --- WELT 3: RECHEN-METROPOLE (Kombinatorik) ---
  {
    id: 9, world: 3, code: "3-1", short: "Code", title: "2-Bit-Code-Schloss (1-0)",
    desc: "Das Schloss (OUT) darf nur öffnen, wenn der obere Taster auf 1 und der untere Taster auf 0 steht.",
    why: "Kombiniere zwei Gatter: Ein AND braucht zweimal 1 am Eingang. Wenn du den unteren Eingang vorher invertierst, wird aus 0 eine 1.",
    chips: ["Ziel: OUT = 1 nur bei 1/0"],
    allowed: W3_POOL,
    hint: "Setze den unteren IN vor ein NOT-Gatter, das in den unteren Eingang (B) von AND führt. Der obere IN geht direkt in Eingang A von AND.",
    reqIn: 2, reqOutType: "OUTPUT", reqOutCount: 1,
    expect: (ins) => [ins[0] && !ins[1]]
  },
  {
    id: 10, world: 3, code: "3-2", short: "SPLIT", title: "Optischer & akustischer Alarm",
    desc: "Ein einziger Taster (1× IN) soll gleichzeitig eine Warn-LED (1× OUT) UND den Motor (1× MOT) einschalten.",
    why: "Ein 1×1-Taster hat nur einen Ausgang. Um ein Signal auf zwei getrennte Empfänger aufzuteilen, brauchst du einen Verteiler.",
    chips: ["Ziel: 1× IN → 1× OUT + 1× MOT"],
    allowed: W3_POOL,
    hint: "Stecke SPLIT (1→2) hinter IN und schließe rechts oben OUT und rechts unten MOT an.",
    reqIn: 1, customMode: "dual_alarm"
  },
  {
    id: 11, world: 3, code: "3-3", short: "HA", title: "Binärer Halbaddierer (1 + 1 = 10)",
    desc: "Addiere zwei Eingangs-Bits (2× IN) binär auf zwei LEDs (2× OUT): Oben die Summe (S), unten der Übertrag (C).",
    why: "Computer rechnen im Dualsystem: 0+0=00, 1+0=01, 0+1=01 und 1+1=10. Intern stecken dahinter ein XOR- und ein AND-Gatter.",
    chips: ["Ziel: 2× IN → 2× OUT (S oben, C unten)"],
    allowed: W3_POOL,
    hint: "Stecke den HA-Block zwischen 2× IN (links) und 2× OUT (rechts oben & unten).",
    reqIn: 2, reqOutType: "OUTPUT", reqOutCount: 2,
    expect: (ins) => [ins[0] !== ins[1], ins[0] && ins[1]]
  },
  {
    id: 12, world: 3, code: "3-4", short: "NAND!", title: "Universalität: NAND als NOT",
    desc: "Baue einen vollwertigen Inverter (IN=0 → OUT=1, IN=1 → OUT=0), OHNE das NOT-Gatter zu verwenden.",
    why: "NAND ist ein universelles Gatter – daraus lässt sich jede Schaltung bauen. Bekommen beide Eingänge von NAND dasselbe Signal, arbeitet es exakt wie NOT.",
    chips: ["Ziel: OUT = !IN"],
    forbid: ["NOT"],
    allowed: W3_POOL.filter(t => t !== "NOT"),
    hint: "Nutze SPLIT (1→2) hinter IN, um das Signal auf beide Eingänge (A und B) des NAND-Gatters zu leiten. Rechts an NAND kommt OUT.",
    reqIn: 1, reqOutType: "OUTPUT", reqOutCount: 1,
    expect: (ins) => [!ins[0]]
  },

  // --- WELT 4: TAKT-GIPFEL (Sequenzielle Logik) ---
  {
    id: 13, world: 4, code: "4-1", short: "MEM", title: "Alarmanlage mit 1-Bit-Speicher",
    desc: "Der obere Taster (S) soll den MOT (TICK)-Alarm dauerhaft einschalten (bleibt an, auch wenn S wieder 0 wird!). Der untere Taster (R) löscht den Alarm wieder.",
    why: "Normale Gatter vergessen ihren Zustand sofort. Ein SR-Flip-Flop (MEM) speichert 1 Bit dauerhaft, bis explizit ein Reset-Signal (R = 1) kommt.",
    chips: ["Ziel: 2× IN (S/R) → MEM → MOT"],
    allowed: W4_POOL,
    hint: "Setze 2× IN (oben = S, unten = R) links an das MEM-Modul und schließe rechts MOT an.",
    customMode: "sr_latch"
  },
  {
    id: 14, world: 4, code: "4-2", short: "Finale", title: "Finale: Automatischer 2-Bit-Binärzähler",
    desc: "Baue einen selbstlaufenden Binärzähler: Ein Taktgeber (CLK) treibt den Zähler (CNT) an, der auf 2× OUT automatisch 00 → 01 → 10 → 11 hochzählt.",
    why: "Das Zusammenspiel aus Taktgeber (74HC14) und Binärzähler (74LS90) ist die Grundlage jeder Digitaluhr und jedes Prozessortakts.",
    chips: ["Ziel: 5V → CLK → CNT → 2× OUT"],
    allowed: W4_POOL,
    hint: "Stecke 5V → CLK → CNT (oben links an CLK-Eingang) und rechts an CNT beide OUT-LEDs (Q0 oben, Q1 unten).",
    customMode: "binary_counter"
  },

  // --- WELT 5: OPTIK-LABOR (Laser, Spiegel & RGB-Prisma) ---
  {
    id: 15, world: 5, code: "5-1", short: "Spiegel", title: "Laser um die Ecke lenken",
    desc: "Schalte einen roten Laser (LSR) per Taster (IN) ein und lenke den Strahl über mindestens einen 45°-Spiegel (SPG) in den Empfänger (LDR) → OUT (oder AMP) leuchtet bei IN = 1!",
    why: "Nach dem Reflexionsgesetz (45° Einfall = 45° Ausfall) lenken passive Spiegel den Laserstrahl um exakt 90° um die Ecke – komplett ohne Strom.",
    chips: ["Ziel: LSR → ≥1× SPG → LDR → OUT/AMP"],
    allowed: W5_POOL,
    hint: "Setze 5V → IN → LSR, platziere rechts davon einen SPG (Klick dreht 45°/135°), darunter/darüber den LDR und direkt rechts daneben OUT oder AMP.",
    customMode: "opt_mirror"
  },
  {
    id: 16, world: 5, code: "5-2", short: "Alarm", title: "Laser-Lichtschranken-Alarm",
    desc: "Baue eine echte Lichtschranke mit Blende (TOR): Bei Laser AN und offenem TOR bleibt der Alarm (MOT) stumm – sobald du das TOR schließt, heult MOT sofort los!",
    why: "Weil der LDR bei freiem Strahl eine 1 liefert, brauchst du dahinter ein NOT-Gatter: Erst bei Unterbrechung (0) wird aus 0 eine 1 für den Alarm!",
    chips: ["Ziel: LSR → TOR → LDR → NOT → MOT"],
    allowed: W5_POOL,
    hint: "Links: 5V → IN → LSR. In den Strahl: TOR (anklicken zum Öffnen/Schließen). Rechts: LDR → NOT → MOT.",
    customMode: "opt_alarm"
  },
  {
    id: 17, world: 5, code: "5-3", short: "Teiler", title: "Optisches AND-Schloss (50/50)",
    desc: "Nutze EINEN Laser (LSR) und den 50/50-Strahlteiler (STR), um gleichzeitig 2× LDR zu treffen → ein AND-Gatter schaltet dahinter AMP (oder OUT) ein!",
    why: "Ein Strahlteiler halbiert den Lichtstrahl in geradeaus + 90°. So kann ein einziger Laser zwei getrennte Lichtschranken gleichzeitig versorgen.",
    chips: ["Ziel: LSR → STR → 2× LDR → AND → OUT/AMP"],
    allowed: W5_POOL,
    hint: "Setze STR in den Laserstrahl, lenke den abgelenkten Strahl per SPG parallel zum ersten auf den 2. LDR, und stecke rechts an beide LDR das AND-Gatter + AMP/OUT.",
    customMode: "opt_and"
  },
  {
    id: 18, world: 5, code: "5-4", short: "RGB-Mix", title: "Finale: RGB-Prisma & Farbmischung",
    desc: "Spalte weißes Licht (WHT) am Prisma (PRI) in Rot, Grün & Blau auf und mische mindestens zwei Farben (z. B. Rot + Grün = Gelb) wieder auf einem LDR zusammen!",
    why: "Weißes Licht besteht aus allen Spektralfarben. Über Spiegel und den Strahlteiler (STR) als Combiner lassen sich Farben additiv wieder zu Gelb, Magenta oder Cyan mischen.",
    chips: ["Ziel: WHT → PRI → Mischfarbe auf LDR"],
    allowed: W5_POOL,
    hint: "Lade ggf. kurz Fallbeispiel 26 als Inspiration: WHT → PRI, dann Rot über 2× SPG nach unten auf einen STR lenken, durch den gleichzeitig Grün geradeaus läuft → ergibt GELB auf dem LDR!",
    customMode: "opt_rgb_mix"
  }
];

let gameActive = false;
let missionIdx = 0;
let solvedIds = new Set();
try { solvedIds = new Set(JSON.parse(localStorage.getItem("lb_v2_solved_v2") || "[]")); } catch (_) {}

const freeTab = document.getElementById("freeTab");
const gameBtn = document.getElementById("gameBtn");
const gameBar = document.getElementById("gameBar");
const learnHubScreen = document.getElementById("learnHubScreen");
const overworldScreen = document.getElementById("overworldScreen");
const quizBar = document.getElementById("quizBar");
const quizBadge = document.getElementById("quizBadge");
const quizTitle = document.getElementById("quizTitle");
const quizScorePill = document.getElementById("quizScorePill");
const quizBody = document.getElementById("quizBody");
const quizFeedback = document.getElementById("quizFeedback");
const quizCheckBtn = document.getElementById("quizCheckBtn");
const quizNextBtn = document.getElementById("quizNextBtn");
const quizHintBtn = document.getElementById("quizHintBtn");
let learnSubMode = "hub"; // "hub" | "map" | "play" | "truth_quiz" | "blackbox"
const worldTabsEl = document.getElementById("worldTabs");
const pathTrackEl = document.getElementById("pathTrack");
const gameBadge = document.getElementById("gameBadge");
const gameTitle = document.getElementById("gameTitle");
const gameDesc = document.getElementById("gameDesc");
const gameWhy = document.getElementById("gameWhy");
const gameChips = document.getElementById("gameChips");
const gameStars = document.getElementById("gameStars");
const gameFeedback = document.getElementById("gameFeedback");
const owPrevBadge = document.getElementById("owPrevBadge");
const owPrevTitle = document.getElementById("owPrevTitle");
const owPrevStatus = document.getElementById("owPrevStatus");
const owPrevDesc = document.getElementById("owPrevDesc");
const owPrevChips = document.getElementById("owPrevChips");
let learningView = "map"; // "map" (Fullscreen PCB Overworld) | "play" (Fullscreen Board Level)

// 18 Stationen auf einer geschwungenen 2-Reihen-Platinen-Weltkarte (S-Kurve wie Mario Overworld im PCB-Stil!)
const OW_COORDS = [
  // Obere Leiterbahn (links -> rechts: Stationen 1..9)
  { x: 90,  y: 120 }, { x: 205, y: 88  }, { x: 320, y: 120 }, { x: 435, y: 88  },
  { x: 550, y: 120 }, { x: 665, y: 88  }, { x: 780, y: 120 }, { x: 895, y: 88  }, { x: 1010, y: 132 },
  // Untere Leiterbahn (rechts -> links: Stationen 10..18)
  { x: 1010, y: 278 }, { x: 895, y: 312 }, { x: 780, y: 278 }, { x: 665, y: 312 },
  { x: 550, y: 278 }, { x: 435, y: 312 }, { x: 320, y: 278 }, { x: 205, y: 312 }, { x: 90, y: 278 }
];

function updateOverworldPreview() {
  const m = MISSIONS[missionIdx];
  const isDone = solvedIds.has(m.id);
  if (owPrevBadge) owPrevBadge.textContent = m.code;
  if (owPrevTitle) owPrevTitle.textContent = m.title;
  if (owPrevStatus) {
    owPrevStatus.textContent = isDone ? "Gelöst" : "Offen";
    owPrevStatus.className = "ow-prev-status" + (isDone ? " solved" : "");
  }
  if (owPrevDesc) owPrevDesc.textContent = m.desc;
  if (owPrevChips) {
    owPrevChips.innerHTML =
      (m.chips || []).map(c => `<span class="game-chip">${c}</span>`).join("") +
      (m.forbid ? m.forbid.map(f => `<span class="game-chip forbid">Ohne ${f}</span>`).join("") : "");
  }
}

function renderOdysseyMap() {
  const curM = MISSIONS[missionIdx];
  const curWorld = curM.world;
  gameStars.textContent = `${solvedIds.size} / ${MISSIONS.length} gelöst`;

  // Kapitel-Schnellwahl oben
  worldTabsEl.innerHTML = "";
  for (const w of WORLDS) {
    const wMissions = MISSIONS.filter(m => m.world === w.id);
    const wSolved = wMissions.filter(m => solvedIds.has(m.id)).length;
    const btn = document.createElement("button");
    btn.className = "world-tab" + (w.id === curWorld ? " active" : "") + (wSolved === wMissions.length ? " done" : "");
    btn.innerHTML = `${w.name} <span class="w-cnt">${wSolved}/${wMissions.length}</span>`;
    btn.addEventListener("click", () => {
      const target = wMissions.find(m => !solvedIds.has(m.id)) || wMissions[0];
      missionIdx = MISSIONS.indexOf(target);
      renderOdysseyMap();
      updateOverworldPreview();
    });
    worldTabsEl.appendChild(btn);
  }

  // Interaktive 2D PCB-Overworld-Karte (SVG Leiterbahnen + klickbare Station-Pads + hüpfender L0G1C-Chip!)
  const W = 1100, H = 400;
  let svg = `<svg class="ow-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Interaktive Lernpfad-Karte mit ${MISSIONS.length} Stationen">`;
  // Dezentes Platinen-Hintergrundraster
  svg += `<defs><pattern id="pcbGrid" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M 28 0 L 0 0 0 28" fill="none" stroke="#181d27" stroke-width="1"/></pattern></defs>`;
  svg += `<rect x="0" y="0" width="${W}" height="${H}" rx="12" fill="#0c0e12"/>`;
  svg += `<rect x="0" y="0" width="${W}" height="${H}" rx="12" fill="url(#pcbGrid)"/>`;

  // Kapitel-Zonen-Labels direkt auf der Platine
  const zoneLabels = [
    { x: 205, y: 34, txt: "01 · GRUNDLAGEN" },
    { x: 665, y: 34, txt: "02 · LOGIK-GATTER" },
    { x: 950, y: 208, txt: "03 · KOMBINATORIK" },
    { x: 550, y: 374, txt: "04 · SPEICHER & TAKT" },
    { x: 205, y: 374, txt: "05 · OPTIK & LASER" }
  ];
  for (const zl of zoneLabels) {
    svg += `<text x="${zl.x}" y="${zl.y}" text-anchor="middle" font-family="Consolas,monospace" font-size="11" font-weight="700" letter-spacing="1.6" fill="#475569">${zl.txt}</text>`;
  }

  // Leiterbahn-Segmente zwischen aufeinanderfolgenden Stationen
  for (let i = 0; i < MISSIONS.length - 1 && i < OW_COORDS.length - 1; i++) {
    const a = OW_COORDS[i], b = OW_COORDS[i + 1];
    const done = solvedIds.has(MISSIONS[i].id);
    const stroke = done ? "#f97316" : "#2b3344";
    const dash = done ? "none" : "8 7";
    const mx = (a.x + b.x) / 2;
    const d = (i === 8)
      ? `M ${a.x} ${a.y} C ${a.x + 65} ${a.y + 40}, ${b.x + 65} ${b.y - 40}, ${b.x} ${b.y}`
      : `M ${a.x} ${a.y} C ${mx} ${a.y}, ${mx} ${b.y}, ${b.x} ${b.y}`;
    svg += `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${done ? 5 : 4}" stroke-dasharray="${dash}" stroke-linecap="round"/>`;
  }

  // Station-Pads (18 anklickbare Felder!)
  MISSIONS.forEach((m, i) => {
    const pt = OW_COORDS[i] || { x: 90 + i * 50, y: 200 };
    const isCur = i === missionIdx;
    const isDone = solvedIds.has(m.id);
    const fill = isCur ? "#ffffff" : (isDone ? "#14261c" : "#161b24");
    const stroke = isCur ? "#f97316" : (isDone ? "#22c55e" : "#3a4356");
    const txtCol = isCur ? "#14171d" : (isDone ? "#86efac" : "#e2e8f0");
    svg += `<g class="ow-node ${isCur ? 'is-cur' : ''} ${isDone ? 'is-done' : ''}" data-idx="${i}" tabindex="0" role="button" aria-label="Station ${m.code}: ${m.title}">`;
    if (isCur) {
      svg += `<circle cx="${pt.x}" cy="${pt.y}" r="33" fill="#f97316" opacity="0.20"/>`;
    }
    svg += `<circle cx="${pt.x}" cy="${pt.y}" r="24" fill="${fill}" stroke="${stroke}" stroke-width="${isCur ? 4 : 2.5}"/>`;
    svg += `<text x="${pt.x}" y="${pt.y + 5}" text-anchor="middle" font-family="Consolas,monospace" font-size="13" font-weight="800" fill="${txtCol}">${isDone && !isCur ? "✓" : m.code}</text>`;
    svg += `<text x="${pt.x}" y="${pt.y + 42}" text-anchor="middle" font-family="Segoe UI,Arial,sans-serif" font-size="11" font-weight="${isCur ? 800 : 600}" fill="${isCur ? '#ffffff' : '#94a3b8'}">${m.short}</text>`;
    svg += `</g>`;
  });

  // Spieler-Avatar (kleiner L0G1C-Chip-Marker, der über dem aktiven Feld schwebt!)
  const curPt = OW_COORDS[missionIdx] || OW_COORDS[0];
  svg += `<g class="ow-avatar" transform="translate(${curPt.x}, ${curPt.y - 42})">
    <rect x="-13" y="-13" width="26" height="22" rx="5" fill="#f97316" stroke="#ffffff" stroke-width="2"/>
    <polygon points="-5,-6 6,-2 -5,2" fill="#ffffff"/>
    <polygon points="-5,11 5,11 0,18" fill="#f97316"/>
  </g>`;

  svg += `</svg>`;
  pathTrackEl.innerHTML = svg;

  pathTrackEl.querySelectorAll(".ow-node").forEach(node => {
    const idx = Number(node.dataset.idx);
    node.addEventListener("click", () => {
      missionIdx = idx;
      renderOdysseyMap();
      updateOverworldPreview();
    });
    node.addEventListener("dblclick", () => enterMission(idx));
    node.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); enterMission(idx); }
    });
  });

  updateOverworldPreview();
}

function updateHubStats() {
  const pathBadge = document.getElementById("hubPathBadge");
  const truthBadge = document.getElementById("hubTruthBadge");
  const bbBadge = document.getElementById("hubBbBadge");
  const progPill = document.getElementById("hubProgressPill");
  if (pathBadge) pathBadge.textContent = `${solvedIds.size} / ${MISSIONS.length} gelöst`;
  if (truthBadge) truthBadge.textContent = `${quizScore} Punkte`;
  if (bbBadge) bbBadge.textContent = `${bbSolvedCount} gelöst`;
  if (progPill) progPill.textContent = `${solvedIds.size} / ${MISSIONS.length} Stationen · ${quizScore + bbSolvedCount * 10} Quiz-Punkte`;
}

function syncQuizToolbarLock() {
  const locked = document.body.classList.contains("quiz-open") || document.body.classList.contains("hub-open") || document.body.classList.contains("overworld-open");
  const editIds = ["moveBtn", "rotateBtn", "eraseBtn", "clearBtn", "presetModalBtn", "xrayHeaderBtn", "mobileRotateBtn", "mobileEraseBtn", "mobileUndoBtn", "mobileClearBtn", "mobilePresetSelect"];
  for (const id of editIds) {
    const el = document.getElementById(id);
    if (el) el.disabled = locked;
  }
  if (locked) {
    setEraseMode(false);
    selectedType = null;
    const u = document.getElementById("undoBtn");
    const r = document.getElementById("redoBtn");
    if (u) u.disabled = true;
    if (r) r.disabled = true;
  } else if (typeof updateHistoryBtns === "function") {
    updateHistoryBtns();
  }
}

function showLearnHub() {
  learnSubMode = "hub";
  learningView = "hub";
  document.body.classList.add("hub-open");
  document.body.classList.remove("overworld-open", "quiz-open");
  learnHubScreen?.classList.add("active");
  overworldScreen?.classList.remove("active");
  gameBar.classList.remove("active");
  quizBar?.classList.remove("active");
  presetInfoEl.style.display = "none";
  syncQuizToolbarLock();
  updateHubStats();
}

function showLearningMap() {
  learnSubMode = "map";
  learningView = "map";
  document.body.classList.remove("hub-open", "quiz-open");
  document.body.classList.add("overworld-open");
  learnHubScreen?.classList.remove("active");
  overworldScreen?.classList.add("active");
  gameBar.classList.remove("active");
  quizBar?.classList.remove("active");
  presetInfoEl.style.display = "none";
  syncQuizToolbarLock();
  renderOdysseyMap();
}

function enterMission(idx) {
  learnSubMode = "play";
  learningView = "play";
  document.body.classList.remove("hub-open", "overworld-open", "quiz-open");
  learnHubScreen?.classList.remove("active");
  overworldScreen?.classList.remove("active");
  quizBar?.classList.remove("active");
  gameBar.classList.add("active");
  syncQuizToolbarLock();
  loadMission(idx, true);
}

// ============================================================================
// WAHRHEITSTABELLEN-QUIZ & GATTER-DETEKTIV (BLACKBOX-QUIZ)
// ============================================================================
let quizScore = 0;
let quizStreak = 0;
let bbSolvedCount = 0;
try {
  quizScore = Number(localStorage.getItem("lg_truth_quiz_score") || "0") || 0;
  bbSolvedCount = Number(localStorage.getItem("lg_bb_solved") || "0") || 0;
} catch (_) {}

const TRUTH_QUIZ_POOL = [
  { id: "tq_and", title: "UND-Gatter (AND)", hint: "AND ist nur 1, wenn A UND B beide 1 sind.",
    blocks: [{ t:"POWER",c:1,r:1 },{ t:"BUTTON",c:2,r:1 },{ t:"BUTTON",c:2,r:2 },{ t:"AND",c:3,r:1 },{ t:"OUTPUT",c:4,r:1 }] },
  { id: "tq_or", title: "ODER-Gatter (OR)", hint: "OR ist 1, sobald mindestens ein Eingang 1 ist.",
    blocks: [{ t:"POWER",c:1,r:1 },{ t:"BUTTON",c:2,r:1 },{ t:"BUTTON",c:2,r:2 },{ t:"OR",c:3,r:1 },{ t:"OUTPUT",c:4,r:1 }] },
  { id: "tq_not", title: "Inverter (NOT)", hint: "NOT kehrt das Signal genau um: aus 0 wird 1, aus 1 wird 0.",
    blocks: [{ t:"POWER",c:1,r:1 },{ t:"BUTTON",c:2,r:1 },{ t:"NOT",c:3,r:1 },{ t:"OUTPUT",c:4,r:1 }] },
  { id: "tq_nand", title: "NAND-Gatter", hint: "NAND ist das genaue Gegenteil von AND: nur bei 1 & 1 ist der Ausgang 0.",
    blocks: [{ t:"POWER",c:1,r:1 },{ t:"BUTTON",c:2,r:1 },{ t:"BUTTON",c:2,r:2 },{ t:"NAND",c:3,r:1 },{ t:"OUTPUT",c:4,r:1 }] },
  { id: "tq_nor", title: "NOR-Gatter", hint: "NOR ist nur dann 1, wenn beide Eingänge 0 sind.",
    blocks: [{ t:"POWER",c:1,r:1 },{ t:"BUTTON",c:2,r:1 },{ t:"BUTTON",c:2,r:2 },{ t:"NOR",c:3,r:1 },{ t:"OUTPUT",c:4,r:1 }] },
  { id: "tq_xor", title: "Treppenhaus-Logik (XOR)", hint: "XOR ist 1, wenn die beiden Eingänge unterschiedlich sind (0/1 oder 1/0).",
    blocks: [{ t:"POWER",c:1,r:1 },{ t:"BUTTON",c:2,r:1 },{ t:"BUTTON",c:2,r:2 },{ t:"XOR",c:3,r:1 },{ t:"OUTPUT",c:4,r:1 }] },
  { id: "tq_xnor", title: "Schlüssel-Vergleicher (XNOR)", hint: "XNOR ist 1, wenn beide Eingänge gleich sind (0/0 oder 1/1).",
    blocks: [{ t:"POWER",c:1,r:1 },{ t:"BUTTON",c:2,r:1 },{ t:"BUTTON",c:2,r:2 },{ t:"XNOR",c:3,r:1 },{ t:"OUTPUT",c:4,r:1 }] },
  { id: "tq_code", title: "2-Bit-Code-Schloss (A=1, B=0)", hint: "B wird zuerst durch NOT umgekehrt — das AND wird also nur bei A=1 und B=0 aktiv.",
    blocks: [{ t:"POWER",c:1,r:1 },{ t:"BUTTON",c:2,r:1 },{ t:"BUTTON",c:2,r:2 },{ t:"WIRE",c:3,r:1 },{ t:"NOT",c:3,r:2 },{ t:"AND",c:4,r:1 },{ t:"OUTPUT",c:5,r:1 }] },
  { id: "tq_ha", title: "Halbaddierer (Summe S & Übertrag C)", hint: "S ist die Summe (XOR: 1+0=1, 1+1=0) und C der Übertrag (AND: nur bei 1+1 ist C=1).",
    blocks: [{ t:"POWER",c:1,r:1 },{ t:"BUTTON",c:2,r:1 },{ t:"BUTTON",c:2,r:2 },{ t:"HA",c:3,r:1 },{ t:"OUTPUT",c:4,r:1 },{ t:"OUTPUT",c:4,r:2 }] },
  { id: "tq_nor_not", title: "Not-Aus-Kette (NOR → NOT)", hint: "Ein NOT hinter einem NOR hebt die Invertierung wieder auf — verhält sich wie ein OR!",
    blocks: [{ t:"POWER",c:1,r:1 },{ t:"BUTTON",c:2,r:1 },{ t:"BUTTON",c:2,r:2 },{ t:"NOR",c:3,r:1 },{ t:"NOT",c:4,r:1 },{ t:"OUTPUT",c:5,r:1 }] }
];

let truthQuizIdx = 0;
let truthQuizRows = []; // [{ inBits:[0/1], expected:[0/1], guess:[null|0|1] }]
let truthQuizChecked = false;

const BLACKBOX_GATES = [
  { type: "AND",  info: "AND liefert nur bei A=1 und B=1 eine 1." },
  { type: "OR",   info: "OR liefert 1, sobald A oder B (oder beide) 1 sind." },
  { type: "NAND", info: "NAND liefert immer 1, außer wenn A=1 und B=1 sind." },
  { type: "NOR",  info: "NOR liefert nur bei A=0 und B=0 eine 1." },
  { type: "XOR",  info: "XOR liefert 1, wenn A und B unterschiedlich sind." },
  { type: "XNOR", info: "XNOR liefert 1, wenn A und B gleich sind." }
];
let bbCurrent = null;
let bbAnswered = false;
let bbStreak = 0;

function quizHideTruthTable() {
  return learnSubMode === "truth_quiz" || learnSubMode === "blackbox";
}

function loadCircuitBlocks(defs, maskGateType = null) {
  placed = defs.map(d => ({
    id: nextId++, type: d.t, col: d.c, row: d.r, rot: d.rot || 0,
    state: false, count: 0, powered: false, inA: false, inB: false, outVal: false, outValB: false,
    blackboxMasked: !!(maskGateType && d.t === maskGateType)
  }));
  selectedType = null;
  setEraseMode(false);
  syncAll();
}

function renderTruthQuizTable() {
  const ins = placed.filter(b => (b.type === "BUTTON" && b.powered) || b.type === "GATE").sort((a,b) => a.row - b.row || a.col - b.col);
  const outs = placed.filter(b => (b.type === "OUTPUT" || b.type === "AMPEL" || b.type === "MOTOR") && b.powered).sort((a,b) => a.row - b.row || a.col - b.col);
  let html = `<div class="quiz-prompt">Tippe auf die <strong>?</strong>-Felder, um die Ausgänge (<code>0</code> oder <code>1</code>) für jede Eingangskombination festzulegen:</div>`;
  html += `<table class="truth-table quiz-tt-table"><tr>`;
  ins.forEach((_, i) => { html += `<th>${ins.length > 1 ? (i === 0 ? "IN A (oben)" : "IN B (unten)") : "IN"}</th>`; });
  outs.forEach((o, i) => { html += `<th>${typeof getOutputLabel === "function" ? getOutputLabel(o, placed, i, outs.length) : (outs.length > 1 ? "OUT " + (i + 1) : "OUT")}</th>`; });
  html += `</tr>`;
  truthQuizRows.forEach((row, rIdx) => {
    html += `<tr>`;
    row.inBits.forEach(bit => { html += `<td class="${bit ? 'hi' : ''}">${bit}</td>`; });
    row.guess.forEach((g, cIdx) => {
      let cls = "quiz-cell-btn";
      if (g === 1) cls += " val-1";
      else if (g === 0) cls += " val-0";
      if (truthQuizChecked) cls += (g === row.expected[cIdx]) ? " ok" : " bad";
      const txt = (g === null) ? "?" : String(g);
      html += `<td><button type="button" class="${cls}" data-r="${rIdx}" data-c="${cIdx}" aria-label="Zeile ${rIdx + 1}, Ausgang ${cIdx + 1}: ${txt}">${txt}</button></td>`;
    });
    html += `</tr>`;
  });
  html += `</table>`;
  quizBody.innerHTML = html;
  quizBody.querySelectorAll(".quiz-cell-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      if (truthQuizChecked) return;
      const r = Number(btn.dataset.r), c = Number(btn.dataset.c);
      const cur = truthQuizRows[r].guess[c];
      truthQuizRows[r].guess[c] = (cur === null) ? 0 : (cur === 0 ? 1 : 0);
      renderTruthQuizTable();
    });
  });
}

function loadTruthQuizItem(idx) {
  truthQuizIdx = (idx + TRUTH_QUIZ_POOL.length) % TRUTH_QUIZ_POOL.length;
  truthQuizChecked = false;
  const item = TRUTH_QUIZ_POOL[truthQuizIdx];
  loadCircuitBlocks(item.blocks);
  const ins = placed.filter(b => (b.type === "BUTTON" && b.powered) || b.type === "GATE").sort((a,b) => a.row - b.row || a.col - b.col);
  const outs = placed.filter(b => (b.type === "OUTPUT" || b.type === "AMPEL" || b.type === "MOTOR") && b.powered).sort((a,b) => a.row - b.row || a.col - b.col);
  const total = 1 << ins.length;
  truthQuizRows = [];
  for (let mask = 0; mask < total; mask++) {
    const clone = placed.map(b => ({ ...b }));
    const cIns = clone.filter(b => (b.type === "BUTTON" && b.powered) || b.type === "GATE").sort((a,b) => a.row - b.row || a.col - b.col);
    const inBits = [];
    cIns.forEach((ci, i) => {
      const bit = ((mask >> (ins.length - 1 - i)) & 1);
      ci.state = !!bit;
      inBits.push(bit);
    });
    runSimulationOn(clone, false);
    const cOuts = clone.filter(b => (b.type === "OUTPUT" || b.type === "AMPEL" || b.type === "MOTOR") && b.powered).sort((a,b) => a.row - b.row || a.col - b.col);
    truthQuizRows.push({
      inBits,
      expected: cOuts.map(co => co.inA ? 1 : 0),
      guess: outs.map(() => null)
    });
  }
  quizBadge.textContent = `QUIZ ${truthQuizIdx + 1}/${TRUTH_QUIZ_POOL.length}`;
  quizTitle.textContent = item.title;
  quizScorePill.textContent = `Punkte: ${quizScore} · Serie: ${quizStreak}`;
  quizCheckBtn.style.display = "";
  quizFeedback.textContent = "";
  renderTruthQuizTable();
}

function startTruthQuiz() {
  learnSubMode = "truth_quiz";
  learningView = "quiz";
  document.body.classList.remove("hub-open", "overworld-open");
  document.body.classList.add("quiz-open");
  learnHubScreen?.classList.remove("active");
  overworldScreen?.classList.remove("active");
  gameBar.classList.remove("active");
  quizBar?.classList.add("active");
  syncQuizToolbarLock();
  loadTruthQuizItem(truthQuizIdx);
}

function checkTruthQuiz() {
  if (truthQuizChecked) return;
  const anyEmpty = truthQuizRows.some(r => r.guess.some(g => g === null));
  if (anyEmpty) {
    quizFeedback.style.color = "#f59e0b";
    quizFeedback.textContent = "Bitte fülle erst alle ?-Felder in der Wahrheitstabelle aus.";
    return;
  }
  truthQuizChecked = true;
  let totalCells = 0, okCells = 0;
  for (const r of truthQuizRows) {
    r.guess.forEach((g, i) => { totalCells++; if (g === r.expected[i]) okCells++; });
  }
  renderTruthQuizTable();
  if (okCells === totalCells) {
    quizScore += 10;
    quizStreak++;
    try { localStorage.setItem("lg_truth_quiz_score", String(quizScore)); } catch (_) {}
    quizScorePill.textContent = `Punkte: ${quizScore} · Serie: ${quizStreak}`;
    quizFeedback.style.color = "#4ade80";
    quizFeedback.textContent = `Perfekt! Alle ${totalCells} Werte stimmen (+10 Punkte). Klicke auf „Nächste →“ für die nächste Schaltung.`;
    playVictoryFanfare();
  } else {
    quizStreak = 0;
    quizScorePill.textContent = `Punkte: ${quizScore} · Serie: ${quizStreak}`;
    quizFeedback.style.color = "#f87171";
    quizFeedback.textContent = `${okCells} von ${totalCells} richtig. Schau dir die markierten Zeilen noch einmal an oder probiere die Schaltung oben live aus.`;
  }
}

function loadBlackboxRound() {
  bbAnswered = false;
  const prevType = bbCurrent ? bbCurrent.type : null;
  const candidates = BLACKBOX_GATES.filter(g => g.type !== prevType);
  bbCurrent = candidates[Math.floor(Math.random() * candidates.length)];
  loadCircuitBlocks([
    { t:"POWER", c:1, r:1 },
    { t:"BUTTON", c:2, r:1 },
    { t:"BUTTON", c:2, r:2 },
    { t:bbCurrent.type, c:3, r:1 },
    { t:"OUTPUT", c:4, r:1 }
  ], bbCurrent.type);

  quizBadge.textContent = "BLACKBOX";
  quizTitle.textContent = "Welches Gatter steckt in der Blackbox?";
  quizScorePill.textContent = `Gelöst: ${bbSolvedCount} · Serie: ${bbStreak}`;
  quizCheckBtn.style.display = "none";
  quizFeedback.textContent = "";
  quizBody.innerHTML = `
    <div class="quiz-prompt">Schalte die beiden <strong>IN</strong>-Taster auf dem Board live durch (0/0, 0/1, 1/0, 1/1), beobachte die <strong>OUT</strong>-LED und wähle das richtige Gatter:</div>
    <div class="quiz-bb-btns">
      ${BLACKBOX_GATES.map(g => `<button type="button" class="quiz-bb-btn" data-gate="${g.type}">${g.type}</button>`).join("")}
    </div>
  `;
  quizBody.querySelectorAll(".quiz-bb-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      if (bbAnswered) return;
      bbAnswered = true;
      const pick = btn.dataset.gate;
      // Blackbox aufdecken!
      for (const b of placed) b.blackboxMasked = false;
      syncSimulation(true);
      quizBody.querySelectorAll(".quiz-bb-btn").forEach(b2 => {
        if (b2.dataset.gate === bbCurrent.type) b2.classList.add("ok");
        else if (b2.dataset.gate === pick && pick !== bbCurrent.type) b2.classList.add("bad");
      });
      if (pick === bbCurrent.type) {
        bbSolvedCount++;
        bbStreak++;
        try { localStorage.setItem("lg_bb_solved", String(bbSolvedCount)); } catch (_) {}
        quizScorePill.textContent = `Gelöst: ${bbSolvedCount} · Serie: ${bbStreak}`;
        quizFeedback.style.color = "#4ade80";
        quizFeedback.textContent = `Richtig entlarvt: ${bbCurrent.type}! ${bbCurrent.info}`;
        playVictoryFanfare();
      } else {
        bbStreak = 0;
        quizScorePill.textContent = `Gelöst: ${bbSolvedCount} · Serie: ${bbStreak}`;
        quizFeedback.style.color = "#f87171";
        quizFeedback.textContent = `Knapp daneben — es war ${bbCurrent.type}. ${bbCurrent.info}`;
      }
    });
  });
}

function startBlackboxQuiz() {
  learnSubMode = "blackbox";
  learningView = "quiz";
  document.body.classList.remove("hub-open", "overworld-open");
  document.body.classList.add("quiz-open");
  learnHubScreen?.classList.remove("active");
  overworldScreen?.classList.remove("active");
  gameBar.classList.remove("active");
  quizBar?.classList.add("active");
  syncQuizToolbarLock();
  loadBlackboxRound();
}

function loadMission(idx, clearBoard = true) {
  missionIdx = (idx + MISSIONS.length) % MISSIONS.length;
  const m = MISSIONS[missionIdx];
  const isDone = solvedIds.has(m.id);
  gameBadge.textContent = m.code;
  gameTitle.textContent = m.title + (isDone ? " · Gelöst" : "");
  gameDesc.textContent = m.desc;
  gameWhy.textContent = m.why;
  gameChips.innerHTML =
    (m.chips || []).map(c => `<span class="game-chip">${c}</span>`).join("") +
    (m.forbid ? m.forbid.map(f => `<span class="game-chip forbid">Ohne ${f}</span>`).join("") : "");
  gameStars.textContent = `${solvedIds.size} / ${MISSIONS.length} gelöst`;
  gameBar.classList.toggle("solved", isDone);
  gameFeedback.textContent = "";
  gameFeedback.style.color = "var(--muted)";
  presetInfoEl.style.display = "none";
  document.getElementById("presetSelect").value = "";
  renderOdysseyMap();
  if (clearBoard) {
    placed = [{ id: nextId++, type: "POWER", col: 1, row: 1, rot: 0, state: false, count: 0, powered: false, inA: false, inB: false, outVal: false, outValB: false }];
    selectedType = null; setEraseMode(false);
    syncAll();
  } else {
    updateStatsAndPalette();
  }
  if (typeof readCurrentMission === "function" && typeof a11yState !== "undefined" && a11yState.speech) {
    readCurrentMission(false);
  }
}

function markMissionSolved(m) {
  solvedIds.add(m.id);
  try { localStorage.setItem("lb_v2_solved_v2", JSON.stringify([...solvedIds])); } catch (_) {}
  gameBar.classList.add("solved");
  gameTitle.textContent = m.title + " · Gelöst";
  gameStars.textContent = `${solvedIds.size} / ${MISSIONS.length} gelöst`;
  renderOdysseyMap();
  gameFeedback.style.color = "#4ade80";
  gameFeedback.textContent = solvedIds.size === MISSIONS.length
    ? `Alle ${MISSIONS.length} Stationen in allen ${WORLDS.length} Welten gelöst — bereit für Jugend forscht.`
    : "Korrekt — alle Testfälle der Schaltung stimmen überein.";
  playVictoryFanfare();
  if (typeof announceA11y === "function") {
    announceA11y("Aufgabe gelöst. " + gameFeedback.textContent);
  }
}

function checkMission() {
  const m = MISSIONS[missionIdx];
  if (!placed.some(b => b.type === "POWER")) {
    gameFeedback.style.color = "#f59e0b";
    gameFeedback.textContent = "Es fehlt das 5V-POWER-Modul auf dem Board.";
    return;
  }
  if (m.forbid && m.forbid.some(t => placed.some(b => b.type === t))) {
    gameFeedback.style.color = "#f87171";
    gameFeedback.textContent = `Nicht erlaubter Baustein verwendet: ${m.forbid.join(", ")}.`;
    return;
  }

  // Spezialprüfung 5-1: Laser -> mindestens 1 Spiegel -> LDR -> OUT/AMP
  if (m.customMode === "opt_mirror") {
    const ins = placed.filter(b => b.type === "BUTTON" && b.powered);
    const hasLsr = placed.some(b => b.type === "LASER" && b.powered);
    const hasMir = placed.some(b => b.type === "MIRROR");
    const outs = placed.filter(b => (b.type === "OUTPUT" || b.type === "AMPEL") && b.powered);
    if (!ins.length || !hasLsr || !hasMir || !outs.length) {
      gameFeedback.style.color = "#f59e0b";
      gameFeedback.textContent = "Benötigt werden 5V → IN → LSR, mindestens 1× SPG (Spiegel), 1× LDR und OUT oder AMP.";
      return;
    }
    const clone = placed.map(b => ({ ...b }));
    const cIn = clone.find(b => b.type === "BUTTON" && b.powered);
    cIn.state = false; runSimulationOn(clone, false);
    const out0 = clone.find(b => (b.type === "OUTPUT" || b.type === "AMPEL") && b.powered).inA;
    cIn.state = true; runSimulationOn(clone, false);
    const out1 = clone.find(b => (b.type === "OUTPUT" || b.type === "AMPEL") && b.powered).inA;
    const mirHit = clone.some(b => b.type === "MIRROR" && b.laserHit);
    if (!mirHit) { gameFeedback.style.color = "#f87171"; gameFeedback.textContent = "Der Laserstrahl trifft noch keinen Spiegel (SPG)."; return; }
    if (out0 || !out1) { gameFeedback.style.color = "#f87171"; gameFeedback.textContent = "Bei IN = 1 muss der Strahl den LDR treffen (OUT/AMP = 1), bei IN = 0 aus sein."; return; }
    markMissionSolved(m);
    return;
  }

  // Spezialprüfung 5-2: Lichtschranken-Alarm (TOR auf -> MOT aus, TOR zu -> MOT an!)
  if (m.customMode === "opt_alarm") {
    const hasGate = placed.some(b => b.type === "GATE");
    const hasMot = placed.some(b => b.type === "MOTOR" && b.powered);
    const hasLsr = placed.some(b => b.type === "LASER" && b.powered);
    if (!hasGate || !hasMot || !hasLsr) {
      gameFeedback.style.color = "#f59e0b";
      gameFeedback.textContent = "Benötigt werden LSR (mit 5V + IN), TOR (Blende), LDR, NOT und MOT.";
      return;
    }
    const clone = placed.map(b => ({ ...b }));
    clone.filter(b => b.type === "BUTTON" && b.powered).forEach(b => { b.state = true; });
    const g = clone.find(b => b.type === "GATE");
    g.state = true; runSimulationOn(clone, false);
    const motOpen = clone.find(b => b.type === "MOTOR" && b.powered).inA;
    g.state = false; runSimulationOn(clone, false);
    const motClosed = clone.find(b => b.type === "MOTOR" && b.powered).inA;
    if (motOpen || !motClosed) {
      gameFeedback.style.color = "#f87171";
      gameFeedback.textContent = "Bei offenem TOR muss MOT AUS sein, bei geschlossenem TOR muss MOT AN gehen (NOT hinter LDR!).";
      return;
    }
    markMissionSolved(m);
    return;
  }

  // Spezialprüfung 5-3: Optisches AND (LSR -> STR -> 2x LDR -> AND -> OUT/AMP)
  if (m.customMode === "opt_and") {
    const hasStr = placed.some(b => b.type === "SPLITTER");
    const hasAnd = placed.some(b => b.type === "AND" && b.powered);
    const ldrs = placed.filter(b => b.type === "SENSOR");
    const outs = placed.filter(b => (b.type === "OUTPUT" || b.type === "AMPEL") && b.powered);
    if (!hasStr || !hasAnd || ldrs.length < 2 || !outs.length) {
      gameFeedback.style.color = "#f59e0b";
      gameFeedback.textContent = "Benötigt werden LSR, STR (50/50-Teiler), 2× LDR, AND und OUT/AMP.";
      return;
    }
    const clone = placed.map(b => ({ ...b }));
    clone.filter(b => b.type === "BUTTON" && b.powered).forEach(b => { b.state = true; });
    runSimulationOn(clone, false);
    const hits = clone.filter(b => b.type === "SENSOR" && b.laserHit).length;
    const outOn = clone.some(b => (b.type === "OUTPUT" || b.type === "AMPEL") && b.powered && b.inA);
    if (hits < 2 || !outOn) {
      gameFeedback.style.color = "#f87171";
      gameFeedback.textContent = "Beide LDR-Sensoren müssen gleichzeitig vom geteilten Laser getroffen werden und AND → OUT/AMP schalten!";
      return;
    }
    markMissionSolved(m);
    return;
  }

  // Spezialprüfung 5-4: RGB-Prisma + Farbmischung (Gelb=3, Magenta=5, Cyan=6 auf einem LDR!)
  if (m.customMode === "opt_rgb_mix") {
    const hasWht = placed.some(b => b.type === "LIGHT" && b.powered);
    const hasPri = placed.some(b => b.type === "PRISMA");
    const hasLdr = placed.some(b => b.type === "SENSOR");
    if (!hasWht || !hasPri || !hasLdr) {
      gameFeedback.style.color = "#f59e0b";
      gameFeedback.textContent = "Benötigt werden WHT (Weißlicht), PRI (Prisma), Spiegel/STR und mindestens 1× LDR.";
      return;
    }
    const clone = placed.map(b => ({ ...b }));
    clone.filter(b => b.type === "BUTTON" && b.powered).forEach(b => { b.state = true; });
    runSimulationOn(clone, false);
    const mixedHit = clone.some(b => b.type === "SENSOR" && (b.laserColorMask === 3 || b.laserColorMask === 5 || b.laserColorMask === 6));
    if (!mixedHit) {
      gameFeedback.style.color = "#f87171";
      gameFeedback.textContent = "Noch keine Mischfarbe (Gelb, Magenta oder Cyan) auf dem LDR erkannt — führe z. B. Rot & Grün über STR zusammen!";
      return;
    }
    markMissionSolved(m);
    return;
  }

  // Spezialprüfung 3-2: 1x IN -> 1x OUT + 1x BEEP gleichzeitig
  if (m.customMode === "dual_alarm") {
    const ins = placed.filter(b => b.type === "BUTTON" && b.powered);
    const outs = placed.filter(b => b.type === "OUTPUT" && b.powered);
    const buzz = placed.filter(b => b.type === "MOTOR" && b.powered);
    if (ins.length !== 1 || outs.length !== 1 || buzz.length !== 1) {
      gameFeedback.style.color = "#f59e0b";
      gameFeedback.textContent = "Benötigt werden genau 1× IN, 1× OUT und 1× MOT mit 5V-Versorgung.";
      return;
    }
    for (const bit of [false, true]) {
      const clone = placed.map(b => ({ ...b }));
      clone.find(b => b.type === "BUTTON" && b.powered).state = bit;
      runSimulationOn(clone, false);
      const co = clone.find(b => b.type === "OUTPUT" && b.powered);
      const cb = clone.find(b => b.type === "MOTOR" && b.powered);
      if (!!co.inA !== bit || !!cb.inA !== bit) {
        gameFeedback.style.color = "#f87171";
        gameFeedback.textContent = `Bei IN = ${bit ? 1 : 0} müssen OUT und BEEP beide ${bit ? 1 : 0} sein.`;
        return;
      }
    }
    markMissionSolved(m);
    return;
  }

  // Spezialprüfung 4-1: Sequenzieller 1-Bit-Speicher (SR-Latch: SET -> HALTEN -> RESET -> HALTEN)
  if (m.customMode === "sr_latch") {
    const ins = placed.filter(b => b.type === "BUTTON" && b.powered).sort((a,b) => a.row - b.row || a.col - b.col);
    const buzz = placed.filter(b => b.type === "MOTOR" && b.powered);
    if (ins.length !== 2 || buzz.length !== 1) {
      gameFeedback.style.color = "#f59e0b";
      gameFeedback.textContent = "Benötigt werden genau 2× IN (oben S, unten R) und 1× MOT mit 5V-Versorgung.";
      return;
    }
    const clone = placed.map(b => ({ ...b, state: false }));
    const cIns = clone.filter(b => b.type === "BUTTON" && b.powered).sort((a,b) => a.row - b.row || a.col - b.col);
    const cb = clone.find(b => b.type === "MOTOR" && b.powered);
    const seq = [
      { s: false, r: true,  exp: false, lbl: "Reset (S=0, R=1)" },
      { s: false, r: false, exp: false, lbl: "Ruhezustand (S=0, R=0)" },
      { s: true,  r: false, exp: true,  lbl: "Auslösen (S=1, R=0)" },
      { s: false, r: false, exp: true,  lbl: "Speichern (S=0, R=0 muss AN bleiben!)" },
      { s: false, r: true,  exp: false, lbl: "Löschen (S=0, R=1)" },
      { s: false, r: false, exp: false, lbl: "Nach Reset (S=0, R=0 muss AUS bleiben!)" },
    ];
    for (const st of seq) {
      cIns[0].state = st.s; cIns[1].state = st.r;
      runSimulationOn(clone, false);
      if (!!cb.inA !== st.exp) {
        gameFeedback.style.color = "#f87171";
        gameFeedback.textContent = `Fehlgeschlagen bei ${st.lbl}: MOT war ${cb.inA ? 1 : 0} statt ${st.exp ? 1 : 0}.`;
        return;
      }
    }
    markMissionSolved(m);
    return;
  }

  // Spezialprüfung 4-2: Automatischer 2-Bit-Binärzähler (CLK -> CNT -> 2x OUT zählt 00->01->10->11)
  if (m.customMode === "binary_counter") {
    const hasClk = placed.some(b => b.type === "CLOCK" && b.powered);
    const hasCnt = placed.some(b => b.type === "COUNT" && b.powered);
    const outs = placed.filter(b => b.type === "OUTPUT" && b.powered).sort((a,b) => a.row - b.row || a.col - b.col);
    if (!hasClk || !hasCnt || outs.length !== 2) {
      gameFeedback.style.color = "#f59e0b";
      gameFeedback.textContent = "Benötigt werden CLK, CNT und 2× OUT mit 5V-Versorgung.";
      return;
    }
    const savedClk = clkState;
    const clone = placed.map(b => ({ ...b, count: 0, prevInA: false }));
    const cOuts = clone.filter(b => b.type === "OUTPUT" && b.powered).sort((a,b) => a.row - b.row || a.col - b.col);
    const seen = [];
    for (let step = 0; step < 4; step++) {
      clkState = false; runSimulationOn(clone, true);
      clkState = true;  runSimulationOn(clone, true);
      seen.push((cOuts[0].inA ? 1 : 0) + (cOuts[1].inA ? 2 : 0));
    }
    clkState = savedClk;
    if (seen.join(",") !== "1,2,3,0") {
      gameFeedback.style.color = "#f87171";
      gameFeedback.textContent = "Zähler zählt noch nicht korrekt von 00 bis 11 durch (CLK → CNT → 2× OUT prüfen).";
      return;
    }
    markMissionSolved(m);
    return;
  }

  // Standard-Kombinatorik-Prüfung (alle 2^N Eingangskombinationen)
  const ins = placed.filter(b => b.type === "BUTTON" && b.powered).sort((a,b) => a.row - b.row || a.col - b.col);
  const outs = placed.filter(b => b.type === m.reqOutType && b.powered).sort((a,b) => a.row - b.row || a.col - b.col);
  if (ins.length !== m.reqIn) {
    gameFeedback.style.color = "#f59e0b";
    gameFeedback.textContent = `Benötigt werden genau ${m.reqIn} stromversorgte IN-Taster (aktuell: ${ins.length}).`;
    return;
  }
  if (outs.length !== m.reqOutCount) {
    const outLabel = m.reqOutType === "MOTOR" ? "MOT" : "OUT";
    gameFeedback.style.color = "#f59e0b";
    gameFeedback.textContent = `Benötigt werden genau ${m.reqOutCount} stromversorgte ${outLabel}-Module (aktuell: ${outs.length}).`;
    return;
  }

  const total = 1 << m.reqIn;
  for (let mask = 0; mask < total; mask++) {
    const clone = placed.map(b => ({ ...b }));
    const cIns = clone.filter(b => b.type === "BUTTON" && b.powered).sort((a,b) => a.row - b.row || a.col - b.col);
    const bits = [];
    cIns.forEach((ci, i) => {
      const bit = !!((mask >> (m.reqIn - 1 - i)) & 1);
      ci.state = bit;
      bits.push(bit);
    });
    runSimulationOn(clone, false);
    const cOuts = clone.filter(b => b.type === m.reqOutType && b.powered).sort((a,b) => a.row - b.row || a.col - b.col);
    const expected = m.expect(bits);
    for (let k = 0; k < expected.length; k++) {
      if (!!cOuts[k].inA !== !!expected[k]) {
        gameFeedback.style.color = "#f87171";
        gameFeedback.textContent = `Abweichung bei IN = [${bits.map(x=>x?1:0).join(", ")}]: Ausgang war ${cOuts.map(o=>o.inA?1:0).join(", ")} statt erwartet ${expected.map(x=>x?1:0).join(", ")}.`;
        return;
      }
    }
  }

  markMissionSolved(m);
}

let arenaActive = false;
function setMode(learning, arena = false) {
  gameActive = learning;
  arenaActive = arena;
  freeTab.classList.toggle("active", !learning && !arena);
  gameBtn.classList.toggle("active", learning);
  document.getElementById("arenaBtn")?.classList.toggle("active", arena);
  document.getElementById("arenaBar")?.classList.toggle("active", arena);
  if (!arena && typeof stopArenaTimers === "function") stopArenaTimers();
  if (learning) {
    showLearnHub();
  } else {
    learnSubMode = "free";
    for (const b of placed) b.blackboxMasked = false;
    document.body.classList.remove("hub-open", "overworld-open", "quiz-open");
    learnHubScreen?.classList.remove("active");
    overworldScreen?.classList.remove("active");
    gameBar.classList.remove("active");
    quizBar?.classList.remove("active");
    syncQuizToolbarLock();
    if (arena && typeof loadArenaGame === "function") loadArenaGame(arenaGameId);
    else { updateStatsAndPalette(); syncSimulation(true); }
  }
}
document.getElementById("hubPathCard")?.addEventListener("click", () => showLearningMap());
document.getElementById("hubTruthQuizCard")?.addEventListener("click", () => startTruthQuiz());
document.getElementById("hubBlackboxCard")?.addEventListener("click", () => startBlackboxQuiz());
document.getElementById("owBackToHubBtn")?.addEventListener("click", () => showLearnHub());
document.getElementById("quizBackToHubBtn")?.addEventListener("click", () => showLearnHub());
quizCheckBtn?.addEventListener("click", () => { if (learnSubMode === "truth_quiz") checkTruthQuiz(); });
quizNextBtn?.addEventListener("click", () => {
  if (learnSubMode === "truth_quiz") loadTruthQuizItem(truthQuizIdx + 1);
  else if (learnSubMode === "blackbox") loadBlackboxRound();
});
quizHintBtn?.addEventListener("click", () => {
  quizFeedback.style.color = "#93c5fd";
  if (learnSubMode === "truth_quiz") {
    quizFeedback.textContent = "Tipp: " + TRUTH_QUIZ_POOL[truthQuizIdx].hint;
  } else if (learnSubMode === "blackbox") {
    quizFeedback.textContent = "Tipp: Teste systematisch 0/0, 0/1, 1/0 und 1/1 — schon bei 0/0 erkennst du, ob es ein invertierendes Gatter (NAND/NOR/XNOR) ist!";
  }
});
document.getElementById("owStartBtn")?.addEventListener("click", () => enterMission(missionIdx));
document.getElementById("backToMapBtn")?.addEventListener("click", () => showLearningMap());
freeTab.addEventListener("click", () => setMode(false, false));
gameBtn.addEventListener("click", () => setMode(true, false));
document.getElementById("arenaBtn")?.addEventListener("click", () => setMode(false, true));

document.getElementById("gameCheckBtn").addEventListener("click", checkMission);
document.getElementById("gameHintBtn").addEventListener("click", () => {
  gameFeedback.style.color = "#93c5fd";
  gameFeedback.textContent = "Tipp: " + MISSIONS[missionIdx].hint;
});
document.getElementById("gameResetBtn").addEventListener("click", () => {
  pushHistory();
  loadMission(missionIdx, true);
  gameFeedback.style.color = "var(--muted)";
  gameFeedback.textContent = "Aufgabe zurückgesetzt — starte neu ab 5V-POWER.";
});
document.getElementById("gameResetAllBtn").addEventListener("click", () => {
  if (!solvedIds.size) return;
  if (!confirm("Gesamten Lernfortschritt (alle 14 Stationen) zurücksetzen?")) return;
  solvedIds.clear();
  try { localStorage.removeItem("lb_v2_solved_v2"); } catch (_) {}
  loadMission(missionIdx, true);
});
document.getElementById("gamePrevBtn").addEventListener("click", () => loadMission(missionIdx - 1, true));
document.getElementById("gameNextBtn").addEventListener("click", () => loadMission(missionIdx + 1, true));

// ============================================================================
// LIVE-OSZILLOSKOP (ZEITDIAGRAMM) + 100ms TIMER-ENGINE + LÖT-GUIDE MODAL
// ============================================================================
const scopeBtn = document.getElementById("scopeBtn");
const scopeCard = document.getElementById("scopeCard");
const scopeCanvas = document.getElementById("scopeCanvas");
const scopeCtx = scopeCanvas.getContext("2d");
let scopeOpen = false;
const scopeHistory = new Map(); // blockId -> [0/1, ...] (max 70 samples)

scopeBtn.addEventListener("click", () => {
  scopeOpen = !scopeOpen;
  scopeCard.classList.toggle("open", scopeOpen);
  scopeBtn.classList.toggle("active-tool", scopeOpen);
});

function sampleAndDrawScope() {
  if (!scopeOpen) return;
  const targets = placed
    .filter(b => b.powered && ["CLOCK", "BUTTON", "DELAY", "OUTPUT", "MOTOR"].includes(b.type))
    .slice(0, 4);
  const w = scopeCanvas.width, h = scopeCanvas.height;
  scopeCtx.clearRect(0, 0, w, h);

  // Rasterlinien
  scopeCtx.strokeStyle = "#1e293b";
  scopeCtx.lineWidth = 1;
  for (let x = 60; x < w; x += 30) {
    scopeCtx.beginPath(); scopeCtx.moveTo(x, 0); scopeCtx.lineTo(x, h); scopeCtx.stroke();
  }
  if (!targets.length) {
    scopeCtx.fillStyle = "#64748b";
    scopeCtx.font = "11px Segoe UI, sans-serif";
    scopeCtx.fillText("Platziere CLK, IN, TMR oder OUT um Signale live zu sehen...", 12, 56);
    return;
  }

  const colors = { CLOCK: "#4ade80", BUTTON: "#38bdf8", DELAY: "#f97316", OUTPUT: "#ff453a", BUZZER: "#facc15" };
  const rowH = h / targets.length;
  targets.forEach((b, idx) => {
    const val = (b.type === "OUTPUT" || b.type === "MOTOR") ? (b.inA ? 1 : 0) : (b.outVal ? 1 : 0);
    let hist = scopeHistory.get(b.id);
    if (!hist) { hist = []; scopeHistory.set(b.id, hist); }
    hist.push(val);
    if (hist.length > 75) hist.shift();

    const yBase = (idx + 1) * rowH - 6;
    const yHi = idx * rowH + 6;
    scopeCtx.fillStyle = colors[b.type] || "#fff";
    scopeCtx.font = "bold 10px monospace";
    scopeCtx.fillText(MODULE_DEFS[b.type].label, 6, (yBase + yHi) / 2 + 3);

    scopeCtx.strokeStyle = colors[b.type] || "#fff";
    scopeCtx.lineWidth = 2;
    scopeCtx.beginPath();
    const dx = (w - 54) / 75;
    for (let i = 0; i < hist.length; i++) {
      const x = 48 + i * dx;
      const y = hist[i] ? yHi : yBase;
      if (i === 0) scopeCtx.moveTo(x, y);
      else {
        const py = hist[i - 1] ? yHi : yBase;
        if (py !== y) scopeCtx.lineTo(x, py);
        scopeCtx.lineTo(x, y);
      }
    }
    scopeCtx.stroke();
  });
}

// 100ms Tick für echten 2.5s Timer (TMR) + Oszilloskop!
setInterval(() => {
  let dirty = false;
  for (const b of placed) {
    if (b.type !== "DELAY") continue;
    if (!b.powered) { if (b.timerLevel) { b.timerLevel = 0; dirty = true; } continue; }
    if (b.delayMode === "on") {
      // Einschaltverzögerung: lädt bei IN=1 auf 25 hoch, bei IN=0 sofort 0
      const next = b.inA ? Math.min(25, (b.timerLevel || 0) + 1) : 0;
      if (next !== b.timerLevel) { b.timerLevel = next; dirty = true; }
    } else {
      // Nachlauf-Timer (Treppenhaus): bei IN=1 voll (25), bei IN=0 zählt auf 0 runter
      const next = b.inA ? 25 : Math.max(0, (b.timerLevel || 0) - 1);
      if (next !== b.timerLevel) { b.timerLevel = next; dirty = true; }
    }
  }
  if (dirty) syncSimulation();
  sampleAndDrawScope();
}, 100);

// Versteckte Löt- & Schematik-Seite (nur via #loetplan, ?loetplan=1, Strg+Shift+L oder 3× Klick auf V2.0)
const hiddenBuildPage = document.getElementById("hiddenBuildPage");
const guideContent = document.getElementById("guideContent");
function renderHiddenBuildPage() {
  const counts = {};
  for (const b of placed) counts[b.type] = (counts[b.type] || 0) + 1;
  const rows = Object.entries(counts).map(([t, n]) => {
    const d = MODULE_DEFS[t];
    return `<tr><td><strong>${n}× ${d.label}</strong> (${d.h===2?'1×2':'1×1'})</td><td>${d.ic}</td><td>${d.f}F / ${d.m}M</td><td>${d.formula}</td></tr>`;
  }).join("");
  guideContent.innerHTML = rows
    ? `<table><tr><th>Modul</th><th>Bauteil / IC</th><th>Pogo-Pins</th><th>Funktion</th></tr>${rows}</table>`
    : `<p style="color:var(--muted);margin-top:8px;">Aktuell keine Module auf dem Board platziert.</p>`;
}
function openHiddenBuildPage() {
  renderHiddenBuildPage();
  hiddenBuildPage.classList.add("open");
}
function closeHiddenBuildPage() {
  hiddenBuildPage.classList.remove("open");
  if (location.hash === "#loetplan") history.replaceState(null, "", location.pathname + location.search);
}
function toggleHiddenBuildPage() {
  if (hiddenBuildPage.classList.contains("open")) closeHiddenBuildPage();
  else openHiddenBuildPage();
}
document.getElementById("closeGuideBtn").addEventListener("click", closeHiddenBuildPage);

let verClicks = 0, verClickTimer = null;
document.getElementById("brandVer").addEventListener("click", () => {
  verClicks++;
  clearTimeout(verClickTimer);
  if (verClicks >= 3) { verClicks = 0; openHiddenBuildPage(); return; }
  verClickTimer = setTimeout(() => { verClicks = 0; }, 900);
});

// ============================================================================
// VERSTECKTER INKLUSIONS-ERFAHRUNGSMODUS („Sehend testen“ · nur im 3×-Menü)
// ============================================================================
let demoVisionMode = "off"; // "off" | "lowvision" | "blind"
function setDemoVisionMode(mode) {
  demoVisionMode = mode || "off";
  document.body.classList.toggle("demo-lowvision", demoVisionMode === "lowvision");
  document.body.classList.toggle("demo-blind", demoVisionMode === "blind");
  document.querySelectorAll("#demoModeBtns .demo-mode-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.demo === demoVisionMode);
  });
  const banner = document.getElementById("demoExitBanner");
  const txt = document.getElementById("demoExitText");
  if (banner) banner.classList.toggle("active", demoVisionMode !== "off");
  if (txt) {
    txt.textContent = demoVisionMode === "blind"
      ? "Blind-Simulation aktiv · Pfeiltasten + Leertaste + Taste V (Vorlesen)"
      : "Sehbehinderung-Simulation aktiv";
  }
  if (demoVisionMode !== "off") {
    closeHiddenBuildPage();
    if (demoVisionMode === "blind" && typeof a11yState !== "undefined" && !a11yState.speech) {
      document.getElementById("a11ySpeechBtn")?.click();
    }
    if (typeof announceA11y === "function") {
      announceA11y(demoVisionMode === "blind"
        ? "Blind-Simulation gestartet. Nutze Pfeiltasten zum Navigieren, Leertaste zum Schalten, Taste V zum Vorlesen und Escape zum Beenden."
        : "Sehbehinderung-Simulation gestartet. Drücke Escape zum Beenden.");
    }
  } else if (typeof announceA11y === "function") {
    announceA11y("Inklusions-Demo beendet. Normale Ansicht wiederhergestellt.");
  }
}
document.querySelectorAll("#demoModeBtns .demo-mode-btn").forEach(btn => {
  btn.addEventListener("click", () => setDemoVisionMode(btn.dataset.demo));
});
document.getElementById("demoExitBtn")?.addEventListener("click", () => setDemoVisionMode("off"));
function checkHiddenRoute() {
  if (location.hash === "#loetplan" || new URLSearchParams(location.search).get("loetplan") === "1") {
    openHiddenBuildPage();
  } else if (location.hash === "#lernpfad") {
    setMode(true);
  }
}
window.addEventListener("hashchange", checkHiddenRoute);

initGrid();
initPalette();
// Mobile-Aktionsleiste & Bottom-Dock synchronisieren
const sidebarEl = document.getElementById("sidebar");
const drawerToggleBtn = document.getElementById("drawerToggleBtn");
if (drawerToggleBtn && sidebarEl) {
  drawerToggleBtn.addEventListener("click", () => {
    const exp = sidebarEl.classList.toggle("expanded");
    drawerToggleBtn.textContent = exp ? "Kleiner ▼" : "Alle ▲";
  });
}
const desktopPreset = document.getElementById("presetSelect");
const mobilePreset = document.getElementById("mobilePresetSelect");
if (mobilePreset && desktopPreset) {
  mobilePreset.innerHTML = desktopPreset.innerHTML;
  mobilePreset.addEventListener("change", () => {
    desktopPreset.value = mobilePreset.value;
    desktopPreset.dispatchEvent(new Event("change"));
  });
  desktopPreset.addEventListener("change", () => { mobilePreset.value = desktopPreset.value; });
}
document.getElementById("mobileEraseBtn")?.addEventListener("click", () => setEraseMode(!eraseMode));
document.getElementById("mobileUndoBtn")?.addEventListener("click", () => document.getElementById("undoBtn").click());
document.getElementById("mobileClearBtn")?.addEventListener("click", () => document.getElementById("clearBtn").click());

