export function shouldTriggerPointCount(smoothCounter, every) {
  return smoothCounter > 0 && smoothCounter % every === 0;
}

export function shouldTriggerNote(mode, smoothCounter, forceMarker = false) {
  if (forceMarker) return true;
  if (mode.trigger === 'clock') return true;
  return shouldTriggerPointCount(smoothCounter, mode.every);
}

export class ClockedTrigger {
  constructor(callback, tickMs) {
    this.callback = callback;
    this.tickMs = tickMs;
    this.timer = null;
  }

  start() {
    this.stop();
    this.timer = window.setInterval(this.callback, this.tickMs);
  }

  stop() {
    if (!this.timer) return;
    window.clearInterval(this.timer);
    this.timer = null;
  }
}
