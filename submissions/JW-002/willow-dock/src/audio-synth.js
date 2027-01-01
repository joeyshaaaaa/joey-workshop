/**
 * Zero-asset procedural Web Audio sound synthesizer for cozy lakeside feedback.
 * Gracefully silent when Web Audio is unavailable or muted, and auto-resumes on user gesture.
 */
export class FishingAudioSynth {
  constructor(enabled = true) {
    this.enabled = enabled;
    this.ctx = null;
    this.lastReelClickMs = 0;
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
  }

  unlock() {
    if (!this.enabled || typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  playCastWhoosh() {
    const ctx = this._ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.28);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.075, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  playPlop() {
    const ctx = this._ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.085);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  playNibble() {
    const ctx = this._ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(560, now + 0.055);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.065, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  playBiteAlert() {
    const ctx = this._ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Splash pop + crisp wooden bell chime
    this._tone(ctx, 523.25, now, 0.12, 0.11, 'sine');
    this._tone(ctx, 783.99, now + 0.06, 0.18, 0.12, 'triangle');
  }

  playReelTick(tension = 0) {
    const ctx = this._ready();
    if (!ctx) return;
    const ms = performance.now();
    if (ms - this.lastReelClickMs < 95) return;
    this.lastReelClickMs = ms;
    const freq = 340 + tension * 320;
    this._tone(ctx, freq, ctx.currentTime, 0.032, 0.04, 'triangle');
  }

  playCatchFanfare() {
    const ctx = this._ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      this._tone(ctx, f, now + i * 0.085, 0.24, 0.1, 'triangle');
    });
  }

  playMissOrEscape() {
    const ctx = this._ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    this._tone(ctx, 370, now, 0.12, 0.075, 'sine');
    this._tone(ctx, 260, now + 0.09, 0.18, 0.075, 'sine');
  }

  dispose() {
    if (this.ctx && typeof this.ctx.close === 'function') {
      this.ctx.close().catch(() => {});
    }
    this.ctx = null;
  }

  _ready() {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  _tone(ctx, freq, startTime, duration, peakGain, type = 'sine') {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }
}
