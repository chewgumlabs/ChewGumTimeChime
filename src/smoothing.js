export const DEFAULT_SMOOTHING_MODES = Object.freeze({
  point: Object.freeze({
    label: '1/10 Point',
    alpha: 0.10,
    trigger: 'point-count',
    every: 10,
    delay: 0.075,
    gain: 1.0,
    decay: 0.42,
    marker: '#ff55ff',
  }),
  clocked: Object.freeze({
    label: 'Clocked Bands',
    alpha: 0.34,
    trigger: 'clock',
    tickMs: 100,
    delay: 0.045,
    gain: 0.95,
    decay: 0.34,
    marker: '#ffffff',
  }),
  drag: Object.freeze({
    label: 'Heavy Drag',
    alpha: 0.045,
    trigger: 'point-count',
    every: 6,
    delay: 0.12,
    gain: 1.45,
    decay: 0.72,
    marker: '#ff5555',
  }),
});

export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

export function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function modeByKey(key, modes = DEFAULT_SMOOTHING_MODES) {
  return modes[key] || modes.point;
}

export function smoothPoint(previousPoint, rawPoint, alpha) {
  if (!previousPoint) {
    return { x: rawPoint.x, y: rawPoint.y, t: rawPoint.t };
  }

  return {
    x: previousPoint.x + (rawPoint.x - previousPoint.x) * alpha,
    y: previousPoint.y + (rawPoint.y - previousPoint.y) * alpha,
    t: rawPoint.t,
  };
}
