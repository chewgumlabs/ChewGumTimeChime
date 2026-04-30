import { midiToFrequency } from './pitch.js';
import { clamp } from './smoothing.js';

export class TimeChimeAudio {
  constructor(options = {}) {
    this.AudioContextCtor = options.AudioContextCtor || globalThis.AudioContext || globalThis.webkitAudioContext;
    this.masterGainValue = options.masterGain == null ? 0.52 : options.masterGain;
    this.context = null;
    this.masterGain = null;
    this.limiter = null;
    this.drone = null;
    this.air = null;
  }

  get ready() {
    return Boolean(this.context && this.context.state === 'running');
  }

  async ensure() {
    if (!this.AudioContextCtor) {
      return false;
    }

    if (!this.context) {
      this.context = new this.AudioContextCtor();
      this.masterGain = this.context.createGain();
      this.limiter = this.context.createDynamicsCompressor();
      this.limiter.threshold.setValueAtTime(-12, this.context.currentTime);
      this.limiter.knee.setValueAtTime(4, this.context.currentTime);
      this.limiter.ratio.setValueAtTime(10, this.context.currentTime);
      this.limiter.attack.setValueAtTime(0.004, this.context.currentTime);
      this.limiter.release.setValueAtTime(0.16, this.context.currentTime);
      this.masterGain.gain.value = this.masterGainValue;
      this.masterGain.connect(this.limiter);
      this.limiter.connect(this.context.destination);
    }

    if (this.context.state !== 'running') {
      await this.context.resume();
    }

    return true;
  }

  updateDrone(note, mode) {
    if (!this.ready) return;
    const now = this.context.currentTime;
    const frequency = midiToFrequency(note.midi);

    if (!this.drone) {
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      const filter = this.context.createBiquadFilter();
      oscillator.type = 'triangle';
      oscillator.frequency.setValueAtTime(frequency, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(620, now);
      filter.Q.setValueAtTime(0.8, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.12 * mode.gain, now + 0.12);
      oscillator.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      oscillator.start(now);
      this.drone = { oscillator, gain, filter, note: note.name };
      return;
    }

    if (this.drone.note !== note.name) {
      this.drone.oscillator.frequency.cancelScheduledValues(now);
      this.drone.oscillator.frequency.setValueAtTime(this.drone.oscillator.frequency.value, now);
      this.drone.oscillator.frequency.exponentialRampToValueAtTime(frequency, now + 0.18);
      this.drone.note = note.name;
    }
    this.drone.gain.gain.cancelScheduledValues(now);
    this.drone.gain.gain.setTargetAtTime(0.095 * mode.gain, now, 0.08);
  }

  stopDrone() {
    if (!this.drone || !this.context) return;
    const now = this.context.currentTime;
    const current = this.drone;
    this.drone = null;
    current.gain.gain.cancelScheduledValues(now);
    current.gain.gain.setTargetAtTime(0.0001, now, 0.06);
    current.oscillator.stop(now + 0.35);
    window.setTimeout(() => {
      current.oscillator.disconnect();
      current.gain.disconnect();
      current.filter.disconnect();
    }, 550);
  }

  updateAir(note, mode) {
    if (!this.ready) return;
    const now = this.context.currentTime;
    const frequency = midiToFrequency(note.midi);
    const targetGain = 0.018 * Math.min(mode.gain, 1.2) * (note.gain == null ? 1 : note.gain);

    if (!this.air) {
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      const filter = this.context.createBiquadFilter();
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(frequency, now);
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(900, now);
      filter.Q.setValueAtTime(0.3, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(targetGain, now + 1.25);
      oscillator.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      oscillator.start(now);
      this.air = { oscillator, gain, filter, note: note.name };
      return;
    }

    if (this.air.note !== note.name) {
      this.air.oscillator.frequency.cancelScheduledValues(now);
      this.air.oscillator.frequency.setValueAtTime(this.air.oscillator.frequency.value, now);
      this.air.oscillator.frequency.exponentialRampToValueAtTime(frequency, now + 0.25);
      this.air.note = note.name;
    }
    this.air.gain.gain.cancelScheduledValues(now);
    this.air.gain.gain.setTargetAtTime(targetGain, now, 0.3);
  }

  stopAir() {
    if (!this.air || !this.context) return;
    const now = this.context.currentTime;
    const current = this.air;
    this.air = null;
    current.gain.gain.cancelScheduledValues(now);
    current.gain.gain.setTargetAtTime(0.0001, now, 0.1);
    current.oscillator.stop(now + 0.6);
    window.setTimeout(() => {
      current.oscillator.disconnect();
      current.gain.disconnect();
      current.filter.disconnect();
    }, 750);
  }

  playChime({ point, canvasWidth, speed, mode, highNote, lowNote, airNote }) {
    if (!this.ready) return null;

    if (lowNote) this.updateDrone(lowNote, mode);
    if (airNote) {
      this.updateAir(airNote, mode);
    } else {
      this.stopAir();
    }
    const when = this.context.currentTime + mode.delay;
    const panValue = clamp((point.x / canvasWidth) * 2 - 1, -1, 1);
    const intensity = clamp(0.18 + speed / 24, 0.28, 1.2) * mode.gain;
    const frequency = midiToFrequency(highNote.midi);

    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    const filter = this.context.createBiquadFilter();
    const panner = this.context.createStereoPanner ? this.context.createStereoPanner() : null;

    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(frequency, when);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1050 + intensity * 1700, when);
    filter.Q.setValueAtTime(mode.trigger === 'clock' ? 3.4 : 2.1, when);

    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(0.15 * intensity, when + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + mode.decay);

    oscillator.connect(filter);
    filter.connect(gain);
    if (panner) {
      panner.pan.setValueAtTime(panValue, when);
      gain.connect(panner);
      panner.connect(this.masterGain);
    } else {
      gain.connect(this.masterGain);
    }

    oscillator.start(when);
    oscillator.stop(when + mode.decay + 0.05);
    window.setTimeout(() => {
      oscillator.disconnect();
      filter.disconnect();
      gain.disconnect();
      if (panner) panner.disconnect();
    }, (mode.decay + mode.delay + 0.3) * 1000);

    return highNote;
  }

  stopAll() {
    this.stopDrone();
    this.stopAir();
  }
}
