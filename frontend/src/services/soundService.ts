/**
 * Lightweight procedural Web Audio sound effects service.
 * Zero external audio files required; respects user Sound Settings (mute/volume/sfx).
 */
class SoundService {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private volume = 0.7;

  public configure(opts: { muted: boolean; masterVolume: number; sfxEnabled: boolean }): void {
    this.enabled = !opts.muted && opts.sfxEnabled;
    this.volume = Math.max(0, Math.min(1, opts.masterVolume / 100));
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || this.volume <= 0.01 || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(freqStart: number, freqEnd: number, duration: number, type: OscillatorType = 'sine', gainMult = 0.2): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    gain.gain.setValueAtTime(this.volume * gainMult, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playPop(combo = 1): void {
    const boost = Math.min(1.6, 1 + (combo - 1) * 0.08);
    this.tone(420 * boost, 880 * boost, 0.11, 'sine', 0.24);
  }

  public playSlice(): void {
    this.tone(680, 220, 0.09, 'triangle', 0.18);
  }

  public playBomb(): void {
    this.tone(180, 45, 0.32, 'sawtooth', 0.28);
  }

  public playFlip(): void {
    this.tone(360, 540, 0.07, 'sine', 0.14);
  }

  public playMatch(): void {
    this.tone(523, 784, 0.18, 'triangle', 0.22);
  }

  public playMismatch(): void {
    this.tone(240, 170, 0.16, 'sine', 0.15);
  }

  public playWin(): void {
    this.tone(523, 1046, 0.32, 'triangle', 0.22);
  }

  public playStar(): void {
    this.tone(740, 1180, 0.14, 'sine', 0.2);
  }
}

export const soundService = new SoundService();
