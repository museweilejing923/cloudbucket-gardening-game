// WebAudio synth: plant thock, pour splash, harvest chime, rain patter.
// One job: every sound the garden makes, no audio files.

export class GardenAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.rainNodes = null;
  }

  ensure() {
    if (this.ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      return true;
    } catch {
      return false;
    }
  }

  tone(freq, dur, type, gain, slideTo) {
    if (this.muted || !this.ensure()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  noise(dur, gain, filterFreq) {
    if (this.muted || !this.ensure()) return;
    const t = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(g).connect(this.ctx.destination);
    src.start(t);
  }

  click() {
    this.tone(660, 0.06, 'triangle', 0.08);
  }

  plant() {
    this.tone(180, 0.12, 'sine', 0.22, 90);
    this.noise(0.08, 0.1, 900);
  }

  pour() {
    this.noise(0.35, 0.16, 2400);
    this.tone(520, 0.2, 'sine', 0.05, 320);
  }

  harvest(combo) {
    const base = 660 + Math.min(5, combo) * 60;
    this.tone(base, 0.16, 'triangle', 0.16);
    this.tone(base * 1.5, 0.22, 'triangle', 0.12);
  }

  weed() {
    this.noise(0.12, 0.14, 1400);
    this.tone(300, 0.1, 'square', 0.05, 180);
  }

  denied() {
    this.tone(160, 0.14, 'square', 0.07, 120);
  }

  coins() {
    const notes = [880, 1108, 1318, 1760];
    notes.forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.18, 'triangle', 0.12), i * 70);
    });
  }

  dusk() {
    this.tone(392, 0.5, 'sine', 0.1, 262);
  }

  startRain() {
    if (this.muted || !this.ensure() || this.rainNodes) return;
    const len = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1800;
    const g = this.ctx.createGain();
    g.gain.value = 0.045;
    src.connect(filter).connect(g).connect(this.ctx.destination);
    src.start();
    this.rainNodes = { src, g };
  }

  stopRain() {
    if (!this.rainNodes) return;
    try {
      this.rainNodes.g.gain.value = 0;
      this.rainNodes.src.stop();
    } catch {
      // already stopped
    }
    this.rainNodes = null;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) this.stopRain();
    return this.muted;
  }
}
