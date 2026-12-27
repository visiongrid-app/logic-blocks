// ============================================================================
// Logic-Blocks V2.0 — 01_hal_hardware.js
// HAL (Hardware Abstraction Layer): Modul-Definitionen & Grid-Zustand
// ============================================================================
// ============================================================================
// EXAKTES REALES INVENTAR (18 Blöcke -> EXAKT 25 Female / 25 Male = 25 Paare!)
// ============================================================================
const MODULE_DEFS = {
  POWER:  { label: "5V",    sub: "USB-C",   name: "POWER",   h: 1, max: 1, f: 0, m: 1, desc: "USB-C 5V",      ic: "USB-C Breakout", formula: "Liefert +5V & GND" },
  BUTTON: { label: "IN",    sub: "TOUCH",   name: "BUTTON",  h: 1, max: 2, f: 1, m: 1, desc: "TTP223 Toggle", ic: "TTP223 (Toggle)", formula: "Schalter 0 / 1" },
  CLOCK:  { label: "CLK",   sub: "1 Hz",    name: "CLOCK",   h: 1, max: 1, f: 1, m: 1, desc: "74HC14 1Hz",    ic: "74HC14 + RC",    formula: "Rechtecktakt 0/1" },
  OUTPUT:   { label: "OUT",   sub: "LED",     name: "OUTPUT",  h: 1, max: 2, f: 1, m: 0, desc: "5mm LED",             ic: "5-mm Flat-LED",     formula: "Leuchtet bei 1" },
  AMPEL:    { label: "AMP",   sub: "ROT/GRN", name: "AMPEL",   h: 1, max: 1, f: 1, m: 0, desc: "Ampel 0=Rot 1=Grün",  ic: "Dual-LED + 74HC04", formula: "Rot bei 0, Grün bei 1" },

  NOT:      { label: "NOT",   sub: "!A",      name: "NOT",     h: 1, max: 1, f: 1, m: 1, desc: "74HC04",              ic: "74HC04",            formula: "Q = !A (Invertiert)" },
  AND:      { label: "AND",   sub: "A & B",   name: "AND",     h: 2, max: 1, f: 2, m: 2, desc: "74HC08",              ic: "74HC08",            formula: "Q = A & B (Beide 1)" },
  NAND:     { label: "NAND",  sub: "!(A&B)",  name: "NAND",    h: 2, max: 1, f: 2, m: 2, desc: "74HC00",              ic: "74HC00",            formula: "Q = !(A & B)" },
  OR:       { label: "OR",    sub: "A + B",   name: "OR",      h: 2, max: 1, f: 2, m: 2, desc: "74HC32",              ic: "74HC32",            formula: "Q = A + B (Mind. 1)" },
  NOR:      { label: "NOR",   sub: "!(A+B)",  name: "NOR",     h: 2, max: 1, f: 2, m: 2, desc: "74HC02",              ic: "74HC02",            formula: "Q = !(A + B)" },
  XOR:      { label: "XOR",   sub: "A != B",  name: "XOR",     h: 2, max: 1, f: 2, m: 2, desc: "74HC00 (4x)",         ic: "74HC00 (4× NAND)",  formula: "Q = A != B (Ungleich)" },
  XNOR:     { label: "XNOR",  sub: "A = B",   name: "XNOR",    h: 2, max: 1, f: 2, m: 2, desc: "74LS86+HC04",         ic: "74LS86 + 74HC04",   formula: "Q = A == B (Gleich)" },
  HA:       { label: "HA",    sub: "1+1=10",  name: "HALBADD", h: 2, max: 1, f: 2, m: 2, desc: "LS86+HC08 S/C",       ic: "74LS86 + 74HC08",   formula: "S = A⊕B (oben), C = A&B (unten)" },
  COUNT:    { label: "CNT",   sub: "00..11",  name: "COUNT",   h: 2, max: 1, f: 1, m: 2, desc: "74LS90 Zähler",       ic: "74LS90",            formula: "2-Bit Binärzähler Q0/Q1" },
  SR_FF:    { label: "MEM",   sub: "S=AN R=0",name: "SR-FF",   h: 2, max: 1, f: 2, m: 2, desc: "74HC00 RAM",          ic: "74HC00 (SR-Latch)", formula: "S=1 speichert, R=1 löscht" },
  SPLIT:    { label: "SPLIT", sub: "1 -> 2",  name: "SPLIT",   h: 2, max: 1, f: 1, m: 2, desc: "1→2 Verteiler",       ic: "Passiv (Kabel)",    formula: "Teilt 1 Signal auf 2 Ausgänge" },
  MOTOR:    { label: "MOT",   sub: "AKUSTIK", name: "MOTOR",   h: 1, max: 1, f: 1, m: 0, desc: "Akustik & Vibration", ic: "GA12-N20 + BSS138", formula: "Mechanischer Klacker & Vibrations-Summer (Ton + Haptik)" },
  LASER:    { label: "LSR",   sub: "650nm",   name: "LASER",   h: 1, max: 1, f: 1, m: 0, desc: "650 nm Laser",        ic: "5V Laserdiode",     formula: "Sendet roten Laserstrahl bei IN = 1" },
  LIGHT:    { label: "WHT",   sub: "WEISS",   name: "LICHT",   h: 1, max: 1, f: 1, m: 0, desc: "Weißlicht-LED",       ic: "5mm Weiß-LED+Linse",formula: "Weißer Lichtstrahl (spaltet am Prisma in RGB!)" },
  MIRROR:   { label: "SPG",   sub: "45°",     name: "SPIEGEL", h: 1, max: 3, f: 0, m: 0, desc: "45°-Spiegel",         ic: "Passiv (Spiegel)",  formula: "Lenkt Laserstrahl um 90° um (Klick dreht)" },
  SPLITTER: { label: "STR",   sub: "50/50",   name: "TEILER",  h: 1, max: 1, f: 0, m: 0, desc: "Strahlteiler",        ic: "Passiv (50/50)",    formula: "Teilt Laser: geradeaus + 90° (Klick dreht)" },
  PRISMA:   { label: "PRI",   sub: "RGB",     name: "PRISMA",  h: 1, max: 1, f: 0, m: 0, desc: "RGB-Prisma",          ic: "Passiv (60°-Prisma)", formula: "Spaltet weißes Licht (WHT) in Rot, Grün & Blau!" },
  UMKEHR:   { label: "180°",  sub: "UMKEHR",  name: "UMKEHR",  h: 1, max: 1, f: 0, m: 0, desc: "180°-Umkehrspiegel",  ic: "Passiv (Prisma)",   formula: "Schickt den Laserstrahl 180° zurück" },
  GATE:     { label: "TOR",   sub: "BLENDE",  name: "BLENDE",  h: 1, max: 2, f: 0, m: 0, desc: "Optische Blende",     ic: "Passiv (Schieber)", formula: "Klick öffnet / schließt den Laserstrahl" },
  STOP:     { label: "STOP",  sub: "FÄNGER",  name: "FÄNGER",  h: 1, max: 2, f: 0, m: 0, desc: "Strahlfänger",        ic: "Passiv (Absorber)", formula: "Fängt den Laserstrahl sicher ab (Sicherheit)" },
  SENSOR:   { label: "LDR",   sub: "OPTIK",   name: "SENSOR",  h: 1, max: 2, f: 1, m: 1, desc: "Laser-Empfänger",     ic: "GL5528 + 74HC14",   formula: "OUT = 1 sobald Licht/Laser trifft" },
};

const PALETTE_CATEGORIES = [
  { title: "Strom & Eingänge",  types: ["POWER", "BUTTON", "CLOCK"] },
  { title: "Ausgänge",          types: ["OUTPUT", "AMPEL", "MOTOR"] },
  { title: "Optik & Laser",     types: ["LASER", "LIGHT", "MIRROR", "SPLITTER", "PRISMA", "UMKEHR", "GATE", "STOP", "SENSOR"] },
  { title: "Logik-Gatter",      types: ["NOT", "AND", "NAND", "OR", "NOR", "XOR", "XNOR"] },
  { title: "Spezial & Routing", types: ["HA", "COUNT", "SR_FF", "SPLIT"] },
];

const MOTOR_ADDONS = [
  { id: "TICK", icon: "🔊", name: "AKUSTIK", cat: "Akustik & Vibration", desc: "Mechanischer Klacker & Vibrations-Summer (Ton + Haptik)" },
];
let activeMotorAddon = "TICK";
function getAddonInfo() { return MOTOR_ADDONS[0]; }
function setActiveMotorAddon() { activeMotorAddon = "TICK"; }

const COLS = 11, ROWS = 5;
let selectedType = null; // null = ✋ Bewegen-Modus! (Kein blockierendes festes Auswählen!)
let preferredRot = 0;
let eraseMode = false;
let placed = [];
let nextId = 1;
let clkState = false;
let soundEnabled = true;
let clkMs = 600;
let clkTimer = null;

// Undo / Redo Stack
const undoStack = [];
const redoStack = [];
function snapshot() {
  return JSON.stringify(placed.map(b => ({
    type: b.type, col: b.col, row: b.row, rot: b.rot || 0, state: !!b.state, count: b.count || 0
  })));
}
function pushHistory() {
  undoStack.push(snapshot());
  if (undoStack.length > 40) undoStack.shift();
  redoStack.length = 0;
  updateHistoryBtns();
}
function restoreSnap(str) {
  const arr = JSON.parse(str);
  placed = arr
    .filter(item => item && MODULE_DEFS[item.type])
    .map(item => ({
      id: nextId++, type: item.type, col: item.col, row: item.row, rot: item.rot || 0,
      state: !!item.state, count: item.count || 0, powered: false, inA: false, inB: false, outVal: false, outValB: false
    }));
  syncAll();
}
function updateHistoryBtns() {
  document.getElementById("undoBtn").disabled = undoStack.length === 0;
  document.getElementById("redoBtn").disabled = redoStack.length === 0;
}

// DOM-Caches
const gridEl = document.getElementById("grid");
const linksLayer = document.getElementById("linksLayer");
const ghostEl = document.getElementById("ghost");
const paletteEl = document.getElementById("palette");
const workspaceEl = document.getElementById("workspace");
const dragFloatEl = document.getElementById("dragFloat");
const statBlocks = document.getElementById("statBlocks");
const statF = document.getElementById("statF");
const statM = document.getElementById("statM");
const powerStatus = document.getElementById("powerStatus");
const inspectorBody = document.getElementById("inspectorBody");
const truthCard = document.getElementById("truthCard");
const truthWrap = document.getElementById("truthWrap");
const presetInfoEl = document.getElementById("presetInfo");
const placeBannerEl = document.getElementById("placeBanner");
const placeBannerText = document.getElementById("placeBannerText");
const moveBtn = document.getElementById("moveBtn");
const eraseBtn = document.getElementById("eraseBtn");
let touchSelectedId = null;

function setTouchSelected(id) {
  touchSelectedId = id;
  for (const [bid, entry] of blockNodes.entries()) {
    entry.el.classList.toggle("touch-selected", bid === id);
  }
}
document.getElementById("cancelPlaceBtn").addEventListener("click", () => {
  selectedType = null; hideGhost(); updateStatsAndPalette();
});

const paletteNodes = new Map();
const blockNodes = new Map();

function getMetrics() {
  const firstCell = gridEl.querySelector(".cell");
  const cell = firstCell ? firstCell.getBoundingClientRect().width : 58;
  const gap = parseFloat(getComputedStyle(gridEl).gap) || 4;
  return { cell, gap, step: cell + gap };
}

