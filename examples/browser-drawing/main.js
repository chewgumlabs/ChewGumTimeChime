import {
  C_MAJOR_ONE_OCTAVE,
  DEFAULT_LOW_PHRASE,
  DEFAULT_SMOOTHING_MODES,
  TimeChimeAudio,
  airNoteForIndex,
  clamp,
  distance,
  modeByKey,
  phraseNoteForIndex,
  pickRandomNote,
  shouldTriggerNote,
  smoothPoint,
} from '../../src/index.js';

const CANVAS_WIDTH = 960;
const CANVAS_HEIGHT = 360;
const MAX_NOTE_MARKERS = 42;
const MAX_PATH_POINTS = 2400;
const PHRASE_BLOCK_SIZE = 10;

const canvas = document.getElementById('stroke-canvas');
const ctx = canvas.getContext('2d');
const modeInputs = Array.from(document.querySelectorAll('input[name="mode"]'));
const armButton = document.getElementById('arm');
const seedButton = document.getElementById('seed');
const clearButton = document.getElementById('clear');
const readout = document.getElementById('readout');
const noteStrip = document.getElementById('note-strip');
const audio = new TimeChimeAudio();

let drawing = false;
let rawPoints = [];
let smoothPoints = [];
let noteMarkers = [];
let smoothCounter = 0;
let lastSmooth = null;
let latestRawPoint = null;
let lastNoteIndex = 0;
let clockTimer = null;
let dpr = 1;

function currentModeKey() {
  const active = modeInputs.find((input) => input.checked);
  return active ? active.value : 'point';
}

function currentMode() {
  return modeByKey(currentModeKey(), DEFAULT_SMOOTHING_MODES);
}

function setReadout(text) {
  readout.textContent = text;
}

function resizeCanvas() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(CANVAS_WIDTH * dpr);
  canvas.height = Math.floor(CANVAS_HEIGHT * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  render();
}

function localPoint(event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = CANVAS_WIDTH / rect.width;
  const scaleY = CANVAS_HEIGHT / rect.height;
  return {
    x: clamp((event.clientX - rect.left) * scaleX, 0, CANVAS_WIDTH),
    y: clamp((event.clientY - rect.top) * scaleY, 0, CANVAS_HEIGHT),
    t: performance.now(),
  };
}

function resetStroke() {
  stopClock();
  audio.stopAll();
  rawPoints = [];
  smoothPoints = [];
  noteMarkers = [];
  smoothCounter = 0;
  lastSmooth = null;
  latestRawPoint = null;
  lastNoteIndex = 0;
  render();
  updateNoteStrip();
}

function processSmoothPoint(rawPoint, shouldSound, forceMarker) {
  const mode = currentMode();
  const smooth = smoothPoint(lastSmooth, rawPoint, mode.alpha);
  const speed = lastSmooth ? distance(smooth, lastSmooth) : 0;

  lastSmooth = smooth;
  smoothPoints.push(smooth);
  if (smoothPoints.length > MAX_PATH_POINTS) {
    smoothPoints = smoothPoints.slice(-MAX_PATH_POINTS);
  }
  smoothCounter += 1;

  if (shouldTriggerNote(mode, smoothCounter, forceMarker)) {
    const nextIndex = lastNoteIndex + 1;
    const highNote = pickRandomNote(C_MAJOR_ONE_OCTAVE);
    const lowNote = phraseNoteForIndex(nextIndex, DEFAULT_LOW_PHRASE, PHRASE_BLOCK_SIZE);
    const airNote = airNoteForIndex(nextIndex, DEFAULT_LOW_PHRASE, PHRASE_BLOCK_SIZE);

    if (shouldSound) {
      audio.playChime({
        point: smooth,
        canvasWidth: CANVAS_WIDTH,
        speed,
        mode,
        highNote,
        lowNote,
        airNote,
      });
    }

    lastNoteIndex += 1;
    noteMarkers.push({
      x: smooth.x,
      y: smooth.y,
      born: performance.now(),
      label: `${lastNoteIndex}:${highNote.name}`,
      bass: lowNote.name,
      air: airNote ? airNote.name : null,
      mode: currentModeKey(),
      color: mode.marker,
    });
    if (noteMarkers.length > MAX_NOTE_MARKERS) {
      noteMarkers = noteMarkers.slice(-MAX_NOTE_MARKERS);
    }
    updateNoteStrip();
  }

  render();
}

function recordRawPoint(rawPoint, shouldSound) {
  rawPoints.push(rawPoint);
  if (rawPoints.length > MAX_PATH_POINTS) {
    rawPoints = rawPoints.slice(-MAX_PATH_POINTS);
  }
  latestRawPoint = rawPoint;
  if (currentMode().trigger !== 'clock') {
    processSmoothPoint(rawPoint, shouldSound, false);
  }
}

function startClock() {
  stopClock();
  const mode = currentMode();
  if (mode.trigger !== 'clock') return;
  clockTimer = window.setInterval(() => {
    if (!drawing || !latestRawPoint) return;
    processSmoothPoint(latestRawPoint, true, true);
  }, mode.tickMs);
}

function stopClock() {
  if (!clockTimer) return;
  window.clearInterval(clockTimer);
  clockTimer = null;
}

function updateNoteStrip() {
  noteStrip.replaceChildren();
  const recent = noteMarkers.slice(-8);
  if (!recent.length) {
    const span = document.createElement('span');
    span.textContent = audio.context ? `${currentMode().label} ready` : 'Audio dormant';
    noteStrip.appendChild(span);
    return;
  }

  recent.forEach((marker) => {
    const span = document.createElement('span');
    span.textContent = marker.label.split(':')[1];
    noteStrip.appendChild(span);
  });
}

function drawPath(points, color, width, alpha) {
  if (points.length < 2) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i += 1) {
    ctx.lineTo(points[i].x, points[i].y);
  }
  ctx.stroke();
  ctx.restore();
}

function render() {
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  drawPath(rawPoints, '#55ffff', 2, 0.46);
  drawPath(smoothPoints, '#ffff55', currentModeKey() === 'drag' ? 5 : 4, 0.95);

  const now = performance.now();
  noteMarkers = noteMarkers.filter((marker) => now - marker.born < 2400);
  noteMarkers.forEach((marker) => {
    const age = now - marker.born;
    const fade = 1 - age / 2400;
    ctx.save();
    ctx.globalAlpha = clamp(fade, 0, 1);
    if (marker.mode === 'clocked') {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(marker.x, 0);
      ctx.lineTo(marker.x, CANVAS_HEIGHT);
      ctx.stroke();
    }
    ctx.fillStyle = marker.color;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(marker.x, marker.y, marker.mode === 'drag' ? 11 : 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '12px monospace';
    ctx.fillText(marker.label, marker.x + 12, marker.y - 10);
    ctx.restore();
  });

  if (lastSmooth) {
    ctx.save();
    ctx.fillStyle = '#ffff55';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(lastSmooth.x, lastSmooth.y, currentModeKey() === 'drag' ? 8 : 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function seedCurve() {
  resetStroke();
  const count = 96;
  const mode = currentMode();
  for (let i = 0; i < count; i += 1) {
    const t = i / (count - 1);
    const rawPoint = {
      x: 28 + t * (CANVAS_WIDTH - 56),
      y: CANVAS_HEIGHT * 0.52 + Math.sin(t * Math.PI * 3.2) * CANVAS_HEIGHT * 0.22,
      t: performance.now() + i * 16,
    };
    rawPoints.push(rawPoint);
    latestRawPoint = rawPoint;
    if (mode.trigger === 'clock') {
      if (i % 8 === 0) processSmoothPoint(rawPoint, false, true);
    } else {
      processSmoothPoint(rawPoint, false, false);
    }
  }
  setReadout(`${mode.label} seed curve loaded. Draw to replace it with a live stroke.`);
}

canvas.addEventListener('pointerdown', async (event) => {
  event.preventDefault();
  drawing = true;
  canvas.setPointerCapture(event.pointerId);
  const startPoint = localPoint(event);
  resetStroke();
  const armed = await audio.ensure();
  if (armed) audio.updateDrone(DEFAULT_LOW_PHRASE[0], currentMode());
  recordRawPoint(startPoint, true);
  startClock();
});

canvas.addEventListener('pointermove', (event) => {
  if (!drawing) return;
  event.preventDefault();
  const events = typeof event.getCoalescedEvents === 'function'
    ? event.getCoalescedEvents()
    : [event];
  events.forEach((sample) => recordRawPoint(localPoint(sample), true));
});

function endStroke(event) {
  if (!drawing) return;
  drawing = false;
  stopClock();
  audio.stopAll();
  if (event && canvas.hasPointerCapture(event.pointerId)) {
    canvas.releasePointerCapture(event.pointerId);
  }
  setReadout(`${currentMode().label}: ${smoothPoints.length} smoothed points, ${lastNoteIndex} note events.`);
}

canvas.addEventListener('pointerup', endStroke);
canvas.addEventListener('pointercancel', endStroke);
canvas.addEventListener('pointerleave', endStroke);

armButton.addEventListener('click', async () => {
  const armed = await audio.ensure();
  setReadout(armed ? `${currentMode().label} armed. Draw to make the smoothing path sing.` : 'Web Audio is unavailable in this browser.');
});

seedButton.addEventListener('click', seedCurve);

clearButton.addEventListener('click', () => {
  resetStroke();
  setReadout('Cleared. Draw a new stroke.');
});

modeInputs.forEach((input) => {
  input.addEventListener('change', () => {
    seedCurve();
    updateNoteStrip();
  });
});

window.addEventListener('resize', resizeCanvas);
resizeCanvas();
seedCurve();
window.setInterval(render, 80);
