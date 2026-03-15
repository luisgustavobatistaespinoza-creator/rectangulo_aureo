/**
 * RECTÁNGULO ÁUREO — script.js
 * Construcción geométrica animada del Rectángulo Áureo
 * 11 pasos · Canvas 2D API · Sin librerías externas
 */

'use strict';

/* ============================================================
   CONSTANTS & STATE
   ============================================================ */
const PHI   = (1 + Math.sqrt(5)) / 2;          // ≈ 1.61803
const SQRT5 = Math.sqrt(5);                     // ≈ 2.23607

// Logical coordinate system:
// Circle center at origin (0,0), radius = 1 unit.
// Square spans x:[-1,1], y:[-1,1]  (height = 2u)
// Base segment goes from (-1,0) to (0,0)  -- left half of horizontal diameter
// Golden rect right edge at x = SQRT5 - 1 (≈1.236) from circle center

const STEP_LABELS = [
  'Paso 1 — Segmento base (radio r = 1 u)',
  'Paso 2 — Circunferencia completa (r = 1 u)',
  'Paso 3 — Cuadrado circunscrito (lado = 2 u)',
  'Paso 4 — Prolongación de la base inferior',
  'Paso 5 — Diámetro vertical',
  'Paso 6 — Hipotenusa √5',
  'Paso 7 — Arco de radio √5, punto de intersección',
  'Paso 8 — Rectángulo Áureo',
  'Paso 9 — Celebración',
  'Paso 10 — Etiquetas de la base',
  'Paso 11 — Verificación de φ',
];

// Speed multiplier: index maps to state value of btn-cycle
const SPEED_DURATIONS = [2000, 1200, 550]; // ms per step (Lento, Normal, Rápido)

// Canvas logical unit to pixel scale; computed from size preset
const SIZE_CONFIGS = [
  { label: 'S', canvasW: 360, canvasH: 240 },
  { label: 'M', canvasW: 450, canvasH: 300 },
  { label: 'L', canvasW: 540, canvasH: 360 },
];

/* ============================================================
   APP STATE
   ============================================================ */
const state = {
  currentStep:    0,      // 0 = not started, 1–11 = step in progress/done
  isPlaying:      false,
  isPaused:       false,
  rafHandle:      null,
  stepDoneUpTo:   0,      // highest step that has been fully drawn
  speedIdx:       1,      // 0=Slow, 1=Normal, 2=Fast
  sizeIdx:        1,      // 0=S, 1=M, 2=L
  visibleConstruction: true,
  theme:          'dark',

  // Resolve function for current animation promise
  resolveStep:    null,
  cancelFlag:     false,  // set true to abort current animation

  // Stored drawing commands (for redraw on resize/theme change)
  completedSteps: [],     // array of step indices that are done
};

/* ============================================================
   DOM REFS
   ============================================================ */
const canvas      = document.getElementById('goldenCanvas');
const ctx         = canvas.getContext('2d');
const btnPlay     = document.getElementById('btnPlay');
const btnPause    = document.getElementById('btnPause');
const btnReset    = document.getElementById('btnReset');
const btnSpeed    = document.getElementById('btnSpeed');
const btnSize     = document.getElementById('btnSize');
const btnTheme    = document.getElementById('btnTheme');
const btnVis      = document.getElementById('btnVisibility');
const phiCard     = document.getElementById('phiCard');
const stepLabel   = document.getElementById('stepLabel');
const stepDots    = document.querySelectorAll('.dot');

/* ============================================================
   COORDINATE TRANSFORM
   ============================================================ */
// The logical canvas spans x: [-1.6, 1.6], y: [-1.35, 1.35]
// so the golden rect fits with some padding on all sides.

const LOGIC_X_MIN = -1.55;
const LOGIC_X_MAX =  2.70;   // must fit √5 ≈ 2.236 + margin
const LOGIC_Y_MIN = -1.40;
const LOGIC_Y_MAX =  1.40;
const LOGIC_W = LOGIC_X_MAX - LOGIC_X_MIN;  // 4.25
const LOGIC_H = LOGIC_Y_MAX - LOGIC_Y_MIN;  // 2.80  → ratio 4.25/2.80 ≈ 1.518 ≈ canvas 450/300

function toPixel(lx, ly) {
  const cfg = SIZE_CONFIGS[state.sizeIdx];
  const px = ((lx - LOGIC_X_MIN) / LOGIC_W) * cfg.canvasW;
  const py = ((LOGIC_Y_MAX - ly) / LOGIC_H) * cfg.canvasH;  // flip Y
  return [px, py];
}

function unitToPixel(u) {
  const cfg = SIZE_CONFIGS[state.sizeIdx];
  return (u / LOGIC_W) * cfg.canvasW;
}

/* ============================================================
   THEME COLORS
   ============================================================ */
function getColors() {
  const dark = document.documentElement.dataset.theme !== 'light';
  return {
    gold:       dark ? '#C9A84C' : '#8B6914',
    bright:     dark ? '#F0D080' : '#A07818',
    accent:     dark ? '#E8E8E8' : '#1A1A1A',
    dim:        dark ? '#707070' : '#888877',
    rectFill:   dark ? 'rgba(201,168,76,0.10)' : 'rgba(139,105,20,0.08)',
    hyp:        dark ? '#E8A060' : '#955020',
    arc:        dark ? '#80C0E0' : '#3070A0',
    base:       dark ? '#C9A84C' : '#8B6914',
    sq:         dark ? '#A0C8A0' : '#408040',
    circ:       dark ? '#8090D0' : '#3050A0',
    ext:        dark ? '#C9A84C' : '#8B6914',
    labelBg:    dark ? 'rgba(13,13,13,0.78)' : 'rgba(250,250,245,0.82)',
  };
}

/* ============================================================
   CANVAS SETUP
   ============================================================ */
function setupCanvas() {
  const cfg = SIZE_CONFIGS[state.sizeIdx];
  const dpr = window.devicePixelRatio || 1;
  canvas.width  = cfg.canvasW * dpr;
  canvas.height = cfg.canvasH * dpr;
  canvas.style.width  = cfg.canvasW + 'px';
  canvas.style.height = cfg.canvasH + 'px';
  ctx.scale(dpr, dpr);
}

/* ============================================================
   LOW-LEVEL DRAW HELPERS
   ============================================================ */
function clearCanvas() {
  const cfg = SIZE_CONFIGS[state.sizeIdx];
  ctx.clearRect(0, 0, cfg.canvasW, cfg.canvasH);
}

function setStroke(color, width = 2, dash = []) {
  ctx.strokeStyle = color;
  ctx.lineWidth   = width;
  ctx.lineCap     = 'round';
  ctx.lineJoin    = 'round';
  ctx.setLineDash(dash);
}

function setFill(color) {
  ctx.fillStyle = color;
}

/**
 * Draws a straight segment from p1 to p2 with progress 0→1
 */
function drawSegment(lx1, ly1, lx2, ly2, progress = 1) {
  const [x1, y1] = toPixel(lx1, ly1);
  const [x2, y2] = toPixel(lx2, ly2);
  const t = Math.min(1, Math.max(0, progress));
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t);
  ctx.stroke();
}

/**
 * Draws an arc with angular progress 0→1
 */
function drawArc(lcx, lcy, lr, startAngle, endAngle, progress = 1) {
  const [cx, cy] = toPixel(lcx, lcy);
  const r  = unitToPixel(lr);
  const t  = Math.min(1, Math.max(0, progress));
  const ea = startAngle + (endAngle - startAngle) * t;
  ctx.beginPath();
  ctx.arc(cx, cy, r, startAngle, ea);
  ctx.stroke();
}

/**
 * Draws a filled rectangle (logical coords)
 */
function drawRect(lx, ly, lw, lh, fillColor, strokeColor, strokeWidth = 2) {
  const [x, y] = toPixel(lx, ly + lh);  // top-left in canvas coords (y flipped)
  const w = unitToPixel(lw);
  const h = unitToPixel(lh);
  if (fillColor) {
    ctx.fillStyle = fillColor;
    ctx.fillRect(x, y, w, h);
  }
  if (strokeColor) {
    setStroke(strokeColor, strokeWidth);
    ctx.strokeRect(x, y, w, h);
  }
}

/**
 * Draws a math label at logical position
 */
function drawLabel(text, lx, ly, color, bgColor, fontSize = 11, align = 'center') {
  const [x, y] = toPixel(lx, ly);
  const fw = unitToPixel(0.18);
  ctx.save();
  ctx.font = `italic ${fontSize}px 'EB Garamond', serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';

  // Background pill
  const tm = ctx.measureText(text);
  const pw = tm.width + 8;
  const ph = fontSize + 5;
  ctx.fillStyle = bgColor;
  const rx = align === 'center' ? x - pw/2 : x - 4;
  ctx.beginPath();
  ctx.roundRect(rx, y - ph/2, pw, ph, 3);
  ctx.fill();

  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

/**
 * Draws a dot/point marker in logical coords
 */
function drawDot(lx, ly, color, radius = 3.5) {
  const [x, y] = toPixel(lx, ly);
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

/* ============================================================
   ANIMATION HELPER — returns Promise resolved when done
   ============================================================ */
function animate(durationMs, onFrame) {
  return new Promise((resolve) => {
    const start = performance.now();
    function frame(now) {
      if (state.cancelFlag) { resolve('cancelled'); return; }
      const elapsed = now - start;
      const progress = Math.min(elapsed / durationMs, 1);
      onFrame(progress);
      if (progress < 1) {
        state.rafHandle = requestAnimationFrame(frame);
      } else {
        resolve('done');
      }
    }
    state.rafHandle = requestAnimationFrame(frame);
  });
}

/* Pause-aware wrapper */
async function pauseableAnimate(durationMs, onFrame) {
  let elapsed = 0;
  let lastTs  = null;
  return new Promise((resolve) => {
    function frame(now) {
      if (state.cancelFlag) { resolve('cancelled'); return; }
      if (state.isPaused) {
        lastTs = null;
        state.rafHandle = requestAnimationFrame(frame);
        return;
      }
      if (lastTs !== null) elapsed += now - lastTs;
      lastTs = now;
      const progress = Math.min(elapsed / durationMs, 1);
      onFrame(progress);
      if (progress < 1) {
        state.rafHandle = requestAnimationFrame(frame);
      } else {
        resolve('done');
      }
    }
    state.rafHandle = requestAnimationFrame(frame);
  });
}

/* ============================================================
   REDRAW — repaints all completed steps statically
   ============================================================ */
function redrawCompleted(upToStep) {
  clearCanvas();
  const c  = getColors();
  const bd = SPEED_DURATIONS[state.speedIdx];

  for (let s = 1; s <= upToStep; s++) {
    drawStepStatic(s, c);
  }
}

function drawStepStatic(step, c) {
  switch (step) {
    case 1:
      setStroke(c.base, 2.5);
      drawSegment(-1, 0, 0, 0, 1);
      drawDot(-1, 0, c.gold, 4);
      drawDot( 0, 0, c.gold, 4);
      break;
    case 2:
      setStroke(c.circ, 1.8);
      ctx.setLineDash([]);
      drawArc(0, 0, 1, 0, Math.PI * 2, 1);
      break;
    case 3:
      setStroke(c.sq, 1.8);
      ctx.setLineDash([]);
      drawSegment(-1, -1,  1, -1, 1);
      drawSegment( 1, -1,  1,  1, 1);
      drawSegment( 1,  1, -1,  1, 1);
      drawSegment(-1,  1, -1, -1, 1);
      break;
    case 4:
      setStroke(c.ext, 2);
      ctx.setLineDash([5, 4]);
      drawSegment(1, -1, SQRT5 + 0.08, -1, 1);  // extend slightly past √5 (semi-open ray)
      ctx.setLineDash([]);
      break;
    case 5:
      setStroke(c.dim, 1.8);
      ctx.setLineDash([]);
      drawSegment(0, -1, 0, 1, 1);
      drawDot(0, -1, c.gold, 4);  // midpoint of bottom base
      drawDot(0,  1, c.gold, 4);  // top of vertical diameter
      break;
    case 6:
      setStroke(c.hyp, 2.2);
      ctx.setLineDash([]);
      drawSegment(0, -1, 1, 1, 1);   // hypotenuse: base-midpoint → top-right corner
      drawLabel('√5', 0.62, 0.08, c.hyp, c.labelBg, 13);
      break;
    case 7:
      // Arc centred at south-pole (0,-1), radius √5
      // sweeps from hypotenuse tip (1,1) clockwise to (√5,-1) on the base extension
      setStroke(c.arc, 2);
      ctx.setLineDash([]);
      {
        const [cx, cy] = toPixel(0, -1);
        const r = unitToPixel(SQRT5);
        // Canvas Y is flipped:
        //   (1,1) relative to (0,-1)  → canvas-dx=+1u, canvas-dy=−2u
        const startA = Math.atan2(-unitToPixel(2), unitToPixel(1));
        //   (√5,-1) relative to (0,-1) → canvas-dx=√5u, canvas-dy=0  → angle 0
        const endA = 0;
        ctx.beginPath();
        ctx.arc(cx, cy, r, startA, endA, false);
        ctx.stroke();
        drawDot(SQRT5, -1, c.arc, 5);  // intersection at x=√5
      }
      break;
    case 8:
      // Golden rectangle: width = √5+1, height = 2  →  ratio = (√5+1)/2 = φ
      drawRect(-1, -1, SQRT5 + 1, 2, c.rectFill, null);
      setStroke(c.bright, 2.5);
      ctx.setLineDash([]);
      drawSegment(-1,    -1, SQRT5, -1, 1);  // bottom
      drawSegment(SQRT5, -1, SQRT5,  1, 1);  // right
      drawSegment(SQRT5,  1,    -1,  1, 1);  // top
      drawSegment(-1,     1,    -1, -1, 1);  // left
      break;
    case 9:
      // Static version: filled rect + outline
      drawRect(-1, -1, SQRT5 + 1, 2, c.rectFill, null);
      setStroke(c.bright, 2.5);
      ctx.setLineDash([]);
      drawSegment(-1,    -1, SQRT5, -1, 1);
      drawSegment(SQRT5, -1, SQRT5,  1, 1);
      drawSegment(SQRT5,  1,    -1,  1, 1);
      drawSegment(-1,     1,    -1, -1, 1);
      break;
    case 10:
      drawBaseLabels(c);
      break;
    case 11:
      break; // phi card handled via DOM
  }
}

function drawBaseLabels(c) {
  // Full base: from x=-1 to x=√5  →  width = 1+√5
  const totalMidX = (-1 + SQRT5) / 2;       // midpoint of [-1, √5]
  drawLabel('1 + √5', totalMidX, -1.25, c.accent, c.labelBg, 12);
  // Left portion (square): from -1 to 1, width = 2
  drawLabel('2', 0, -1.13, c.gold, c.labelBg, 11);
  // Right extension: from 1 to √5, width = √5−1
  const extMidX = (1 + SQRT5) / 2;          // midpoint of [1, √5]
  drawLabel('√5 − 1', extMidX, -1.13, c.arc, c.labelBg, 11);
  // Tick marks
  setStroke(c.dim, 1.2);
  ctx.setLineDash([]);
  const tickH = 0.08;
  drawSegment(-1,    -1 - tickH, -1,    -1 + tickH, 1);
  drawSegment( 1,    -1 - tickH,  1,    -1 + tickH, 1);
  drawSegment(SQRT5, -1 - tickH, SQRT5, -1 + tickH, 1);  // at x=√5
}

/* ============================================================
   INDIVIDUAL STEP ANIMATORS
   ============================================================ */
async function runStep(stepNum) {
  const dur = SPEED_DURATIONS[state.speedIdx];
  const c   = getColors();

  setStepActive(stepNum);

  switch (stepNum) {
    /* ── Step 1: Base segment (-1,0)→(0,0) ── */
    case 1:
      await pauseableAnimate(dur * 0.7, (t) => {
        redrawCompleted(0);
        setStroke(c.base, 2.5);
        drawSegment(-1, 0, 0, 0, easeInOut(t));
        if (t === 1) {
          drawDot(-1, 0, c.gold, 4);
          drawDot( 0, 0, c.gold, 4);
        }
      });
      drawDot(-1, 0, c.gold, 4);
      drawDot( 0, 0, c.gold, 4);
      break;

    /* ── Step 2: Full circle ── */
    case 2:
      await pauseableAnimate(dur, (t) => {
        redrawCompleted(1);
        setStroke(c.circ, 1.8);
        ctx.setLineDash([]);
        drawArc(0, 0, 1, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * easeInOut(t), 1);
      });
      break;

    /* ── Step 3: Square ── */
    case 3: {
      // Draw 4 sides sequentially
      const sides = [
        [-1, -1,  1, -1],  // bottom
        [ 1, -1,  1,  1],  // right
        [ 1,  1, -1,  1],  // top
        [-1,  1, -1, -1],  // left
      ];
      const segDur = dur / 4;
      for (const [x1, y1, x2, y2] of sides) {
        await pauseableAnimate(segDur, (t) => {
          redrawCompleted(2);
          // Redraw already-done sides
          setStroke(c.sq, 1.8);
          ctx.setLineDash([]);
          const doneIdx = sides.indexOf([x1,y1,x2,y2]);
          for (let i = 0; i < sides.indexOf(sides.find(s => s[0]===x1&&s[1]===y1)); i++) {
            drawSegment(...sides[i], 1);
          }
          setStroke(c.sq, 1.8);
          drawSegment(x1, y1, x2, y2, easeInOut(t));
        });
      }
      // Full static redraw
      redrawCompleted(2);
      setStroke(c.sq, 1.8);
      ctx.setLineDash([]);
      for (const [x1, y1, x2, y2] of sides) drawSegment(x1, y1, x2, y2, 1);
      break;
    }

    /* ── Step 4: Extend lower base (semi-open ray beyond square) ── */
    case 4:
      await pauseableAnimate(dur * 0.8, (t) => {
        redrawCompleted(3);
        setStroke(c.ext, 2);
        ctx.setLineDash([5, 4]);
        drawSegment(1, -1, SQRT5 + 0.08, -1, easeInOut(t));  // ray to √5 + small margin
        ctx.setLineDash([]);
      });
      break;

    /* ── Step 5: Vertical diameter ── */
    case 5:
      await pauseableAnimate(dur * 0.7, (t) => {
        redrawCompleted(4);
        setStroke(c.dim, 1.8);
        ctx.setLineDash([]);
        drawSegment(0, -1, 0, 1, easeInOut(t));
        if (t > 0.5) {
          drawDot(0, -1, c.gold, 4);
          drawDot(0,  1, c.gold, 4);
        }
      });
      break;

    /* ── Step 6: Hypotenuse (0,-1) → (1,1) = √5 ── */
    case 6:
      await pauseableAnimate(dur * 0.85, (t) => {
        redrawCompleted(5);
        setStroke(c.hyp, 2.2);
        ctx.setLineDash([]);
        drawSegment(0, -1, 1, 1, easeInOut(t));   // base-midpoint → top-right corner
        if (t > 0.75) drawLabel('√5', 0.62, 0.08, c.hyp, c.labelBg, 13);
      });
      break;

    /* ── Step 7: Arc r=√5 from south-pole (0,-1), sweeps to (√5,-1) ── */
    case 7: {
      const [cx, cy] = toPixel(0, -1);
      const r = unitToPixel(SQRT5);
      // (1,1) relative to (0,-1): canvas-dx=+1u, canvas-dy=-2u
      const startA = Math.atan2(-unitToPixel(2), unitToPixel(1));
      // (√5,-1) relative to (0,-1): canvas-dx=√5u, canvas-dy=0  → angle=0
      const endA = 0;
      await pauseableAnimate(dur, (t) => {
        redrawCompleted(6);
        setStroke(c.arc, 2);
        ctx.setLineDash([]);
        const ea = startA + (endA - startA) * easeInOut(t);
        ctx.beginPath();
        ctx.arc(cx, cy, r, startA, ea, false);
        ctx.stroke();
        if (t > 0.9) drawDot(SQRT5, -1, c.arc, 5);  // intersection at x=√5
      });
      break;
    }

    /* ── Step 8: Golden Rectangle — width=√5+1, height=2, ratio=φ ── */
    case 8: {
      // Phase A: fill (fade in)
      await pauseableAnimate(dur * 0.4, (t) => {
        redrawCompleted(7);
        const alpha = easeInOut(t);
        const dark = document.documentElement.dataset.theme !== 'light';
        const fill = dark
          ? `rgba(201,168,76,${0.10 * alpha})`
          : `rgba(139,105,20,${0.08 * alpha})`;
        drawRect(-1, -1, SQRT5 + 1, 2, fill, null);
      });
      // Phase B: outline sides (right edge at x=√5)
      const sides = [
        [-1,    -1, SQRT5, -1],  // bottom
        [SQRT5, -1, SQRT5,  1],  // right
        [SQRT5,  1,    -1,  1],  // top
        [-1,     1,    -1, -1],  // left
      ];
      let doneIdx = 0;
      for (const [x1, y1, x2, y2] of sides) {
        const segDur = dur * 0.6 / 4;
        await pauseableAnimate(segDur, (t) => {
          redrawCompleted(7);
          drawRect(-1, -1, SQRT5 + 1, 2, c.rectFill, null);
          setStroke(c.bright, 2.5);
          ctx.setLineDash([]);
          for (let i = 0; i < doneIdx; i++) drawSegment(...sides[i], 1);
          drawSegment(x1, y1, x2, y2, easeInOut(t));
        });
        doneIdx++;
      }
      break;
    }

    /* ── Step 9: Celebration pulse ── */
    case 9: {
      const pulses = 3;
      const pulseDur = 500;
      const rectSides = [[-1,-1,SQRT5,-1],[SQRT5,-1,SQRT5,1],[SQRT5,1,-1,1],[-1,1,-1,-1]];
      for (let p = 0; p < pulses; p++) {
        await pauseableAnimate(pulseDur, (t) => {
          redrawCompleted(8);
          const pulse = Math.sin(t * Math.PI);
          const dark = document.documentElement.dataset.theme !== 'light';
          const fill = dark
            ? `rgba(240,208,128,${0.08 + 0.22 * pulse})`
            : `rgba(160,120,24,${0.06 + 0.18 * pulse})`;
          drawRect(-1, -1, SQRT5 + 1, 2, fill, null);
          setStroke(c.bright, 2.5 + 1.5 * pulse);
          ctx.setLineDash([]);
          for (const s of rectSides) drawSegment(...s, 1);
        });
      }
      break;
    }

    /* ── Step 10: Labels ── */
    case 10:
      await pauseableAnimate(dur * 0.6, (t) => {
        redrawCompleted(9);
        if (t > 0.15) {
          const c2 = getColors();
          ctx.save();
          ctx.globalAlpha = Math.min(1, (t - 0.15) / 0.5);
          drawBaseLabels(c2);
          ctx.restore();
        }
      });
      break;

    /* ── Step 11: φ card ── */
    case 11:
      phiCard.hidden = false;
      phiCard.style.animation = 'none';
      phiCard.offsetHeight; // reflow
      phiCard.style.animation = '';
      await delay(400);
      break;
  }
}

/* ============================================================
   EASING
   ============================================================ */
function easeInOut(t) {
  return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
}

function delay(ms) {
  return new Promise(res => setTimeout(res, ms));
}

/* ============================================================
   STEP INDICATOR
   ============================================================ */
function setStepActive(n) {
  stepLabel.textContent = STEP_LABELS[n - 1];
  stepDots.forEach((dot, i) => {
    dot.classList.remove('active', 'done');
    if (i + 1 < n)  dot.classList.add('done');
    if (i + 1 === n) dot.classList.add('active');
  });
}

function clearStepIndicator() {
  stepLabel.textContent = 'Listo para comenzar';
  stepDots.forEach(d => d.classList.remove('active', 'done'));
}

function markAllDone() {
  stepLabel.textContent = '✓ Construcción completa';
  stepDots.forEach(d => { d.classList.remove('active'); d.classList.add('done'); });
}

/* ============================================================
   PLAYBACK LOGIC
   ============================================================ */
async function playSequence(fromStep = 1) {
  state.isPlaying = true;
  state.isPaused  = false;
  state.cancelFlag = false;
  updateButtons();

  for (let s = fromStep; s <= 11; s++) {
    if (state.cancelFlag) break;
    state.currentStep = s;

    // Redraw all previous steps cleanly before animating this one
    redrawCompleted(s - 1);

    await runStep(s);

    if (state.cancelFlag) break;

    // After each step: stamp it statically
    state.stepDoneUpTo = s;
    state.completedSteps = Array.from({ length: s }, (_, i) => i + 1);
    redrawCompleted(s);

    // Short pause between steps
    if (s < 11) await delay(200);
  }

  if (!state.cancelFlag) {
    markAllDone();
  }

  state.isPlaying = false;
  state.isPaused  = false;
  updateButtons();
}

function pausePlayback() {
  state.isPaused = !state.isPaused;
  updateButtons();
}

function resetPlayback() {
  state.cancelFlag = true;
  if (state.rafHandle) cancelAnimationFrame(state.rafHandle);
  state.isPlaying    = false;
  state.isPaused     = false;
  state.currentStep  = 0;
  state.stepDoneUpTo = 0;
  state.completedSteps = [];
  clearCanvas();
  clearStepIndicator();
  phiCard.hidden = true;
  updateButtons();
}

function updateButtons() {
  const playing = state.isPlaying;
  const paused  = state.isPaused;
  btnPlay.disabled  = playing && !paused;
  btnPause.disabled = !playing;
  btnPause.querySelector('span').textContent = paused ? 'Continuar' : 'Pausar';
}

/* ============================================================
   CYCLE CONTROLS
   ============================================================ */
function cycleBtn(btn, count, currentIdx, onChange) {
  const newIdx = (currentIdx + 1) % count;
  btn.querySelectorAll('span').forEach((s, i) => {
    s.classList.toggle('active', i === newIdx);
  });
  btn.dataset.state = newIdx;
  onChange(newIdx);
}

/* ============================================================
   SIZE CHANGE — resize canvas & redraw
   ============================================================ */
function applySize(idx) {
  state.sizeIdx = idx;
  const wasDpr = window.devicePixelRatio || 1;
  setupCanvas();
  if (state.stepDoneUpTo > 0) {
    redrawCompleted(state.stepDoneUpTo);
  }
}

/* ============================================================
   THEME TOGGLE
   ============================================================ */
function applyTheme(theme) {
  state.theme = theme;
  document.documentElement.dataset.theme = theme;
  if (state.stepDoneUpTo > 0) {
    redrawCompleted(state.stepDoneUpTo);
  }
}

/* ============================================================
   VISIBILITY TOGGLE
   ============================================================ */
function toggleVisibility() {
  state.visibleConstruction = !state.visibleConstruction;
  canvas.classList.toggle('hidden-construction', !state.visibleConstruction);
  btnVis.classList.toggle('active', state.visibleConstruction);
  btnVis.querySelector('span:last-child').textContent =
    state.visibleConstruction ? 'Mostrar construcción' : 'Ocultar construcción';
  btnVis.setAttribute('aria-pressed', state.visibleConstruction);
}

/* ============================================================
   EVENT LISTENERS
   ============================================================ */
btnPlay.addEventListener('click', () => {
  if (state.isPaused) {
    // Resume
    state.isPaused = false;
    updateButtons();
  } else if (!state.isPlaying) {
    const fromStep = state.stepDoneUpTo + 1 > 11 ? 1 : state.stepDoneUpTo + 1;
    if (fromStep === 1) resetPlayback();
    setTimeout(() => playSequence(fromStep), 50);
  }
});

btnPause.addEventListener('click', () => {
  pausePlayback();
});

btnReset.addEventListener('click', () => {
  resetPlayback();
});

btnSpeed.addEventListener('click', () => {
  cycleBtn(btnSpeed, 3, parseInt(btnSpeed.dataset.state), (idx) => {
    state.speedIdx = idx;
  });
});

btnSize.addEventListener('click', () => {
  cycleBtn(btnSize, 3, parseInt(btnSize.dataset.state), (idx) => {
    applySize(idx);
  });
});

btnTheme.addEventListener('click', () => {
  const current = document.documentElement.dataset.theme;
  applyTheme(current === 'dark' ? 'light' : 'dark');
});

btnVis.addEventListener('click', () => {
  toggleVisibility();
});

/* ============================================================
   INIT
   ============================================================ */
function init() {
  setupCanvas();
  clearStepIndicator();
  updateButtons();

  // Draw subtle placeholder grid hint
  const c = getColors();
  ctx.save();
  ctx.globalAlpha = 0.06;
  setStroke(c.accent, 1);
  // Minimal origin cross
  drawSegment(-0.1, 0, 0.1, 0, 1);
  drawSegment(0, -0.1, 0, 0.1, 1);
  ctx.restore();
}

init();
