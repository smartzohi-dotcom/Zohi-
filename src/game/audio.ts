import { policeRadio } from './policeRadio';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;

  private sirenOsc: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;

  private screechSource: AudioBufferSourceNode | null = null;
  private screechGain: GainNode | null = null;

  private initialized = false;
  private running = false;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.silenceContinuous();
      policeRadio.stopCurrentClip();
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public ensureInitialized(): void {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.initialized = true;
    policeRadio.attachContext(this.ctx);
    this.setupContinuousNodes();
  }

  private setupContinuousNodes(): void {
    if (!this.ctx) return;

    // Engine hum
    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 52;

    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 240;

    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;

    this.engineOsc.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.ctx.destination);
    this.engineOsc.start();

    // Police siren
    this.sirenOsc = this.ctx.createOscillator();
    this.sirenOsc.type = 'triangle';
    this.sirenOsc.frequency.value = 680;
    this.sirenGain = this.ctx.createGain();
    this.sirenGain.gain.value = 0;
    this.sirenOsc.connect(this.sirenGain);
    this.sirenGain.connect(this.ctx.destination);
    this.sirenOsc.start();

    // Tire screech noise loop
    const bufferSize = this.ctx.sampleRate * 1.5;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    this.screechSource = this.ctx.createBufferSource();
    this.screechSource.buffer = noiseBuffer;
    this.screechSource.loop = true;

    const bandpass = this.ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.value = 1350;
    bandpass.Q.value = 4.5;

    this.screechGain = this.ctx.createGain();
    this.screechGain.gain.value = 0;

    this.screechSource.connect(bandpass);
    bandpass.connect(this.screechGain);
    this.screechGain.connect(this.ctx.destination);
    this.screechSource.start();
  }

  public startLoop(): void {
    this.ensureInitialized();
    this.running = true;
  }

  public stopLoop(): void {
    this.running = false;
    this.silenceContinuous();
    policeRadio.stopCurrentClip();
  }

  public resetRadio(): void {
    policeRadio.reset();
  }

  public triggerRadioEvent(
    event: 'roadblock' | 'cop_wrecked' | 'heat_cleared',
    wantedStars: number,
    elapsedTime: number
  ): void {
    if (!this.running) return;
    policeRadio.triggerSpecialClip(event, wantedStars, elapsedTime, this.muted);
  }

  private silenceContinuous(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.engineGain) this.engineGain.gain.setTargetAtTime(0, now, 0.04);
    if (this.sirenGain) this.sirenGain.gain.setTargetAtTime(0, now, 0.04);
    if (this.screechGain) this.screechGain.gain.setTargetAtTime(0, now, 0.04);
  }

  public updateTelemetry(
    dt: number,
    speedRatio: number,
    isDrifting: boolean,
    nearestCopDist: number,
    wantedStars: number,
    timeSec: number,
    nitroActive: boolean,
    onFoot = false
  ): void {
    policeRadio.update(dt, wantedStars, timeSec, this.muted, this.running);

    if (!this.ctx || !this.running || this.muted) {
      this.silenceContinuous();
      return;
    }

    const now = this.ctx.currentTime;

    // Engine sound (muted when on foot)
    if (this.engineOsc && this.engineGain && this.engineFilter) {
      if (onFoot) {
        this.engineGain.gain.setTargetAtTime(0, now, 0.04);
      } else {
        const freq = 46 + speedRatio * 96 + (nitroActive ? 28 : 0);
        const filterFreq = 200 + speedRatio * 520 + (nitroActive ? 350 : 0);
        const vol = 0.028 + speedRatio * 0.038;
        this.engineOsc.frequency.setTargetAtTime(freq, now, 0.05);
        this.engineFilter.frequency.setTargetAtTime(filterFreq, now, 0.05);
        this.engineGain.gain.setTargetAtTime(vol, now, 0.05);
      }
    }

    // Tire screech (muted when on foot)
    if (this.screechGain) {
      const targetScreech =
        !onFoot && isDrifting && speedRatio > 0.2 ? Math.min(0.055, speedRatio * 0.06) : 0;
      this.screechGain.gain.setTargetAtTime(targetScreech, now, 0.04);
    }

    // Police siren proximity
    if (this.sirenOsc && this.sirenGain) {
      if (wantedStars > 0 && nearestCopDist < 1350) {
        const proximity = Math.max(0, 1 - nearestCopDist / 1350);
        const wail = Math.sin(timeSec * 6.5) * 0.5 + 0.5;
        const sirenFreq = 610 + wail * 330;
        this.sirenOsc.frequency.setTargetAtTime(sirenFreq, now, 0.03);
        this.sirenGain.gain.setTargetAtTime(proximity * 0.042, now, 0.06);
      } else {
        this.sirenGain.gain.setTargetAtTime(0, now, 0.08);
      }
    }
  }

  public playCollision(intensity: number): void {
    if (!this.ctx || this.muted || !this.running) return;
    const now = this.ctx.currentTime;
    const clamped = Math.min(1, Math.max(0.15, intensity));

    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(110 * clamped + 45, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.14);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.11 * clamped, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playCheckpoint(): void {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.055);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.09, now + idx * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.22);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.24);
    });
  }

  public playGunshot(): void {
    if (!this.ctx || this.muted || !this.running) return;
    const now = this.ctx.currentTime;

    const len = Math.floor(this.ctx.sampleRate * 0.09);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1400;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
  }

  public playPunch(): void {
    if (!this.ctx || this.muted || !this.running) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.11);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playDoorToggle(): void {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.08);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  public playCashRegister(): void {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    [880, 1174.66].forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.06);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.09, now + idx * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.16);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.17);
    });
  }

  public playPickup(kind: 'repair' | 'nitro' | 'bribe' | 'cash'): void {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const freq = kind === 'bribe' ? 880 : kind === 'nitro' ? 620 : kind === 'repair' ? 540 : 740;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.45, now + 0.14);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.085, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playExplosion(): void {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;

    const bufferSize = Math.floor(this.ctx.sampleRate * 0.55);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(70, now + 0.5);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
  }

  public playVictory(): void {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.09, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.45);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.48);
    });
  }
}

export const soundEngine = new SoundEngine();
