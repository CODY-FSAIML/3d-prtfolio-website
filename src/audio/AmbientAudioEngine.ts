/**
 * Optional procedural spatial Web Audio engine for Ravi Sankar's portfolio.
 *
 * Strictly zero copyrighted or external downloads: all soundscapes are synthesized
 * in real time with Web Audio oscillators, shaped noise buffers, and filters.
 * Disabled by default and initialized only after explicit user interaction.
 */
export class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineSubOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private monumentGain: GainNode | null = null;
  private gateGain: GainNode | null = null;
  private active = false;
  private lastGatePos = 0;

  public isEnabled(): boolean {
    return this.active;
  }

  public async toggle(): Promise<boolean> {
    if (this.active) {
      this.disable();
      return false;
    }
    await this.enable();
    return this.active;
  }

  public async enable(): Promise<void> {
    if (typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.buildGraph(this.ctx);
    }

    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }

    if (this.masterGain && this.ctx) {
      this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.masterGain.gain.setTargetAtTime(0.45, this.ctx.currentTime, 0.35);
    }
    this.active = true;
  }

  public disable(): void {
    this.active = false;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.25);
    }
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

    // 3. Restrained motorcycle engine idle / cruising rumble
    const engGain = ctx.createGain();
    engGain.gain.value = 0.07;
    const engFilter = ctx.createBiquadFilter();
    engFilter.type = 'lowpass';
    engFilter.frequency.value = 140;
    const engOsc = ctx.createOscillator();
    engOsc.type = 'sawtooth';
    engOsc.frequency.value = 42;
    const engSub = ctx.createOscillator();
    engSub.type = 'triangle';
    engSub.frequency.value = 21;
    engOsc.connect(engFilter);
    engSub.connect(engFilter);
    engFilter.connect(engGain);
    engGain.connect(master);
    engOsc.start();
    engSub.start();
    this.engineOsc = engOsc;
    this.engineSubOsc = engSub;
    this.engineGain = engGain;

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

  /**
   * Called softly (~8 Hz, zero per-frame React overhead) to modulate soundscape
   * directly from live scroll progress, velocity, and chapter energy.
   */
  public update(progress: number, velocity: number, timeSec: number): void {
    if (!this.active || !this.ctx) return;
    const now = this.ctx.currentTime;
    const speed = Math.min(1, Math.abs(velocity) * 24);

    if (this.engineOsc && this.engineSubOsc && this.engineGain) {
      const targetFreq = 42 + speed * 38;
      this.engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.14);
      this.engineSubOsc.frequency.setTargetAtTime(targetFreq * 0.5, now, 0.14);
      this.engineGain.gain.setTargetAtTime(0.065 + speed * 0.09, now, 0.16);
    }

    if (this.windFilter) {
      const sweep = 210 + Math.sin(timeSec * 0.28) * 90 + speed * 140;
      this.windFilter.frequency.setTargetAtTime(sweep, now, 0.25);
    }

    // Gate groan only when progress moves inside gate threshold range (0.06..0.15)
    if (this.gateGain) {
      const inGate = progress > 0.055 && progress < 0.155;
      const gateMotion = inGate ? Math.min(1, Math.abs(progress - this.lastGatePos) * 80) : 0;
      this.lastGatePos = progress;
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
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
