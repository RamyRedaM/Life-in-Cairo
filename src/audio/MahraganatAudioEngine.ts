// 100% Procedural Egyptian Mahraganat & Street SFX Web Audio Engine

export type MusicTrack = 'menu_oud' | 'shaabi_day' | 'mahragan_rush' | 'boss_night' | 'none';

// Maqam Hijaz on D (D4, Eb4, F#4, G4, A4, Bb4, C5, D5, Eb5, F#5)
const HIJAZ_D = [
  293.66, // 0: D4
  311.13, // 1: Eb4
  369.99, // 2: F#4
  392.00, // 3: G4
  440.00, // 4: A4
  466.16, // 5: Bb4
  523.25, // 6: C5
  587.33, // 7: D5
  622.25, // 8: Eb5
  739.99, // 9: F#5
];

// Maqam Hijaz Bass on D2/D3
const HIJAZ_BASS = [
  73.42,  // 0: D2
  77.78,  // 1: Eb2
  92.50,  // 2: F#2
  98.00,  // 3: G2
  110.00, // 4: A2
  116.54, // 5: Bb2
  130.81, // 6: C3
  146.83, // 7: D3
];

// 32-step melodic patterns (index into HIJAZ_D, -1 = rest)
const MELODY_SHAABI: number[] = [
  4, -1, 5, 4, 3, -1, 2, 1,
  0, -1, 2, 3, 4, -1, -1, -1,
  7, -1, 6, 5, 4, -1, 3, 2,
  3, 2, 1, 0, 0, -1, 2, 3,
];

const MELODY_MAHRAGAN: number[] = [
  7, 7, -1, 8, 7, 5, 4, -1,
  4, 5, 4, 2, 3, -1, 4, 5,
  7, -1, 9, 8, 7, 5, 4, 2,
  1, 2, 3, 4, 2, 1, 0, -1,
];

const MELODY_BOSS: number[] = [
  0, 0, 1, -1, 2, 1, 0, -1,
  4, 4, 5, -1, 4, 2, 1, -1,
  7, -1, 5, 4, 2, -1, 1, 0,
  1, 2, 4, 5, 4, 2, 1, 0,
];

const MELODY_OUD: number[] = [
  0, -1, 2, -1, 3, 4, -1, 3,
  2, -1, 1, 0, -1, -1, 2, -1,
  4, -1, 5, 4, 3, -1, 2, 1,
  0, -1, -1, 2, 1, 0, -1, -1,
];

// Tabla patterns (16 steps per bar): 'D'=Doum, 'T'=Tek, 'K'=Ka, 'S'=Slap, '.'=rest
const TABLA_MAQSUM = ['D', '.', 'T', 'K', '.', 'K', 'T', '.', 'D', '.', 'K', '.', 'T', '.', 'K', 'T'];
const TABLA_SAIDI  = ['D', '.', 'T', '.', 'D', 'D', '.', 'K', 'T', '.', 'D', '.', 'T', 'K', 'T', 'K'];
const TABLA_BOSS   = ['D', 'K', 'T', 'K', 'D', 'D', 'T', 'K', 'D', 'T', 'D', 'K', 'T', 'T', 'K', 'T'];
const TABLA_OUD    = ['D', '.', '.', '.', 'T', '.', '.', 'K', 'D', '.', '.', '.', 'T', '.', 'K', '.'];

class MahraganatAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private distortionCurve: Float32Array<ArrayBuffer> | null = null;

  private currentTrack: MusicTrack = 'none';
  private stepIndex = 0;
  private nextNoteTime = 0;
  private schedulerId: number | null = null;
  private ambientTimerId: number | null = null;

  private musicVolume = 0.55;
  private sfxVolume = 0.75;
  private muted = false;
  private urgent = false; // speeds up tempo in final 10 seconds

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.applyVolumes();
      this.noiseBuffer = this.createNoiseBuffer(this.ctx);
      this.distortionCurve = this.makeDistortionCurve(28);
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = ctx.sampleRate * 1.5;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private makeDistortionCurve(amount: number): Float32Array<ArrayBuffer> {
    const samples = 256;
    const buffer = new ArrayBuffer(samples * 4);
    const curve = new Float32Array(buffer);
    const deg = Math.PI / 180;
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = ((3 + amount) * x * 20 * deg) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  }

  public setVolumes(music: number, sfx: number, muted: boolean): void {
    this.musicVolume = music;
    this.sfxVolume = sfx;
    this.muted = muted;
    this.applyVolumes();
  }

  private applyVolumes(): void {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.85, now, 0.03);
    this.musicGain.gain.setTargetAtTime(this.musicVolume * 0.65, now, 0.04);
    this.sfxGain.gain.setTargetAtTime(this.sfxVolume * 0.9, now, 0.03);
  }

  public setUrgent(urgent: boolean): void {
    this.urgent = urgent;
  }

  public playTrack(track: MusicTrack): void {
    if (this.currentTrack === track && this.schedulerId !== null) return;
    this.currentTrack = track;
    if (track === 'none') {
      this.stopMusic();
      return;
    }
    this.unlock();
    if (!this.ctx) return;

    this.stepIndex = 0;
    this.nextNoteTime = this.ctx.currentTime + 0.06;

    if (this.schedulerId === null) {
      this.schedulerId = window.setInterval(() => this.scheduleLoop(), 25);
    }

    if (this.ambientTimerId === null) {
      this.ambientTimerId = window.setInterval(() => this.maybePlayCairoAmbient(), 4800);
    }
  }

  public stopMusic(): void {
    if (this.schedulerId !== null) {
      clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    if (this.ambientTimerId !== null) {
      clearInterval(this.ambientTimerId);
      this.ambientTimerId = null;
    }
    this.currentTrack = 'none';
  }

  private getBpm(): number {
    let base = 128;
    if (this.currentTrack === 'menu_oud') base = 98;
    else if (this.currentTrack === 'shaabi_day') base = 130;
    else if (this.currentTrack === 'mahragan_rush') base = 140;
    else if (this.currentTrack === 'boss_night') base = 144;
    return this.urgent && this.currentTrack !== 'menu_oud' ? base * 1.15 : base;
  }

  private scheduleLoop(): void {
    if (!this.ctx || this.ctx.state !== 'running' || this.currentTrack === 'none') return;
    const lookahead = 0.12;
    const secPer16th = 60 / this.getBpm() / 4;

    while (this.nextNoteTime < this.ctx.currentTime + lookahead) {
      this.scheduleStep(this.stepIndex, this.nextNoteTime, secPer16th);
      this.nextNoteTime += secPer16th;
      this.stepIndex = (this.stepIndex + 1) % 64;
    }
  }

  private scheduleStep(step: number, time: number, stepDur: number): void {
    const barStep = step % 16;
    const melodyStep = step % 32;
    const isFillBar = step >= 48;

    if (this.currentTrack === 'menu_oud') {
      const hit = TABLA_OUD[barStep];
      if (hit === 'D') this.playTablaDoum(time, 0.35);
      else if (hit === 'T') this.playTablaTek(time, 0.22);
      else if (hit === 'K') this.playTablaKa(time, 0.14);

      const noteIdx = MELODY_OUD[melodyStep];
      if (noteIdx >= 0) {
        this.playOudPluck(HIJAZ_D[noteIdx], time, stepDur * 2.4, 0.38);
      }
      if (barStep === 0 || barStep === 8) {
        this.playOudPluck(HIJAZ_BASS[barStep === 0 ? 0 : 4] * 2, time, stepDur * 4, 0.25);
      }
      return;
    }

    // Mahraganat Fight Tracks!
    const tablaPattern =
      this.currentTrack === 'boss_night'
        ? TABLA_BOSS
        : this.currentTrack === 'mahragan_rush'
          ? TABLA_SAIDI
          : TABLA_MAQSUM;

    // 1. Heavy 808 Mahraganat Kick (four-on-the-floor + Egyptian syncopation)
    if (barStep === 0 || barStep === 4 || barStep === 8 || barStep === 12 || (this.currentTrack === 'mahragan_rush' && barStep === 14)) {
      this.playMahraganKick(time, this.currentTrack === 'boss_night' ? 0.65 : 0.55);
    }

    // 2. Authentic Tabla / Darbuka groove (+ fast tabla roll on fill bars!)
    if (isFillBar && barStep >= 12) {
      this.playTablaTek(time, 0.42);
      this.playTablaDoum(time + stepDur * 0.5, 0.3);
    } else {
      const hit = tablaPattern[barStep];
      if (hit === 'D') this.playTablaDoum(time, 0.52);
      else if (hit === 'T') this.playTablaTek(time, 0.36);
      else if (hit === 'K') this.playTablaKa(time, 0.25);
    }

    // 3. Mahraganat Shaabi Hand Clap & Sagat finger cymbals
    if (barStep === 4 || barStep === 12 || (this.currentTrack === 'mahragan_rush' && barStep === 15)) {
      this.playShaabiClap(time, 0.32);
    }
    if (barStep % 2 === 1) {
      this.playSagat(time, 0.08);
    }

    // 4. Pumping Sub-Bass in Maqam Hijaz
    if (barStep === 0 || barStep === 3 || barStep === 6 || barStep === 8 || barStep === 11 || barStep === 14) {
      const bassPattern =
        this.currentTrack === 'boss_night'
          ? [0, 0, 1, 0, 4, 1]
          : [0, 0, 2, 3, 4, 1];
      const idx = bassPattern[Math.floor((barStep / 3) % bassPattern.length)];
      this.playSubBass(HIJAZ_BASS[idx], time, stepDur * 1.9, 0.42);
    }

    // 5. Iconic Electro-Shaabi / Mizmar Auto-Tune Synth Lead with Hijaz Trills!
    const melodyArr =
      this.currentTrack === 'boss_night'
        ? MELODY_BOSS
        : this.currentTrack === 'mahragan_rush'
          ? MELODY_MAHRAGAN
          : MELODY_SHAABI;

    const noteIdx = melodyArr[melodyStep];
    if (noteIdx >= 0) {
      const freq = HIJAZ_D[noteIdx];
      const trill = step % 4 === 0 || (this.currentTrack === 'mahragan_rush' && barStep === 10);
      this.playMahraganLead(
        freq,
        time,
        stepDur * 1.65,
        this.currentTrack === 'mahragan_rush' ? 0.22 : 0.18,
        trill
      );
    }

    // 6. Occasional Electro-Accordion / Brass Stab on bar starts
    if (barStep === 0 && step % 32 === 0) {
      this.playShaabiStab(HIJAZ_D[0] / 2, time, stepDur * 3, 0.16);
      this.playShaabiStab(HIJAZ_D[4] / 2, time, stepDur * 3, 0.12);
    }
  }

  private playMahraganKick(time: number, vol: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.11);
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.19);
    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + 0.2);
  }

  private playTablaDoum(time: number, vol: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(165, time);
    osc.frequency.exponentialRampToValueAtTime(76, time + 0.085);
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.17);
    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + 0.18);
  }

  private playTablaTek(time: number, vol: number): void {
    if (!this.ctx || !this.musicGain) return;
    // High rim resonance
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(920, time);
    osc.frequency.exponentialRampToValueAtTime(480, time + 0.04);
    oscGain.gain.setValueAtTime(vol * 0.7, time);
    oscGain.gain.exponentialRampToValueAtTime(0.001, time + 0.055);
    osc.connect(oscGain);
    oscGain.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + 0.06);

    // Crisp membrane snap
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 3400;
      filter.Q.value = 2.8;
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(vol * 0.85, time);
      nGain.gain.exponentialRampToValueAtTime(0.001, time + 0.045);
      src.connect(filter);
      filter.connect(nGain);
      nGain.connect(this.musicGain);
      src.start(time);
      src.stop(time + 0.05);
    }
  }

  private playTablaKa(time: number, vol: number): void {
    if (!this.ctx || !this.musicGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 2200;
    filter.Q.value = 3.5;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.035);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    src.start(time);
    src.stop(time + 0.04);
  }

  private playShaabiClap(time: number, vol: number): void {
    if (!this.ctx || !this.musicGain || !this.noiseBuffer) return;
    for (let i = 0; i < 2; i++) {
      const t = time + i * 0.012;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1650;
      filter.Q.value = 1.6;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol * (i === 0 ? 0.8 : 0.65), t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);
      src.start(t);
      src.stop(t + 0.1);
    }
  }

  private playSagat(time: number, vol: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(6400, time);
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 5000;
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.04);
    osc.connect(hp);
    hp.connect(gain);
    gain.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + 0.045);
  }

  private playSubBass(freq: number, time: number, dur: number, vol: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(360, time);
    filter.frequency.exponentialRampToValueAtTime(140, time + dur);
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + dur + 0.01);
  }

  private playMahraganLead(freq: number, time: number, dur: number, vol: number, withTrill: boolean): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const shaper = this.ctx.createWaveShaper();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc2.type = 'square';

    // Oriental pitch slide / auto-tune trill
    osc.frequency.setValueAtTime(freq * 0.96, time);
    osc.frequency.exponentialRampToValueAtTime(freq, time + 0.025);
    osc2.frequency.setValueAtTime(freq * 1.004, time);

    if (withTrill) {
      // Classic Hijaz quarter-tone/semitone vibrato ornament
      osc.frequency.setValueAtTime(freq * 1.06, time + 0.045);
      osc.frequency.setValueAtTime(freq, time + 0.075);
      osc.frequency.setValueAtTime(freq * 1.06, time + 0.105);
      osc.frequency.setValueAtTime(freq, time + 0.13);
    }

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1850, time);
    filter.Q.value = 2.4; // nasal mizmar / auto-tune formant resonance

    if (this.distortionCurve) {
      shaper.curve = this.distortionCurve;
    }

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(shaper);
    shaper.connect(gain);
    gain.connect(this.musicGain);

    osc.start(time);
    osc2.start(time);
    osc.stop(time + dur + 0.02);
    osc2.stop(time + dur + 0.02);
  }

  private playShaabiStab(freq: number, time: number, dur: number, vol: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, time);
    filter.frequency.exponentialRampToValueAtTime(450, time + dur);
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + dur + 0.01);
  }

  private playOudPluck(freq: number, time: number, dur: number, vol: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc2.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq * 2, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200, time);
    filter.frequency.exponentialRampToValueAtTime(380, time + dur);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    osc.start(time);
    osc2.start(time);
    osc.stop(time + dur + 0.02);
    osc2.stop(time + dur + 0.02);
  }

  private maybePlayCairoAmbient(): void {
    if (!this.ctx || this.ctx.state !== 'running' || this.muted) return;
    if (Math.random() < 0.38) {
      // Distant Cairo two-tone taxi/microbus horn
      this.playCarHorn(0.11);
    }
  }

  // ==================== COMIC SLAPSTICK SFX ====================

  public playHit(heavy: boolean): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    // Cartoon punch body thump
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = heavy ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(heavy ? 210 : 280, now);
    osc.frequency.exponentialRampToValueAtTime(heavy ? 45 : 85, now + (heavy ? 0.16 : 0.09));
    gain.gain.setValueAtTime(heavy ? 0.55 : 0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.18 : 0.1));
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.2);

    // Comic smack noise burst
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = heavy ? 1100 : 1900;
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(heavy ? 0.55 : 0.35, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.12 : 0.07));
      src.connect(filter);
      filter.connect(nGain);
      nGain.connect(this.sfxGain);
      src.start(now);
      src.stop(now + 0.14);
    }
  }

  public playSlipperSlap(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1800;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.65, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.08);
  }

  public playBlock(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.07);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playWhistle(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(2400, now);
    osc.frequency.linearRampToValueAtTime(2950, now + 0.14);
    osc.frequency.linearRampToValueAtTime(2550, now + 0.28);

    lfo.frequency.value = 34;
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + 0.34);
    lfo.stop(now + 0.34);
  }

  public playCarHorn(volume = 0.36): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const freqs = [392, 493.88]; // classic Cairo two-tone horn
    for (let burst = 0; burst < 2; burst++) {
      const start = now + burst * 0.16;
      for (const f of freqs) {
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, start);
        filter.type = 'bandpass';
        filter.frequency.value = 950;
        gain.gain.setValueAtTime(volume * 0.5, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.12);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(start);
        osc.stop(start + 0.13);
      }
    }
  }

  public playStamp(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.14);
    gain.gain.setValueAtTime(0.65, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playSuperActivate(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const notes = [293.66, 369.99, 440, 587.33];
    notes.forEach((f, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now + idx * 0.055);
      gain.gain.setValueAtTime(0.28, now + idx * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.35);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.36);
    });
  }

  public playKoBell(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const t = now + i * 0.16;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(880, t);
      osc.frequency.exponentialRampToValueAtTime(840, t + 0.4);
      gain.gain.setValueAtTime(0.42, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.46);
    }
    this.playCrowdCheer();
  }

  public playCrowdCheer(): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(750, now);
    filter.frequency.linearRampToValueAtTime(1400, now + 0.45);
    filter.Q.value = 1.2;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.25, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.92);
  }

  public playCoin(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    [987.77, 1318.51].forEach((f, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.07);
      gain.gain.setValueAtTime(0.3, now + idx * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.22);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.24);
    });
  }

  public playCrateBreak(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 680;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.45, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.25);
  }

  public playVoiceBlip(basePitch = 220): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 4; i++) {
      const t = now + i * 0.055;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const jitter = 0.88 + Math.random() * 0.28;
      osc.frequency.setValueAtTime(basePitch * jitter, t);
      osc.frequency.exponentialRampToValueAtTime(basePitch * jitter * 1.15, t + 0.04);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.048);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.05);
    }
  }

  public playUiClick(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.04);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }
}

export const audioEngine = new MahraganatAudioEngine();
