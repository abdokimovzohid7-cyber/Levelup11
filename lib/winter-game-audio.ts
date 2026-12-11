"use client";

// Cheerful 64-step holiday melody ("Jingle Bells" music box motif, in Hz; 0 = rest)
const HOLIDAY_MELODY_STEPS: readonly number[] = [
  659.25, 0, 659.25, 0, 659.25, 0, 0, 0,
  659.25, 0, 659.25, 0, 659.25, 0, 0, 0,
  659.25, 0, 783.99, 0, 523.25, 0, 587.33, 0,
  659.25, 0, 0, 0, 0, 0, 0, 0,
  698.46, 0, 698.46, 0, 698.46, 0, 698.46, 0,
  698.46, 0, 659.25, 0, 659.25, 0, 659.25, 659.25,
  659.25, 0, 587.33, 0, 587.33, 0, 659.25, 0,
  587.33, 0, 0, 0, 783.99, 0, 0, 0,
];

const HOLIDAY_BASS_STEPS: readonly number[] = [
  130.81, 0, 0, 0, 196.0, 0, 0, 0,
  130.81, 0, 0, 0, 196.0, 0, 0, 0,
  130.81, 0, 0, 0, 196.0, 0, 0, 0,
  130.81, 0, 164.81, 0, 196.0, 0, 0, 0,
  174.61, 0, 0, 0, 130.81, 0, 0, 0,
  130.81, 0, 0, 0, 196.0, 0, 0, 0,
  146.83, 0, 0, 0, 196.0, 0, 0, 0,
  196.0, 0, 0, 0, 146.83, 0, 0, 0,
];

class WinterGameAudioEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private musicTimer: number | null = null;
  private musicActive = false;
  private musicStep = 0;
  private bossMusicMode = false;

  public setEnabled(val: boolean): void {
    this.enabled = val;
    if (!val) {
      this.clearMusicTimer();
    } else if (this.musicActive) {
      this.unlock();
      this.scheduleMusicLoop();
    }
  }

  public unlock(): void {
    if (typeof window === "undefined") return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  private clearMusicTimer(): void {
    if (this.musicTimer !== null && typeof window !== "undefined") {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private playSleighBellShimmer(startTime: number, gainPeak: number): void {
    if (!this.ctx || !this.enabled) return;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc1.type = "sine";
    osc2.type = "triangle";
    osc1.frequency.setValueAtTime(2637, startTime);
    osc2.frequency.setValueAtTime(3520, startTime);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(gainPeak, startTime + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.095);
    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.ctx.destination);
    osc1.start(startTime);
    osc2.start(startTime);
    osc1.stop(startTime + 0.11);
    osc2.stop(startTime + 0.11);
  }

  private scheduleMusicLoop(): void {
    if (typeof window === "undefined") return;
    this.clearMusicTimer();
    if (!this.musicActive || !this.enabled) return;

    const stepMs = this.bossMusicMode ? 176 : 212;
    this.musicTimer = window.setInterval(() => {
      if (!this.enabled || !this.musicActive || !this.ctx) return;
      if (this.ctx.state === "suspended") return;

      const idx = this.musicStep % HOLIDAY_MELODY_STEPS.length;
      const transpose = this.bossMusicMode ? 1.05946 : 1; // +1 semitone in Snow King showdown
      const melodyFreq = HOLIDAY_MELODY_STEPS[idx];
      const bassFreq = HOLIDAY_BASS_STEPS[idx];
      const now = this.ctx.currentTime + 0.01;

      if (melodyFreq > 0) {
        // Music-box celesta tone + sparkly octave overtone
        this.playTone(melodyFreq * transpose, 0.24, "triangle", 0.032, 0.01);
        this.playTone(melodyFreq * transpose * 2, 0.14, "sine", 0.011, 0.01);
      }

      if (bassFreq > 0) {
        this.playTone(
          bassFreq * transpose,
          0.34,
          "sine",
          this.bossMusicMode ? 0.044 : 0.034,
          0.01,
        );
      }

      // Gentle jingle-bell sparkle on steady off-beats
      if (idx % 4 === 2) {
        this.playSleighBellShimmer(now, this.bossMusicMode ? 0.016 : 0.011);
      }

      this.musicStep = (this.musicStep + 1) % HOLIDAY_MELODY_STEPS.length;
    }, stepMs);
  }

  public startMusic(): void {
    this.unlock();
    if (this.musicActive && this.musicTimer !== null) return;
    this.musicActive = true;
    this.bossMusicMode = false;
    this.musicStep = 0;
    if (this.enabled) {
      this.scheduleMusicLoop();
    }
  }

  public setBossMusicMode(active: boolean): void {
    if (this.bossMusicMode === active) return;
    this.bossMusicMode = active;
    if (this.musicActive && this.enabled) {
      this.scheduleMusicLoop();
    }
  }

  public stopMusic(): void {
    this.musicActive = false;
    this.bossMusicMode = false;
    this.clearMusicTimer();
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = "sine",
    gainPeak = 0.08,
    delay = 0,
    slideToFreq?: number,
  ): void {
    if (!this.enabled || !this.ctx) return;
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    const start = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideToFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(40, slideToFreq),
        start + duration,
      );
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(gainPeak, start + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  public playCoin(combo = 1): void {
    this.unlock();
    const semitoneBoost = Math.min(4, Math.max(0, combo - 1));
    const factor = Math.pow(1.06, semitoneBoost);
    this.playTone(987.8 * factor, 0.085, "triangle", 0.072, 0);
    this.playTone(1318.5 * factor, 0.135, "sine", 0.08, 0.05);
  }

  public playRingBoost(): void {
    this.unlock();
    this.playTone(587.3, 0.12, "sine", 0.065, 0, 880);
    this.playTone(880, 0.16, "triangle", 0.06, 0.06, 1174.7);
  }

  public playGiftDrop(): void {
    this.unlock();
    this.playTone(460, 0.14, "sine", 0.055, 0, 220);
  }

  public playDeliveryHit(): void {
    this.unlock();
    this.playTone(523.25, 0.12, "triangle", 0.075, 0);
    this.playTone(659.25, 0.14, "triangle", 0.075, 0.065);
    this.playTone(783.99, 0.18, "sine", 0.085, 0.13);
    this.playTone(1046.5, 0.24, "sine", 0.075, 0.19);
  }

  public playVipDelivery(): void {
    this.unlock();
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.2, idx >= 4 ? "sine" : "triangle", 0.08, idx * 0.052);
    });
  }

  public playPowerUp(): void {
    this.unlock();
    this.playTone(659.25, 0.1, "sine", 0.07, 0, 987.77);
    this.playTone(987.77, 0.14, "triangle", 0.072, 0.065, 1480);
    this.playTone(1318.5, 0.18, "sine", 0.068, 0.13);
  }

  public playShieldRestore(): void {
    this.unlock();
    this.playTone(440, 0.14, "triangle", 0.072, 0);
    this.playTone(659.25, 0.18, "sine", 0.075, 0.06);
    this.playTone(880, 0.24, "sine", 0.075, 0.12);
  }

  public playTurboActivate(): void {
    this.unlock();
    this.playTone(220, 0.3, "sawtooth", 0.06, 0, 880);
    this.playTone(440, 0.26, "triangle", 0.08, 0.05, 1318.5);
    this.playTone(659.25, 0.28, "sine", 0.075, 0.12, 1567.98);
  }

  public playHazardSmash(): void {
    this.unlock();
    this.playTone(260, 0.12, "sawtooth", 0.065, 0, 95);
    this.playTone(880, 0.14, "triangle", 0.07, 0.04, 1318.5);
  }

  public playBossAppear(): void {
    this.unlock();
    this.playTone(164.81, 0.38, "sawtooth", 0.075, 0, 110);
    this.playTone(220, 0.32, "triangle", 0.07, 0.1, 329.63);
    this.playTone(329.63, 0.28, "triangle", 0.07, 0.22, 440);
  }

  public playBossHit(): void {
    this.unlock();
    this.playTone(320, 0.11, "sawtooth", 0.075, 0, 140);
    this.playTone(740, 0.15, "triangle", 0.085, 0.04, 1174.66);
    this.playTone(1318.5, 0.14, "sine", 0.065, 0.09);
  }

  public playBossDefeat(): void {
    this.unlock();
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093];
    fanfare.forEach((n, idx) => {
      this.playTone(n, 0.28, idx >= 4 ? "sine" : "triangle", 0.085, idx * 0.058);
    });
    this.playTone(140, 0.4, "sawtooth", 0.07, 0.05, 60);
  }

  public playBossParry(): void {
    this.unlock();
    this.playTone(1046.5, 0.1, "triangle", 0.085, 0, 1567.98);
    this.playTone(1567.98, 0.16, "sine", 0.09, 0.045, 2093);
    this.playTone(523.25, 0.14, "sawtooth", 0.055, 0.02, 880);
  }

  public playPerfectDrop(): void {
    this.unlock();
    const notes = [659.25, 880, 1174.66, 1567.98, 2093];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.2, idx >= 3 ? "sine" : "triangle", 0.082, idx * 0.042);
    });
  }

  public playTimeBonus(): void {
    this.unlock();
    this.playTone(783.99, 0.11, "sine", 0.075, 0, 1046.5);
    this.playTone(1046.5, 0.15, "triangle", 0.08, 0.07, 1318.5);
    this.playTone(1567.98, 0.22, "sine", 0.078, 0.14);
  }

  public playCandyRain(): void {
    this.unlock();
    const sparkle = [880, 1046.5, 1318.5, 1567.98, 1760, 2093];
    sparkle.forEach((n, idx) => {
      this.playTone(n, 0.15, "sine", 0.068, idx * 0.04);
    });
  }

  public playMysteryBox(): void {
    this.unlock();
    this.playTone(440, 0.1, "triangle", 0.072, 0, 659.25);
    this.playTone(659.25, 0.1, "triangle", 0.076, 0.07, 987.77);
    this.playTone(987.77, 0.22, "sine", 0.085, 0.14, 1567.98);
  }

  public playTrainWhistle(): void {
    this.unlock();
    // Classic warm Polar Express two-tone steam whistle chord
    this.playTone(587.33, 0.32, "triangle", 0.06, 0);
    this.playTone(739.99, 0.32, "sine", 0.052, 0);
    this.playTone(587.33, 0.42, "triangle", 0.065, 0.36);
    this.playTone(739.99, 0.42, "sine", 0.056, 0.36);
  }

  public playTrainHit(): void {
    this.unlock();
    const notes = [587.33, 739.99, 880, 1174.66, 1479.98];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.22, "triangle", 0.082, idx * 0.048);
    });
  }

  public playStageUp(): void {
    this.unlock();
    this.playTone(392.0, 0.14, "triangle", 0.068, 0);
    this.playTone(523.25, 0.16, "triangle", 0.075, 0.08);
    this.playTone(659.25, 0.2, "sine", 0.08, 0.16);
    this.playTone(783.99, 0.28, "sine", 0.082, 0.24);
  }

  public playWindGust(): void {
    this.unlock();
    this.playTone(220, 0.36, "sine", 0.042, 0, 340);
    this.playTone(340, 0.32, "sine", 0.036, 0.22, 180);
  }

  public playChallengeWon(): void {
    this.unlock();
    const notes = [587.33, 739.99, 880, 1174.66, 1479.98];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.24, "triangle", 0.085, idx * 0.065);
    });
  }

  public playCountdownTick(secLeft = 5): void {
    this.unlock();
    const freq = secLeft <= 2 ? 1174.66 : 880;
    this.playTone(freq, 0.09, "sine", 0.055, 0);
  }

  public playFrostHit(): void {
    this.unlock();
    this.playTone(190, 0.22, "sawtooth", 0.07, 0, 75);
    this.playTone(130, 0.2, "triangle", 0.06, 0.04, 65);
  }

  public playPromoRedeem(): void {
    this.unlock();
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.18, "triangle", 0.07, idx * 0.06);
    });
  }

  public playRunFinish(): void {
    this.unlock();
    this.playTone(659.25, 0.14, "triangle", 0.07, 0);
    this.playTone(783.99, 0.16, "triangle", 0.07, 0.09);
    this.playTone(1046.5, 0.28, "sine", 0.085, 0.18);
  }
}

export const winterGameAudio = new WinterGameAudioEngine();
