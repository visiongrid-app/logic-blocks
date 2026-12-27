// ============================================================================
// Logic-Blocks V2.0 — 04_ui_board.js
// UI & Board-Layer: Block-DOM, Drag-&-Drop, Magnet-Snap, Palette & Industrie-4.0-Presets
// ============================================================================
// ============================================================================
// SCHNELLES INKREMENTELLES RENDERING
// ============================================================================
function createBlockDOM(b) {
  const def = MODULE_DEFS[b.type];
  const el = document.createElement("div");
  el.className = "block snap-anim";
  el.tabIndex = 0;
  el.setAttribute("role", "button");
  el.setAttribute("aria-label", `${def.label} (${def.desc})`);

  const inner = document.createElement("div");
  inner.className = "block-inner";
  inner.innerHTML = buildBlockSVG(b.type, b.addon);
  el.appendChild(inner);

  const stateBadge = document.createElement("span");
  stateBadge.className = "a11y-state-badge";
  stateBadge.setAttribute("aria-hidden", "true");
  stateBadge.textContent = "0";
  el.appendChild(stateBadge);

  const rotBtn = document.createElement("button");
  rotBtn.className = "rot-btn";
  rotBtn.textContent = "↻";
  rotBtn.title = "Um 90° drehen (Taste R)";
  rotBtn.addEventListener("pointerdown", (e) => e.stopPropagation());
  rotBtn.addEventListener("click", (e) => { e.stopPropagation(); rotateBlock(b); });
  el.appendChild(rotBtn);

  const del = document.createElement("button");
  del.className = "del-btn";
  del.textContent = "×";
  del.title = "Baustein entfernen";
  del.addEventListener("pointerdown", (e) => e.stopPropagation());
  del.addEventListener("click", (e) => { e.stopPropagation(); removeBlock(b.id); });
  el.appendChild(del);

  const xrayBtn = document.createElement("button");
  xrayBtn.className = "xray-btn";
  xrayBtn.textContent = "🔍";
  xrayBtn.title = "Ins Gehäuse schauen (Animation)";
  xrayBtn.addEventListener("pointerdown", (e) => e.stopPropagation());
  xrayBtn.addEventListener("click", (e) => { e.stopPropagation(); openXrayModal(b.type, b); });
  el.appendChild(xrayBtn);

  const rotBadge = document.createElement("button");
  rotBadge.type = "button";
  rotBadge.className = "block-rot-btn";
  rotBadge.textContent = "↻";
  rotBadge.title = "Um 90° drehen (Taste R)";
  rotBadge.addEventListener("pointerdown", (e) => e.stopPropagation());
  rotBadge.addEventListener("click", (e) => {
    e.stopPropagation();
    lastSelectedBlockId = b.id;
    if (b.type === "MIRROR" || b.type === "SPLITTER") {
      b.rot = ((b.rot || 0) + 90) % 360;
      const en = blockNodes.get(b.id);
      if (en) positionBlockDOM(b, en);
      playSnapClick(true);
      syncSimulation(); showInspector(b);
    } else {
      rotateBlock(b);
    }
  });
  el.appendChild(rotBadge);

  const dotsL = [], dotsR = [];
  for (let i = 0; i < def.f; i++) {
    const d = document.createElement("div");
    d.className = "pogo-dot left";
    inner.appendChild(d); dotsL.push(d);
  }
  for (let i = 0; i < def.m; i++) {
    const d = document.createElement("div");
    d.className = "pogo-dot right";
    inner.appendChild(d); dotsR.push(d);
  }

  const refs = {};
  inner.querySelectorAll("[data-k]").forEach(n => { refs[n.dataset.k] = n; });

  el.addEventListener("mouseenter", () => showInspector(b));
  el.addEventListener("pointerdown", (e) => {
    if (e.button === 2) return;
    e.preventDefault();
    e.stopPropagation();
    lastSelectedBlockId = b.id;
    showInspector(b);
    if (eraseMode) { removeBlock(b.id); return; }
    startDrag({ kind: "move", block: b, type: b.type, startX: e.clientX, startY: e.clientY });
  });
  el.addEventListener("contextmenu", (e) => {
    e.preventDefault(); e.stopPropagation();
    removeBlock(b.id);
  });
  el.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      showInspector(b);
      if (b.type === "BUTTON" && b.powered) {
        b.state = !b.state;
        syncSimulation();
        announceA11y(b.state ? "Eingang eingeschaltet, Wert 1" : "Eingang ausgeschaltet, Wert 0");
      } else if (b.type === "GATE") {
        b.state = !b.state;
        playSnapClick(true);
        syncSimulation();
        announceA11y(b.state ? "Blende geöffnet" : "Blende geschlossen");
      } else if (b.type === "MIRROR" || b.type === "SPLITTER") {
        b.rot = ((b.rot || 0) + 90) % 360;
        const en = blockNodes.get(b.id);
        if (en) positionBlockDOM(b, en);
        playSnapClick(true);
        syncSimulation();
        announceA11y("Spiegel gedreht");
      } else {
        announceA11y(describeBlockState(b));
      }
    } else if (e.key === "r" || e.key === "R") {
      e.preventDefault(); rotateBlock(b);
    } else if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault(); removeBlock(b.id);
    }
  });

  gridEl.appendChild(el);
  const entry = { el, inner, dotsL, dotsR, refs, stateBadge };
  blockNodes.set(b.id, entry);
  positionBlockDOM(b, entry);
  return entry;
}

function rotateBlock(b) {
  const curRot = b.rot || 0;
  for (let step = 1; step <= 3; step++) {
    const nr = (curRot + step * 90) % 360;
    const { bw, bh } = getDims(b.type, nr);
    const nc = Math.max(0, Math.min(COLS - bw, b.col));
    const nrw = Math.max(0, Math.min(ROWS - bh, b.row));
    if (canPlace(b.type, nc, nrw, nr, b.id)) {
      pushHistory();
      b.col = nc; b.row = nrw; b.rot = nr;
      playSnapClick(true);
      syncAll();
      return;
    }
  }
}

function positionBlockDOM(b, entry) {
  const { cell, gap, step } = getMetrics();
  const h = MODULE_DEFS[b.type].h;
  const rot = b.rot || 0;
  const { bw, bh } = getDims(b.type, rot);
  entry.el.style.left = (b.col * step) + "px";
  entry.el.style.top = (b.row * step) + "px";
  entry.el.style.width = (bw * cell + (bw - 1) * gap) + "px";
  entry.el.style.height = (bh * cell + (bh - 1) * gap) + "px";

  entry.inner.style.width = cell + "px";
  entry.inner.style.height = (h * cell + (h - 1) * gap) + "px";
  entry.inner.style.transform = `translate(-50%, -50%) rotate(${rot}deg)`;

  for (let i = 0; i < entry.dotsL.length; i++) entry.dotsL[i].style.top = (i * step + cell / 2) + "px";
  for (let i = 0; i < entry.dotsR.length; i++) entry.dotsR[i].style.top = (i * step + cell / 2) + "px";
}

function updateBlockVisuals(b) {
  const entry = blockNodes.get(b.id);
  if (!entry) return;
  const { el, dotsL, dotsR, refs } = entry;
  const isPassiveOpt = (b.type === "MIRROR" || b.type === "SPLITTER" || b.type === "PRISMA" || b.type === "UMKEHR" || b.type === "GATE" || b.type === "STOP");
  el.classList.toggle("powered", b.powered || isPassiveOpt);
  el.classList.toggle("unpowered", !b.powered && !isPassiveOpt);
  el.classList.toggle("block-blackbox", !!b.blackboxMasked);

  const col = "#f4f6fa";
  const hc = typeof a11yState !== "undefined" && a11yState.hc;
  const red = hc ? "#38bdf8" : "#ff6b6b";
  const glowRed = hc ? "#fbbf24" : "#ff3b30";
  if (b.type === "BUTTON") {
    const on = b.powered && b.state;
    refs.ring.setAttribute("stroke", on ? glowRed : col);
    refs.ring.setAttribute("fill", on ? "rgba(255,59,48,0.18)" : "none");
    refs.glow.setAttribute("opacity", on ? "0.38" : "0");
    refs.out.setAttribute("stroke", on ? red : col);
    if (refs.botLbl) {
      refs.botLbl.textContent = b.tag || MODULE_DEFS.BUTTON.sub;
      refs.botLbl.setAttribute("fill", b.tag ? "#fde047" : "#cbd5e1");
    }
  } else if (b.type === "MOTOR") {
    const on = !!(b.powered && b.inA);
    const ad = b.addon || activeMotorAddon || "TICK";
    if (refs.inA) refs.inA.setAttribute("stroke", on ? red : col);
    if (refs.mGlow) refs.mGlow.setAttribute("opacity", on ? "0.24" : "0");
    const runCls = (ad === "FAN") ? "run-fast" : "run";
    if (refs.anim1) {
      refs.anim1.classList.remove("run", "run-fast");
      if (on) refs.anim1.classList.add(runCls);
    }
    if (refs.anim2) refs.anim2.classList.toggle("run", on);
    if (refs.anim3) refs.anim3.classList.toggle("run", on);
    if (refs.botLbl) {
      refs.botLbl.textContent = b.tag || ad;
      refs.botLbl.setAttribute("fill", on ? "#4ade80" : "#fde047");
    }
  } else if (b.type === "MIRROR" || b.type === "SPLITTER") {
    const isDiag = ((((b.rot || 0) % 180) + 180) % 180) === 0;
    if (refs.optRot) refs.optRot.style.transform = `rotate(${isDiag ? 0 : 90}deg)`;
    if (refs.botLbl) refs.botLbl.textContent = (b.type === "MIRROR") ? (isDiag ? "45° /" : "135° \\") : (isDiag ? "50/50 /" : "50/50 \\");
    entry.inner.style.transform = "translate(-50%, -50%)";
  } else if (b.type === "LASER") {
    const on = !!(b.powered && b.inA);
    if (refs.inA) refs.inA.setAttribute("stroke", on ? red : col);
    if (refs.lsrGlow) refs.lsrGlow.setAttribute("opacity", on ? "0.45" : "0");
    if (refs.lsrDot) refs.lsrDot.setAttribute("fill", on ? "#ff3b30" : "#7f1d1d");
    if (refs.lsrStub) refs.lsrStub.setAttribute("opacity", on ? "1" : "0");
    const r = ((b.rot || 0) % 360 + 360) % 360;
    if (refs.uprightTop) refs.uprightTop.setAttribute("transform", `rotate(${-r} 50 14)`);
    if (refs.uprightBot) refs.uprightBot.setAttribute("transform", `rotate(${-r} 50 89)`);
  } else if (b.type === "LIGHT") {
    const on = !!(b.powered && b.inA);
    if (refs.inA) refs.inA.setAttribute("stroke", on ? red : col);
    if (refs.whtGlow) refs.whtGlow.setAttribute("opacity", on ? "0.52" : "0");
    if (refs.whtDot) refs.whtDot.setAttribute("fill", on ? "#ffffff" : "#475569");
    if (refs.whtStub) refs.whtStub.setAttribute("opacity", on ? "1" : "0");
    const r = ((b.rot || 0) % 360 + 360) % 360;
    if (refs.uprightTop) refs.uprightTop.setAttribute("transform", `rotate(${-r} 50 14)`);
    if (refs.uprightBot) refs.uprightBot.setAttribute("transform", `rotate(${-r} 50 89)`);
  } else if (b.type === "SENSOR") {
    const hit = !!(b.powered && b.laserHit);
    const hCol = hit ? rgbMaskToHex(b.laserColorMask || 1) : "#334155";
    if (refs.ldrGlow) { refs.ldrGlow.setAttribute("fill", hCol); refs.ldrGlow.setAttribute("opacity", hit ? "0.45" : "0"); }
    if (refs.ldrCore) refs.ldrCore.setAttribute("fill", hit ? hCol : "#334155");
    if (refs.out) refs.out.setAttribute("stroke", hit ? red : col);
    const r = ((b.rot || 0) % 360 + 360) % 360;
    if (refs.uprightTop) refs.uprightTop.setAttribute("transform", `rotate(${-r} 50 14)`);
    if (refs.uprightBot) refs.uprightBot.setAttribute("transform", `rotate(${-r} 50 89)`);
  } else if (b.type === "GATE") {
    const open = !!b.state;
    const cOpen = hc ? "#00b4ff" : "#22c55e";
    const cClosed = hc ? "#ff7a00" : "#ef4444";
    if (refs.gateBar) {
      refs.gateBar.setAttribute("stroke", open ? cOpen : cClosed);
      refs.gateBar.setAttribute("stroke-dasharray", open ? "4 7" : "none");
      refs.gateBar.setAttribute("opacity", open ? "0.45" : "1");
    }
    if (refs.gateDot) refs.gateDot.setAttribute("fill", open ? "#e0f2fe" : "#fed7aa");
    if (refs.botLbl) {
      refs.botLbl.textContent = open ? "AUF" : "ZU";
      refs.botLbl.setAttribute("fill", open ? cOpen : cClosed);
    }
  } else if (b.type === "STOP") {
    const hit = !!b.laserHit;
    const hCol = hit ? rgbMaskToHex(b.laserColorMask || 1) : "#334155";
    if (refs.stopGlow) { refs.stopGlow.setAttribute("fill", hCol); refs.stopGlow.setAttribute("opacity", hit ? "0.42" : "0"); }
    if (refs.stopCore) refs.stopCore.setAttribute("fill", hCol);
  } else if (b.type === "AMPEL") {
    const pwr = !!b.powered;
    const grn = pwr && !!b.inA;
    const rot = pwr && !b.inA;
    const cRot = hc ? "#ff7a00" : "#ef4444";
    const cGrn = hc ? "#00b4ff" : "#22c55e";
    if (refs.inA) refs.inA.setAttribute("stroke", grn ? red : col);
    if (refs.ampR) refs.ampR.setAttribute("fill", rot ? cRot : "#2b1914");
    if (refs.ampRGlow) { refs.ampRGlow.setAttribute("fill", cRot); refs.ampRGlow.setAttribute("opacity", rot ? "0.55" : "0"); }
    if (refs.ampG) refs.ampG.setAttribute("fill", grn ? cGrn : "#102530");
    if (refs.ampGGlow) { refs.ampGGlow.setAttribute("fill", cGrn); refs.ampGGlow.setAttribute("opacity", grn ? "0.55" : "0"); }
    if (refs.botLbl) {
      refs.botLbl.textContent = !pwr ? "ROT/GRN" : (hc ? (grn ? "1 · FREI" : "0 · STOP") : (grn ? "GRÜN (1)" : "ROT (0)"));
      refs.botLbl.setAttribute("fill", !pwr ? "#cbd5e1" : (grn ? cGrn : cRot));
    }
  } else if (b.type === "OUTPUT") {
    const on = b.powered && b.inA;
    refs.inA.setAttribute("stroke", on ? red : col);
    refs.led.setAttribute("fill", on ? glowRed : "#2c313d");
    refs.glow.setAttribute("opacity", on ? "0.34" : "0");
    if (refs.botLbl) {
      refs.botLbl.textContent = b.autoOutTag ? `LED · ${b.autoOutTag}` : MODULE_DEFS.OUTPUT.sub;
      refs.botLbl.setAttribute("fill", b.autoOutTag ? "#fde047" : "#cbd5e1");
    }
  } else if (b.type === "CLOCK") {
    const on = b.powered && clkState;
    const c = on ? "#4ade80" : col;
    refs.clk.setAttribute("stroke", c);
    refs.clkOut.setAttribute("stroke", c);
  } else if (b.type === "DELAY") {
    const lvl = b.powered ? (b.timerLevel || 0) : 0;
    const frac = Math.min(1, Math.max(0, lvl / 25));
    refs.inA.setAttribute("stroke", (b.powered && b.inA) ? red : col);
    refs.out.setAttribute("stroke", (b.powered && b.outVal) ? red : col);
    refs.tmrProg.setAttribute("stroke-dashoffset", String(107 * (1 - frac)));
    refs.tmrProg.setAttribute("stroke", b.delayMode === "on" ? "#38bdf8" : "#f97316");
    refs.tmrLbl.textContent = lvl > 0 && lvl < 25 ? (lvl / 10).toFixed(1) + "s" : (b.delayMode === "on" ? "ON 2.5s" : "2.5s");
  } else if (b.type === "SPLIT") {
    const c = (b.powered && b.outVal) ? red : col;
    refs.out.setAttribute("stroke", c); refs.outDot.setAttribute("fill", c);
    refs.out2.setAttribute("stroke", c); refs.arr1.setAttribute("stroke", c); refs.arr2.setAttribute("stroke", c);
  } else if (b.type === "COUNT") {
    refs.inA.setAttribute("stroke", (b.powered && b.inA) ? red : col);
    refs.out.setAttribute("stroke", (b.powered && b.outVal) ? red : col);
    refs.outB.setAttribute("stroke", (b.powered && b.outValB) ? red : col);
    refs.cntVal.textContent = b.powered ? String(b.count || 0) : "-";
  } else if (b.type === "HA") {
    const sCol = (b.powered && b.outVal) ? red : col;
    const cCol = (b.powered && b.outValB) ? red : col;
    refs.inA.setAttribute("stroke", (b.powered && b.inA) ? red : col);
    refs.inB.setAttribute("stroke", (b.powered && b.inB) ? red : col);
    refs.out.setAttribute("stroke", sCol); refs.outB.setAttribute("stroke", cCol);
    refs.sText.setAttribute("fill", sCol); refs.cText.setAttribute("fill", cCol);
  } else if (b.type === "NOT") {
    refs.inA.setAttribute("stroke", (b.powered && b.inA) ? red : col);
    refs.out.setAttribute("stroke", (b.powered && b.outVal) ? red : col);
  } else if (MODULE_DEFS[b.type].h === 2) {
    const oCol = (b.powered && b.outVal) ? red : col;
    refs.inA.setAttribute("stroke", (b.powered && b.inA) ? red : col);
    refs.inB.setAttribute("stroke", (b.powered && b.inB) ? red : col);
    refs.out.setAttribute("stroke", oCol); refs.outDot.setAttribute("fill", oCol); refs.out2.setAttribute("stroke", oCol);
    if (refs.qText) refs.qText.setAttribute("fill", oCol);
  }

  for (let i = 0; i < dotsL.length; i++) dotsL[i].classList.toggle("active", !!(b.powered && (i === 0 ? b.inA : b.inB)));
  for (let i = 0; i < dotsR.length; i++) {
    const v = (i === 1 && b.hasDualOut) ? b.outValB : b.outVal;
    dotsR[i].classList.toggle("active", !!(b.powered && v));
  }

  // Barrierefreiheit: explizites 0/1-Badge & aktuelles ARIA-Label
  if (entry.stateBadge) {
    let valTxt = "0", isHi = false;
    if (!b.powered) { valTxt = "–"; }
    else if (b.type === "POWER") { valTxt = "5V"; isHi = true; }
    else if (b.type === "BUTTON") { valTxt = b.state ? "1" : "0"; isHi = !!b.state; }
    else if (b.type === "OUTPUT" || b.type === "MOTOR") { valTxt = b.inA ? "1" : "0"; isHi = !!b.inA; }
    else if (b.type === "CLOCK") { valTxt = clkState ? "1" : "0"; isHi = !!clkState; }
    else if (b.type === "COUNT") { valTxt = String(b.count || 0); isHi = (b.count || 0) > 0; }
    else if (b.type === "HA") { valTxt = `${b.outVal?1:0}/${b.outValB?1:0}`; isHi = !!(b.outVal || b.outValB); }
    else { valTxt = b.outVal ? "1" : "0"; isHi = !!b.outVal; }
    entry.stateBadge.textContent = valTxt;
    entry.stateBadge.classList.toggle("on", isHi);
  }
  el.setAttribute("aria-label", describeBlockState(b));
}

function updateStatsAndPalette() {
  let totalF = 0, totalM = 0, hasPower = false;
  for (const b of placed) {
    totalF += MODULE_DEFS[b.type].f;
    totalM += MODULE_DEFS[b.type].m;
    if (b.type === "POWER") hasPower = true;
  }
  const totalInv = Object.values(MODULE_DEFS).reduce((s, d) => s + (d.max || 0), 0);
  statBlocks.textContent = `${placed.length}/${totalInv}`;
  powerStatus.innerHTML = hasPower
    ? `<span class="ok">5V aktiv</span>`
    : `<span class="warn">Kein 5V-Modul</span>`;

  if (selectedType && countUsed(selectedType) >= MODULE_DEFS[selectedType].max) {
    selectedType = null; // Zurück in ✋ Bewegen-Modus!
  }

  const allowedSet = (gameActive && MISSIONS[missionIdx] && MISSIONS[missionIdx].allowed)
    ? new Set(MISSIONS[missionIdx].allowed)
    : null;
  if (allowedSet && selectedType && !allowedSet.has(selectedType)) selectedType = null;

  moveBtn.classList.toggle("active-tool", !eraseMode && !selectedType);
  gridEl.classList.toggle("placing-mode", !eraseMode && !!selectedType);
  if (!eraseMode && selectedType && MODULE_DEFS[selectedType]) {
    placeBannerText.textContent = `Tippe auf einen Kasten zum Platzieren: ${MODULE_DEFS[selectedType].label} (${MODULE_DEFS[selectedType].desc})`;
    placeBannerEl.classList.add("active");
  } else {
    placeBannerEl.classList.remove("active");
  }

  for (const [type, def] of Object.entries(MODULE_DEFS)) {
    const rem = def.max - countUsed(type);
    const node = paletteNodes.get(type);
    if (!node) continue;
    const isAllowed = !allowedSet || allowedSet.has(type);
    node.item.classList.toggle("hidden-mod", !isAllowed);
    node.countEl.textContent = `${rem}/${def.max}`;
    node.item.classList.toggle("selected", !eraseMode && selectedType === type && rem > 0 && isAllowed);
    node.item.classList.toggle("empty", rem <= 0);
  }
  // Leere Kategorien im Lernmodus ausblenden
  paletteEl.querySelectorAll(".pal-group").forEach(grp => {
    const anyVis = grp.querySelector(".pal-item:not(.hidden-mod)");
    grp.classList.toggle("hidden-cat", !anyVis);
  });
}

function syncSimulation() {
  const portMap = runSimulationOn(placed, true);
  for (const b of placed) updateBlockVisuals(b);
  renderLinkBridges(portMap);
  renderLaserBeams();
  updateLiveCurrentMeter();
  renderTruthTable();
  try { if (typeof gameActive === "undefined" || !gameActive) localStorage.setItem("lb_v2_autosave", snapshot()); } catch (_) {}
}

function updateLiveCurrentMeter() {
  const el = document.getElementById("statCurrent");
  if (!el) return;
  let ma = 0;
  for (const b of placed) {
    if (!b.powered) continue;
    switch (b.type) {
      case "POWER":  ma += 5; break;
      case "BUTTON": ma += 3 + (b.state ? 12 : 0); break;
      case "CLOCK":  ma += 6; break;
      case "OUTPUT": ma += b.inA ? 18 : 0; break;
      case "AMPEL":  ma += 18; break;
      case "MOTOR":  ma += b.inA ? 140 : 1; break;
      case "LASER":  ma += b.inA ? 15 : 0; break;
      case "LIGHT":  ma += b.inA ? 20 : 0; break;
      case "SENSOR": ma += 6; break;
      case "XNOR": case "HA": case "COUNT": ma += 8; break;
      default: ma += 2; break;
    }
  }
  el.textContent = `${ma} mA`;
  el.classList.toggle("warn", ma >= 250 && ma < 420);
  el.classList.toggle("danger", ma >= 420);
}

function syncAll() {
  const aliveIds = new Set(placed.map(b => b.id));
  for (const [id, entry] of blockNodes.entries()) {
    if (!aliveIds.has(id)) { entry.el.remove(); blockNodes.delete(id); }
  }
  for (const b of placed) {
    const entry = blockNodes.get(b.id);
    if (!entry) createBlockDOM(b);
    else positionBlockDOM(b, entry);
  }
  updateStatsAndPalette();
  syncSimulation();
  try { localStorage.setItem("lb_v2_autosave", snapshot()); } catch (_) {}
}

function isQuizLocked() {
  return document.body.classList.contains("quiz-open");
}

function removeBlock(id) {
  if (isQuizLocked()) return;
  pushHistory();
  placed = placed.filter(b => b.id !== id);
  playSnapClick(false);
  syncAll();
}

function placeNewAt(type, col, row, rot = 0, magnetic = false) {
  if (isQuizLocked()) return false;
  if (!type || countUsed(type) >= MODULE_DEFS[type].max) return false;
  if (!canPlace(type, col, row, rot)) return false;
  pushHistory();
  placed.push({ id: nextId++, type, col, row, rot, state: false, count: 0, powered: false, inA: false, inB: false, outVal: false, outValB: false, addon: type === "MOTOR" ? activeMotorAddon : undefined, tag: type === "MOTOR" ? activeMotorAddon : "" });
  playSnapClick(magnetic);
  syncAll();
  return true;
}

// ============================================================================
// DRAG & DROP + AUTO-ROTATE + MAGNET-EINRASTEN (100% TOUCHPAD-FREUNDLICH!)
// ============================================================================
let drag = null;
let lastHoverSnap = null;

function clientToFracCell(clientX, clientY) {
  const rect = gridEl.getBoundingClientRect();
  if (clientX < rect.left - 16 || clientX > rect.right + 16 || clientY < rect.top - 16 || clientY > rect.bottom + 16) return null;
  const { step } = getMetrics();
  return { fc: (clientX - rect.left) / step, fr: (clientY - rect.top) / step };
}

function renderGhostSnap(type, snap) {
  if (!type || eraseMode || !snap) { ghostEl.style.display = "none"; return; }
  const { cell, gap, step } = getMetrics();
  const h = MODULE_DEFS[type].h;
  const { bw, bh } = getDims(type, snap.rot);
  ghostEl.style.display = "block";
  ghostEl.style.left = (snap.col * step) + "px";
  ghostEl.style.top = (snap.row * step) + "px";
  ghostEl.style.width = (bw * cell + (bw - 1) * gap) + "px";
  ghostEl.style.height = (bh * cell + (bh - 1) * gap) + "px";
  ghostEl.classList.toggle("snapped", snap.matches > 0);
  ghostEl.innerHTML = `<div class="ghost-inner" style="width:${cell}px;height:${h * cell + (h - 1) * gap}px;transform:translate(-50%,-50%) rotate(${snap.rot}deg)">${buildBlockSVG(type)}</div>`;
}

function hideGhost() { ghostEl.style.display = "none"; lastHoverSnap = null; }
function startDrag(info) { drag = { ...info, active: false, lastSnap: null, manualRot: null }; }

let dragRafId = null;
let dragLastEv = null;
function processDragFrame() {
  dragRafId = null;
  if (!drag || !drag.active || !dragLastEv) return;
  const e = dragLastEv;
  dragFloatEl.style.left = (e.clientX - dragFloatEl.offsetWidth / 2) + "px";
  dragFloatEl.style.top = (e.clientY - dragFloatEl.offsetHeight / 2) + "px";

  const frac = clientToFracCell(e.clientX, e.clientY);
  if (frac) {
    const snap = findBestSnap(drag.type, frac.fc, frac.fr, drag.kind === "move" ? drag.block.id : -1, drag.manualRot);
    drag.lastSnap = snap;
    if (snap) {
      dragFloatEl.style.transform = `scale(1.03) rotate(${snap.rot}deg)`;
      renderGhostSnap(drag.type, snap);
    } else {
      dragFloatEl.style.transform = `scale(1.03) rotate(${preferredRot}deg)`;
      hideGhost();
    }
  } else {
    drag.lastSnap = null;
    dragFloatEl.style.transform = `scale(1.03) rotate(${preferredRot}deg)`;
    hideGhost();
  }
}

window.addEventListener("pointermove", (e) => {
  if (!drag) return;
  if (isQuizLocked()) return;
  const dx = e.clientX - drag.startX;
  const dy = e.clientY - drag.startY;
  if (!drag.active && (dx * dx + dy * dy) > 16) {
    drag.active = true;
    const { cell, gap } = getMetrics();
    const h = MODULE_DEFS[drag.type].h;
    dragFloatEl.style.width = cell + "px";
    dragFloatEl.style.height = (h * cell + (h - 1) * gap) + "px";
    dragFloatEl.innerHTML = buildBlockSVG(drag.type);
    dragFloatEl.style.display = "block";
    if (drag.kind === "move") {
      const entry = blockNodes.get(drag.block.id);
      if (entry) entry.el.classList.add("dragging-origin");
    }
  }
  if (!drag.active) return;
  dragLastEv = { clientX: e.clientX, clientY: e.clientY };
  if (!dragRafId) dragRafId = requestAnimationFrame(processDragFrame);
});

window.addEventListener("pointerup", (e) => {
  if (!drag) return;
  const cur = drag;
  drag = null;
  dragFloatEl.style.display = "none";
  hideGhost();

  if (cur.kind === "move") {
    const entry = blockNodes.get(cur.block.id);
    if (entry) entry.el.classList.remove("dragging-origin");
  }

  if (!cur.active) {
    if (cur.kind === "move") {
      setTouchSelected(cur.block.id);
      if (cur.block.type === "BUTTON") { cur.block.state = !cur.block.state; syncSimulation(); showInspector(cur.block); }
      else if (cur.block.type === "COUNT") { cur.block.count = 0; syncSimulation(); showInspector(cur.block); }
      else if (cur.block.type === "MIRROR" || cur.block.type === "SPLITTER") {
        cur.block.rot = ((cur.block.rot || 0) + 90) % 360;
        const en = blockNodes.get(cur.block.id);
        if (en) positionBlockDOM(cur.block, en);
        playSnapClick(true);
        syncSimulation(); showInspector(cur.block);
      }
      else if (cur.block.type === "GATE") {
        cur.block.state = !cur.block.state;
        playSnapClick(true);
        syncSimulation(); showInspector(cur.block);
      }
      else if (cur.block.type === "DELAY") {
        cur.block.delayMode = (cur.block.delayMode === "on") ? "off" : "on";
        cur.block.timerLevel = 0;
        syncSimulation(); showInspector(cur.block);
      }
    } else if (cur.kind === "new") {
      if (countUsed(cur.type) < MODULE_DEFS[cur.type].max) {
        setEraseMode(false);
        selectedType = (selectedType === cur.type) ? null : cur.type;
        updateStatsAndPalette();
        if (selectedType && window.innerWidth <= 960) {
          const sb = document.getElementById("sidebar");
          const dt = document.getElementById("drawerToggleBtn");
          if (sb && sb.classList.contains("expanded")) {
            sb.classList.remove("expanded");
            if (dt) dt.textContent = "Alle ▲";
          }
        }
      }
    }
    return;
  }

  const frac = clientToFracCell(e.clientX, e.clientY);
  if (!frac) {
    if (cur.kind === "move") removeBlock(cur.block.id);
    return;
  }
  const snap = cur.lastSnap || findBestSnap(cur.type, frac.fc, frac.fr, cur.kind === "move" ? cur.block.id : -1, cur.manualRot);
  if (!snap) return;

  if (cur.kind === "new") {
    placeNewAt(cur.type, snap.col, snap.row, snap.rot, snap.matches > 0);
    selectedType = null; // Nach Drag-Platzieren sofort wieder frei im ✋ Bewegen-Modus!
    updateStatsAndPalette();
  } else if (cur.kind === "move") {
    if (cur.block.col !== snap.col || cur.block.row !== snap.row || (cur.block.rot || 0) !== snap.rot) {
      pushHistory();
      cur.block.col = snap.col;
      cur.block.row = snap.row;
      cur.block.rot = snap.rot;
      playSnapClick(snap.matches > 0);
      syncAll();
      const entry = blockNodes.get(cur.block.id);
      if (entry) {
        entry.el.classList.remove("snap-anim");
        void entry.el.offsetWidth;
        entry.el.classList.add("snap-anim");
      }
    }
  }
});

// ============================================================================
// INIT & STEUERUNG
// ============================================================================
function initGrid() {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const cell = document.createElement("div");
      cell.className = "cell";
      gridEl.appendChild(cell);
    }
  }
  gridEl.addEventListener("pointermove", (e) => {
    if (drag || eraseMode || !selectedType) return;
    if (countUsed(selectedType) >= MODULE_DEFS[selectedType].max) { hideGhost(); return; }
    const frac = clientToFracCell(e.clientX, e.clientY);
    if (!frac) { hideGhost(); return; }
    const snap = findBestSnap(selectedType, frac.fc, frac.fr);
    lastHoverSnap = snap;
    renderGhostSnap(selectedType, snap);
  });
  gridEl.addEventListener("click", (e) => {
    if (drag || eraseMode || !selectedType) return;
    const frac = clientToFracCell(e.clientX, e.clientY);
    const snap = lastHoverSnap || (frac && findBestSnap(selectedType, frac.fc, frac.fr));
    if (snap) {
      placeNewAt(selectedType, snap.col, snap.row, snap.rot, snap.matches > 0);
      hideGhost();
    }
  });
  gridEl.addEventListener("mouseleave", () => { if (!drag) hideGhost(); });
}

let lastSelectedBlockId = null;
let activePalFilter = "all";
const PAL_FILTERS = [
  { id: "all",   label: "Alle",  cats: null },
  { id: "basis", label: "Basis", cats: ["Strom & Eingänge", "Ausgänge"] },
  { id: "logik", label: "Logik", cats: ["Logik-Gatter", "Spezial & Routing"] },
  { id: "optik", label: "Optik", cats: ["Optik & Laser"] },
];

function applyPaletteFilter(fid) {
  activePalFilter = fid;
  const f = PAL_FILTERS.find(x => x.id === fid) || PAL_FILTERS[0];
  document.querySelectorAll(".pal-tab").forEach(btn => {
    const on = btn.dataset.filter === fid;
    btn.classList.toggle("active", on);
    btn.setAttribute("aria-selected", on ? "true" : "false");
  });
  document.querySelectorAll(".pal-group").forEach(g => {
    const show = !f.cats || f.cats.includes(g.dataset.cat);
    g.style.display = show ? "" : "none";
  });
}

function initPalette() {
  const tabsEl = document.getElementById("palTabs");
  if (tabsEl) {
    tabsEl.innerHTML = PAL_FILTERS.map(f =>
      `<button type="button" class="pal-tab ${f.id === activePalFilter ? 'active' : ''}" role="tab" aria-selected="${f.id === activePalFilter}" data-filter="${f.id}">${f.label}</button>`
    ).join("");
    tabsEl.querySelectorAll(".pal-tab").forEach(btn => {
      btn.addEventListener("click", () => applyPaletteFilter(btn.dataset.filter));
    });
  }
  for (const cat of PALETTE_CATEGORIES) {
    const group = document.createElement("div");
    group.className = "pal-group";
    group.dataset.cat = cat.title;
    const hdr = document.createElement("div");
    hdr.className = "pal-cat-title";
    hdr.textContent = cat.title;
    group.appendChild(hdr);

    const grid = document.createElement("div");
    grid.className = "pal-grid";
    for (const type of cat.types) {
      const def = MODULE_DEFS[type];
      const item = document.createElement("div");
      item.className = "pal-item";
      item.title = `${def.label} (${def.h === 2 ? '1×2' : '1×1'}) · ${def.ic} · ${def.formula}`;
      item.innerHTML = `
        <div class="pal-preview ${def.h === 1 ? 'is-1x1' : ''}">${buildBlockSVG(type)}</div>
        <div class="pal-info">
          <div class="pal-head">
            <span>${def.label}</span>
            <span class="pal-count">${def.max}/${def.max}</span>
          </div>
          <div class="pal-meta">${def.desc}</div>
        </div>
      `;
      const countEl = item.querySelector(".pal-count");
      item.addEventListener("pointerdown", (e) => {
        if (e.button === 2) return;
        e.preventDefault();
        if (countUsed(type) >= def.max) return;
        startDrag({ kind: "new", type, startX: e.clientX, startY: e.clientY });
      });
      grid.appendChild(item);
      paletteNodes.set(type, { item, countEl });
    }
    group.appendChild(grid);
    paletteEl.appendChild(group);
  }
}

function setEraseMode(on) {
  if (on && isQuizLocked()) return;
  eraseMode = on;
  if (on) selectedType = null;
  eraseBtn.classList.toggle("active-mode", on);
  const mErase = document.getElementById("mobileEraseBtn");
  if (mErase) mErase.classList.toggle("active-mode", on);
  workspaceEl.classList.toggle("erase-cursor", on);
  if (on) hideGhost();
  updateStatsAndPalette();
}

function startClockLoop() {
  if (clkTimer) clearInterval(clkTimer);
  if (clkMs <= 0) return;
  clkTimer = setInterval(() => {
    clkState = !clkState;
    for (const b of placed) {
      if (b.type === "CLOCK" && b.powered) { syncSimulation(); break; }
    }
  }, clkMs);
}

// ============================================================================
// 15 FALLBEISPIELE (100 % MIT DEINEM 25/25-SET)
// ============================================================================
const PRESETS = {
  half_adder: {
    info: "Halbaddierer (HA): Addiert zwei Bits. Oben = Summe (S = A ⊕ B), unten = Übertrag (C = A & B). Bei 1 + 1 ergibt das binär 10.",
    blocks: [
      { type: "POWER",  col: 1, row: 1 }, { type: "BUTTON", col: 2, row: 1 }, { type: "BUTTON", col: 2, row: 2 },
      { type: "HA",     col: 3, row: 1 }, { type: "OUTPUT", col: 4, row: 1 }, { type: "OUTPUT", col: 4, row: 2 },
    ]
  },
  auto_half_adder: {
    info: "Auto-Halbaddierer: CLK und CNT (74LS90) testen automatisch alle vier Eingänge (0+0, 1+0, 0+1, 1+1) am Halbaddierer.",
    blocks: [
      { type: "POWER",  col: 1, row: 1 }, { type: "CLOCK",  col: 2, row: 1 }, { type: "COUNT",  col: 3, row: 1 },
      { type: "HA",     col: 4, row: 1 }, { type: "OUTPUT", col: 5, row: 1 }, { type: "OUTPUT", col: 5, row: 2 },
    ]
  },
  binary_counter: {
    info: "2-Bit-Binärzähler (74LS90): Zählt im Takt binär von 00 bis 11 hoch. Ein Klick auf CNT setzt den Zähler auf 00 zurück.",
    blocks: [
      { type: "POWER",  col: 1, row: 1 }, { type: "CLOCK",  col: 2, row: 1 }, { type: "COUNT",  col: 3, row: 1 },
      { type: "OUTPUT", col: 4, row: 1 }, { type: "OUTPUT", col: 4, row: 2 },
    ]
  },
  click_counter: {
    info: "Klick-Zähler (74LS90): Jedes Einschalten des Tasters IN erhöht den Binärstand um +1 (00 → 01 → 10 → 11).",
    blocks: [
      { type: "POWER",  col: 1, row: 1 }, { type: "BUTTON", col: 2, row: 1 }, { type: "COUNT",  col: 3, row: 1 },
      { type: "OUTPUT", col: 4, row: 1 }, { type: "OUTPUT", col: 4, row: 2 },
    ]
  },
  counter_alarm: {
    info: "4-Takt-Sirene: CNT zählt 0 → 1 → 2 → 3; erst bei Stand 3 (Q0=1 und Q1=1) aktiviert AND kurz den Buzzer.",
    blocks: [
      { type: "POWER",  col: 1, row: 1 }, { type: "CLOCK",  col: 2, row: 1 }, { type: "COUNT",  col: 3, row: 1 },
      { type: "AND",    col: 4, row: 1 }, { type: "MOTOR", addon: "TICK", tag: "TICK", col: 5, row: 1 }, { type: "OUTPUT", col: 5, row: 2 },
    ]
  },
  staircase: {
    info: "Treppenhaus-Licht (XOR): Beide Schalter können das Licht unabhängig voneinander ein- und ausschalten.",
    blocks: [
      { type: "POWER",  col: 1, row: 1 }, { type: "BUTTON", col: 2, row: 1 }, { type: "BUTTON", col: 2, row: 2 },
      { type: "XOR",    col: 3, row: 1 }, { type: "OUTPUT", col: 4, row: 1 },
    ]
  },
  two_hand: {
    info: "Zweihand-Sicherheit (AND): Der Ausgang schaltet nur ein, wenn beide Taster gleichzeitig aktiv sind.",
    blocks: [
      { type: "POWER",  col: 1, row: 1 }, { type: "BUTTON", col: 2, row: 1 }, { type: "BUTTON", col: 2, row: 2 },
      { type: "AND",    col: 3, row: 1 }, { type: "OUTPUT", col: 4, row: 1 },
    ]
  },
  alarm: {
    info: "Tür- & Fenster-Alarm (OR): Sobald mindestens einer der beiden Sensoren aktiv ist, lösen Buzzer und LED aus.",
    blocks: [
      { type: "POWER",  col: 1, row: 1 }, { type: "BUTTON", col: 2, row: 1 }, { type: "BUTTON", col: 2, row: 2 },
      { type: "OR",     col: 3, row: 1 }, { type: "MOTOR", addon: "TICK", tag: "TICK", col: 4, row: 1 }, { type: "OUTPUT", col: 4, row: 2 },
    ]
  },
  memory_alarm: {
    info: "Alarm mit Speicher (MEM): Oberer Taster (SET) speichert den Alarm dauerhaft, unterer Taster (RST) setzt ihn zurück.",
    blocks: [
      { type: "POWER",  col: 1, row: 1 }, { type: "BUTTON", col: 2, row: 1 }, { type: "BUTTON", col: 2, row: 2 },
      { type: "SR_FF",  col: 3, row: 1 }, { type: "OUTPUT", col: 4, row: 1 }, { type: "MOTOR", addon: "TICK", tag: "TICK", col: 4, row: 2 },
    ]
  },
  blinker: {
    info: "Wechselblinker: SPLIT teilt den Takt auf LED 1 (direkt) und über NOT invertiert auf LED 2.",
    blocks: [
      { type: "POWER",  col: 1, row: 1 }, { type: "CLOCK",  col: 2, row: 1 }, { type: "SPLIT",  col: 3, row: 1 },
      { type: "OUTPUT", col: 4, row: 1 }, { type: "NOT",    col: 4, row: 2 }, { type: "OUTPUT", col: 5, row: 2 },
    ]
  },
  siren_clock: {
    info: "Pulsierende Sirene: Solange IN aktiv ist, lässt AND das Taktsignal zum Buzzer und zur LED durch.",
    blocks: [
      { type: "POWER",  col: 1, row: 1 }, { type: "CLOCK",  col: 2, row: 1 }, { type: "BUTTON", col: 2, row: 2 },
      { type: "AND",    col: 3, row: 1 }, { type: "MOTOR", addon: "TICK", tag: "TICK", col: 4, row: 1 }, { type: "OUTPUT", col: 4, row: 2 },
    ]
  },
  gated_latch: {
    info: "Alarmanlage mit Takt: Sensor speichert Alarm in MEM – Dauer-LED und pulsierende Sirene bleiben bis Reset aktiv.",
    blocks: [
      { type: "POWER",  col: 1, row: 1 }, { type: "BUTTON", col: 2, row: 1 }, { type: "BUTTON", col: 2, row: 2 },
      { type: "SR_FF",  col: 3, row: 1 }, { type: "OUTPUT", col: 4, row: 1 }, { type: "CLOCK",  col: 3, row: 3 },
      { type: "AND",    col: 4, row: 2 }, { type: "MOTOR", addon: "TICK", tag: "TICK", col: 5, row: 2 },
    ]
  },
  pin_lock: {
    info: "2-Bit-Code-Schloss (Code 1-0): Öffnet nur, wenn der obere Eingang auf 1 und der untere auf 0 steht.",
    blocks: [
      { type: "POWER",  col: 1, row: 2 }, { type: "BUTTON", col: 2, row: 2 }, { type: "NOT",    col: 3, row: 2 },
      { type: "BUTTON", col: 3, row: 1 }, { type: "AND",    col: 4, row: 1 }, { type: "OUTPUT", col: 5, row: 1 },
    ]
  },
  key_compare: {
    info: "Schlüssel-Vergleicher (XNOR): Ausgang ist aktiv, sobald beide Eingänge identisch sind (0=0 oder 1=1).",
    blocks: [
      { type: "POWER",  col: 1, row: 1 }, { type: "BUTTON", col: 2, row: 1 }, { type: "BUTTON", col: 2, row: 2 },
      { type: "XNOR",   col: 3, row: 1 }, { type: "OUTPUT", col: 4, row: 1 },
    ]
  },
  emergency_stop: {
    info: "Not-Aus-Kette (NOR): Betriebs-LED leuchtet nur, wenn kein Not-Aus gedrückt ist – andernfalls warnt der Buzzer.",
    blocks: [
      { type: "POWER",  col: 1, row: 1 }, { type: "BUTTON", col: 2, row: 1 }, { type: "BUTTON", col: 2, row: 2 },
      { type: "NOR",    col: 3, row: 1 }, { type: "OUTPUT", col: 4, row: 1 }, { type: "NOT",    col: 4, row: 2 },
      { type: "MOTOR", addon: "TICK", tag: "TICK", col: 5, row: 2 },
    ]
  },
  nand_universal: {
    info: "Universalität von NAND: SPLIT führt ein Signal auf beide Eingänge des NAND-Gatters – es arbeitet exakt wie NOT.",
    blocks: [
      { type: "POWER",  col: 1, row: 1 }, { type: "BUTTON", col: 2, row: 1 }, { type: "SPLIT",  col: 3, row: 1 },
      { type: "NAND",   col: 4, row: 1 }, { type: "OUTPUT", col: 5, row: 1 },
    ]
  },
  laser_alarm: {
    info: "Optik & Laser — Lichtschranken-Alarm mit Blende (TOR): Schalte LASER ein und klicke das TOR (Blende) an, um den Strahl zu öffnen oder zu unterbrechen → NOT schaltet die AMPEL auf Rot & den Akustik-Alarm AN!",
    blocks: [
      { type: "POWER",  col: 0, row: 1 },
      { type: "BUTTON", col: 1, row: 1 },
      { type: "LASER",  col: 2, row: 1 },
      { type: "GATE",   col: 4, row: 1, state: true },
      { type: "MIRROR", col: 6, row: 1, rot: 90 },
      { type: "MIRROR", col: 6, row: 3, rot: 90 },
      { type: "SENSOR", col: 8, row: 3 },
      { type: "NOT",    col: 9, row: 3 },
      { type: "MOTOR",  col: 10, row: 3 },
    ]
  },
  laser_labyrinth: {
    info: "Optik & Laser — Spiegel-Labyrinth: Schalte den Knopf ein und klicke die 45°-Spiegel an, um den roten Strahl am Strahlfänger (STOP) vorbei direkt in den LDR-Empfänger zu lenken → AMPEL wird Grün!",
    blocks: [
      { type: "POWER",  col: 0, row: 0 },
      { type: "BUTTON", col: 1, row: 0 },
      { type: "LASER",  col: 2, row: 0 },
      { type: "MIRROR", col: 6, row: 0, rot: 90 },
      { type: "MIRROR", col: 6, row: 3, rot: 0 },
      { type: "STOP",   col: 9, row: 0 },
      { type: "SENSOR", col: 8, row: 3 },
      { type: "AMPEL",  col: 9, row: 3 },
    ]
  },
  laser_and: {
    info: "Optik & Laser — Optisches AND-Schloss mit AMPEL: Der 50/50-Strahlteiler (STR) teilt 1 Laserstrahl auf 2 Empfänger auf. Nur wenn BEIDE Strahlen frei sind, schaltet die AMPEL auf Grün!",
    blocks: [
      { type: "POWER",    col: 0, row: 1 },
      { type: "BUTTON",   col: 1, row: 1 },
      { type: "LASER",    col: 2, row: 1 },
      { type: "SPLITTER", col: 4, row: 1, rot: 90 },
      { type: "MIRROR",   col: 4, row: 2, rot: 90 },
      { type: "SENSOR",   col: 6, row: 1 },
      { type: "SENSOR",   col: 6, row: 2 },
      { type: "AND",      col: 7, row: 1 },
      { type: "AMPEL",    col: 8, row: 1 },
    ]
  },
  laser_mem_tresor: {
    info: "Optik & Laser — Tresor-Alarmanlage mit Speicher (MEM): Schalte den oberen Knopf ein und tippe den Reset-Knopf kurz AN/AUS. Sobald du das TOR kurz schließt, speichert MEM den Einbruch dauerhaft bis zum Reset!",
    blocks: [
      { type: "POWER",  col: 0, row: 1 },
      { type: "BUTTON", col: 1, row: 1 },
      { type: "LASER",  col: 2, row: 1 },
      { type: "GATE",   col: 4, row: 1, state: true },
      { type: "SENSOR", col: 6, row: 1 },
      { type: "NOT",    col: 7, row: 1 },
      { type: "BUTTON", col: 7, row: 2 },
      { type: "SR_FF",  col: 8, row: 1 },
      { type: "MOTOR",  col: 9, row: 1 },
      { type: "AMPEL",  col: 9, row: 2 },
    ]
  },
  laser_counter: {
    info: "Optik & Laser — Industrie-4.0 Stückzähler (COUNT): Schalte den Knopf ein und tippe das TOR (Paket) mehrmals ZU und AUF — jeder Durchgang zählt den 2-Bit-Binärzähler (Q0/Q1) um +1 hoch!",
    blocks: [
      { type: "POWER",  col: 0, row: 1 },
      { type: "BUTTON", col: 1, row: 1 },
      { type: "LASER",  col: 2, row: 1 },
      { type: "GATE",   col: 4, row: 1, state: true },
      { type: "SENSOR", col: 6, row: 1 },
      { type: "NOT",    col: 7, row: 1 },
      { type: "COUNT",  col: 8, row: 1 },
      { type: "OUTPUT", col: 9, row: 1 },
      { type: "OUTPUT", col: 9, row: 2 },
    ]
  },
  laser_retro: {
    info: "Optik & Laser — Laser-Umleitung um ein Hindernis (3× 45°-Spiegel): Ein Block versperrt den direkten Weg! Über 3 Spiegel wird der Laserstrahl sauber um das Hindernis herum zum LDR → AMPEL gelenkt.",
    blocks: [
      { type: "POWER",  col: 0, row: 2 },
      { type: "BUTTON", col: 1, row: 2 },
      { type: "LASER",  col: 2, row: 2 },
      { type: "MIRROR", col: 4, row: 2, rot: 0 },
      { type: "MIRROR", col: 4, row: 0, rot: 0 },
      { type: "STOP",   col: 6, row: 2 },
      { type: "MIRROR", col: 8, row: 0, rot: 90 },
      { type: "SENSOR", col: 8, row: 2 },
      { type: "AMPEL",  col: 9, row: 2 },
    ]
  },
  laser_xor_schleuse: {
    info: "Optik & Laser — Optische Sicherheits-Schleuse (XOR): Nur wenn GENAU EINE der beiden Blenden (TOR 1 / TOR 2) offen ist, zeigt die AMPEL Grün! Sind beide gleichzeitig offen oder zu → Rot!",
    blocks: [
      { type: "POWER",    col: 0, row: 1 },
      { type: "BUTTON",   col: 1, row: 1 },
      { type: "LASER",    col: 2, row: 1 },
      { type: "SPLITTER", col: 4, row: 1, rot: 90 },
      { type: "MIRROR",   col: 4, row: 2, rot: 90 },
      { type: "GATE",     col: 5, row: 1, state: true },
      { type: "GATE",     col: 5, row: 2, state: false },
      { type: "SENSOR",   col: 6, row: 1 },
      { type: "SENSOR",   col: 6, row: 2 },
      { type: "XOR",      col: 7, row: 1 },
      { type: "AMPEL",    col: 8, row: 1 },
    ]
  },
  laser_clk_blink: {
    info: "Optik & Laser — Kabellose Datenübertragung (CLK → LASER → 2× Spiegel → LDR): Wie Glasfaser! Das 1-Hz-Taktsignal wird rein per Lichtstrahl über 2 Spiegel an die LED am anderen Ende übertragen.",
    blocks: [
      { type: "POWER",  col: 0, row: 1 },
      { type: "CLOCK",  col: 1, row: 1 },
      { type: "LASER",  col: 2, row: 1 },
      { type: "MIRROR", col: 5, row: 1, rot: 90 },
      { type: "MIRROR", col: 5, row: 3, rot: 90 },
      { type: "SENSOR", col: 7, row: 3 },
      { type: "OUTPUT", col: 8, row: 3 },
    ]
  },
  laser_prisma: {
    info: "Optik & Laser — Weißlicht-Modul (WHT) + RGB-Prisma: Weißes Licht enthält alle Farben und wird am 60°-Prisma physikalisch exakt in Rot, Grün und Blau aufgespalten! (Tauschst du WHT gegen LSR, bleibt roter Laser einfarbig rot!)",
    blocks: [
      { type: "POWER",  col: 0, row: 2 },
      { type: "BUTTON", col: 1, row: 2 },
      { type: "LIGHT",  col: 2, row: 2 },
      { type: "PRISMA", col: 4, row: 2 },
      { type: "MIRROR", col: 4, row: 0, rot: 0 },
      { type: "MIRROR", col: 4, row: 4, rot: 90 },
      { type: "SENSOR", col: 7, row: 0 },
      { type: "OUTPUT", col: 8, row: 0 },
      { type: "STOP",   col: 8, row: 2 },
      { type: "SENSOR", col: 7, row: 4 },
      { type: "AMPEL",  col: 8, row: 4 },
    ]
  },
  laser_rgb_mix: {
    info: "Optik & Laser — Additives RGB-Farbmisch-Labor: WHT spaltet sich am Prisma in Rot, Grün & Blau. Rot und Grün treffen sich am Strahlteiler (STR) wieder und mischen sich additiv zu GELB (R+G) — Blau kreuzt zu WEISS/CYAN!",
    blocks: [
      { type: "POWER",    col: 0, row: 2 },
      { type: "BUTTON",   col: 1, row: 2 },
      { type: "LIGHT",    col: 2, row: 2 },
      { type: "PRISMA",   col: 4, row: 2 },
      { type: "MIRROR",   col: 4, row: 0, rot: 0 },
      { type: "MIRROR",   col: 7, row: 0, rot: 90 },
      { type: "SPLITTER", col: 7, row: 2, rot: 0 },
      { type: "MIRROR",   col: 4, row: 4, rot: 90 },
      { type: "MIRROR",   col: 8, row: 4, rot: 0 },
      { type: "SENSOR",   col: 9, row: 2 },
      { type: "AMPEL",    col: 10, row: 2 },
    ]
  },
  day_night_lamp: {
    info: "Dämmerungs-Schalter (NOT): Solange Licht erkannt wird (IN = 1), bleibt die Straßenlaterne (OUT) aus. Sobald es dunkel wird (IN = 0), schaltet NOT die Lampe automatisch ein.",
    blocks: [
      { type: "POWER",  col: 1, row: 2 }, { type: "BUTTON", col: 2, row: 2 },
      { type: "NOT",    col: 3, row: 2 }, { type: "OUTPUT", col: 4, row: 2 },
    ]
  },
  xor_compare: {
    info: "Differenz-Melder (XOR + AMPEL): Stimmen beide Sensoren überein (0/0 oder 1/1), bleibt die Ampel Rot. Sobald ein Wert abweicht, meldet XOR die Differenz mit Grün.",
    blocks: [
      { type: "POWER",  col: 1, row: 1 }, { type: "BUTTON", col: 2, row: 1 }, { type: "BUTTON", col: 2, row: 2 },
      { type: "XOR",    col: 3, row: 1 }, { type: "AMPEL",  col: 4, row: 1 },
    ]
  },
  or_ampel_free: {
    info: "Parkhaus-Einfahrt (NOR + AMPEL): Nur wenn beide Parkplätze frei sind (0/0), zeigt die Einfahrts-Ampel Grün. Sobald mindestens ein Platz belegt ist, schaltet sie auf Rot.",
    blocks: [
      { type: "POWER",  col: 1, row: 1 }, { type: "BUTTON", col: 2, row: 1 }, { type: "BUTTON", col: 2, row: 2 },
      { type: "NOR",    col: 3, row: 1 }, { type: "AMPEL",  col: 4, row: 1 },
    ]
  },
  nand_motor_guard: {
    info: "Überlast-Abschaltung (NAND + MOT): Der Motor läuft im Normalbetrieb dauerhaft. Erst wenn beide Sensoren gleichzeitig Überlast melden (1/1), schaltet NAND den Motor sicher ab.",
    blocks: [
      { type: "POWER",  col: 1, row: 1 }, { type: "BUTTON", col: 2, row: 1 }, { type: "BUTTON", col: 2, row: 2 },
      { type: "NAND",   col: 3, row: 1 }, { type: "MOTOR",  col: 4, row: 1 },
    ]
  },
  nor_universal: {
    info: "Universalität von NOR: SPLIT führt ein Signal auf beide Eingänge des NOR-Gatters – genau wie NAND arbeitet auch NOR damit exakt als Inverter (NOT).",
    blocks: [
      { type: "POWER",  col: 1, row: 1 }, { type: "BUTTON", col: 2, row: 1 }, { type: "SPLIT",  col: 3, row: 1 },
      { type: "NOR",    col: 4, row: 1 }, { type: "OUTPUT", col: 5, row: 1 },
    ]
  },
  ampel_blinker: {
    info: "Ampel-Wechselblinker (CLK + SPLIT + AMPEL): Der 1-Hz-Takt wechselt die Ampel rhythmisch zwischen Rot und Grün, während eine LED über NOT exakt gegenphasig blinkt.",
    blocks: [
      { type: "POWER",  col: 1, row: 1 }, { type: "CLOCK",  col: 2, row: 1 }, { type: "SPLIT",  col: 3, row: 1 },
      { type: "AMPEL",  col: 4, row: 1 }, { type: "NOT",    col: 4, row: 2 }, { type: "OUTPUT", col: 5, row: 2 },
    ]
  },
  mem_ampel_switch: {
    info: "Raum-Ampel mit Speicher (MEM + AMPEL): Ein kurzer Tipp auf den oberen Taster (SET) schaltet die Ampel dauerhaft auf Grün („Frei“); der untere Taster (RESET) stellt dauerhaft auf Rot („Besetzt“).",
    blocks: [
      { type: "POWER",  col: 1, row: 1 }, { type: "BUTTON", col: 2, row: 1 }, { type: "BUTTON", col: 2, row: 2 },
      { type: "SR_FF",  col: 3, row: 1 }, { type: "AMPEL",  col: 4, row: 1 },
    ]
  },
  counter_xor_pattern: {
    info: "Binär-Lichtorgel (CLK + CNT + XOR + AMPEL): Der 2-Bit-Zähler steuert ein XOR-Gatter an – bei Binärstand 01 und 10 leuchtet die Ampel Grün, bei 00 und 11 schaltet sie auf Rot.",
    blocks: [
      { type: "POWER",  col: 1, row: 1 }, { type: "CLOCK",  col: 2, row: 1 }, { type: "COUNT",  col: 3, row: 1 },
      { type: "XOR",    col: 4, row: 1 }, { type: "AMPEL",  col: 5, row: 1 },
    ]
  },
  laser_periscope: {
    info: "Optik & Laser — Z-Spiegel-Periskop: Zwei 45°-Spiegel lenken den Laserstrahl wie bei einem Periskop zweimal um 90° versetzt um die Ecke direkt in den LDR-Empfänger.",
    blocks: [
      { type: "POWER",  col: 0, row: 1 }, { type: "BUTTON", col: 1, row: 1 }, { type: "LASER",  col: 2, row: 1 },
      { type: "MIRROR", col: 5, row: 1, rot: 90 }, { type: "MIRROR", col: 5, row: 3, rot: 90 },
      { type: "SENSOR", col: 8, row: 3 }, { type: "OUTPUT", col: 9, row: 3 },
    ]
  },
  laser_umkehr_echo: {
    info: "Optik & Laser — 180°-Laser-Echo (Lidar-Prinzip): Der Strahl läuft durch den Strahlteiler (STR) zum 180°-Umkehrspiegel, prallt exakt zurück und wird am STR um 90° in den LDR-Empfänger umgelenkt.",
    blocks: [
      { type: "POWER",    col: 0, row: 1 }, { type: "BUTTON", col: 1, row: 1 }, { type: "LASER", col: 2, row: 1 },
      { type: "SPLITTER", col: 5, row: 1, rot: 0 }, { type: "UMKEHR", col: 9, row: 1 },
      { type: "SENSOR",   col: 5, row: 3, rot: 0 }, { type: "AMPEL", col: 6, row: 3 },
    ]
  }
};

moveBtn.addEventListener("click", () => { selectedType = null; setEraseMode(false); hideGhost(); });
function triggerRotateAction() {
  if (isQuizLocked()) return;
  if (selectedType) {
    preferredRot = (preferredRot + 90) % 360;
    playSnapClick(true);
    return;
  }
  const b = placed.find(x => x.id === lastSelectedBlockId);
  if (b) {
    if (b.type === "MIRROR" || b.type === "SPLITTER") {
      b.rot = ((b.rot || 0) + 90) % 360;
      const en = blockNodes.get(b.id);
      if (en) positionBlockDOM(b, en);
      playSnapClick(true);
      syncSimulation(); showInspector(b);
    } else {
      rotateBlock(b);
    }
  } else {
    preferredRot = (preferredRot + 90) % 360;
  }
}
document.getElementById("rotateBtn")?.addEventListener("click", triggerRotateAction);
document.getElementById("mobileRotateBtn")?.addEventListener("click", triggerRotateAction);
eraseBtn.addEventListener("click", () => setEraseMode(!eraseMode));
document.getElementById("undoBtn").addEventListener("click", () => {
  if (!undoStack.length) return;
  redoStack.push(snapshot());
  restoreSnap(undoStack.pop());
  updateHistoryBtns();
});
document.getElementById("redoBtn").addEventListener("click", () => {
  if (!redoStack.length) return;
  undoStack.push(snapshot());
  restoreSnap(redoStack.pop());
  updateHistoryBtns();
});
document.getElementById("presetSelect").addEventListener("change", (e) => {
  const key = e.target.value;
  if (!key || !PRESETS[key]) { presetInfoEl.style.display = "none"; return; }
  pushHistory();
  selectedType = null; setEraseMode(false);
  placed = PRESETS[key].blocks.map(item => ({
    id: nextId++, type: item.type, col: item.col, row: item.row, rot: item.rot || 0,
    tag: item.tag || "",
    delayMode: item.delayMode || "off", timerLevel: 0,
    state: !!item.state, count: 0, powered: false, inA: false, inB: false, outVal: false, outValB: false
  }));
  presetInfoEl.textContent = PRESETS[key].info;
  presetInfoEl.style.display = "block";
  updatePresetTriggerLabel(key);
  syncAll();
});
document.getElementById("clkSpeed").addEventListener("change", (e) => {
  clkMs = Number(e.target.value);
  startClockLoop();
});
document.getElementById("stepBtn").addEventListener("click", () => {
  clkState = !clkState;
  syncSimulation();
});
document.getElementById("muteBtn").addEventListener("click", (e) => {
  soundEnabled = !soundEnabled;
  e.target.textContent = soundEnabled ? "Ton: An" : "Ton: Aus";
  if (!soundEnabled) setBuzzerAudio(false);
});
const toolsMenuBtn = document.getElementById("toolsMenuBtn");
const toolsMenu = document.getElementById("toolsMenu");
toolsMenuBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  toolsMenu.classList.toggle("open");
});
document.addEventListener("click", (e) => {
  if (!toolsMenu.contains(e.target) && e.target !== toolsMenuBtn) toolsMenu.classList.remove("open");
});
document.getElementById("presentBtn").addEventListener("click", () => {
  document.body.classList.toggle("present-mode");
  setTimeout(() => { for (const b of placed) { const en = blockNodes.get(b.id); if (en) positionBlockDOM(b, en); } syncSimulation(); }, 60);
});
document.getElementById("saveBtn").addEventListener("click", () => {
  const blob = new Blob([snapshot()], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "logic_blocks_schaltung.json";
  a.click();
});
const fileInput = document.getElementById("fileInput");
document.getElementById("loadBtn").addEventListener("click", () => fileInput.click());
fileInput.addEventListener("change", (e) => {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = () => { try { pushHistory(); restoreSnap(r.result); presetInfoEl.style.display = "none"; } catch (_) {} };
  r.readAsText(f);
  fileInput.value = "";
});
document.getElementById("clearBtn").addEventListener("click", () => {
  if (isQuizLocked()) return;
  pushHistory();
  placed = [];
  document.getElementById("presetSelect").value = "";
  presetInfoEl.style.display = "none";
  syncAll();
});

window.addEventListener("keydown", (e) => {
  if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "SELECT" || e.target.tagName === "TEXTAREA")) return;
  if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "l") { e.preventDefault(); toggleHiddenBuildPage(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { if (isQuizLocked()) return; e.preventDefault(); document.getElementById("undoBtn").click(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") { if (isQuizLocked()) return; e.preventDefault(); document.getElementById("redoBtn").click(); return; }
  if (e.key === "e" || e.key === "E") { if (isQuizLocked()) return; setEraseMode(!eraseMode); }
  if (e.key === "Escape") {
    if (typeof demoVisionMode !== "undefined" && demoVisionMode !== "off" && typeof setDemoVisionMode === "function") {
      setDemoVisionMode("off");
      return;
    }
    if (document.getElementById("qrModal")?.classList.contains("open")) { closeQrModal(); return; }
    if (document.getElementById("presetModal")?.classList.contains("open")) { closePresetModal(); return; }
    if (hiddenBuildPage.classList.contains("open")) { closeHiddenBuildPage(); return; }
    toolsMenu.classList.remove("open");
    hideKbCursor();
    selectedType = null; setEraseMode(false); hideGhost();
  }
  if (e.key === "f" || e.key === "F") document.getElementById("presentBtn").click();
  if (e.key === "r" || e.key === "R") {
    if (isQuizLocked()) return;
    if (kbActive) {
      const occ = cellOccupant(kbCol, kbRow);
      if (occ) { lastSelectedBlockId = occ.id; triggerRotateAction(); return; }
    }
    preferredRot = (preferredRot + 90) % 360;
    if (drag && drag.active) {
      drag.manualRot = preferredRot;
      dragFloatEl.style.transform = `scale(1.03) rotate(${preferredRot}deg)`;
    }
  }
  // === VOLLE TASTATUR-STEUERUNG FUERS BOARD (EN 301 549 / WCAG 2.1.1) ===
  const arrowMap = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  if (arrowMap[e.key]) {
    e.preventDefault();
    const [dx, dy] = arrowMap[e.key];
    if (e.shiftKey && kbActive) {
      const occ = cellOccupant(kbCol, kbRow);
      if (occ) {
        const nc = Math.max(0, Math.min(COLS - 1, occ.col + dx));
        const nr = Math.max(0, Math.min(ROWS - 1, occ.row + dy));
        if (canPlace(occ.type, nc, nr, occ.rot || 0, occ.id)) {
          pushHistory();
          occ.col = nc; occ.row = nr;
          kbCol = nc; kbRow = nr;
          playSnapClick(true);
          syncAll();
          updateKbCursor();
          if (typeof announceA11y === "function") announceA11y(`${MODULE_DEFS[occ.type].label} verschoben auf Spalte ${nc + 1}, Zeile ${nr + 1}.`);
          return;
        }
      }
    }
    kbActive = true;
    kbCol = Math.max(0, Math.min(COLS - 1, kbCol + dx));
    kbRow = Math.max(0, Math.min(ROWS - 1, kbRow + dy));
    updateKbCursor();
    const occ = cellOccupant(kbCol, kbRow);
    if (occ) {
      lastSelectedBlockId = occ.id;
      showInspector(occ);
      if (typeof announceA11y === "function" && typeof a11yState !== "undefined" && a11yState.speech) {
        announceA11y(`Feld ${kbCol + 1},${kbRow + 1}: ${describeBlockState(occ)}`);
      }
    } else if (typeof announceA11y === "function" && typeof a11yState !== "undefined" && a11yState.speech) {
      announceA11y(`Feld ${kbCol + 1},${kbRow + 1} leer.`);
    }
    return;
  }
  if (kbActive && (e.key === "Enter" || e.key === " ")) {
    e.preventDefault();
    const occ = cellOccupant(kbCol, kbRow);
    if (selectedType && !occ) {
      if (placeNewAt(selectedType, kbCol, kbRow, preferredRot, true)) {
        if (typeof announceA11y === "function") announceA11y(`${MODULE_DEFS[selectedType].label} platziert.`);
        selectedType = null; updateStatsAndPalette();
      }
    } else if (occ) {
      lastSelectedBlockId = occ.id;
      if (occ.type === "BUTTON") { occ.state = !occ.state; syncSimulation(); showInspector(occ); }
      else if (occ.type === "GATE") { occ.state = !occ.state; playSnapClick(true); syncSimulation(); showInspector(occ); }
      else if (occ.type === "MIRROR" || occ.type === "SPLITTER") { triggerRotateAction(); }
      else if (occ.type === "COUNT") { occ.count = 0; syncSimulation(); showInspector(occ); }
      if (typeof announceA11y === "function" && typeof a11yState !== "undefined" && a11yState.speech) {
        announceA11y(describeBlockState(occ));
      }
    }
    return;
  }
  if (kbActive && (e.key === "Delete" || e.key === "Backspace")) {
    const occ = cellOccupant(kbCol, kbRow);
    if (occ) {
      e.preventDefault();
      removeBlock(occ.id);
      if (typeof announceA11y === "function") announceA11y("Baustein entfernt.");
    }
  }
});

// === TASTATUR-CURSOR + SCHULE/DIDAKTIK (LINK TEILEN, ARBEITSBLATT, FEHLERSUCHE) ===
let kbActive = false, kbCol = 0, kbRow = 1;
const kbCursorEl = document.createElement("div");
kbCursorEl.className = "kb-cursor";
gridEl.appendChild(kbCursorEl);

function updateKbCursor() {
  if (!kbActive) { kbCursorEl.style.display = "none"; return; }
  const { cell, step } = getMetrics();
  kbCursorEl.style.display = "block";
  kbCursorEl.style.left = (kbCol * step - 2) + "px";
  kbCursorEl.style.top = (kbRow * step - 2) + "px";
  kbCursorEl.style.width = (cell + 4) + "px";
  kbCursorEl.style.height = (cell + 4) + "px";
}
function hideKbCursor() { kbActive = false; kbCursorEl.style.display = "none"; }

let shareToastEl = null, shareToastTimer = null;
function showToast(msg) {
  if (!shareToastEl) {
    shareToastEl = document.createElement("div");
    shareToastEl.className = "share-toast";
    shareToastEl.setAttribute("role", "status");
    document.body.appendChild(shareToastEl);
  }
  shareToastEl.textContent = msg;
  shareToastEl.classList.add("show");
  clearTimeout(shareToastTimer);
  shareToastTimer = setTimeout(() => shareToastEl.classList.remove("show"), 3200);
}

// === KOMPAKTE 2-BUCHSTABEN + XY CODIERUNG (z. B. #c=PW11-IN21-IN22-HA31-OU41-OU42) ===
const CODE_BY_TYPE = {
  POWER: "PW", BUTTON: "IN", CLOCK: "CK", OUTPUT: "OU", AMPEL: "AM", MOTOR: "MO",
  NOT: "NO", AND: "AN", NAND: "NA", OR: "OR", NOR: "NR", XOR: "XO", XNOR: "XN",
  HA: "HA", COUNT: "CN", SR_FF: "SR", SPLIT: "SP",
  LASER: "LS", LIGHT: "WH", MIRROR: "MI", SPLITTER: "ST", PRISMA: "PR",
  UMKEHR: "UM", GATE: "GT", STOP: "SO", SENSOR: "LD"
};
const TYPE_BY_CODE = Object.fromEntries(Object.entries(CODE_BY_TYPE).map(([k, v]) => [v, k]));

function encodeCompactCircuit() {
  return placed.map(b => {
    const tc = CODE_BY_TYPE[b.type];
    if (!tc) return "";
    const x = (b.col || 0).toString(16);
    const y = (b.row || 0).toString(16);
    const rotStep = (((b.rot || 0) / 90) & 3);
    const flags = rotStep | (b.state ? 4 : 0);
    return tc + x + y + (flags ? flags.toString(16) : "");
  }).filter(Boolean).join("-");
}

function decodeCompactCircuit(codeStr) {
  const tokens = String(codeStr || "").trim().split("-").filter(Boolean);
  const out = [];
  for (const tok of tokens) {
    if (tok.length < 4) continue;
    const type = TYPE_BY_CODE[tok.slice(0, 2).toUpperCase()];
    if (!type || !MODULE_DEFS[type]) continue;
    const col = parseInt(tok[2], 16);
    const row = parseInt(tok[3], 16);
    if (isNaN(col) || isNaN(row) || col < 0 || col >= COLS || row < 0 || row >= ROWS) continue;
    const flags = tok.length >= 5 ? (parseInt(tok[4], 16) || 0) : 0;
    const rot = (flags & 3) * 90;
    const state = !!(flags & 4);
    out.push({ type, col, row, rot, state, count: 0 });
  }
  return out;
}

function getCircuitCodeFromLocation() {
  const h = window.location.hash || "";
  const hm = h.match(/(?:^#|&)c=([^&]+)/);
  if (hm && hm[1]) return decodeURIComponent(hm[1]);
  const params = new URLSearchParams(window.location.search);
  return params.get("c") || "";
}

function tryLoadCircuitFromUrl() {
  try {
    const code = getCircuitCodeFromLocation();
    if (!code) return false;
    const arr = decodeCompactCircuit(code);
    if (arr.length > 0) {
      restoreSnap(JSON.stringify(arr));
      showToast(`Schaltung geladen (${arr.length} Module)!`);
      return true;
    }
  } catch (_) {}
  return false;
}

window.addEventListener("hashchange", () => { tryLoadCircuitFromUrl(); });

function copyTextFallback(text) {
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.left = "-9999px";
  document.body.appendChild(ta);
  ta.focus(); ta.select();
  let ok = false;
  try { ok = document.execCommand("copy"); } catch (_) {}
  ta.remove();
  if (ok) showToast("Kompakter Link kopiert!");
  else window.prompt("Kompakten Link kopieren:", text);
}

document.getElementById("shareUrlBtn")?.addEventListener("click", () => {
  toolsMenu.classList.remove("open");
  try {
    const compact = encodeCompactCircuit();
    if (!compact) { showToast("Board ist leer – erst Bausteine platzieren."); return; }
    const base = window.location.href.split("#")[0].split("?")[0];
    const url = `${base}#c=${compact}`;
    window.location.hash = `c=${compact}`;
    if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
      navigator.clipboard.writeText(url)
        .then(() => showToast(`Kopiert! Code: ${compact}`))
        .catch(() => copyTextFallback(url));
    } else {
      copyTextFallback(url);
    }
    if (typeof announceA11y === "function") announceA11y("Kompakter Schaltungs-Link wurde kopiert.");
  } catch (_) {
    showToast("Link konnte nicht erstellt werden.");
  }
});

document.getElementById("importCodeBtn")?.addEventListener("click", () => {
  toolsMenu.classList.remove("open");
  const raw = window.prompt("Kompakten Code (z. B. PW01-IN114-LS21) oder Link mit #c=... einfügen:");
  if (!raw) return;
  const m = raw.match(/c=([A-Za-z0-9\-]+)/);
  const code = m ? m[1] : raw.trim();
  const arr = decodeCompactCircuit(code);
  if (arr.length > 0) {
    pushHistory();
    restoreSnap(JSON.stringify(arr));
    showToast(`Schaltung geladen (${arr.length} Module)!`);
  } else {
    showToast("Code nicht erkannt – Beispiel: PW01-IN11-OU21");
  }
});

function toPrintBlockSvg(rawSvg, b, darkStyle = false) {
  let s = rawSvg;
  if (!darkStyle) {
    // WICHTIG: Erst dunkle Hintergründe auf helles Grau setzen, DANACH weiße Symbole auf Tiefschwarz!
    s = s
      .replace(/#111827|#182030|#0f172a|#0b0f17|#2c313d/gi, "#e2e8f0")
      .replace(/#f4f6fa/gi, "#0f172a")
      .replace(/#cbd5e1/gi, "#334155")
      .replace(/#facc15/gi, "#b45309")
      .replace(/#4ade80/gi, "#15803d")
      .replace(/#e0f2fe/gi, "#0284c7")
      .replace(/#f8fafc/gi, "#0f172a")
      .replace(/rgba\(56,189,248,0\.14\)/gi, "#e0f2fe");
  }
  // CSS transform-origin entfernen, damit SVG-transform verzerrungsfrei greift!
  s = s.replace(/\s*style="transform-origin:[^"]*"/gi, "");
  // Spiegel & Strahlteiler exakt nach b.rot drehen (ohne Verzerrung)
  if (b.type === "MIRROR" || b.type === "SPLITTER") {
    const ang = ((((b.rot || 0) % 180) + 180) % 180) === 90 ? 90 : 0;
    s = s.replace('data-k="optRot"', `data-k="optRot" transform="rotate(${ang} 50 52)"`);
  }
  // Blende (TOR) Zustand AUF / ZU sichtbar machen
  if (b.type === "GATE" && b.state) {
    s = s.replace('data-k="gateBar"', 'data-k="gateBar" stroke-dasharray="4 5" opacity="0.35"');
  }
  return s;
}

function detectMatchingPreset() {
  const sigOf = (arr) => arr.map(b => `${b.type}@${b.col},${b.row}`).sort().join("|");
  const curSig = sigOf(placed);
  const sel = document.getElementById("presetSelect");
  const cleanOptTitle = (key) => {
    if (!sel) return key;
    const opt = sel.querySelector(`option[value="${key}"]`);
    if (!opt) return key;
    return opt.textContent.replace(/^[\s\d\.\-–—🔴⚡🧠🔧🎯•]+/, "").trim();
  };
  if (sel && sel.value && PRESETS[sel.value] && sigOf(PRESETS[sel.value].blocks) === curSig) {
    return { key: sel.value, title: cleanOptTitle(sel.value), info: PRESETS[sel.value].info };
  }
  for (const [key, p] of Object.entries(PRESETS)) {
    if (sigOf(p.blocks) === curSig) {
      return { key, title: cleanOptTitle(key), info: p.info };
    }
  }
  return null;
}

function buildNeutralCircuitDescription(matchedPreset) {
  if (matchedPreset && matchedPreset.info) return matchedPreset.info;
  if (!placed.length) return "Noch keine Schaltung aufgebaut. Platziere zuerst Bausteine auf dem 11×5-Board.";

  const neutralRules = {
    NOT: "NOT invertiert das Eingangssignal (0 → 1, 1 → 0)",
    AND: "AND schaltet nur dann auf 1, wenn beide Eingänge gleichzeitig aktiv sind",
    NAND: "NAND ist nur dann 0, wenn beide Eingänge gleichzeitig aktiv sind",
    OR: "OR schaltet auf 1, sobald mindestens ein Eingang aktiv ist",
    NOR: "NOR ist nur dann 1, wenn beide Eingänge aus sind",
    XOR: "XOR schaltet auf 1, wenn sich die beiden Eingänge unterscheiden",
    XNOR: "XNOR schaltet auf 1, wenn beide Eingänge identisch sind",
    HA: "der Halbaddierer (HA) addiert zwei Bits zu Summe (S) und Übertrag (C)",
    COUNT: "der Binärzähler (CNT) zählt Eingangsimpulse binär von 00 bis 11 hoch",
    SR_FF: "der Speicher (MEM) hält einen gesetzten Zustand dauerhaft bis zum Reset fest",
    SPLIT: "der Verteiler (SPLIT) teilt ein Signal auf zwei parallele Ausgänge auf",
    LASER: "das Laser-Modul sendet bei aktivem Eingang einen roten Lichtstrahl aus",
    LIGHT: "das Weißlicht-Modul sendet weißes Licht für optische Versuche aus",
    MIRROR: "Spiegel lenken den Lichtstrahl jeweils um 90° um",
    SPLITTER: "der Strahlteiler teilt den Strahl in einen geraden und einen 90°-Pfad",
    PRISMA: "das Prisma zerlegt weißes Licht in die Spektralfarben Rot, Grün und Blau",
    UMKEHR: "der Umkehrspiegel reflektiert den Strahl um 180° zurück",
    GATE: "die Blende (TOR) unterbricht oder öffnet den Lichtstrahl",
    SENSOR: "der Lichtsensor (LDR) schaltet bei Lichteinfall auf 1"
  };

  const count = (t) => placed.filter(b => b.type === t).length;
  const inputs = [];
  if (count("BUTTON")) inputs.push(count("BUTTON") === 1 ? "einen Taster (IN)" : `${count("BUTTON")} Taster (IN)`);
  if (count("GATE"))   inputs.push(count("GATE") === 1 ? "eine Blende (TOR)" : `${count("GATE")} Blenden (TOR)`);
  if (count("CLOCK"))  inputs.push("einen Taktgeber (CLK)");
  if (count("SENSOR")) inputs.push(count("SENSOR") === 1 ? "einen Lichtsensor (LDR)" : `${count("SENSOR")} Lichtsensoren (LDR)`);

  const outputs = [];
  if (count("OUTPUT")) outputs.push(count("OUTPUT") === 1 ? "eine LED-Lampe (OUT)" : `${count("OUTPUT")} LED-Lampen (OUT)`);
  if (count("AMPEL"))  outputs.push(count("AMPEL") === 1 ? "eine Ampel (Rot/Grün)" : `${count("AMPEL")} Ampeln`);
  if (count("MOTOR"))  outputs.push("einen Akustik-Vibrations-Motor (MOT)");

  const logicTypes = [...new Set(placed.map(b => b.type).filter(t => neutralRules[t]))];
  const parts = [];
  if (inputs.length && outputs.length) {
    parts.push(`Diese Schaltung verarbeitet Signale über ${inputs.join(" und ")} und steuert damit ${outputs.join(" sowie ")}.`);
  } else if (inputs.length) {
    parts.push(`Diese Schaltung nutzt ${inputs.join(" und ")} als Signalquelle.`);
  } else {
    parts.push(`Diese Schaltung besteht aus ${placed.length} LogicGrid-Modulen auf dem 11×5-Steckboard.`);
  }
  if (logicTypes.length) {
    const rules = logicTypes.map(t => neutralRules[t]);
    parts.push("Funktionsprinzip: " + rules.join("; ") + ".");
  }
  return parts.join(" ");
}

function buildWorksheetSketchSVG(darkStyle = false) {
  if (!placed.length) {
    return `<div class="sketch-empty">Keine Bausteine auf dem Board – platziere erst Module im Simulator.</div>`;
  }
  let minC = COLS, maxC = 0, minR = ROWS, maxR = 0;
  for (const b of placed) {
    const { bw, bh } = getDims(b.type, b.rot);
    minC = Math.min(minC, b.col);
    maxC = Math.max(maxC, b.col + bw - 1);
    minR = Math.min(minR, b.row);
    maxR = Math.max(maxR, b.row + bh - 1);
  }
  const cols = maxC - minC + 1;
  const rows = maxR - minR + 1;

  const cell = 76;
  const gap = 8;
  const step = cell + gap;
  const padL = 26, padT = 22, padR = 14, padB = 14;
  const W = padL + cols * step - gap + padR;
  const H = padT + rows * step - gap + padB;

  const rowLetters = ["A", "B", "C", "D", "E", "F"];
  const blockBg = darkStyle ? "#181c24" : "#ffffff";
  const blockStroke = darkStyle ? "#0f172a" : "#0f172a";
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" style="width:100%;max-width:${Math.min(730, Math.max(360, W))}px;height:auto;display:block;margin:6px auto">`;
  svg += `<defs><marker id="wsArr_${darkStyle ? 'd' : 'l'}" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,1 L7,4 L0,7 Z" fill="#0f172a"/></marker></defs>`;
  svg += `<rect x="0" y="0" width="${W}" height="${H}" rx="8" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.2"/>`;

  // Koordinaten-Beschriftung (Spalten 1..11, Zeilen A..E)
  for (let c = minC; c <= maxC; c++) {
    const x = padL + (c - minC) * step + cell / 2;
    svg += `<text x="${x}" y="15" text-anchor="middle" font-size="10" font-weight="700" fill="#64748b">${c + 1}</text>`;
  }
  for (let r = minR; r <= maxR; r++) {
    const y = padT + (r - minR) * step + cell / 2 + 3;
    svg += `<text x="13" y="${y}" text-anchor="middle" font-size="10" font-weight="700" fill="#64748b">${rowLetters[r] || (r + 1)}</text>`;
  }

  // Hintergrund-Rasterzellen
  for (let r = minR; r <= maxR; r++) {
    for (let c = minC; c <= maxC; c++) {
      const x = padL + (c - minC) * step;
      const y = padT + (r - minR) * step;
      svg += `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="6" fill="#f8fafc" stroke="#e2e8f0" stroke-width="1" stroke-dasharray="3 2"/>`;
    }
  }

  // Zuordnung Eingänge (A, B, C) & Ausgänge (S, C / OUT 1, OUT 2) passend zur Wahrheitstabelle!
  const ttInputs = placed.filter(b => (b.type === "BUTTON" && b.powered) || b.type === "GATE").sort((a, b) => a.row - b.row || a.col - b.col);
  const ttOutputs = placed.filter(b => (b.type === "OUTPUT" || b.type === "AMPEL" || b.type === "MOTOR") && b.powered).sort((a, b) => a.row - b.row || a.col - b.col);
  const hasHA = placed.some(b => b.type === "HA" && b.powered);
  const badgeMap = new Map();
  const letters = ["A", "B", "C", "D"];
  ttInputs.forEach((inp, idx) => {
    if (inp.type === "BUTTON") badgeMap.set(inp.id, letters[idx] || `I${idx + 1}`);
    else if (inp.type === "GATE") badgeMap.set(inp.id, ttInputs.filter(x => x.type === "GATE").length > 1 ? `T${idx + 1}` : "TOR");
  });
  ttOutputs.forEach((out, idx) => {
    if (hasHA && ttOutputs.length === 2 && out.type === "OUTPUT") badgeMap.set(out.id, idx === 0 ? "S" : "C");
    else if (ttOutputs.length > 1) badgeMap.set(out.id, `Q${idx + 1}`);
    else badgeMap.set(out.id, "Q");
  });

  // 1:1 3D-Deckel-Symbole verzerrungsfrei über verschachteltes <svg preserveAspectRatio="xMidYMid meet"> einbetten!
  for (const b of placed) {
    const d = MODULE_DEFS[b.type] || { label: b.type, h: 1, ic: "" };
    const { bw: gw, bh: gh } = getDims(b.type, b.rot);
    const x = padL + (b.col - minC) * step;
    const y = padT + (b.row - minR) * step;
    const bw = gw * cell + (gw - 1) * gap;
    const bh = gh * cell + (gh - 1) * gap;
    const cx = x + bw / 2, cy = y + bh / 2;

    svg += `<rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="8" fill="${blockBg}" stroke="${blockStroke}" stroke-width="2"/>`;

    // Verzerrungsfreie 1:1 Deckel-Grafik aus buildBlockSVG()
    const rawW = cell;
    const rawH = d.h === 2 ? (cell * 2 + gap) : cell;
    const innerRaw = toPrintBlockSvg(buildBlockSVG(b.type, b.addon), b, darkStyle)
      .replace(/^<svg[^>]*>/i, "")
      .replace(/<\/svg>\s*$/i, "");
    const vbH = d.h === 2 ? 210 : 100;
    const rot = (b.type === "MIRROR" || b.type === "SPLITTER") ? 0 : (((b.rot || 0) % 360 + 360) % 360);
    const innerSvg = `<svg x="${(cx - rawW / 2 + 2).toFixed(1)}" y="${(cy - rawH / 2 + 2).toFixed(1)}" width="${rawW - 4}" height="${rawH - 4}" viewBox="0 0 100 ${vbH}" preserveAspectRatio="xMidYMid meet">${innerRaw}</svg>`;
    if (rot) {
      svg += `<g transform="rotate(${rot} ${cx} ${cy})">${innerSvg}</g>`;
    } else {
      svg += innerSvg;
    }

    // Wahrheitstabellen-Buchstabe (A, B, C / S, C / Q1, Q2) direkt am Baustein!
    const badge = badgeMap.get(b.id);
    if (badge) {
      const isOut = (b.type === "OUTPUT" || b.type === "AMPEL" || b.type === "MOTOR");
      const bx = isOut ? (x + bw - 14) : (x + 14);
      const by = y + 12;
      const bFill = isOut ? "#16a34a" : "#0284c7";
      svg += `<rect x="${bx - 10}" y="${by - 8}" width="20" height="15" rx="4" fill="${bFill}" stroke="#ffffff" stroke-width="1.2"/>`;
      svg += `<text x="${bx}" y="${by + 3}" text-anchor="middle" font-size="9.5" font-weight="800" fill="#ffffff">${badge}</text>`;
    }

    // Kontaktpunkte (Pogo-Pins: ○ Eingang, ● Ausgang)
    const { females, males } = getPortsFor(b.type, b.col, b.row, b.rot);
    for (const p of females) {
      const px = padL + (p.col - minC) * step + cell / 2 + p.dx * (cell / 2);
      const py = padT + (p.row - minR) * step + cell / 2 + p.dy * (cell / 2);
      svg += `<circle cx="${px}" cy="${py}" r="3.2" fill="#ffffff" stroke="#0f172a" stroke-width="1.5"/>`;
    }
    for (const p of males) {
      const px = padL + (p.col - minC) * step + cell / 2 + p.dx * (cell / 2);
      const py = padT + (p.row - minR) * step + cell / 2 + p.dy * (cell / 2);
      svg += `<circle cx="${px}" cy="${py}" r="3.2" fill="#0f172a" stroke="#0f172a" stroke-width="1.5"/>`;
    }
  }

  // Elektrische Verbindungs-Pfeile zwischen benachbarten Blöcken (in jeder Richtung!)
  for (const b of placed) {
    const { males } = getPortsFor(b.type, b.col, b.row, b.rot);
    for (const mp of males) {
      const nb = cellOccupant(mp.col + mp.dx, mp.row + mp.dy);
      if (!nb) continue;
      const nbPorts = getPortsFor(nb.type, nb.col, nb.row, nb.rot);
      const match = nbPorts.females.some(fp => fp.col === mp.col + mp.dx && fp.row === mp.row + mp.dy && fp.dx === -mp.dx && fp.dy === -mp.dy);
      if (!match) continue;
      const x1 = padL + (mp.col - minC) * step + cell / 2 + mp.dx * (cell / 2);
      const y1 = padT + (mp.row - minR) * step + cell / 2 + mp.dy * (cell / 2);
      const x2 = x1 + mp.dx * gap;
      const y2 = y1 + mp.dy * gap;
      svg += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#0f172a" stroke-width="2.2" marker-end="url(#wsArr_${darkStyle ? 'd' : 'l'})"/>`;
    }
  }

  // Optische Strahlen (falls Laser/Weißlicht aktiv sind)
  if (typeof lastLaserSegments !== "undefined" && Array.isArray(lastLaserSegments) && lastLaserSegments.length) {
    const printBeamColor = (m) => {
      const k = m & 7;
      if (k === 1) return "#dc2626";
      if (k === 2) return "#16a34a";
      if (k === 4) return "#2563eb";
      if (k === 3) return "#d97706";
      if (k === 5) return "#9333ea";
      if (k === 6) return "#0891b2";
      return "#334155";
    };
    for (const s of lastLaserSegments) {
      const x1 = padL + (s.c1 - minC) * step + cell / 2;
      const y1 = padT + (s.r1 - minR) * step + cell / 2;
      const x2 = padL + (s.c2 - minC) * step + cell / 2;
      const y2 = padT + (s.r2 - minR) * step + cell / 2;
      const col = printBeamColor(s.mask);
      svg += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="2.4" stroke-dasharray="${s.returned ? '5 3' : 'none'}" opacity="0.88"/>`;
    }
  }

  svg += `</svg>`;
  return svg;
}

function buildWorksheetTruthTable() {
  const hasCount = placed.some(b => b.type === "COUNT" && b.powered);
  const hasLatch = placed.some(b => b.type === "SR_FF" && b.powered);
  const hasHA    = placed.some(b => b.type === "HA" && b.powered);
  const ins  = placed.filter(b => (b.type === "BUTTON" && b.powered) || b.type === "GATE").sort((a, b) => a.row - b.row || a.col - b.col);
  const outs = placed.filter(b => (b.type === "OUTPUT" || b.type === "AMPEL" || b.type === "MOTOR") && b.powered).sort((a, b) => a.row - b.row || a.col - b.col);

  if (hasCount) {
    return `<table class="tt-ws">
      <tr><th>Takt-Impuls</th><th>Q1 (2er-Stelle)</th><th>Q0 (1er-Stelle)</th><th>Binär / Dezimal</th></tr>
      <tr><td>Start (Reset)</td><td class="ans">0</td><td class="ans">0</td><td class="ans">00 (0)</td></tr>
      <tr><td>1. Takt</td><td class="ans">0</td><td class="ans"><strong>1</strong></td><td class="ans">01 (1)</td></tr>
      <tr><td>2. Takt</td><td class="ans"><strong>1</strong></td><td class="ans">0</td><td class="ans">10 (2)</td></tr>
      <tr><td>3. Takt</td><td class="ans"><strong>1</strong></td><td class="ans"><strong>1</strong></td><td class="ans">11 (3)</td></tr>
      <tr><td>4. Takt</td><td class="ans">0</td><td class="ans">0</td><td class="ans">00 (Überlauf)</td></tr>
    </table>`;
  }
  if (hasLatch) {
    return `<table class="tt-ws">
      <tr><th>S (Set)</th><th>R (Reset)</th><th>Ausgang Q</th><th>Zustand</th></tr>
      <tr><td>0</td><td>0</td><td class="ans">Q<sub>alt</sub></td><td class="ans">Speichern (hält Zustand)</td></tr>
      <tr><td><strong>1</strong></td><td>0</td><td class="ans"><strong>1</strong></td><td class="ans">SET (Alarm / Ein gespeichert)</td></tr>
      <tr><td>0</td><td><strong>1</strong></td><td class="ans">0</td><td class="ans">RESET (zurückgesetzt)</td></tr>
      <tr><td><strong>1</strong></td><td><strong>1</strong></td><td class="ans">–</td><td class="ans">Ungültig (nicht gleichzeitig)</td></tr>
    </table>`;
  }
  if (!ins.length || !outs.length || ins.length > 3) {
    return `<p><em>Keine automatische Wahrheitstabelle für diese Schaltung (verbinde 1–3 Eingänge mit mindestens einem Ausgang).</em></p>`;
  }

  const outLabel = (o, idx) => {
    if (hasHA && outs.length === 2 && o.type === "OUTPUT") return idx === 0 ? "S (Summe)" : "C (Übertrag)";
    if (o.type === "AMPEL") return outs.filter(x => x.type === "AMPEL").length > 1 ? `AMPEL ${idx + 1}` : "AMPEL (0=Rot / 1=Grün)";
    if (o.type === "MOTOR") return "MOTOR (Akustik)";
    return outs.length === 1 ? "OUT (Q)" : `OUT ${idx + 1}`;
  };
  const gateTotal = ins.filter(x => x.type === "GATE").length;
  const btnTotal = ins.filter(x => x.type === "BUTTON").length;
  let gCnt = 0, bCnt = 0;
  const inLabel = (inp) => {
    if (inp.type === "GATE") {
      gCnt++;
      return gateTotal > 1 ? `TOR ${gCnt} (0=Zu / 1=Auf)` : "TOR (0=Zu / 1=Auf)";
    }
    bCnt++;
    return btnTotal === 1 ? "IN (A)" : `IN ${bCnt} (${["A","B","C"][bCnt - 1] || bCnt})`;
  };

  let html = `<table class="tt-ws"><tr>`;
  ins.forEach((inp, i) => { html += `<th>${inLabel(inp, i)}</th>`; });
  outs.forEach((o, i) => { html += `<th>${outLabel(o, i)}</th>`; });
  html += `</tr>`;

  const rows = 1 << ins.length;
  for (let mask = 0; mask < rows; mask++) {
    const clone = placed.map(b => ({ ...b }));
    const cIns = clone.filter(b => (b.type === "BUTTON" && b.powered) || b.type === "GATE").sort((a, b) => a.row - b.row || a.col - b.col);
    cIns.forEach((ci, idx) => {
      ci.state = !!((mask >> (ins.length - 1 - idx)) & 1);
    });
    runSimulationOn(clone, false);
    const cOuts = clone.filter(b => (b.type === "OUTPUT" || b.type === "AMPEL" || b.type === "MOTOR") && b.powered).sort((a, b) => a.row - b.row || a.col - b.col);
    html += `<tr>`;
    cIns.forEach(ci => {
      const v = ci.state ? 1 : 0;
      html += `<td class="${v ? 'tt-one' : 'tt-zero'}">${v}</td>`;
    });
    cOuts.forEach(co => {
      const v = co.inA ? 1 : 0;
      const txt = co.type === "AMPEL" ? (v ? "1 (Grün)" : "0 (Rot)") : String(v);
      html += `<td class="ans ${v ? 'tt-one' : 'tt-zero'}">${txt}</td>`;
    });
    html += `</tr>`;
  }
  html += `</table>`;
  return html;
}

// === 100 % OFFLINE QR-CODE GENERATOR (ISO/IEC 18004, ECC-L, V1–V7, SVG) ===
function makeQrSvg(text, sizePx = 88) {
  const bytes = Array.from(new TextEncoder().encode(String(text || "")));
  // [ver, size, dataTotal, ecPerBlk, blocks, alignCenters]
  const SPECS = [
    [1, 21,  19,  7, 1, []],
    [2, 25,  34, 10, 1, [6, 18]],
    [3, 29,  55, 15, 1, [6, 22]],
    [4, 33,  80, 20, 1, [6, 26]],
    [5, 37, 108, 26, 1, [6, 30]],
    [6, 41, 136, 18, 2, [6, 34]],
    [7, 45, 156, 20, 2, [6, 22, 38]]
  ];
  let spec = SPECS.find(s => (bytes.length + 2) <= s[2]);
  if (!spec) {
    spec = SPECS[SPECS.length - 1];
    bytes.length = spec[2] - 2;
  }
  const [ver, N, dataTotal, ecPerBlk, blocks, align] = spec;

  // GF(256) mit Primitivpolynom 0x11d
  const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
  for (let i = 0, v = 1; i < 255; i++) {
    EXP[i] = v; LOG[v] = i;
    v = (v << 1) ^ (v & 0x80 ? 0x11d : 0);
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  const gfMul = (a, b) => (a && b) ? EXP[LOG[a] + LOG[b]] : 0;

  // Reed-Solomon Generatorpolynom
  let gen = [1];
  for (let i = 0; i < ecPerBlk; i++) {
    const next = new Array(gen.length + 1).fill(0);
    for (let j = 0; j < gen.length; j++) {
      next[j] ^= gen[j];
      next[j + 1] ^= gfMul(gen[j], EXP[i]);
    }
    gen = next;
  }
  const rsEncode = (data) => {
    const rem = new Array(ecPerBlk).fill(0);
    for (const d of data) {
      const f = d ^ rem.shift();
      rem.push(0);
      if (f) for (let j = 0; j < ecPerBlk; j++) rem[j] ^= gfMul(gen[j + 1], f);
    }
    return rem;
  };

  // Bitstream (Byte-Mode 0100 + 8-Bit Länge + Daten + Terminator + Padding)
  const bits = [];
  const pushBits = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1); };
  pushBits(0b0100, 4);
  pushBits(bytes.length, 8);
  for (const b of bytes) pushBits(b, 8);
  pushBits(0, Math.min(4, dataTotal * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const dc = [];
  for (let i = 0; i < bits.length; i += 8) {
    let v = 0; for (let j = 0; j < 8; j++) v = (v << 1) | bits[i + j];
    dc.push(v);
  }
  for (let p = 0; dc.length < dataTotal; p++) dc.push(p % 2 === 0 ? 0xec : 0x11);

  // Blöcke aufteilen & interleaven
  const blkLen = dataTotal / blocks;
  const dBlks = [], eBlks = [];
  for (let b = 0; b < blocks; b++) {
    const slice = dc.slice(b * blkLen, (b + 1) * blkLen);
    dBlks.push(slice);
    eBlks.push(rsEncode(slice));
  }
  const codewords = [];
  for (let i = 0; i < blkLen; i++) for (let b = 0; b < blocks; b++) codewords.push(dBlks[b][i]);
  for (let i = 0; i < ecPerBlk; i++) for (let b = 0; b < blocks; b++) codewords.push(eBlks[b][i]);

  // Matrix aufbauen
  const M = Array.from({ length: N }, () => new Int8Array(N).fill(-1));
  const isFunc = Array.from({ length: N }, () => new Uint8Array(N));
  const setFunc = (r, c, v) => { if (r >= 0 && r < N && c >= 0 && c < N) { M[r][c] = v; isFunc[r][c] = 1; } };
  const drawFinder = (r0, c0) => {
    for (let dr = -1; dr <= 7; dr++) for (let dc2 = -1; dc2 <= 7; dc2++) {
      const inB = dr >= 0 && dr <= 6 && dc2 >= 0 && dc2 <= 6;
      const v = inB && (dr === 0 || dr === 6 || dc2 === 0 || dc2 === 6 || (dr >= 2 && dr <= 4 && dc2 >= 2 && dc2 <= 4)) ? 1 : 0;
      setFunc(r0 + dr, c0 + dc2, v);
    }
  };
  drawFinder(0, 0); drawFinder(0, N - 7); drawFinder(N - 7, 0);
  for (let i = 8; i < N - 8; i++) { setFunc(6, i, i % 2 === 0 ? 1 : 0); setFunc(i, 6, i % 2 === 0 ? 1 : 0); }
  for (const ar of align) for (const ac of align) {
    if (isFunc[ar][ac]) continue;
    for (let dr = -2; dr <= 2; dr++) for (let dc2 = -2; dc2 <= 2; dc2++) {
      setFunc(ar + dr, ac + dc2, (Math.max(Math.abs(dr), Math.abs(dc2)) !== 1) ? 1 : 0);
    }
  }
  // Format-Bits (ECC-L + Mask 0 => 0x77c4) + Dark-Modul
  const FMT = 0x77c4;
  for (let i = 0; i < 15; i++) {
    const bit = (FMT >> (14 - i)) & 1;
    if (i < 6) setFunc(8, i, bit);
    else if (i < 8) setFunc(8, i + 1, bit);
    else setFunc(8, N - 15 + i, bit);
    if (i < 8) setFunc(N - 1 - i, 8, bit);
    else if (i === 8) setFunc(7, 8, bit);
    else setFunc(14 - i, 8, bit);
  }
  setFunc(N - 8, 8, 1);
  // Version-Info ab V7 (V7 = 0x07c94)
  if (ver === 7) {
    const V7 = 0x07c94;
    for (let i = 0; i < 18; i++) {
      const bit = (V7 >> i) & 1;
      const a = Math.floor(i / 3), b2 = (i % 3) + N - 11;
      setFunc(a, b2, bit); setFunc(b2, a, bit);
    }
  }

  // Daten-Bits im Zickzack eintragen + Mask 0 ((r+c)%2===0) anwenden
  let bitIdx = 0;
  const totalBits = codewords.length * 8;
  for (let right = N - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    const upward = ((right + 1) & 2) === 0;
    for (let step = 0; step < N; step++) {
      const r = upward ? (N - 1 - step) : step;
      for (let j = 0; j < 2; j++) {
        const c = right - j;
        if (isFunc[r][c]) continue;
        const bit = bitIdx < totalBits ? ((codewords[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1) : 0;
        bitIdx++;
        M[r][c] = bit ^ (((r + c) % 2 === 0) ? 1 : 0);
      }
    }
  }

  const q = 2; // Quiet Zone
  let rects = "";
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    if (M[r][c] === 1) rects += `<rect x="${c + q}" y="${r + q}" width="1" height="1"/>`;
  }
  const vb = N + q * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vb} ${vb}" width="${sizePx}" height="${sizePx}" shape-rendering="crispEdges"><rect width="${vb}" height="${vb}" fill="#ffffff"/><g fill="#0f172a">${rects}</g></svg>`;
}

// ============================================================================
// NEUE WERKZEUGE: SCHALTUNG ZENTRIEREN, BOARD-ZOOM & OFFLINE-QR-OVERLAY
// ============================================================================
document.getElementById("centerBoardBtn")?.addEventListener("click", () => {
  toolsMenu.classList.remove("open");
  if (isQuizLocked() || !placed.length) return;
  let minC = COLS, maxC = -1, minR = ROWS, maxR = -1;
  for (const b of placed) {
    const { bw, bh } = getDims(b.type, b.rot);
    minC = Math.min(minC, b.col);
    maxC = Math.max(maxC, b.col + bw - 1);
    minR = Math.min(minR, b.row);
    maxR = Math.max(maxR, b.row + bh - 1);
  }
  const spanC = maxC - minC + 1;
  const spanR = maxR - minR + 1;
  const targetC = Math.floor((COLS - spanC) / 2);
  const targetR = Math.floor((ROWS - spanR) / 2);
  const dc = targetC - minC;
  const dr = targetR - minR;
  if (dc === 0 && dr === 0) return;
  pushHistory();
  for (const b of placed) {
    b.col += dc;
    b.row += dr;
  }
  playSnapClick(true);
  syncAll();
  if (typeof announceA11y === "function") announceA11y("Schaltung mittig auf dem Board ausgerichtet.");
});

const boardZoomSel = document.getElementById("boardZoomSel");
function applyBoardZoom(val) {
  const mode = (val === "sm" || val === "lg") ? val : "md";
  document.body.classList.toggle("zoom-sm", mode === "sm");
  document.body.classList.toggle("zoom-lg", mode === "lg");
  if (boardZoomSel) boardZoomSel.value = mode;
  try { localStorage.setItem("lg_board_zoom", mode); } catch (_) {}
  requestAnimationFrame(() => syncAll());
}
if (boardZoomSel) {
  try {
    const savedZoom = localStorage.getItem("lg_board_zoom");
    if (savedZoom === "sm" || savedZoom === "lg") applyBoardZoom(savedZoom);
  } catch (_) {}
  boardZoomSel.addEventListener("change", (e) => applyBoardZoom(e.target.value));
}

const qrModalEl = document.getElementById("qrModal");
let lastQrShareUrl = "";
function closeQrModal() {
  qrModalEl?.classList.remove("open");
}
function openQrModal() {
  toolsMenu.classList.remove("open");
  const compact = encodeCompactCircuit();
  if (!compact) { alert("Board ist leer – platziere erst Bausteine."); return; }
  const isLocal = location.protocol === "file:" || location.hostname === "localhost" || location.hostname === "127.0.0.1";
  const baseUrl = isLocal ? "https://visiongrid-app.github.io/logic-blocks.html" : (location.href.split("#")[0].split("?")[0]);
  lastQrShareUrl = `${baseUrl}#c=${compact}`;
  const svgBox = document.getElementById("qrSvgBox");
  const codeBox = document.getElementById("qrCodeText");
  const nameEl = document.getElementById("qrCircuitName");
  if (svgBox) svgBox.innerHTML = makeQrSvg(lastQrShareUrl, 224);
  if (codeBox) codeBox.textContent = compact;
  const presetLbl = document.getElementById("presetTriggerLbl")?.textContent || "";
  if (nameEl) nameEl.textContent = (presetLbl && presetLbl !== "Fallbeispiele …") ? presetLbl : `Eigene Schaltung (${placed.length} Module)`;
  qrModalEl?.classList.add("open");
}
document.getElementById("qrOverlayBtn")?.addEventListener("click", openQrModal);
document.getElementById("qrCloseBtn")?.addEventListener("click", closeQrModal);
qrModalEl?.addEventListener("click", (e) => { if (e.target === qrModalEl) closeQrModal(); });
document.getElementById("qrCopyLinkBtn")?.addEventListener("click", () => {
  if (!lastQrShareUrl) return;
  navigator.clipboard?.writeText(lastQrShareUrl).then(() => {
    const btn = document.getElementById("qrCopyLinkBtn");
    if (btn) { btn.textContent = "Link kopiert"; setTimeout(() => { btn.textContent = "Link kopieren"; }, 1800); }
  }).catch(() => {
    prompt("Schaltungs-Link kopieren:", lastQrShareUrl);
  });
});

// ============================================================================
// 1-KLICK SCHALTPLAN-PNG-EXPORT (RETINA 2× · 100 % OFFLINE)
// ============================================================================
document.getElementById("exportPngBtn")?.addEventListener("click", () => {
  toolsMenu.classList.remove("open");
  if (!placed.length) {
    alert("Platziere erst mindestens einen Baustein auf dem Board.");
    return;
  }
  const svgMarkup = buildWorksheetSketchSVG(true);
  const vbMatch = svgMarkup.match(/viewBox="0 0 (\d+(?:\.\d+)?) (\d+(?:\.\d+)?)"/);
  const svgW = vbMatch ? Number(vbMatch[1]) : 640;
  const svgH = vbMatch ? Number(vbMatch[2]) : 320;

  const scale = 2.4;
  const padX = 48, headerH = 74, footerH = 44;
  const drawW = Math.round(svgW * scale);
  const drawH = Math.round(svgH * scale);
  const canvas = document.createElement("canvas");
  canvas.width = drawW + padX * 2;
  canvas.height = drawH + headerH + footerH;
  const ctx = canvas.getContext("2d");

  // Reines weißes Hintergrund-Blatt im L0G1C GR1D Stil
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Kopfzeile
  ctx.fillStyle = "#14171d";
  ctx.font = "800 22px Consolas, monospace";
  ctx.fillText("L0G1C GR1D", padX, 40);
  const presetLbl = document.getElementById("presetTriggerLbl")?.textContent || "";
  const titleTxt = (presetLbl && presetLbl !== "Fallbeispiele …") ? presetLbl : `Eigene Schaltung (${placed.length} Module)`;
  ctx.font = "600 18px 'Segoe UI', Arial, sans-serif";
  ctx.fillStyle = "#475569";
  ctx.textAlign = "right";
  ctx.fillText(titleTxt, canvas.width - padX, 40);
  ctx.textAlign = "left";
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(padX, 56);
  ctx.lineTo(canvas.width - padX, 56);
  ctx.stroke();

  // SVG-Schaltplan laden und gestochen scharf zeichnen
  const cleanSvg = svgMarkup.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ');
  const blob = new Blob([cleanSvg], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const img = new Image();
  img.onload = () => {
    ctx.drawImage(img, padX, headerH, drawW, drawH);
    URL.revokeObjectURL(url);
    // Fußzeile
    ctx.fillStyle = "#64748b";
    ctx.font = "600 13px Consolas, monospace";
    const modCount = `${placed.length} Module · 5V Gridfinity (11×5)`;
    ctx.fillText(modCount, padX, canvas.height - 16);
    ctx.textAlign = "right";
    ctx.fillText("visiongrid-app.github.io/logic-blocks.html", canvas.width - padX, canvas.height - 16);

    const a = document.createElement("a");
    const safeName = titleTxt.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 32) || "schaltplan";
    a.download = `L0G1C-GR1D_${safeName}.png`;
    a.href = canvas.toDataURL("image/png");
    a.click();
    if (typeof announceA11y === "function") announceA11y("Schaltplan als PNG-Bild heruntergeladen.");
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    alert("PNG-Export fehlgeschlagen.");
  };
  img.src = url;
});

document.getElementById("worksheetBtn")?.addEventListener("click", () => {
  toolsMenu.classList.remove("open");
  const counts = {};
  for (const b of placed) counts[b.type] = (counts[b.type] || 0) + 1;
  const bomRows = Object.entries(counts).map(([t, n]) => {
    const d = MODULE_DEFS[t] || { label: t, ic: "-", formula: "" };
    return `<tr><td><strong>${n}× ${d.label}</strong></td><td>${d.ic}</td><td>${d.formula}</td></tr>`;
  }).join("") || `<tr><td colspan="3">Noch keine Bausteine auf dem Board.</td></tr>`;
  const ttHtml = buildWorksheetTruthTable();
  const matched = detectMatchingPreset();
  const defaultTitle = matched
    ? `L0G1C GR1D – ${matched.title}`
    : "L0G1C GR1D – Schaltungs-Arbeitsblatt";
  const safeTitle = defaultTitle.replace(/"/g, "&quot;");
  const neutralDesc = buildNeutralCircuitDescription(matched);
  const sketchLight = buildWorksheetSketchSVG(false);
  const sketchDark  = buildWorksheetSketchSVG(true);
  const compactCode = encodeCompactCircuit();
  const liveBase = (window.location.protocol === "http:" || window.location.protocol === "https:")
    ? window.location.href.split("#")[0].split("?")[0]
    : "https://visiongrid-app.github.io/logic-blocks.html";
  const qrUrl = compactCode ? `${liveBase}#c=${compactCode}` : liveBase;
  const qrSvg = makeQrSvg(qrUrl, 86);
  const win = window.open("", "_blank", "width=860,height=860");
  if (!win) { showToast("Bitte Pop-ups kurz erlauben für die Druckansicht."); return; }
  win.document.write(`<!DOCTYPE html><html lang="de"><head><meta charset="UTF-8"><title>${safeTitle}</title>
  <style>
  *{-webkit-print-color-adjust:exact;print-color-adjust:exact}
  body{font-family:Segoe UI,Arial,sans-serif;color:#111;padding:24px 28px;max-width:780px;margin:auto;line-height:1.45}
  .ws-bar{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;background:#f1f5f9;border:1px solid #cbd5e1;border-radius:8px;padding:8px 12px;margin-bottom:14px;font-size:12px;color:#334155}
  .ws-actions{display:flex;gap:6px;flex-wrap:wrap}
  .ws-bar button{padding:6px 11px;font-weight:700;cursor:pointer;border-radius:6px;border:1px solid #94a3b8;background:#fff;color:#0f172a;font-size:12px}
  .ws-bar button.primary{border-color:#0f172a;background:#0f172a;color:#fff}
  .ws-bar button.active{border-color:#0284c7;background:#e0f2fe;color:#0369a1}
  .ws-head{display:flex;justify-content:space-between;align-items:flex-start;gap:14px;border-bottom:2px solid #111;padding-bottom:10px;margin-bottom:14px}
  .ws-head-left{flex:1;min-width:0}
  .ws-qr{flex:0 0 auto;text-align:center;border:1px solid #cbd5e1;border-radius:8px;padding:5px 6px 4px;background:#fff}
  .ws-qr-lbl{font-size:9.5px;color:#475569;font-weight:700;margin-top:2px}
  .title-input{font-family:inherit;font-size:20px;font-weight:800;color:#0f172a;width:100%;border:1px dashed #cbd5e1;border-radius:6px;padding:4px 6px;margin:0 0 8px;box-sizing:border-box;background:transparent}
  .title-input:focus{outline:none;border-color:#0284c7;background:#f8fafc}
  .sub{color:#555;font-size:12.5px}
  h2{font-size:14.5px;margin:16px 0 6px;color:#0f172a}
  table{width:100%;border-collapse:collapse;font-size:12.5px;margin-bottom:12px}
  th,td{border:1px solid #94a3b8;padding:6px 8px;text-align:left} th{background:#f1f5f9;font-weight:700}
  table.tt-ws th, table.tt-ws td{text-align:center}
  .tt-one{font-weight:800;color:#0f172a;background:#f0fdf4}
  .tt-zero{color:#64748b}
  body.student-mode td.ans{color:transparent !important;background:#ffffff !important}
  body.student-mode td.ans *{visibility:hidden}
  .sketch-box{border:1px solid #cbd5e1;border-radius:8px;padding:10px;background:#fff;margin-bottom:12px;page-break-inside:avoid}
  .sketch-dark{display:none}
  body.dark-blocks .sketch-light{display:none}
  body.dark-blocks .sketch-dark{display:block}
  .sketch-meta{font-size:11px;color:#475569;display:flex;justify-content:space-between;margin-top:6px;font-family:Consolas,monospace}
  .sketch-empty{padding:16px;text-align:center;color:#64748b;font-style:italic}
  .box{border:1px dashed #666;padding:10px 12px;border-radius:6px;background:#fafafa;font-size:13px}
  .desc-edit{outline:none}
  @media print{.no-print{display:none !important} .title-input{border:none;padding:0} body{padding:10px}}</style></head><body>
  <div class="ws-bar no-print">
    <span>Titel &amp; Funktionsbeschreibung direkt anklickbar</span>
    <div class="ws-actions">
      <button id="btnLook" onclick="document.body.classList.toggle('dark-blocks');this.classList.toggle('active')">3D-Look (Schwarz)</button>
      <button id="btnStudent" onclick="document.body.classList.toggle('student-mode');this.classList.toggle('active')">Schülerblatt (leer)</button>
      <button class="primary" onclick="document.title=document.getElementById('wsTitle').value||'L0G1C GR1D Arbeitsblatt';window.print()">Drucken / PDF</button>
    </div>
  </div>
  <div class="ws-head">
    <div class="ws-head-left">
      <input id="wsTitle" class="title-input" type="text" value="${safeTitle}" aria-label="Titel des Arbeitsblatts" />
      <div class="sub">Name: ________________________ · Datum: ____________ · Kurs: _______</div>
    </div>
    <div class="ws-qr" title="${qrUrl}">${qrSvg}<div class="ws-qr-lbl">Im Simulator öffnen</div></div>
  </div>
  <h2>1. Schaltungsskizze (Steckplan auf dem 11×5-Raster)</h2>
  <div class="sketch-box">
    <div class="sketch-light">${sketchLight}</div>
    <div class="sketch-dark">${sketchDark}</div>
    <div class="sketch-meta"><span>Spalten 1–11 · Zeilen A–E · ● Ausgang → ○ Eingang</span><span>Code: ${compactCode || "-"}</span></div>
  </div>
  <h2>2. Verbaute Module (Stückliste)</h2>
  <table><tr><th>Modul</th><th>Echtes Bauteil / IC</th><th>Funktion</th></tr>${bomRows}</table>
  <h2>3. Funktions-Check / Wahrheitstabelle</h2>
  ${ttHtml}
  <h2>4. Funktionsbeschreibung</h2>
  <div class="box"><div class="desc-edit" contenteditable="true">${neutralDesc}</div></div>
  </body></html>`);
  win.document.close();
});

// === FALLBEISPIELE-GALERIE (KATEGORIEN, SUCHE & MODUL-CHIPS) ===
const PRESET_CATS = {
  half_adder: "seq", auto_half_adder: "seq", binary_counter: "seq", click_counter: "seq",
  counter_alarm: "seq", memory_alarm: "seq", blinker: "seq", siren_clock: "seq", gated_latch: "seq",
  ampel_blinker: "seq", mem_ampel_switch: "seq", counter_xor_pattern: "seq",
  staircase: "basis", two_hand: "basis", alarm: "basis", pin_lock: "basis",
  key_compare: "basis", emergency_stop: "basis", nand_universal: "basis",
  day_night_lamp: "basis", xor_compare: "basis", or_ampel_free: "basis", nand_motor_guard: "basis", nor_universal: "basis",
  laser_alarm: "optik", laser_labyrinth: "optik", laser_and: "optik", laser_mem_tresor: "optik",
  laser_counter: "optik", laser_retro: "optik", laser_xor_schleuse: "optik", laser_clk_blink: "optik",
  laser_prisma: "optik", laser_rgb_mix: "optik", laser_periscope: "optik", laser_umkehr_echo: "optik"
};
const PRESET_TITLES = {
  half_adder: "Halbaddierer (1 + 1 = 10)",
  auto_half_adder: "Auto-Halbaddierer",
  binary_counter: "2-Bit-Binärzähler",
  click_counter: "Klick-Zähler",
  counter_alarm: "4-Takt-Sirene",
  staircase: "Treppenhaus-Licht (XOR)",
  two_hand: "Zweihand-Sicherheit (AND)",
  alarm: "Tür- & Fenster-Alarm (OR)",
  memory_alarm: "Alarm mit Speicher (MEM)",
  blinker: "Wechselblinker",
  siren_clock: "Pulsierende Sirene",
  gated_latch: "Alarmanlage mit Takt",
  pin_lock: "2-Bit-Code-Schloss (1-0)",
  key_compare: "Schlüssel-Vergleicher (XNOR)",
  emergency_stop: "Not-Aus-Kette (NOR)",
  nand_universal: "Universalität von NAND",
  day_night_lamp: "Dämmerungs-Schalter (NOT)",
  xor_compare: "Differenz-Melder (XOR + Ampel)",
  or_ampel_free: "Parkhaus-Einfahrt (NOR + Ampel)",
  nand_motor_guard: "Überlast-Abschaltung (NAND + MOT)",
  nor_universal: "Universalität von NOR",
  ampel_blinker: "Ampel-Wechselblinker (CLK)",
  mem_ampel_switch: "Raum-Ampel mit Speicher (MEM)",
  counter_xor_pattern: "Binär-Lichtorgel (CNT + XOR)",
  laser_alarm: "Lichtschranken-Alarm",
  laser_labyrinth: "Spiegel-Labyrinth",
  laser_and: "Optisches AND-Schloss",
  laser_mem_tresor: "Tresor-Alarm mit Speicher",
  laser_counter: "Optischer Stückzähler",
  laser_retro: "Hindernis-Umleitung (3× Spiegel)",
  laser_xor_schleuse: "Optische Schleuse (XOR)",
  laser_clk_blink: "Kabellose Datenübertragung",
  laser_prisma: "RGB-Prisma (Spektral-Zerlegung)",
  laser_rgb_mix: "Additives RGB-Farbmisch-Labor",
  laser_periscope: "Z-Spiegel-Periskop",
  laser_umkehr_echo: "180°-Laser-Echo (Lidar-Prinzip)"
};
const PRESET_CAT_LABELS = { basis: "Basis & Gatter", seq: "Zähler & Speicher", optik: "Optik & Laser" };

let activePresetCat = "all";
const presetModalEl = document.getElementById("presetModal");
const presetGridEl = document.getElementById("presetGrid");
const presetSearchEl = document.getElementById("presetSearch");
const presetTriggerLbl = document.getElementById("presetTriggerLbl");

function updatePresetTriggerLabel(key) {
  if (!presetTriggerLbl) return;
  presetTriggerLbl.textContent = (key && PRESET_TITLES[key]) ? PRESET_TITLES[key] : "Auswählen";
}

function renderPresetCards() {
  if (!presetGridEl) return;
  const q = (presetSearchEl?.value || "").trim().toLowerCase();
  const activeKey = document.getElementById("presetSelect")?.value || "";
  const keys = Object.keys(PRESETS);
  const cards = [];

  keys.forEach((key, idx) => {
    const p = PRESETS[key];
    const cat = PRESET_CATS[key] || "basis";
    if (activePresetCat !== "all" && cat !== activePresetCat) return;
    const title = PRESET_TITLES[key] || key;
    const counts = {};
    for (const b of p.blocks) counts[b.type] = (counts[b.type] || 0) + 1;
    const chipList = Object.entries(counts)
      .filter(([t]) => t !== "POWER")
      .map(([t, n]) => {
        const lbl = MODULE_DEFS[t]?.label || t;
        return n > 1 ? `${n}× ${lbl}` : lbl;
      });
    const hay = `${title} ${p.info} ${chipList.join(" ")}`.toLowerCase();
    if (q && !hay.includes(q)) return;

    const num = String(idx + 1).padStart(2, "0");
    const isAct = key === activeKey;
    const shortDesc = p.info.replace(/^Optik & Laser — [^:]+:\s*/i, "");
    cards.push(`
      <button type="button" class="preset-card ${isAct ? 'active' : ''}" data-key="${key}">
        <div class="pc-top">
          <span class="pc-num">${num}</span>
          <span class="pc-cat">${PRESET_CAT_LABELS[cat] || cat}</span>
        </div>
        <div class="pc-title">${title}</div>
        <div class="pc-desc">${shortDesc}</div>
        <div class="pc-chips">${chipList.slice(0, 6).map(c => `<span>${c}</span>`).join("")}</div>
      </button>
    `);
  });

  presetGridEl.innerHTML = cards.length
    ? cards.join("")
    : `<div class="preset-empty">Keine passende Schaltung gefunden.</div>`;

  presetGridEl.querySelectorAll(".preset-card").forEach(btn => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.key;
      const sel = document.getElementById("presetSelect");
      if (sel) {
        sel.value = key;
        sel.dispatchEvent(new Event("change"));
      }
      closePresetModal();
    });
  });
}

function openPresetModal() {
  if (!presetModalEl) return;
  presetModalEl.classList.add("open");
  renderPresetCards();
  setTimeout(() => presetSearchEl?.focus(), 40);
}
function closePresetModal() {
  presetModalEl?.classList.remove("open");
}

document.getElementById("presetModalBtn")?.addEventListener("click", openPresetModal);
document.getElementById("presetCloseBtn")?.addEventListener("click", closePresetModal);
presetModalEl?.addEventListener("click", (e) => { if (e.target === presetModalEl) closePresetModal(); });
presetSearchEl?.addEventListener("input", renderPresetCards);
document.querySelectorAll("#presetCats .preset-cat").forEach(btn => {
  btn.addEventListener("click", () => {
    activePresetCat = btn.dataset.cat;
    document.querySelectorAll("#presetCats .preset-cat").forEach(b => b.classList.toggle("active", b === btn));
    renderPresetCards();
  });
});

window.addEventListener("resize", () => {
  for (const b of placed) { const en = blockNodes.get(b.id); if (en) positionBlockDOM(b, en); }
  syncSimulation();
});

