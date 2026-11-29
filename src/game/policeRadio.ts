export interface RadioClipPayload {
  id: string;
  callsign: string;
  text: string;
  stars: number;
  urgent: boolean;
  durationSec: number;
  startedAt: number;
}

interface RadioLineTemplate {
  callsign: string;
  text: string;
  pitchHz: number;
  rate: number;
}

const RADIO_LINES_BY_STARS: Record<number, RadioLineTemplate[]> = {
  1: [
    { callsign: 'DISP-01', text: 'Control to Unit 4, reckless driver spotted on the avenue.', pitchHz: 145, rate: 1.0 },
    { callsign: 'UNIT-07', text: 'Unit 7 responding, moving to intercept speeding coupe.', pitchHz: 122, rate: 1.05 },
    { callsign: 'DISP-01', text: 'All nearby patrol cars, keep eyes on suspect vehicle.', pitchHz: 155, rate: 0.98 },
    { callsign: 'UNIT-04', text: 'Visual acquired, attempting routine traffic stop now.', pitchHz: 118, rate: 1.02 },
  ],
  2: [
    { callsign: 'UNIT-12', text: 'Suspect refusing to pull over! Pursuit is active.', pitchHz: 130, rate: 1.1 },
    { callsign: 'DISP-01', text: 'All downtown units, suspect running intersections at speed.', pitchHz: 158, rate: 1.08 },
    { callsign: 'UNIT-07', text: 'Requesting backup cruiser to flank at next block.', pitchHz: 125, rate: 1.12 },
    { callsign: 'UNIT-19', text: 'Copy Control, closing in from the east avenue.', pitchHz: 168, rate: 1.06 },
  ],
  3: [
    { callsign: 'DISP-01', text: 'Code 3! Deploy street roadblocks ahead of suspect vector.', pitchHz: 165, rate: 1.16 },
    { callsign: 'INT-02', text: 'Interceptor units cleared for PIT maneuver on the avenue.', pitchHz: 132, rate: 1.15 },
    { callsign: 'UNIT-12', text: 'Suspect drifting through alleys! Watch the cross-streets.', pitchHz: 128, rate: 1.18 },
    { callsign: 'DISP-01', text: 'Block the main grid, do not let them break perimeter.', pitchHz: 162, rate: 1.14 },
  ],
  4: [
    { callsign: 'TAC-CMD', text: 'Heavy Enforcer vans deployed! Ram target off the road.', pitchHz: 124, rate: 1.2 },
    { callsign: 'DISP-01', text: '10-71 emergency! Multiple squad cars damaged in pursuit.', pitchHz: 170, rate: 1.22 },
    { callsign: 'SWAT-01', text: 'Armored Enforcer rolling into downtown plaza now.', pitchHz: 116, rate: 1.15 },
    { callsign: 'INT-05', text: 'Suspect still mobile at high speed, maintaining lock.', pitchHz: 136, rate: 1.2 },
  ],
  5: [
    { callsign: 'TAC-CMD', text: 'ALL UNITS LOCKDOWN! Stop that vehicle at all costs!', pitchHz: 142, rate: 1.28 },
    { callsign: 'DISP-01', text: 'Priority One citywide alert! Converge on suspect coordinates!', pitchHz: 176, rate: 1.26 },
    { callsign: 'SWAT-02', text: 'Seal every avenue! Watch the Pay & Spray exits!', pitchHz: 120, rate: 1.25 },
    { callsign: 'INT-01', text: 'Full pursuit grid engaged! Closing for final takedown!', pitchHz: 138, rate: 1.24 },
  ],
};

const SPECIAL_LINES: Record<'roadblock' | 'cop_wrecked' | 'heat_cleared', RadioLineTemplate[]> = {
  roadblock: [
    { callsign: 'TAC-CMD', text: 'Roadblock established ahead! Cut off their escape lane!', pitchHz: 134, rate: 1.2 },
    { callsign: 'UNIT-22', text: 'Barriers locked across the avenue, standing by.', pitchHz: 152, rate: 1.15 },
  ],
  cop_wrecked: [
    { callsign: 'UNIT-09', text: 'Officer down! Cruiser disabled, send immediate backup!', pitchHz: 140, rate: 1.25 },
    { callsign: 'DISP-01', text: 'Unit 9 is out of action! Escalate pursuit force!', pitchHz: 168, rate: 1.22 },
  ],
  heat_cleared: [
    { callsign: 'DISP-01', text: 'All units stand down, suspect lost visual near spray bay.', pitchHz: 148, rate: 0.96 },
  ],
};

export class PoliceRadioSystem {
  private ctx: AudioContext | null = null;
  private activeSource: AudioBufferSourceNode | null = null;
  private activeGain: GainNode | null = null;
  private bufferCache = new Map<string, AudioBuffer>();

  private currentTransmission: RadioClipPayload | null = null;
  private cooldownTimer = 0;
  private chatterTimer = 4.5;
  private lastWantedStars = 0;
  private clipSeq = 1;
  private lastLineIndexByTier = new Map<string, number>();

  public attachContext(ctx: AudioContext): void {
    this.ctx = ctx;
  }

  public reset(): void {
    this.stopCurrentClip();
    this.currentTransmission = null;
    this.cooldownTimer = 0;
    this.chatterTimer = 3.5;
    this.lastWantedStars = 0;
  }

  public stopCurrentClip(): void {
    if (this.activeSource) {
      try {
        this.activeSource.stop();
      } catch {
        // ignore if already ended
      }
      this.activeSource.disconnect();
      this.activeSource = null;
    }
    if (this.activeGain) {
      this.activeGain.disconnect();
      this.activeGain = null;
    }
    this.currentTransmission = null;
  }

  public update(
    dt: number,
    wantedStars: number,
    elapsedTime: number,
    muted: boolean,
    running: boolean
  ): void {
    if (!running) return;

    // Clear expired transmission banner
    if (this.currentTransmission) {
      const age = elapsedTime - this.currentTransmission.startedAt;
      if (age >= this.currentTransmission.durationSec + 1.1) {
        this.currentTransmission = null;
      }
    }

    if (this.cooldownTimer > 0) {
      this.cooldownTimer = Math.max(0, this.cooldownTimer - dt);
    }

    // Trigger immediate clip when wantedStars rises
    if (wantedStars > this.lastWantedStars && wantedStars >= 1) {
      this.lastWantedStars = wantedStars;
      this.triggerTierClip(wantedStars, elapsedTime, muted, true);
      this.chatterTimer = this.nextChatterDelay(wantedStars);
      return;
    }

    if (wantedStars < this.lastWantedStars) {
      this.lastWantedStars = wantedStars;
      if (wantedStars === 0) {
        this.triggerSpecialClip('heat_cleared', 0, elapsedTime, muted);
        return;
      }
    }

    // Periodic ambient police radio chatter while wanted
    if (wantedStars >= 1) {
      this.chatterTimer -= dt;
      if (this.chatterTimer <= 0 && !this.isClipPlaying(elapsedTime)) {
        this.triggerTierClip(wantedStars, elapsedTime, muted, false);
        this.chatterTimer = this.nextChatterDelay(wantedStars);
      }
    }
  }

  public triggerSpecialClip(
    event: 'roadblock' | 'cop_wrecked' | 'heat_cleared',
    wantedStars: number,
    elapsedTime: number,
    muted: boolean
  ): void {
    if (this.cooldownTimer > 0 && event !== 'heat_cleared') return;
    const pool = SPECIAL_LINES[event];
    const tpl = this.pickTemplate(`special-${event}`, pool);
    this.playProceduralClip(tpl, wantedStars, elapsedTime, muted, event !== 'heat_cleared');
  }

  public getActiveTransmission(elapsedTime: number): {
    callsign: string;
    text: string;
    stars: number;
    urgent: boolean;
    speaking: boolean;
  } | null {
    if (!this.currentTransmission) return null;
    const age = elapsedTime - this.currentTransmission.startedAt;
    if (age < 0 || age > this.currentTransmission.durationSec + 1.1) return null;
    return {
      callsign: this.currentTransmission.callsign,
      text: this.currentTransmission.text,
      stars: this.currentTransmission.stars,
      urgent: this.currentTransmission.urgent,
      speaking: age <= this.currentTransmission.durationSec,
    };
  }

  private nextChatterDelay(stars: number): number {
    const base = Math.max(5.2, 11.5 - stars * 1.25);
    return base + Math.random() * 3.0;
  }

  private isClipPlaying(elapsedTime: number): boolean {
    if (!this.currentTransmission) return false;
    return elapsedTime - this.currentTransmission.startedAt < this.currentTransmission.durationSec;
  }

  private triggerTierClip(
    stars: number,
    elapsedTime: number,
    muted: boolean,
    urgent: boolean
  ): void {
    const clamped = Math.max(1, Math.min(5, stars));
    const pool = RADIO_LINES_BY_STARS[clamped];
    const tpl = this.pickTemplate(`tier-${clamped}`, pool);
    this.playProceduralClip(tpl, clamped, elapsedTime, muted, urgent || clamped >= 3);
  }

  private pickTemplate(key: string, pool: RadioLineTemplate[]): RadioLineTemplate {
    const lastIdx = this.lastLineIndexByTier.get(key) ?? -1;
    let idx = Math.floor(Math.random() * pool.length);
    if (pool.length > 1 && idx === lastIdx) {
      idx = (idx + 1) % pool.length;
    }
    this.lastLineIndexByTier.set(key, idx);
    return pool[idx];
  }

  private playProceduralClip(
    tpl: RadioLineTemplate,
    stars: number,
    elapsedTime: number,
    muted: boolean,
    urgent: boolean
  ): void {
    const wordCount = tpl.text.split(/\s+/).length;
    const durationSec = Math.max(1.15, Math.min(2.35, 0.45 + wordCount * (0.145 / tpl.rate)));

    this.currentTransmission = {
      id: `clip-${this.clipSeq++}`,
      callsign: tpl.callsign,
      text: tpl.text,
      stars,
      urgent,
      durationSec,
      startedAt: elapsedTime,
    };
    this.cooldownTimer = 1.6;

    if (muted || !this.ctx) return;

    this.stopAudioNodesOnly();

    const cacheKey = `${tpl.callsign}-${tpl.text}-${stars}`;
    let buffer = this.bufferCache.get(cacheKey);
    if (!buffer) {
      buffer = this.synthesizeRadioClipBuffer(this.ctx, tpl, stars, durationSec, urgent);
      this.bufferCache.set(cacheKey, buffer);
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    // Radio speaker bandpass EQ + subtle gain
    const bandpass = this.ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.value = 1280;
    bandpass.Q.value = 1.15;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.24;

    src.connect(bandpass);
    bandpass.connect(gain);
    gain.connect(this.ctx.destination);

    src.onended = () => {
      if (this.activeSource === src) {
        this.activeSource = null;
        this.activeGain = null;
      }
    };

    src.start();
    this.activeSource = src;
    this.activeGain = gain;
  }

  private stopAudioNodesOnly(): void {
    if (this.activeSource) {
      try {
        this.activeSource.stop();
      } catch {
        // ignore
      }
      this.activeSource.disconnect();
      this.activeSource = null;
    }
    if (this.activeGain) {
      this.activeGain.disconnect();
      this.activeGain = null;
    }
  }

  /**
   * Procedurally synthesizes a realistic short 1997 walkie-talkie police radio clip:
   * - Opening squelch static + optional MDC1200-style priority telemetry chirp (3+ stars)
   * - Syllable-modulated vocal formant carrier matching the spoken words
   * - Faint background radio hiss & distant siren bleed at high heat
   * - Closing roger beep + squelch tail
   */
  private synthesizeRadioClipBuffer(
    ctx: AudioContext,
    tpl: RadioLineTemplate,
    stars: number,
    durationSec: number,
    urgent: boolean
  ): AudioBuffer {
    const sr = ctx.sampleRate;
    const totalSamples = Math.floor(sr * durationSec);
    const buffer = ctx.createBuffer(1, totalSamples, sr);
    const out = buffer.getChannelData(0);

    const words = tpl.text.split(/\s+/);
    const introSamples = Math.floor(sr * (urgent ? 0.14 : 0.08));
    const outroSamples = Math.floor(sr * 0.14);
    const speechStart = introSamples;
    const speechEnd = Math.max(speechStart + 1, totalSamples - outroSamples);
    const speechLen = speechEnd - speechStart;

    // Build syllable timing envelope from words
    const wordSpan = speechLen / words.length;
    let phase1 = 0;
    let phase2 = 0;
    let phase3 = 0;
    let sirenPhase = 0;
    let lpState = 0;

    for (let i = 0; i < totalSamples; i++) {
      const t = i / sr;
      const white = Math.random() * 2 - 1;

      // Subtle radio carrier hiss
      let sample = white * 0.06;

      // 1. Opening squelch burst & priority chirp
      if (i < introSamples) {
        const env = 1 - i / introSamples;
        sample += white * 0.34 * env;
        if (urgent && i > sr * 0.02 && i < sr * 0.11) {
          const chirpFreq = i < sr * 0.065 ? 1420 : 1940;
          sample += Math.sin(2 * Math.PI * chirpFreq * t) * 0.22;
        }
      }

      // 2. Spoken formant syllables
      if (i >= speechStart && i < speechEnd) {
        const si = i - speechStart;
        const wIdx = Math.min(words.length - 1, Math.floor(si / wordSpan));
        const wordLocal = (si - wIdx * wordSpan) / wordSpan;
        const syllables = Math.max(1, Math.min(3, Math.ceil(words[wIdx].length / 3.5)));

        // Word-gap silence & syllable envelope
        let syllEnv = 0;
        if (wordLocal < 0.84) {
          const syllPos = (wordLocal / 0.84) * syllables;
          const frac = syllPos - Math.floor(syllPos);
          syllEnv = Math.sin(Math.PI * frac);
          syllEnv = Math.pow(Math.max(0, syllEnv), 0.75);
        }

        // Pitch contour: slight rise on urgent words, natural fall at sentence end
        const sentenceProg = si / speechLen;
        const inflection = urgent
          ? 1 + 0.08 * Math.sin(sentenceProg * Math.PI * 3) - 0.12 * sentenceProg
          : 1 - 0.16 * sentenceProg;
        const f0 = tpl.pitchHz * inflection + Math.sin(t * 14) * 3.5;

        phase1 += (2 * Math.PI * f0) / sr;
        // Formant harmonics simulating muffled human radio speech
        const formantA = 520 + ((wIdx * 173) % 280);
        const formantB = 1320 + ((wIdx * 317) % 440);
        phase2 += (2 * Math.PI * formantA) / sr;
        phase3 += (2 * Math.PI * formantB) / sr;

        // Glottal saw-like pulse modulated by formants
        const glottal = ((phase1 / (2 * Math.PI)) % 1) * 2 - 1;
        const voiceRaw =
          glottal * 0.35 +
          Math.sin(phase2) * (0.38 * (0.6 + 0.4 * Math.sin(phase1))) +
          Math.sin(phase3) * (0.22 * (0.5 + 0.5 * Math.cos(phase1)));

        // Consonant aspiration noise bursts at word starts
        const consNoise = wordLocal < 0.14 ? white * 0.24 : 0;

        // Soft radio clipping saturation
        const driven = Math.tanh((voiceRaw * 1.85 + consNoise) * syllEnv);
        sample += driven * 0.62;

        // Distant siren bleed inside cruiser mic at 3+ stars
        if (stars >= 3) {
          const wail = 640 + (Math.sin(t * 7.2) * 0.5 + 0.5) * 310;
          sirenPhase += (2 * Math.PI * wail) / sr;
          sample += Math.sin(sirenPhase) * 0.045 * (stars / 5);
        }
      }

      // 3. Closing roger beep + squelch tail
      if (i >= speechEnd) {
        const tailIdx = i - speechEnd;
        const tailFrac = tailIdx / outroSamples;
        if (tailFrac < 0.45) {
          const beepFreq = stars >= 3 ? 1080 : 840;
          sample += Math.sin(2 * Math.PI * beepFreq * t) * 0.2 * (1 - tailFrac / 0.45);
        } else {
          const squelchEnv = Math.sin(((tailFrac - 0.45) / 0.55) * Math.PI);
          sample += white * 0.3 * squelchEnv;
        }
      }

      // Gentle single-pole lowpass smoothing to avoid harsh aliasing
      lpState = lpState + 0.38 * (sample - lpState);
      out[i] = Math.max(-0.95, Math.min(0.95, lpState));
    }

    return buffer;
  }
}

export const policeRadio = new PoliceRadioSystem();
