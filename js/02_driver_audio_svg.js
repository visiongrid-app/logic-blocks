// ============================================================================
// Logic-Blocks V2.0 — 02_driver_audio_svg.js
// Treiber-Schicht: WebAudio-Synthesizer, SVG-Renderer, 10 Motor-Animationen & Pogo-Ports
// ============================================================================
// ============================================================================
// WEBAUDIO: WEICHER SINUS-PIEZO + MAGNET-KLICK-SOUND
// ============================================================================
let audioCtx = null, osc = null, gainNode = null, lastBeep = false;
function ensureAudio() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === "suspended") audioCtx.resume();
}
let clickerTimer = null;
let vibOsc = null, vibGain = null, noiseBuf = null;
function getClickNoiseBuffer() {
  if (noiseBuf || !audioCtx) return noiseBuf;
  const len = Math.floor(audioCtx.sampleRate * 0.012);
  noiseBuf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const data = noiseBuf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    const env = Math.pow(1 - i / len, 2.2);
    data[i] = (Math.random() * 2 - 1) * env;
  }
  return noiseBuf;
}
function stopMotorAudioNodes() {
  if (clickerTimer) { clearInterval(clickerTimer); clickerTimer = null; }
  try {
    if (vibGain && audioCtx) {
      const now = audioCtx.currentTime;
      vibGain.gain.cancelScheduledValues(now);
      vibGain.gain.setTargetAtTime(0.0001, now, 0.018);
    }
    const oldOsc = vibOsc;
    vibOsc = null; vibGain = null;
    setTimeout(() => { try { if (oldOsc) oldOsc.stop(); } catch (_) {} }, 70);
  } catch (_) {}
}
function setBuzzerAudio(on) {
  if (on === lastBeep) return;
  lastBeep = on;
  stopMotorAudioNodes();
  if (!soundEnabled || !on) return;
  try {
    ensureAudio();
    const now = audioCtx.currentTime;
    // 1) Echtes N20-Getriebemotor-Surren (tiefes 78 Hz Brummen)
    vibOsc = audioCtx.createOscillator();
    vibGain = audioCtx.createGain();
    vibOsc.type = "triangle";
    vibOsc.frequency.setValueAtTime(78, now);
    vibGain.gain.setValueAtTime(0.001, now);
    vibGain.gain.linearRampToValueAtTime(0.11, now + 0.025);
    vibOsc.connect(vibGain);
    vibGain.connect(audioCtx.destination);
    vibOsc.start(now);
  } catch (_) {}

  // 2) Echtes schnelles 3D-Druck-PLA-Rattern ("brbrbrrr" = 15 Zähne × 2.5 U/s ≈ 37 Hz / alle 27 ms!)
  const playRattleClick = () => {
    if (!soundEnabled || !lastBeep) return;
    try {
      ensureAudio();
      const t = audioCtx.currentTime;
      const src = audioCtx.createBufferSource();
      src.buffer = getClickNoiseBuffer();
      const bp = audioCtx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(1450 + Math.random() * 250, t);
      bp.Q.setValueAtTime(2.6, t);
      const g = audioCtx.createGain();
      g.gain.setValueAtTime(0.32, t);
      src.connect(bp); bp.connect(g); g.connect(audioCtx.destination);
      src.start(t);
    } catch (_) {}
  };
  playRattleClick();
  clickerTimer = setInterval(playRattleClick, 27);
}
function playSnapClick(magnetic) {
  if (!soundEnabled) return;
  try {
    ensureAudio();
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(magnetic ? 520 : 280, audioCtx.currentTime);
    o.frequency.exponentialRampToValueAtTime(magnetic ? 180 : 120, audioCtx.currentTime + 0.045);
    g.gain.setValueAtTime(magnetic ? 0.06 : 0.03, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.045);
    o.connect(g); g.connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + 0.05);
  } catch (_) {}
}

function playVictoryFanfare() {
  if (!soundEnabled) return;
  try {
    ensureAudio();
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 - E5 - G5 - C6
    notes.forEach((freq, i) => {
      const t = audioCtx.currentTime + i * 0.095;
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.055, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(t); o.stop(t + 0.25);
    });
  } catch (_) {}
}

// ============================================================================
// 1:1 SVG SYMBOLE (EXAKT WIE AUF DEN NEUEN AUSFÜHRLICHEN 3D-DECKELN!)
// ============================================================================
function buildBlockSVG(type, addon) {
  const def = MODULE_DEFS[type];
  const is2 = def.h === 2;
  const W = 100, H = is2 ? 210 : 100;
  const col = "#f4f6fa";
  const subCol = "#cbd5e1";
  const topLbl = `<text x="50" y="${is2 ? 21 : 17}" fill="${col}" font-size="${is2 ? 16 : 14}" font-weight="800" text-anchor="middle" font-family="Arial, sans-serif">${def.label}</text>`;
  const botLbl = `<text data-k="botLbl" x="50" y="${is2 ? 198 : 92}" fill="${subCol}" font-size="${is2 ? 12 : 11}" font-weight="700" text-anchor="middle" font-family="Arial, sans-serif">${def.sub}</text>`;
  let inner = "";

  if (type === "POWER") {
    const pCol = "#facc15";
    inner = `
      ${topLbl}${botLbl}
      <circle cx="50" cy="52" r="18" fill="none" stroke="${pCol}" stroke-width="5"/>
      <polyline points="54,41 44,52 54,52 46,63" fill="none" stroke="${pCol}" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>
      <line x1="68" y1="52" x2="94" y2="52" stroke="${col}" stroke-width="5" stroke-linecap="round"/>
      <polyline points="84,43 95,52 84,61" fill="none" stroke="${col}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
    `;
  } else if (type === "BUTTON") {
    inner = `
      ${topLbl}${botLbl}
      <line x1="4" y1="52" x2="30" y2="52" stroke="${subCol}" stroke-width="4" stroke-dasharray="6,5" stroke-linecap="round"/>
      <text x="17" y="42" fill="${subCol}" font-size="9.5" font-weight="800" text-anchor="middle">5V</text>
      <circle data-k="glow" cx="50" cy="52" r="22" fill="none" stroke="#ff3b30" stroke-width="5.5" opacity="0"/>
      <circle data-k="ring" cx="50" cy="52" r="18" fill="none" stroke="${col}" stroke-width="5"/>
      <line data-k="out" x1="68" y1="52" x2="96" y2="52" stroke="${col}" stroke-width="5" stroke-linecap="round"/>
    `;
  } else if (type === "OUTPUT") {
    inner = `
      ${topLbl}${botLbl}
      <line data-k="inA" x1="4" y1="52" x2="34" y2="52" stroke="${col}" stroke-width="5" stroke-linecap="round"/>
      <circle data-k="glow" cx="50" cy="52" r="18" fill="#ff3b30" opacity="0"/>
      <circle cx="50" cy="52" r="15" fill="none" stroke="${col}" stroke-width="4.8"/>
      <circle data-k="led" cx="50" cy="52" r="9" fill="#2c313d"/>
    `;
  } else if (type === "AMPEL") {
    inner = `
      ${topLbl}${botLbl}
      <line data-k="inA" x1="4" y1="52" x2="34" y2="52" stroke="${col}" stroke-width="5" stroke-linecap="round"/>
      <rect x="36" y="25" width="28" height="54" rx="10" fill="#111827" stroke="${col}" stroke-width="3"/>
      <circle data-k="ampRGlow" cx="50" cy="40" r="12" fill="#ef4444" opacity="0"/>
      <circle data-k="ampR" cx="50" cy="40" r="8" fill="#451a1a" stroke="#64748b" stroke-width="1.5"/>
      <circle data-k="ampGGlow" cx="50" cy="64" r="12" fill="#22c55e" opacity="0"/>
      <circle data-k="ampG" cx="50" cy="64" r="8" fill="#143322" stroke="#64748b" stroke-width="1.5"/>
    `;
  } else if (type === "MOTOR") {
    inner = `
      ${topLbl}${botLbl}
      <line data-k="inA" x1="4" y1="52" x2="27" y2="52" stroke="${col}" stroke-width="5" stroke-linecap="round"/>
      <circle data-k="mGlow" cx="50" cy="52" r="24" fill="#22c55e" opacity="0"/>
      <g data-k="anim1" class="motor-vib">
        <g class="motor-rotor">
          <circle cx="48" cy="52" r="14" fill="none" stroke="${col}" stroke-width="3.2" stroke-dasharray="4 3"/>
          <circle cx="48" cy="52" r="6.5" fill="none" stroke="${col}" stroke-width="2.4"/>
          <line x1="48" y1="40" x2="48" y2="64" stroke="${col}" stroke-width="2.4"/>
          <line x1="36" y1="52" x2="60" y2="52" stroke="${col}" stroke-width="2.4"/>
        </g>
        <circle cx="48" cy="52" r="3.4" fill="#c084fc"/>
      </g>
      <path data-k="anim2" class="motor-wave" d="M 69 41 A 15 15 0 0 1 69 63" fill="none" stroke="#f97316" stroke-width="3.2" stroke-linecap="round"/>
      <path data-k="anim3" class="motor-wave" d="M 76 35 A 22 22 0 0 1 76 69" fill="none" stroke="#c084fc" stroke-width="2.6" stroke-linecap="round"/>
    `;
  } else if (type === "LASER") {
    inner = `
      <g data-k="uprightTop">${topLbl}</g>
      <g data-k="uprightBot">${botLbl}</g>
      <line data-k="inA" x1="4" y1="52" x2="24" y2="52" stroke="${col}" stroke-width="4.5" stroke-linecap="round"/>
      <rect x="24" y="38" width="38" height="28" rx="6" fill="#182030" stroke="${col}" stroke-width="2.8"/>
      <line x1="32" y1="44" x2="54" y2="44" stroke="#64748b" stroke-width="1.8" stroke-linecap="round"/>
      <line x1="32" y1="60" x2="54" y2="60" stroke="#64748b" stroke-width="1.8" stroke-linecap="round"/>
      <rect x="62" y="42" width="13" height="20" rx="2.5" fill="#b45309" stroke="#fbbf24" stroke-width="2"/>
      <circle data-k="lsrGlow" cx="82" cy="52" r="14" fill="#ef4444" opacity="0"/>
      <circle data-k="lsrDot" cx="78" cy="52" r="4.5" fill="#7f1d1d" stroke="#fca5a5" stroke-width="1.4"/>
      <line data-k="lsrStub" x1="82" y1="52" x2="98" y2="52" stroke="#ff4444" stroke-width="3.2" stroke-linecap="round" opacity="0"/>
    `;
  } else if (type === "LIGHT") {
    inner = `
      <g data-k="uprightTop">${topLbl}</g>
      <g data-k="uprightBot">${botLbl}</g>
      <line data-k="inA" x1="4" y1="52" x2="24" y2="52" stroke="${col}" stroke-width="4.5" stroke-linecap="round"/>
      <rect x="24" y="37" width="36" height="30" rx="6" fill="#182030" stroke="${col}" stroke-width="2.8"/>
      <path d="M 60 39 Q 76 52 60 65 Z" fill="#e2e8f0" stroke="#ffffff" stroke-width="2"/>
      <circle data-k="whtGlow" cx="76" cy="52" r="15" fill="#f8fafc" opacity="0"/>
      <circle data-k="whtDot" cx="70" cy="52" r="5" fill="#475569" stroke="#e2e8f0" stroke-width="1.4"/>
      <line data-k="whtStub" x1="76" y1="52" x2="98" y2="52" stroke="#f8fafc" stroke-width="3.4" stroke-linecap="round" opacity="0"/>
    `;
  } else if (type === "MIRROR") {
    inner = `
      ${topLbl}${botLbl}
      <circle cx="50" cy="52" r="24" fill="none" stroke="#334155" stroke-width="1.5" stroke-dasharray="3 3"/>
      <g data-k="optRot" style="transform-origin:50px 52px;transition:transform 0.18s cubic-bezier(.22,1,.36,1);">
        <line x1="27" y1="75" x2="73" y2="29" stroke="#1e293b" stroke-width="11" stroke-linecap="round"/>
        <line x1="27" y1="75" x2="73" y2="29" stroke="#38bdf8" stroke-width="6.5" stroke-linecap="round"/>
        <line x1="29" y1="73" x2="71" y2="31" stroke="#e0f2fe" stroke-width="2.2" stroke-linecap="round"/>
        <circle cx="50" cy="52" r="4.2" fill="#0f172a" stroke="#7dd3fc" stroke-width="2"/>
      </g>
    `;
  } else if (type === "SPLITTER") {
    inner = `
      ${topLbl}${botLbl}
      <circle cx="50" cy="52" r="24" fill="none" stroke="#334155" stroke-width="1.5" stroke-dasharray="3 3"/>
      <g data-k="optRot" style="transform-origin:50px 52px;transition:transform 0.18s cubic-bezier(.22,1,.36,1);">
        <line x1="27" y1="75" x2="73" y2="29" stroke="#0891b2" stroke-width="8" stroke-linecap="round" opacity="0.35"/>
        <line x1="27" y1="75" x2="73" y2="29" stroke="#22d3ee" stroke-width="4.5" stroke-dasharray="6 4" stroke-linecap="round"/>
        <circle cx="50" cy="52" r="5" fill="#0f172a" stroke="#a5f3fc" stroke-width="2.2"/>
      </g>
    `;
  } else if (type === "PRISMA") {
    inner = `
      ${topLbl}${botLbl}
      <polygon points="50,27 74,71 26,71" fill="rgba(56,189,248,0.14)" stroke="#e0f2fe" stroke-width="3" stroke-linejoin="round"/>
      <line x1="56" y1="45" x2="73" y2="39" stroke="#ef4444" stroke-width="2.6" stroke-linecap="round"/>
      <line x1="58" y1="52" x2="76" y2="52" stroke="#22c55e" stroke-width="2.6" stroke-linecap="round"/>
      <line x1="56" y1="59" x2="73" y2="65" stroke="#38bdf8" stroke-width="2.6" stroke-linecap="round"/>
      <line x1="25" y1="52" x2="42" y2="52" stroke="#f8fafc" stroke-width="2.6" stroke-linecap="round"/>
    `;
  } else if (type === "UMKEHR") {
    inner = `
      ${topLbl}${botLbl}
      <circle cx="50" cy="52" r="22" fill="#0f172a" stroke="#38bdf8" stroke-width="2.5"/>
      <polyline points="58,38 40,52 58,66" fill="none" stroke="#e0f2fe" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>
      <polyline points="46,43 56,52 46,61" fill="none" stroke="#38bdf8" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    `;
  } else if (type === "GATE") {
    inner = `
      ${topLbl}${botLbl}
      <rect x="26" y="29" width="48" height="46" rx="8" fill="#0f172a" stroke="#475569" stroke-width="2.2"/>
      <line data-k="gateBar" x1="50" y1="31" x2="50" y2="73" stroke="#ef4444" stroke-width="7" stroke-linecap="round"/>
      <circle data-k="gateDot" cx="50" cy="52" r="4.5" fill="#fecaca"/>
    `;
  } else if (type === "STOP") {
    inner = `
      ${topLbl}${botLbl}
      <circle data-k="stopGlow" cx="50" cy="52" r="22" fill="#ef4444" opacity="0"/>
      <circle cx="50" cy="52" r="19" fill="#0b0f17" stroke="#94a3b8" stroke-width="2.6"/>
      <circle cx="50" cy="52" r="11" fill="none" stroke="#64748b" stroke-width="2"/>
      <line x1="27" y1="52" x2="73" y2="52" stroke="#475569" stroke-width="1.6"/>
      <line x1="50" y1="29" x2="50" y2="75" stroke="#475569" stroke-width="1.6"/>
      <circle data-k="stopCore" cx="50" cy="52" r="4.5" fill="#334155"/>
    `;
  } else if (type === "SENSOR") {
    inner = `
      <g data-k="uprightTop">${topLbl}</g>
      <g data-k="uprightBot">${botLbl}</g>
      <path d="M 10 38 L 32 38 L 32 66 L 10 66" fill="none" stroke="#64748b" stroke-width="2.4" stroke-linecap="round"/>
      <circle data-k="ldrGlow" cx="46" cy="52" r="21" fill="#ef4444" opacity="0"/>
      <circle cx="46" cy="52" r="15" fill="#0f172a" stroke="${col}" stroke-width="3.2"/>
      <path d="M36,46 Q46,42 56,46 M36,52 Q46,48 56,52 M36,58 Q46,54 56,58" fill="none" stroke="#fb923c" stroke-width="2" stroke-linecap="round"/>
      <circle data-k="ldrCore" cx="46" cy="52" r="5.5" fill="#334155" stroke="#94a3b8" stroke-width="1.5"/>
      <line data-k="out" x1="62" y1="52" x2="96" y2="52" stroke="${col}" stroke-width="5" stroke-linecap="round"/>
    `;
  } else if (type === "CLOCK") {
    inner = `
      ${topLbl}${botLbl}
      <line x1="4" y1="52" x2="22" y2="52" stroke="${subCol}" stroke-width="4" stroke-dasharray="5,4" stroke-linecap="round"/>
      <text x="14" y="42" fill="${subCol}" font-size="9" font-weight="800" text-anchor="middle">5V</text>
      <polyline data-k="clk" points="24,62 34,62 34,42 50,42 50,62 66,62 66,42 76,42" fill="none" stroke="${col}" stroke-width="4.8" stroke-linecap="round" stroke-linejoin="round"/>
      <line data-k="clkOut" x1="80" y1="52" x2="96" y2="52" stroke="${col}" stroke-width="4.8" stroke-linecap="round"/>
    `;
  } else if (type === "DELAY") {
    inner = `
      ${topLbl}
      <text data-k="tmrLbl" x="50" y="92" fill="${subCol}" font-size="11" font-weight="700" text-anchor="middle" font-family="Arial, sans-serif">2.5s</text>
      <line data-k="inA" x1="4" y1="52" x2="32" y2="52" stroke="${col}" stroke-width="5" stroke-linecap="round"/>
      <circle cx="50" cy="52" r="17" fill="none" stroke="${col}" stroke-width="4.5"/>
      <circle data-k="tmrProg" cx="50" cy="52" r="17" fill="none" stroke="#f97316" stroke-width="4.8" stroke-dasharray="107" stroke-dashoffset="107" transform="rotate(-90 50 52)"/>
      <polyline points="50,41 50,52 59,52" fill="none" stroke="${col}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      <line data-k="out" x1="68" y1="52" x2="96" y2="52" stroke="${col}" stroke-width="5" stroke-linecap="round"/>
    `;
  } else if (type === "SPLIT") {
    inner = `
      ${topLbl}${botLbl}
      <line data-k="out" x1="4" y1="52" x2="96" y2="52" stroke="${col}" stroke-width="5.5" stroke-linecap="round"/>
      <circle data-k="outDot" cx="46" cy="52" r="5" fill="${col}"/>
      <polyline data-k="out2" points="46,52 46,158 96,158" fill="none" stroke="${col}" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
      <polyline data-k="arr1" points="76,42 88,52 76,62" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      <polyline data-k="arr2" points="76,148 88,158 76,168" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      <text x="20" y="72" fill="${subCol}" font-size="11" font-weight="800" text-anchor="middle">IN</text>
      <text x="68" y="72" fill="${subCol}" font-size="11" font-weight="800" text-anchor="middle">1</text>
      <text x="68" y="144" fill="${subCol}" font-size="11" font-weight="800" text-anchor="middle">2</text>
    `;
  } else if (type === "COUNT") {
    inner = `
      ${topLbl}${botLbl}
      <polyline data-k="inA" points="4,52 15,52 15,96 22,96" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="22" y="66" width="52" height="78" rx="4" fill="none" stroke="${col}" stroke-width="5.5"/>
      <polygon points="22,88 32,96 22,104" fill="none" stroke="${col}" stroke-width="4" stroke-linejoin="round"/>
      <text data-k="cntVal" x="48" y="114" fill="#4ade80" font-size="22" font-weight="800" text-anchor="middle" font-family="monospace">0</text>
      <text x="28" y="55" fill="${subCol}" font-size="10" font-weight="800" text-anchor="middle">CLK</text>
      <text x="72" y="55" fill="${subCol}" font-size="11" font-weight="800" text-anchor="middle">Q0</text>
      <text x="72" y="162" fill="${subCol}" font-size="11" font-weight="800" text-anchor="middle">Q1</text>
      <polyline data-k="out" points="74,80 86,80 86,52 96,52" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      <polyline data-k="outB" points="74,130 86,130 86,158 96,158" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
    `;
  } else if (type === "HA") {
    inner = `
      ${topLbl}${botLbl}
      <polyline data-k="inA" points="4,52 13,52 13,88 22,88" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      <polyline data-k="inB" points="4,158 13,158 13,122 22,122" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="22" y="66" width="52" height="78" rx="4" fill="none" stroke="${col}" stroke-width="5.5"/>
      <text x="34" y="93" fill="${col}" font-size="13" font-weight="800" text-anchor="middle">A</text>
      <text x="34" y="127" fill="${col}" font-size="13" font-weight="800" text-anchor="middle">B</text>
      <text x="48" y="111" fill="#facc15" font-size="18" font-weight="800" text-anchor="middle">+</text>
      <text data-k="sText" x="62" y="88" fill="${col}" font-size="13" font-weight="800" text-anchor="middle">S</text>
      <text data-k="cText" x="62" y="132" fill="${col}" font-size="13" font-weight="800" text-anchor="middle">C</text>
      <text x="27" y="56" fill="${subCol}" font-size="11" font-weight="800" text-anchor="middle">A</text>
      <text x="27" y="162" fill="${subCol}" font-size="11" font-weight="800" text-anchor="middle">B</text>
      <text x="73" y="56" fill="${subCol}" font-size="11" font-weight="800" text-anchor="middle">S</text>
      <text x="73" y="162" fill="${subCol}" font-size="11" font-weight="800" text-anchor="middle">C</text>
      <polyline data-k="out" points="74,84 86,84 86,52 96,52" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      <polyline data-k="outB" points="74,126 86,126 86,158 96,158" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
    `;
  } else if (type === "NOT") {
    inner = `
      ${topLbl}${botLbl}
      <line data-k="inA" x1="4" y1="52" x2="22" y2="52" stroke="${col}" stroke-width="5" stroke-linecap="round"/>
      <polygon points="22,33 63,52 22,71" fill="none" stroke="${col}" stroke-width="5" stroke-linejoin="round"/>
      <circle cx="71" cy="52" r="6" fill="none" stroke="${col}" stroke-width="4.8"/>
      <line data-k="out" x1="78" y1="52" x2="96" y2="52" stroke="${col}" stroke-width="5" stroke-linecap="round"/>
    `;
  } else {
    const isInv = ["NAND", "NOR", "XNOR"].includes(type);
    const pA = type === "SR_FF" ? "S" : "A";
    const pB = type === "SR_FF" ? "R" : "B";
    let body = "", outStart = isInv ? 79 : 71, inEnd = 22;
    if (type === "AND" || type === "NAND") {
      body = `<path d="M 22 76 L 44 76 A 29 29 0 0 1 44 134 L 22 134 Z" fill="none" stroke="${col}" stroke-width="5.5" stroke-linejoin="round"/>`;
      outStart = isInv ? 84 : 73;
    } else if (["OR", "NOR", "XOR", "XNOR"].includes(type)) {
      const isXor = (type === "XOR" || type === "XNOR");
      inEnd = isXor ? 20 : 26;
      body = `
        <path d="M 24 76 Q 36 105 24 134 Q 56 134 73 105 Q 56 76 24 76 Z" fill="none" stroke="${col}" stroke-width="5.5" stroke-linejoin="round"/>
        ${isXor ? `<path d="M 16 76 Q 28 105 16 134" fill="none" stroke="${col}" stroke-width="5.5" stroke-linecap="round"/>` : ""}
      `;
      outStart = isInv ? 84 : 73;
    } else if (type === "SR_FF") {
      body = `
        <rect x="22" y="72" width="50" height="66" rx="4" fill="none" stroke="${col}" stroke-width="5.5"/>
        <text x="34" y="96" fill="${col}" font-size="14" font-weight="800" text-anchor="middle">S</text>
        <text x="34" y="126" fill="${col}" font-size="14" font-weight="800" text-anchor="middle">R</text>
        <text data-k="qText" x="60" y="111" fill="${col}" font-size="15" font-weight="800" text-anchor="middle">Q</text>
      `;
      outStart = 72;
    }
    const bubble = isInv ? `<circle cx="79" cy="105" r="6" fill="none" stroke="${col}" stroke-width="5"/>` : "";
    inner = `
      ${topLbl}${botLbl}
      <text x="27" y="56" fill="${subCol}" font-size="11" font-weight="800" text-anchor="middle">${pA}</text>
      <text x="27" y="162" fill="${subCol}" font-size="11" font-weight="800" text-anchor="middle">${pB}</text>
      <text x="73" y="56" fill="${subCol}" font-size="11" font-weight="800" text-anchor="middle">Q</text>
      <text x="73" y="162" fill="${subCol}" font-size="11" font-weight="800" text-anchor="middle">Q</text>
      <polyline data-k="inA" points="4,52 13,52 13,90 ${inEnd},90" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      <polyline data-k="inB" points="4,158 13,158 13,120 ${inEnd},120" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      ${body}
      ${bubble}
      <polyline data-k="out" points="${outStart},105 87,105 87,52 96,52" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      <circle data-k="outDot" cx="87" cy="105" r="4" fill="${col}"/>
      <polyline data-k="out2" points="87,114 87,158 96,158" fill="none" stroke="${col}" stroke-width="5" stroke-dasharray="7 6" stroke-linecap="round" stroke-linejoin="round"/>
    `;
  }
  return `<svg viewBox="0 0 ${W} ${H}">${inner}</svg>`;
}

// ============================================================================
// GEOMETRIE, 4-WEGE-ROTATION & MAGNET-EINRASTEN
// ============================================================================
function getDims(type, rot) {
  const h = MODULE_DEFS[type].h;
  const r = ((rot || 0) % 360 + 360) % 360;
  return (r === 90 || r === 270) ? { bw: h, bh: 1 } : { bw: 1, bh: h };
}

function getPortsFor(type, col, row, rot) {
  const def = MODULE_DEFS[type];
  const h = def.h;
  const r = ((rot || 0) % 360 + 360) % 360;
  let fDir, mDir;
  if (r === 0)        { fDir = [-1,  0]; mDir = [ 1,  0]; }
  else if (r === 90)  { fDir = [ 0, -1]; mDir = [ 0,  1]; }
  else if (r === 180) { fDir = [ 1,  0]; mDir = [-1,  0]; }
  else                { fDir = [ 0,  1]; mDir = [ 0, -1]; }

  function cellOf(i) {
    if (r === 0)   return [col, row + i];
    if (r === 90)  return [col + (h - 1 - i), row];
    if (r === 180) return [col, row + (h - 1 - i)];
    return [col + i, row];
  }
  const females = [], males = [];
  for (let i = 0; i < def.f; i++) {
    const [cx, cy] = cellOf(i);
    females.push({ col: cx, row: cy, dx: fDir[0], dy: fDir[1], idx: i });
  }
  for (let i = 0; i < def.m; i++) {
    const [cx, cy] = cellOf(i);
    males.push({ col: cx, row: cy, dx: mDir[0], dy: mDir[1], idx: i });
  }
  return { females, males };
}

function cellOccupant(col, row, ignoreId = -1, arr = placed) {
  for (let i = 0; i < arr.length; i++) {
    const b = arr[i];
    if (b.id === ignoreId) continue;
    const { bw, bh } = getDims(b.type, b.rot);
    if (col >= b.col && col < b.col + bw && row >= b.row && row < b.row + bh) return b;
  }
  return null;
}

function canPlace(type, col, row, rot = 0, ignoreId = -1) {
  const { bw, bh } = getDims(type, rot);
  if (col < 0 || col + bw > COLS || row < 0 || row + bh > ROWS) return false;
  for (let dc = 0; dc < bw; dc++) {
    for (let dr = 0; dr < bh; dr++) {
      if (cellOccupant(col + dc, row + dr, ignoreId)) return false;
    }
  }
  return true;
}

function countMagneticMatches(type, col, row, rot, ignoreId = -1) {
  const { females, males } = getPortsFor(type, col, row, rot);
  let matches = 0;
  for (const f of females) {
    const nb = cellOccupant(f.col + f.dx, f.row + f.dy, ignoreId);
    if (!nb) continue;
    const np = getPortsFor(nb.type, nb.col, nb.row, nb.rot);
    if (np.males.some(m => m.col === f.col + f.dx && m.row === f.row + f.dy && m.dx === -f.dx && m.dy === -f.dy)) matches++;
  }
  for (const m of males) {
    const nb = cellOccupant(m.col + m.dx, m.row + m.dy, ignoreId);
    if (!nb) continue;
    const np = getPortsFor(nb.type, nb.col, nb.row, nb.rot);
    if (np.females.some(f => f.col === m.col + m.dx && f.row === m.row + m.dy && f.dx === -m.dx && f.dy === -m.dy)) matches++;
  }
  return matches;
}

function findBestSnap(type, fracCol, fracRow, ignoreId = -1, lockRot = null) {
  const rots = lockRot !== null ? [lockRot] : [preferredRot, 0, 90, 180, 270].filter((v, i, a) => a.indexOf(v) === i);
  // 1) DIREKT auf dem genauen Kasten unter dem Cursor platzieren!
  let directBest = null;
  for (const rot of rots) {
    const { bw, bh } = getDims(type, rot);
    const c = Math.max(0, Math.min(COLS - bw, bw === 1 ? Math.floor(fracCol) : Math.round(fracCol - bw / 2)));
    const r = Math.max(0, Math.min(ROWS - bh, bh === 1 ? Math.floor(fracRow) : Math.round(fracRow - bh / 2)));
    if (!canPlace(type, c, r, rot, ignoreId)) continue;
    const matches = countMagneticMatches(type, c, r, rot, ignoreId);
    const rotBonus = (rot === preferredRot) ? 0.5 : 0;
    const score = matches * 100 + rotBonus;
    if (!directBest || score > directBest.score) directBest = { col: c, row: r, rot, matches, score };
  }
  if (directBest) return directBest;

  // 2) Nur wenn der genaue Kasten belegt ist: naechsten freien Nachbarkasten suchen
  const baseC = Math.floor(fracCol);
  const baseR = Math.floor(fracRow);
  let fallback = null;
  for (const rot of rots) {
    const { bw, bh } = getDims(type, rot);
    for (let dc = -1; dc <= 1; dc++) {
      for (let dr = -1; dr <= 1; dr++) {
        const c = Math.max(0, Math.min(COLS - bw, baseC + dc));
        const r = Math.max(0, Math.min(ROWS - bh, baseR + dr));
        if (!canPlace(type, c, r, rot, ignoreId)) continue;
        const dist = Math.hypot(fracCol - (c + bw / 2), fracRow - (r + bh / 2));
        if (dist > 1.5) continue;
        const matches = countMagneticMatches(type, c, r, rot, ignoreId);
        const score = matches * 20 - dist * 40 + (rot === preferredRot ? 0.5 : 0);
        if (!fallback || score > fallback.score) fallback = { col: c, row: r, rot, matches, score };
      }
    }
  }
  return fallback;
}

function countUsed(type) {
  let n = 0;
  for (let i = 0; i < placed.length; i++) if (placed[i].type === type) n++;
  return n;
}

