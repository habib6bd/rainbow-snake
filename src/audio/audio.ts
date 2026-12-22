/** All sound is synthesized with Web Audio. No audio files, nothing downloaded. */
import type { FoodKind, PowerKind } from '../game/types';

type Wave = OscillatorType;

// C major pentatonic: it always sounds happy and never clashes.
const NOTE = (semi: number) => 261.63 * Math.pow(2, semi / 12);
const MELODY = [0, 4, 7, 9, 7, 4, 2, 4, 0, 2, 4, 7, 9, 12, 9, 7, 4, 7, 9, 7, 4, 2, 0, 2, 4, 2, 0, -3, 0, 2, 4, 0];
const BASS = [-12, -12, -5, -5, -8, -8, -10, -10];

export class Sound {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private musicGain!: GainNode;
  private noise!: AudioBuffer;
  private musicOn = false;
  private nextNote = 0;
  private noteIdx = 0;
  private timer: number | undefined;
  private _muted = false;

  get muted() {
    return this._muted;
  }

  /** Must be called from a user gesture (tap) the first time. */
  unlock() {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.gain.value = this._muted ? 0 : 0.6;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.18;
      this.musicGain.connect(this.master);
      this.noise = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.3, this.ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended' && !document.hidden) void this.ctx.resume();
  }

  setMuted(m: boolean) {
    this._muted = m;
    if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.6, this.ctx.currentTime, 0.02);
  }

  /** Stop everything while the app is in the background. */
  suspend() {
    if (this.ctx && this.ctx.state === 'running') void this.ctx.suspend();
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
  }

  private tone(freq: number, dur: number, opts: { wave?: Wave; vol?: number; at?: number; slide?: number; out?: AudioNode; vibrato?: number } = {}) {
    if (!this.ctx) return;
    const t = opts.at ?? this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = opts.wave ?? 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (opts.slide) osc.frequency.exponentialRampToValueAtTime(opts.slide, t + dur);
    if (opts.vibrato) {
      const lfo = this.ctx.createOscillator();
      const lg = this.ctx.createGain();
      lfo.frequency.value = 14;
      lg.gain.value = opts.vibrato;
      lfo.connect(lg).connect(osc.frequency);
      lfo.start(t);
      lfo.stop(t + dur);
    }
    const vol = opts.vol ?? 0.3;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(opts.out ?? this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private crunch(at: number, vol = 0.25) {
    if (!this.ctx) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 2200;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.09);
    src.connect(f).connect(g).connect(this.master);
    src.start(at);
    src.stop(at + 0.1);
  }

  eat(kind: FoodKind) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    switch (kind) {
      case 'apple': // crunchy chomp
        this.crunch(t);
        this.crunch(t + 0.08, 0.18);
        this.tone(660, 0.12, { wave: 'triangle', at: t, slide: 990 });
        break;
      case 'banana': // boing!
        this.tone(200, 0.35, { wave: 'sine', slide: 800, vibrato: 30, vol: 0.4 });
        break;
      case 'candy': // sparkly arpeggio
        [0, 4, 7, 12, 16].forEach((s, i) => this.tone(NOTE(s + 12), 0.15, { wave: 'triangle', at: t + i * 0.05, vol: 0.2 }));
        break;
      case 'pizza': // nom nom
        this.tone(220, 0.12, { wave: 'square', vol: 0.12, at: t, slide: 160 });
        this.tone(260, 0.14, { wave: 'square', vol: 0.12, at: t + 0.15, slide: 180 });
        break;
      case 'icecream': // brrr shiver
        this.tone(880, 0.4, { wave: 'triangle', vibrato: 60, slide: 600, vol: 0.25 });
        break;
    }
  }

  power(kind: PowerKind) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (kind === 'rainbow') {
      [0, 2, 4, 7, 9, 12, 14, 16].forEach((s, i) => this.tone(NOTE(s + 12), 0.18, { wave: 'triangle', at: t + i * 0.05, vol: 0.2 }));
    } else if (kind === 'turtle') {
      this.tone(400, 0.5, { wave: 'sine', slide: 150, vol: 0.35 });
    } else {
      this.tone(300, 0.15, { wave: 'sawtooth', vol: 0.08, at: t });
      this.tone(600, 0.25, { wave: 'sine', vol: 0.3, at: t + 0.1, vibrato: 20 });
    }
  }

  /** A soft, friendly "oops" instead of a harsh buzz. */
  die() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [7, 4, 0].forEach((s, i) => this.tone(NOTE(s), 0.25, { wave: 'triangle', at: t + i * 0.18, vol: 0.3 }));
    this.tone(NOTE(-5), 0.6, { wave: 'triangle', at: t + 0.54, vol: 0.3, vibrato: 8 });
  }

  pop() {
    this.tone(500, 0.08, { wave: 'sine', slide: 900, vol: 0.25 });
  }

  cheer() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [0, 4, 7, 12, 7, 12, 16].forEach((s, i) => this.tone(NOTE(s + 12), 0.2, { wave: 'square', at: t + i * 0.09, vol: 0.08 }));
  }

  startMusic() {
    if (!this.ctx || this.musicOn) return;
    this.musicOn = true;
    this.nextNote = this.ctx.currentTime + 0.1;
    this.timer = window.setInterval(() => this.schedule(), 50);
  }

  stopMusic() {
    this.musicOn = false;
    window.clearInterval(this.timer);
  }

  /** Look-ahead scheduler: queue notes slightly in the future so timing never wobbles. */
  private schedule() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const beat = 60 / 132 / 2;
    while (this.nextNote < this.ctx.currentTime + 0.2) {
      const i = this.noteIdx % MELODY.length;
      this.tone(NOTE(MELODY[i] + 12), beat * 0.9, { wave: 'triangle', at: this.nextNote, vol: 0.5, out: this.musicGain });
      if (i % 4 === 0) {
        this.tone(NOTE(BASS[(i / 4) % BASS.length]), beat * 3.5, { wave: 'sine', at: this.nextNote, vol: 0.7, out: this.musicGain });
      }
      if (i % 2 === 1) this.tick(this.nextNote);
      this.nextNote += beat;
      this.noteIdx++;
    }
  }

  private tick(at: number) {
    if (!this.ctx) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const f = this.ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 7000;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.15, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.04);
    src.connect(f).connect(g).connect(this.musicGain);
    src.start(at);
    src.stop(at + 0.05);
  }
}
