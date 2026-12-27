// ============================================================================
// Logic-Blocks V2.0 — 03_core_engine.js
// Simulations-Kern: 5V-Power-BFS, 74HC/74LS-Logik-Engine & Wahrheitstabelle
// ============================================================================
// ============================================================================
// SIMULATION + ANIMIERTE SIGNALBRÜCKEN + LIVE-WAHRHEITSTABELLE
// ============================================================================
let lastLaserSegments = [];
let lastLaserSvgCache = "";
let lastLinksKeyCache = "";
let lastTruthSigCache = "";

function rgbMaskToHex(mask) {
  const m = mask & 7;
  const hc = typeof a11yState !== "undefined" && a11yState.hc;
  if (hc) {
    // Okabe-Ito farbenblinden-sichere Hochkontrast-Palette (keine Rot-Grün-Verwechslung!)
    if (m === 7) return "#ffffff"; // Weiß
    if (m === 3) return "#ffe600"; // R+G = Leuchtgelb
    if (m === 5) return "#c084fc"; // R+B = Violett
    if (m === 6) return "#2dd4bf"; // G+B = Türkis
    if (m === 1) return "#ff7a00"; // R   = Signal-Orange
    if (m === 2) return "#00b4ff"; // G   = Himmelblau
    if (m === 4) return "#ff4fd8"; // B   = Magenta-Pink
    return "#ff7a00";
  }
  if (m === 7) return "#f8fafc"; // R+G+B = Weiß
  if (m === 3) return "#fde047"; // R+G   = Gelb
  if (m === 5) return "#e879f9"; // R+B   = Magenta
  if (m === 6) return "#22d3ee"; // G+B   = Cyan
  if (m === 1) return "#ff3b30"; // R     = Rot
  if (m === 2) return "#22c55e"; // G     = Grün
  if (m === 4) return "#38bdf8"; // B     = Blau
  return "#ff3b30";
}

function rgbMaskToShortTag(mask) {
  const m = mask & 7;
  if (m === 7) return "W";
  if (m === 3) return "R+G";
  if (m === 5) return "R+B";
  if (m === 6) return "G+B";
  if (m === 1) return "R";
  if (m === 2) return "G";
  if (m === 4) return "B";
  return "";
}

function rgbMaskToName(mask) {
  const m = mask & 7;
  if (m === 7) return "Weiß (R+G+B)";
  if (m === 3) return "Gelb (R+G)";
  if (m === 5) return "Magenta (R+B)";
  if (m === 6) return "Cyan (G+B)";
  if (m === 1) return "Rot (650 nm)";
  if (m === 2) return "Grün (532 nm)";
  if (m === 4) return "Blau (450 nm)";
  return "Aus";
}

function traceLaserRays(arr) {
  for (const b of arr) { b.laserHit = false; b.laserColorMask = 0; }
  const segMap = new Map(); // Additiv-Mischung gleicher Segmente (R + G -> Gelb usw.)!
  const queue = [];
  const visited = new Set();
  const dirFromRot = (rot) => {
    const r = ((rot || 0) % 360 + 360) % 360;
    if (r === 90) return [0, 1];
    if (r === 180) return [-1, 0];
    if (r === 270) return [0, -1];
    return [1, 0];
  };
  const addSeg = (c1, r1, c2, r2, dx, dy, mask, returned, dot) => {
    const key = `${c1.toFixed(2)},${r1.toFixed(2)},${c2.toFixed(2)},${r2.toFixed(2)},${dx},${dy},${returned ? 1 : 0}`;
    const existing = segMap.get(key);
    if (existing) {
      existing.mask |= mask;
      existing.dot = existing.dot || dot;
    } else {
      segMap.set(key, { c1, r1, c2, r2, dx, dy, mask, returned, dot });
    }
  };

  for (const b of arr) {
    if ((b.type === "LASER" || b.type === "LIGHT") && b.powered && b.inA) {
      const [dx, dy] = dirFromRot(b.rot);
      const mask = (b.type === "LIGHT") ? 7 : 1; // LIGHT = R+G+B (7), LASER = Rot (1)
      queue.push({ col: b.col, row: b.row, dx, dy, steps: 0, fromLaser: true, mask, returned: false });
    }
  }
  let qi = 0;
  while (qi < queue.length) {
    const ray = queue[qi++];
    if (ray.steps > 28) continue;
    const key = `${ray.col},${ray.row},${ray.dx},${ray.dy},${ray.mask}`;
    if (visited.has(key)) continue;
    visited.add(key);

    let c = ray.col, r = ray.row;
    const startC = ray.fromLaser ? (c + ray.dx * 0.34) : c;
    const startR = ray.fromLaser ? (r + ray.dy * 0.34) : r;
    let steps = ray.steps;
    while (steps < 28) {
      c += ray.dx; r += ray.dy; steps++;
      if (c < 0 || c >= COLS || r < 0 || r >= ROWS) {
        addSeg(startC, startR, c - ray.dx * 0.5, r - ray.dy * 0.5, ray.dx, ray.dy, ray.mask, ray.returned, false);
        break;
      }
      const hit = cellOccupant(c, r, -1, arr);
      if (!hit) continue;
      if (hit.type === "MIRROR" || hit.type === "SPLITTER") {
        hit.laserHit = true;
        hit.laserColorMask = (hit.laserColorMask || 0) | ray.mask;
        addSeg(startC, startR, c, r, ray.dx, ray.dy, ray.mask, ray.returned, true);
        const diag = ((((hit.rot || 0) % 180) + 180) % 180) === 0; // true = '/', false = '\'
        const rdx = diag ? -ray.dy : ray.dy;
        const rdy = diag ? -ray.dx : ray.dx;
        queue.push({ col: c, row: r, dx: rdx, dy: rdy, steps, mask: ray.mask, returned: false });
        if (hit.type === "SPLITTER") {
          queue.push({ col: c, row: r, dx: ray.dx, dy: ray.dy, steps, mask: ray.mask, returned: false });
        }
        break;
      } else if (hit.type === "PRISMA") {
        hit.laserHit = true;
        hit.laserColorMask = (hit.laserColorMask || 0) | ray.mask;
        addSeg(startC, startR, c, r, ray.dx, ray.dy, ray.mask, ray.returned, true);
        // Physikalisch exakte Spektral-Zerlegung der enthaltenen RGB-Anteile!
        if (ray.mask === 1 || ray.mask === 2 || ray.mask === 4) {
          // Monochromatischer Strahl (z. B. 650nm Laser) bleibt einfarbig!
          queue.push({ col: c, row: r, dx: ray.dx, dy: ray.dy, steps, mask: ray.mask, returned: false });
        } else {
          if (ray.mask & 1) queue.push({ col: c, row: r, dx:  ray.dy, dy: -ray.dx, steps, mask: 1, returned: false }); // Rot (-90°)
          if (ray.mask & 2) queue.push({ col: c, row: r, dx:  ray.dx, dy:  ray.dy, steps, mask: 2, returned: false }); // Grün (geradeaus)
          if (ray.mask & 4) queue.push({ col: c, row: r, dx: -ray.dy, dy:  ray.dx, steps, mask: 4, returned: false }); // Blau (+90°)
        }
        break;
      } else if (hit.type === "UMKEHR") {
        hit.laserHit = true;
        hit.laserColorMask = (hit.laserColorMask || 0) | ray.mask;
        addSeg(startC, startR, c, r, ray.dx, ray.dy, ray.mask, ray.returned, true);
        queue.push({ col: c, row: r, dx: -ray.dx, dy: -ray.dy, steps, mask: ray.mask, returned: true });
        break;
      } else if (hit.type === "GATE") {
        if (hit.state) continue; // AUF -> Strahl geht sauber durch!
        hit.laserHit = true;
        hit.laserColorMask = (hit.laserColorMask || 0) | ray.mask;
        addSeg(startC, startR, c - ray.dx * 0.16, r - ray.dy * 0.16, ray.dx, ray.dy, ray.mask, ray.returned, true);
        break;
      } else if (hit.type === "STOP") {
        hit.laserHit = true;
        hit.laserColorMask = (hit.laserColorMask || 0) | ray.mask;
        addSeg(startC, startR, c - ray.dx * 0.15, r - ray.dy * 0.15, ray.dx, ray.dy, ray.mask, ray.returned, true);
        break;
      } else if (hit.type === "SENSOR") {
        hit.laserHit = true;
        hit.laserColorMask = (hit.laserColorMask || 0) | ray.mask;
        addSeg(startC, startR, c - ray.dx * 0.28, r - ray.dy * 0.28, ray.dx, ray.dy, ray.mask, ray.returned, true);
        break;
      } else {
        addSeg(startC, startR, c - ray.dx * 0.48, r - ray.dy * 0.48, ray.dx, ray.dy, ray.mask, ray.returned, true);
        break;
      }
    }
  }
  return Array.from(segMap.values());
}

function renderLaserBeams() {
  const layer = document.getElementById("laserLayer");
  if (!layer) return;
  if (!lastLaserSegments.length) {
    if (lastLaserSvgCache !== "") { layer.innerHTML = ""; lastLaserSvgCache = ""; }
    return;
  }
  const { cell, step } = getMetrics();
  const cx = (c) => c * step + cell / 2;
  const cy = (r) => r * step + cell / 2;
  let svg = "";
  let flowD = "";
  for (const s of lastLaserSegments) {
    const off = s.returned ? 8.0 : 0;
    const ox = -s.dy * off;
    const oy =  s.dx * off;
    const x1 = +(cx(s.c1) + ox).toFixed(1), y1 = +(cy(s.r1) + oy).toFixed(1);
    const x2 = +(cx(s.c2) + ox).toFixed(1), y2 = +(cy(s.r2) + oy).toFixed(1);
    const col = rgbMaskToHex(s.mask);
    const hc = typeof a11yState !== "undefined" && a11yState.hc;
    const dashAttr = hc ? (s.mask === 2 ? ' stroke-dasharray="10 5"' : (s.mask === 4 ? ' stroke-dasharray="4 5"' : "")) : "";
    svg += `<line class="laser-beam-glow" stroke="${col}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
    svg += `<line class="laser-beam-core" stroke="${col}"${dashAttr} x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
    flowD += `M${x1} ${y1}L${x2} ${y2}`;
    const len = Math.hypot(x2 - x1, y2 - y1);
    const ang = (Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI).toFixed(1);
    const arrowSpacing = Math.max(52, step * 0.9);
    const count = Math.max(1, Math.floor(len / arrowSpacing));
    for (let i = 1; i <= count; i++) {
      const frac = i / (count + 1);
      const mx = (x1 + (x2 - x1) * frac).toFixed(1);
      const my = (y1 + (y2 - y1) * frac).toFixed(1);
      svg += `<polygon points="-6,-4.5 6,0 -6,4.5 -3.5,0" fill="#ffffff" stroke="${col}" stroke-width="1.3" transform="translate(${mx},${my}) rotate(${ang})"/>`;
    }
    if (hc && len > 42) {
      const tag = rgbMaskToShortTag(s.mask);
      const bx = ((x1 + x2) / 2).toFixed(1);
      const by = ((y1 + y2) / 2 - 12).toFixed(1);
      if (tag) {
        svg += `<rect x="${Number(bx) - 13}" y="${Number(by) - 8}" width="26" height="14" rx="4" fill="#000000" stroke="${col}" stroke-width="1.4"/>`;
        svg += `<text x="${bx}" y="${Number(by) + 2.5}" fill="#ffffff" font-size="9.5" font-weight="800" text-anchor="middle" font-family="ui-monospace,Consolas,monospace">${tag}</text>`;
      }
    }
    if (s.dot) svg += `<circle class="laser-dot" fill="${col}" cx="${x2}" cy="${y2}" r="4.8"/>`;
  }
  if (flowD) svg += `<path class="laser-beam-flow" d="${flowD}"/>`;
  if (svg !== lastLaserSvgCache) {
    layer.innerHTML = svg;
    lastLaserSvgCache = svg;
  }
}

function runSimulationOn(arr, doAudioAndCount = true) {
  for (const b of arr) { b.powered = false; b.inA = false; b.inB = false; b.laserHit = false; }
  const portMap = new Map();
  for (const b of arr) portMap.set(b.id, getPortsFor(b.type, b.col, b.row, b.rot));

  const queue = [];
  for (const b of arr) { if (b.type === "POWER" || b.type === "SENSOR") { b.powered = true; queue.push(b); } }
  let qi = 0;
  while (qi < queue.length) {
    const cur = queue[qi++];
    const cp = portMap.get(cur.id);
    for (const m of cp.males) {
      const nb = cellOccupant(m.col + m.dx, m.row + m.dy, -1, arr);
      if (!nb || nb.powered) continue;
      if (portMap.get(nb.id).females.some(f => f.col === m.col + m.dx && f.row === m.row + m.dy && f.dx === -m.dx && f.dy === -m.dy)) {
        nb.powered = true; queue.push(nb);
      }
    }
    for (const f of cp.females) {
      const nb = cellOccupant(f.col + f.dx, f.row + f.dy, -1, arr);
      if (!nb || nb.powered) continue;
      if (portMap.get(nb.id).males.some(m => m.col === f.col + f.dx && m.row === f.row + f.dy && m.dx === -f.dx && m.dy === -f.dy)) {
        nb.powered = true; queue.push(nb);
      }
    }
  }

  function readInput(b, idx) {
    const f = portMap.get(b.id).females.find(x => x.idx === idx);
    if (!f) return false;
    const nb = cellOccupant(f.col + f.dx, f.row + f.dy, -1, arr);
    if (!nb || !nb.powered) return false;
    const m = portMap.get(nb.id).males.find(x => x.col === f.col + f.dx && x.row === f.row + f.dy && x.dx === -f.dx && x.dy === -f.dy);
    if (!m) return false;
    return (m.idx === 1 && nb.hasDualOut) ? !!nb.outValB : !!nb.outVal;
  }

  function evalComb(skipSeq = false) {
    for (const b of arr) {
      if (!b.powered) {
        b.outVal = false; b.outValB = false;
        if (b.type === "SR_FF") b.state = false;
        if (b.type === "COUNT") b.count = 0;
        continue;
      }
      if (skipSeq && (b.type === "COUNT" || b.type === "SR_FF")) continue;
      const sigA = readInput(b, 0);
      const sigB = readInput(b, 1);
      b.inA = sigA; b.inB = sigB;
      switch (b.type) {
        case "POWER":  b.outVal = false; break;
        case "BUTTON": b.outVal = !!b.state; break;
        case "CLOCK":  b.outVal = clkState; break;
        case "DELAY":
          // timerLevel: 0..25 (25 * 100ms = 2.5s), delayMode: 'off' (Nachlauf) oder 'on' (Einschaltverzögerung)
          if (b.timerLevel === undefined) b.timerLevel = 0;
          b.outVal = (b.delayMode === "on") ? (b.inA && b.timerLevel >= 25) : (b.inA || b.timerLevel > 0);
          break;
        case "SPLIT":  b.outVal = sigA; break;
        case "COUNT":
          b.hasDualOut = true;
          if (b.count === undefined) b.count = 0;
          b.outVal  = !!(b.count & 1);
          b.outValB = !!(b.count & 2);
          break;
        case "HA":
          b.hasDualOut = true;
          b.outVal  = sigA !== sigB;
          b.outValB = sigA && sigB;
          break;
        case "NOT":    b.outVal = !sigA; break;
        case "AND":    b.outVal = sigA && sigB; break;
        case "NAND":   b.outVal = !(sigA && sigB); break;
        case "OR":     b.outVal = sigA || sigB; break;
        case "NOR":    b.outVal = !(sigA || sigB); break;
        case "XOR":    b.outVal = sigA !== sigB; break;
        case "XNOR":   b.outVal = sigA === sigB; break;
        case "SR_FF":
          if (sigB) b.state = false;
          else if (sigA) b.state = true;
          b.outVal = !!b.state;
          break;
        case "SENSOR":
          b.outVal = !!b.laserHit;
          break;
        default: b.outVal = false;
      }
    }
  }
  // Pass 1: nur Kombinatorik ohne MEM/COUNT auswerten, damit LASER weiß ob er an ist!
  for (let i = 0; i < 6; i++) evalComb(true);
  const laserSegs = traceLaserRays(arr);
  if (doAudioAndCount) lastLaserSegments = laserSegs;
  // Pass 2: jetzt mit echten LDR-Laser-Treffern inkl. MEM & COUNT auswerten!
  for (let i = 0; i < 6; i++) evalComb(false);

  if (doAudioAndCount) {
    let changed = false;
    for (const b of arr) {
      if (b.type === "COUNT") {
        if (!b.powered) { b.prevInA = false; continue; }
        if (b.inA && !b.prevInA) {
          b.count = ((b.count || 0) + 1) & 3;
          b.outVal = !!(b.count & 1); b.outValB = !!(b.count & 2);
          changed = true;
        }
        b.prevInA = b.inA;
      }
    }
    if (changed) for (let i = 0; i < 6; i++) evalComb(true);

    let anyBeep = false;
    for (const b of arr) if (b.type === "MOTOR" && b.powered && b.inA && ((b.addon || activeMotorAddon) === "TICK" || (b.addon || activeMotorAddon) === "PULS")) { anyBeep = true; break; }
    setBuzzerAudio(anyBeep);
  }
  // Auto-Erkennung für LED/OUT-Ausgänge an HA (S / C) und CNT (Q0 / Q1)
  for (const b of arr) {
    b.autoOutTag = "";
    if (b.type === "OUTPUT" || b.type === "AMPEL" || b.type === "MOTOR") {
      const f = portMap.get(b.id)?.females?.[0];
      if (f) {
        const nb = cellOccupant(f.col + f.dx, f.row + f.dy, -1, arr);
        if (nb && (nb.type === "HA" || nb.type === "COUNT")) {
          const m = portMap.get(nb.id)?.males?.find(x => x.col === f.col + f.dx && x.row === f.row + f.dy && x.dx === -f.dx && x.dy === -f.dy);
          if (m) {
            if (nb.type === "HA") b.autoOutTag = (m.idx === 0) ? "S" : "C";
            else if (nb.type === "COUNT") b.autoOutTag = (m.idx === 0) ? "Q0" : "Q1";
          }
        }
      }
    }
  }
  return portMap;
}

function getOutputLabel(o, allBlocks, idx, totalOuts) {
  if (o.autoOutTag === "S") return "S (Summe · oben)";
  if (o.autoOutTag === "C") return "C (Übertrag · unten)";
  if (o.autoOutTag === "Q0") return "Q0 (1er)";
  if (o.autoOutTag === "Q1") return "Q1 (2er)";
  if (o.type === "MOTOR") return "MOT";
  if (o.type === "AMPEL") return "AMP";
  return totalOuts > 1 ? `OUT ${idx + 1}` : "OUT";
}

function renderLinkBridges(portMap) {
  const { cell, gap, step } = getMetrics();
  const fragParts = [];
  for (const b of placed) {
    if (!b.powered) continue;
    const cp = portMap.get(b.id);
    for (const m of cp.males) {
      const nb = cellOccupant(m.col + m.dx, m.row + m.dy);
      if (!nb || !nb.powered) continue;
      const np = portMap.get(nb.id);
      if (!np.females.some(f => f.col === m.col + m.dx && f.row === m.row + m.dy && f.dx === -m.dx && f.dy === -m.dy)) continue;
      const sig = (m.idx === 1 && b.hasDualOut) ? b.outValB : b.outVal;
      if (m.dx !== 0) {
        const seamX = (m.dx > 0 ? (m.col + 1) : m.col) * step - gap;
        fragParts.push(`<div class="link-bridge${sig ? ' high' : ''}" style="left:${seamX - 2}px;top:${m.row * step + cell / 2 - 5}px;width:${gap + 4}px;height:10px"></div>`);
      } else {
        const seamY = (m.dy > 0 ? (m.row + 1) : m.row) * step - gap;
        fragParts.push(`<div class="link-bridge${sig ? ' high' : ''}" style="left:${m.col * step + cell / 2 - 5}px;top:${seamY - 2}px;width:10px;height:${gap + 4}px"></div>`);
      }
    }
  }
  const html = fragParts.join("");
  if (html !== lastLinksKeyCache) {
    linksLayer.innerHTML = html;
    lastLinksKeyCache = html;
  }
}

function renderTruthTable() {
  if (typeof quizHideTruthTable === "function" && quizHideTruthTable()) {
    if (lastTruthSigCache !== "HIDE") { truthCard.style.display = "none"; lastTruthSigCache = "HIDE"; }
    return;
  }
  const ins = placed.filter(b => (b.type === "BUTTON" && b.powered) || b.type === "GATE").sort((a,b) => a.row - b.row || a.col - b.col);
  const outs = placed.filter(b => (b.type === "OUTPUT" || b.type === "AMPEL" || b.type === "MOTOR") && b.powered).sort((a,b) => a.row - b.row || a.col - b.col);
  const hasSeq = placed.some(b => (b.type === "CLOCK" || b.type === "COUNT" || b.type === "SR_FF") && b.powered);
  if (ins.length === 0 || outs.length === 0 || ins.length > 3 || hasSeq) {
    if (lastTruthSigCache !== "HIDE") { truthCard.style.display = "none"; lastTruthSigCache = "HIDE"; }
    return;
  }
  const sig = placed.map(b => `${b.type}:${b.col},${b.row},${b.rot || 0},${b.state ? 1 : 0}`).join("|");
  if (sig === lastTruthSigCache) return;
  lastTruthSigCache = sig;
  truthCard.style.display = "block";
  const rows = 1 << ins.length;
  const gateCount = ins.filter(x => x.type === "GATE").length;
  const btnCount = ins.filter(x => x.type === "BUTTON").length;
  let gIdx = 0, bIdx = 0;
  let html = `<table class="truth-table"><tr>`;
  ins.forEach(inp => {
    if (inp.type === "GATE") { gIdx++; html += `<th>${gateCount > 1 ? "TOR " + gIdx : "TOR"}</th>`; }
    else { bIdx++; html += `<th>${btnCount > 1 ? "IN " + bIdx : "IN"}</th>`; }
  });
  outs.forEach((o, i) => {
    html += `<th>${getOutputLabel(o, placed, i, outs.length)}</th>`;
  });
  html += `</tr>`;

  for (let mask = 0; mask < rows; mask++) {
    const clone = placed.map(b => ({ ...b }));
    const cIns = clone.filter(b => (b.type === "BUTTON" && b.powered) || b.type === "GATE").sort((a,b) => a.row - b.row || a.col - b.col);
    let isCur = true;
    cIns.forEach((ci, idx) => {
      const bit = !!((mask >> (ins.length - 1 - idx)) & 1);
      ci.state = bit;
      if (bit !== !!ins[idx].state) isCur = false;
    });
    runSimulationOn(clone, false);
    const cOuts = clone.filter(b => (b.type === "OUTPUT" || b.type === "AMPEL" || b.type === "MOTOR") && b.powered).sort((a,b) => a.row - b.row || a.col - b.col);
    html += `<tr class="${isCur ? 'cur-row' : ''}">`;
    cIns.forEach(ci => { html += `<td class="${ci.state ? 'hi' : ''}">${ci.state ? 1 : 0}</td>`; });
    cOuts.forEach(co => { html += `<td class="${co.inA ? 'hi' : ''}">${co.inA ? 1 : 0}</td>`; });
    html += `</tr>`;
  }
  html += `</table>`;
  truthWrap.innerHTML = html;
}

function showInspector(b) {
  if (!b) return;
  if (b.blackboxMasked) {
    inspectorBody.innerHTML = `<strong>BLACKBOX (?)</strong> · Unbekanntes 2-Eingangs-Gatter<br/>Schalte die beiden IN-Taster auf dem Board durch und finde heraus, welches Gatter hier steckt.`;
    return;
  }
  const d = MODULE_DEFS[b.type];
  const isPassiveOpt = (b.type === "MIRROR" || b.type === "SPLITTER" || b.type === "PRISMA" || b.type === "UMKEHR" || b.type === "GATE" || b.type === "STOP");
  const pwr = isPassiveOpt
    ? `<span class="ok">Passiv (kein Strom nötig)</span>`
    : (b.type === "SENSOR"
      ? `<span class="ok">5V (Empfänger-Insel)</span>`
      : (b.powered ? `<span class="ok">5V OK</span>` : `<span class="warn">Kein Strom</span>`));
  const colorTxt = b.laserColorMask ? rgbMaskToName(b.laserColorMask) : "Kein Strahl";
  const io = (b.type === "MIRROR" || b.type === "SPLITTER")
    ? `Ausrichtung: <strong>${(((b.rot || 0) % 180) === 0) ? "45° (/)" : "135° (\\)"}</strong> · Licht: <strong>${colorTxt}</strong>`
    : (b.type === "GATE")
      ? `Zustand: <strong>${b.state ? "AUF (Strahl frei)" : "ZU (blockiert)"}</strong> (Klick schaltet)`
      : (b.type === "STOP" || b.type === "UMKEHR" || b.type === "PRISMA")
        ? `Licht: <strong>${colorTxt}</strong>`
        : (b.type === "SENSOR")
          ? `Licht: <strong>${colorTxt}</strong> · OUT: <strong>${b.outVal ? 1 : 0}</strong>`
          : (b.type === "MOTOR")
            ? `Status: <strong>${(b.powered && b.inA) ? "LÄUFT (5V · ~140 mA)" : "AUS (0 mA)"}</strong>`
            : (b.type === "AMPEL")
              ? `Anzeige: <strong>${!b.powered ? "AUS" : (b.inA ? "GRÜN (1 · 18 mA)" : "ROT (0 · 18 mA)")}</strong>`
              : (b.hasDualOut
                ? `OUT oben: <strong>${b.outVal ? 1 : 0}</strong> · unten: <strong>${b.outValB ? 1 : 0}</strong>`
                : (d.m > 0 ? `OUT: <strong>${b.outVal ? 1 : 0}</strong>` : `IN: <strong>${b.inA ? 1 : 0}</strong>`));
  inspectorBody.innerHTML = `
    <strong>${d.label} (${d.name})</strong> · IC: <strong>${d.ic}</strong> · ${pwr}<br/>
    Funktion: ${d.formula} · ${io}
  `;
}

