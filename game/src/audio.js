// Procedural WebAudio: propeller engine hum tied to throttle, lantern chimes,
// touchdown thump and crash noise. Starts only after a user gesture; no audio files.
export class CourierAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engineOsc = null;
    this.engineGain = null;
    this.propOsc = null;
  }

  ensureStarted() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.ctx.destination);
    // Engine: low sawtooth through a muffling filter, plus a prop-rate pulse.
    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 62;
    this.propOsc = this.ctx.createOscillator();
    this.propOsc.type = 'square';
    this.propOsc.frequency.value = 31;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 420;
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0.0;
    const propGain = this.ctx.createGain(); propGain.gain.value = 0.35;
    this.engineOsc.connect(filter);
    this.propOsc.connect(propGain); propGain.connect(filter);
    filter.connect(this.engineGain); this.engineGain.connect(this.master);
    this.engineOsc.start(); this.propOsc.start();
  }

  updateEngine(throttle, speedKt, flying) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const rpm = 48 + throttle * 86 + speedKt * 0.08;
    this.engineOsc.frequency.setTargetAtTime(rpm, t, 0.08);
    this.propOsc.frequency.setTargetAtTime(rpm / 2, t, 0.08);
    this.engineGain.gain.setTargetAtTime(flying ? 0.05 + throttle * 0.075 : 0.012, t, 0.12);
  }

  tone(freq, startOffset, duration, type = 'sine', gain = 0.16) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + startOffset;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type; osc.frequency.value = freq;
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(g); g.connect(this.master);
    osc.start(t0); osc.stop(t0 + duration + 0.05);
  }

  playRingChime(centre) {
    this.tone(880, 0, 0.5, 'sine', 0.18);
    this.tone(1318, 0.09, 0.6, 'sine', 0.16);
    if (centre) this.tone(1760, 0.18, 0.8, 'sine', 0.15);
  }
  playAllRingsFanfare() {
    [659, 880, 1108, 1318].forEach((f, i) => this.tone(f, i * 0.13, 0.7, 'triangle', 0.18));
  }
  playLanding() {
    this.tone(98, 0, 0.35, 'sine', 0.3);
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.15 + i * 0.14, 0.8, 'triangle', 0.16));
  }
  playCrash() {
    if (!this.ctx) return;
    const len = this.ctx.sampleRate * 0.7;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 700;
    const g = this.ctx.createGain(); g.gain.value = 0.5;
    src.connect(filter); filter.connect(g); g.connect(this.master);
    src.start();
    this.tone(64, 0, 0.8, 'sine', 0.32);
  }
  playStallWarning() { this.tone(1180, 0, 0.14, 'square', 0.05); }
  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }
}
