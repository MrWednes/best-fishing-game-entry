// Stillwater — procedural sound.
// No audio files: every sound is synthesized with WebAudio when it is
// needed, so the game ships no samples and still sounds like a lake.
// The context is created on the first user gesture (browsers demand it).
SW.Sound = {
  ctx: null,
  master: null,
  muted: false,
  _noiseBuf: null,

  ensure: function ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate * 1;
      this._noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this._noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      return true;
    } catch (e) {
      return false;
    }
  },

  toggleMute: function toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  },

  // A short oscillator note with a slide and a fade.
  tone: function tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(vol || 0.2, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  },

  // Filtered noise burst: splashes, wind, reel hiss.
  noise: function noise(dur, vol, filterFreq, type) {
    if (!this.ctx || this.muted || !this._noiseBuf) return;
    const t0 = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuf;
    src.loop = true;
    const f = this.ctx.createBiquadFilter();
    f.type = type || 'lowpass';
    f.frequency.value = filterFreq || 800;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol || 0.2, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  },

  click: function click() {
    this.tone(660, 0.06, 'square', 0.08);
  },

  // The bobber hitting the water. big=true for a jumping fish.
  splash: function splash(big) {
    this.noise(big ? 0.5 : 0.28, big ? 0.4 : 0.25, big ? 1400 : 900);
    this.tone(big ? 320 : 240, 0.18, 'sine', 0.12, 90);
  },

  // A nibble: a soft tick against the bobber.
  tick: function tick() {
    this.tone(520, 0.05, 'triangle', 0.12);
  },

  // The bite: a low plip that says "now".
  bitePlip: function bitePlip() {
    this.tone(180, 0.22, 'sine', 0.3, 60);
    this.noise(0.15, 0.15, 600);
  },

  // One click of the reel.
  reelClick: function reelClick() {
    this.tone(980, 0.03, 'square', 0.05);
  },

  // The line straining: a thin creak while tension is high.
  strain: function strain() {
    this.tone(140, 0.25, 'sawtooth', 0.05, 110);
  },

  // A fish landed: a little rising arpeggio.
  catchJingle: function catchJingle() {
    const notes = [523, 659, 784, 1047];
    for (let i = 0; i < notes.length; i++) {
      setTimeout(() => this.tone(notes[i], 0.16, 'triangle', 0.16), i * 85);
    }
  },

  // A lost fish: a falling sigh.
  loseSigh: function loseSigh() {
    this.tone(300, 0.4, 'sine', 0.14, 120);
  },

  // A distant bird, now and then, so the lake feels alive.
  chirp: function chirp() {
    const base = SW.rand(2200, 3200);
    this.tone(base, 0.09, 'sine', 0.05, base * 1.4);
    setTimeout(() => this.tone(base * 1.2, 0.07, 'sine', 0.04), 120);
  },
};
