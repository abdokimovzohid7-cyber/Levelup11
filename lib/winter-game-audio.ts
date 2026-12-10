"use client";

class WinterGameAudioEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  public setEnabled(val: boolean): void {
    this.enabled = val;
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

  public playCoin(): void {
    this.unlock();
    this.playTone(1046.5, 0.09, "triangle", 0.075, 0);
    this.playTone(1318.5, 0.14, "sine", 0.08, 0.055);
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
