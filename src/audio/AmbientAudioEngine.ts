import { MONUMENT_RANGES } from '../scene/monuments/monumentState';

const preference = 'portfolio-sound';
const score = Object.values(import.meta.glob<string>('./architect-of-the-unseen.mp3', {
  eager: true, query: '?url', import: 'default',
}))[0];

const cues = [
  [0.06, 105, 44, 1.35], // gate
  ...Object.values(MONUMENT_RANGES).flatMap((r, i) => [
    [r.open, i === 2 ? 133 : 81, i === 2 ? 51 : 33, 1.5],
    [r.manifest, [196, 220, 294, 165][i], [247, 330, 392, 494][i], .85],
    [r.exploreStart, 587, 880, 1.65],
  ]),
  [.897, 220, 440, 2.6],
];

/** One gesture-activated graph, with optional streamed local music. */
export class AmbientAudioEngine {
  private music?: HTMLAudioElement;
  private pauseTimer?: number;
  private previous = 0;
  private played = new Set<number>();

  public static wantsSound() {
    try { return localStorage.getItem(preference) !== 'off'; } catch { return true; }
  }

  private remember(on: boolean) {
    try { localStorage.setItem(preference, on ? 'on' : 'off'); } catch { /* private browsing */ }
  }

  public visibilityChanged = () => {
    if (!this.ctx || !this.active) return;
    if (document.hidden) {
      this.music?.pause();
      void this.ctx.suspend().catch(() => {});
    } else {
      void this.ctx.resume().catch(() => {});
      void this.music?.play().catch(() => {});
    }
  };

  private cue(from: number, to: number, duration: number) {
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = from < 150 ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(from, now);
    osc.frequency.exponentialRampToValueAtTime(to, now + duration);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, now);
    env.gain.linearRampToValueAtTime(from < 150 ? .11 : .036, now + .11);
    env.gain.exponentialRampToValueAtTime(.0001, now + duration);
    osc.connect(env).connect(this.masterGain!);
    osc.start(now);
    osc.stop(now + duration);
  }
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engine?: AudioBufferSourceNode;
  private engineFilter?: BiquadFilterNode;
  private engineGain?: GainNode;
  private starterNoise?: AudioBuffer;
  private startingUntil = 0;
  private ignitionArmed = true;
  private windFilter: BiquadFilterNode | null = null;
  private monumentGain: GainNode | null = null;
  private gateGain: GainNode | null = null;
  private active = false;

  public async enable(): Promise<void> {
    if (document.hidden) return;
    // Retry blocked autoplay on a trusted gesture without replaying ignition.
    if (this.active) {
      if (this.ctx?.state !== 'running' || this.music?.paused) this.visibilityChanged();
      return;
    }
    const AudioCtx = window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.buildGraph(this.ctx);
      if (score) {
        const music = new Audio();
        music.preload = 'none';
        music.loop = true;
        music.src = score;
        const gain = this.ctx.createGain();
        gain.gain.value = .46;
        this.ctx.createMediaElementSource(music).connect(gain).connect(this.masterGain!);
        this.music = music;
      }
      document.addEventListener('visibilitychange', this.visibilityChanged);
    }
    this.active = true;
    clearTimeout(this.pauseTimer);
    this.visibilityChanged();
    this.remember(true);
    const now = this.ctx.currentTime;
    if (this.ignitionArmed && this.previous < .13) this.ignite();
    this.ignitionArmed = false;
    this.masterGain!.gain.cancelScheduledValues(now);
    this.masterGain!.gain.setTargetAtTime(.45, now, .4);
  }

  public disable(): void {
    this.active = false;
    this.remember(false);
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(.0001, now, .14);
    this.pauseTimer = window.setTimeout(() => {
      this.music?.pause();
      void this.ctx?.suspend().catch(() => {});
    }, 850);
  }

  private createNoiseBuffer(ctx: AudioContext, seconds = 3): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * seconds;
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      // Soft brown/pink-tinted noise for organic wind & rumble
      data[i] = (lastOut + 0.04 * white) / 1.04;
      lastOut = data[i];
      data[i] *= 2.4;
    }
    return buffer;
  }

  private buildGraph(ctx: AudioContext): void {
    const master = ctx.createGain();
    master.gain.value = 0.0001;
    master.connect(ctx.destination);
    this.masterGain = master;

    // 1. Dark atmospheric obsidian drone bed (subtle cathedral fifth)
    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.14;
    droneGain.connect(master);

    const droneLow = ctx.createOscillator();
    droneLow.type = 'sine';
    droneLow.frequency.value = 55; // A1
    const droneFifth = ctx.createOscillator();
    droneFifth.type = 'triangle';
    droneFifth.frequency.value = 82.4; // E2
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 180;
    droneLow.connect(droneFilter);
    droneFifth.connect(droneFilter);
    droneFilter.connect(droneGain);
    droneLow.start();
    droneFifth.start();

    // 2. Wind through dead trees (modulated noise)
    const noiseBuf = this.createNoiseBuffer(ctx, 4);
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = noiseBuf;
    windSrc.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 260;
    windFilter.Q.value = 1.6;
    const windGain = ctx.createGain();
    windGain.gain.value = 0.24;
    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(master);
    windSrc.start();
    this.windFilter = windFilter;

    // Four-stroke twin at 1,200 RPM. Uneven firing intervals and small
    // variations between cycles keep the exhaust from sounding like a buzzer.
    const exhaust = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const samples = exhaust.getChannelData(0);
    for (let cycle = 0; cycle < 10; cycle++) {
      for (const offset of [0, .0375]) {
        const start = Math.round((cycle * .1 + offset) * ctx.sampleRate);
        const strength = (offset ? .76 : 1) * (.9 + Math.random() * .1);
        for (let i = 0; i < .06 * ctx.sampleRate; i++) {
          const t = i / ctx.sampleRate;
          const phase = 2 * Math.PI * (76 * t + .45 * (1 - Math.exp(-150 * t)));
          const body = Math.sin(phase) + .38 * Math.sin(2 * phase);
          const rasp = (Math.random() - .5) * Math.exp(-95 * t);
          samples[(start + i) % samples.length] += strength * (body + rasp)
            * (1 - Math.exp(-1800 * t)) * Math.exp(-100 * t);
        }
      }
    }
    this.starterNoise = noiseBuf;
    this.engine = ctx.createBufferSource();
    this.engine.buffer = exhaust;
    this.engine.loop = true;
    this.engineFilter = ctx.createBiquadFilter();
    this.engineFilter.frequency.value = 340;
    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = .15;
    this.engine.connect(this.engineFilter).connect(this.engineGain).connect(master);
    this.engine.start();

    // 4. Supernatural monument harmonic bed (swells gently near Ch III, V, VI)
    const monGain = ctx.createGain();
    monGain.gain.value = 0.0001;
    const monOsc = ctx.createOscillator();
    monOsc.type = 'sine';
    monOsc.frequency.value = 110;
    const monOsc2 = ctx.createOscillator();
    monOsc2.type = 'sine';
    monOsc2.frequency.value = 164.8;
    const monFilter = ctx.createBiquadFilter();
    monFilter.type = 'bandpass';
    monFilter.frequency.value = 210;
    monFilter.Q.value = 2.0;
    monOsc.connect(monFilter);
    monOsc2.connect(monFilter);
    monFilter.connect(monGain);
    monGain.connect(master);
    monOsc.start();
    monOsc2.start();
    this.monumentGain = monGain;

    // 5. Ancient wrought-iron gate groan layer (reacts to gate movement velocity)
    const gateGain = ctx.createGain();
    gateGain.gain.value = 0.0001;
    const gateOsc = ctx.createOscillator();
    gateOsc.type = 'sawtooth';
    gateOsc.frequency.value = 64;
    const gateFilter = ctx.createBiquadFilter();
    gateFilter.type = 'bandpass';
    gateFilter.frequency.value = 190;
    gateFilter.Q.value = 4.5;
    gateOsc.connect(gateFilter);
    gateFilter.connect(gateGain);
    gateGain.connect(master);
    gateOsc.start();
    this.gateGain = gateGain;
  }

  private ignite(): void {
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    if (now < this.startingUntil) return;
    this.startingUntil = now + 1.85;

    // Three compression strokes, then the motor catches and blips the throttle.
    const starter = ctx.createBufferSource();
    starter.buffer = this.starterNoise!;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.setValueAtTime(430, now);
    band.frequency.linearRampToValueAtTime(950, now + .68);
    const envelope = ctx.createGain();
    envelope.gain.setValueAtTime(0, now);
    for (const delay of [.06, .28, .46]) {
      envelope.gain.linearRampToValueAtTime(.65, now + delay);
      envelope.gain.linearRampToValueAtTime(0, now + delay + .16);
    }
    starter.connect(band).connect(envelope).connect(this.masterGain!);
    starter.start(now);
    starter.stop(now + .7);

    const rate = this.engine!.playbackRate;
    const gain = this.engineGain!.gain;
    const cutoff = this.engineFilter!.frequency;
    for (const param of [rate, gain, cutoff]) param.cancelScheduledValues(now);
    gain.setValueAtTime(.035, now);
    rate.setValueAtTime(.28, now);
    rate.linearRampToValueAtTime(.5, now + .5);
    for (const [delay, multiplier, level, hz] of [
      [.52, .55, .08, 280], [.68, 1.5, .34, 670], [.86, 1.12, .22, 430],
      [1.32, 2.65, .36, 1250], [1.85, 1.07, .16, 360],
    ]) {
      rate.linearRampToValueAtTime(multiplier, now + delay);
      gain.linearRampToValueAtTime(level, now + delay);
      cutoff.linearRampToValueAtTime(hz, now + delay);
    }
  }

  /**
   * Called softly (~8 Hz, zero per-frame React overhead) to modulate soundscape
   * directly from live scroll progress, velocity, and chapter energy.
   */
  public update(progress: number, velocity: number, timeSec: number): void {
    const previous = this.previous;
    this.previous = progress;
    if (progress < .005) this.played.clear();
    if (previous > .13 && progress <= .13) this.ignitionArmed = true;
    if (!this.active || !this.ctx || document.hidden) return;
    // One cue per crossing. Skip intermediate sounds on fast chapter jumps.
    for (const [at, from, to, duration] of cues) {
      if (progress < at - .045) this.played.delete(at);
      if (previous < at && progress >= at && progress - at < .033 && !this.played.has(at)) {
        this.cue(from, to, duration);
        this.played.add(at);
      }
    }
    const now = this.ctx.currentTime;
    const speed = Math.min(1, Math.abs(velocity) * 24);

    if (this.ignitionArmed && previous < .018 && progress >= .018) {
      this.ignitionArmed = false;
      this.ignite();
    }
    if (this.engine && now >= this.startingUntil) {
      const throttle = Math.min(1, Math.max(0, velocity - .001) * 13);
      const rate = 1 + 3.2 * throttle;
      const response = rate > this.engine.playbackRate.value ? .22 : .42;
      this.engine.playbackRate.setTargetAtTime(rate, now, response);
      this.engineFilter!.frequency.setTargetAtTime(340 + throttle * 1400, now, response);
      this.engineGain!.gain.setTargetAtTime(.15 + throttle * .2, now, response);
    }

    if (this.windFilter) {
      const sweep = 210 + Math.sin(timeSec * 0.28) * 90 + speed * 140;
      this.windFilter.frequency.setTargetAtTime(sweep, now, 0.25);
    }

    // Continuous hinge texture follows travel, with a dead zone for scroll jitter.
    if (this.gateGain) {
      const inGate = progress > 0.055 && progress < .13;
      const gateMotion = inGate ? Math.min(1, Math.max(0, Math.abs(progress - previous) - .001) * 65) : 0;
      this.gateGain.gain.setTargetAtTime(gateMotion * 0.12, now, 0.1);
    }

    // Monument harmonic swells near Ch III Discovery, Ch V Mausoleum & Ch VI Architect
    if (this.monumentGain) {
      const nearDiscovery = Math.max(0, 1 - Math.abs(progress - 0.43) / 0.11);
      const nearMausoleum = Math.max(0, 1 - Math.abs(progress - 0.76) / 0.12);
      const nearArchitect = Math.max(0, 1 - Math.abs(progress - 0.94) / 0.12);
      const energy = Math.max(nearDiscovery, nearMausoleum, nearArchitect);
      this.monumentGain.gain.setTargetAtTime(energy * 0.11, now, 0.25);
    }
  }

  /**
   * Triggers a restrained distant rolling thunder envelope synced to lightning.
   */
  public triggerThunder(): void {
    if (!this.active || !this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const buf = this.createNoiseBuffer(ctx, 4.5);
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(160, now);
    filter.frequency.exponentialRampToValueAtTime(52, now + 3.8);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.32, now + 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 4.2);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(now);
    src.stop(now + 4.4);
  }

  public dispose(): void {
    this.active = false;
    document.removeEventListener('visibilitychange', this.visibilityChanged);
    clearTimeout(this.pauseTimer);
    this.music?.pause();
    this.music?.removeAttribute('src');
    this.music?.load();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
