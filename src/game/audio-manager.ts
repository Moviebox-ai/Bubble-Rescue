/**
 * Procedural Web Audio API sound effects and gentle background music loop.
 * Unlocks cleanly on first user gesture and respects separate SFX/Music toggles.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private soundEnabled = true;
  private musicEnabled = true;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private isPlayingMusic = false;

  // Cheerful C-major pentatonic music-box melody notes (Hz)
  private readonly melody = [
    523.25, 659.25, 783.99, 659.25, 587.33, 659.25, 523.25, 392.0,
    440.0, 523.25, 659.25, 587.33, 523.25, 440.0, 392.0, 493.88,
  ];
  private readonly bass = [
    261.63, 261.63, 196.0, 196.0, 220.0, 220.0, 196.0, 196.0,
  ];

  public setPreferences(soundEnabled: boolean, musicEnabled: boolean): void {
    this.soundEnabled = soundEnabled;
    this.musicEnabled = musicEnabled;
    if (!musicEnabled) {
      this.stopMusic();
    } else if (this.isPlayingMusic) {
      this.startMusic();
    }
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        try {
          this.ctx = new AudioCtx();
        } catch {
          this.ctx = null;
        }
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public startMusic(): void {
    this.isPlayingMusic = true;
    if (!this.musicEnabled || this.musicTimer !== null || typeof window === 'undefined') return;
    this.musicTimer = window.setInterval(() => {
      if (!this.musicEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const note = this.melody[this.musicStep % this.melody.length];
      this.playTone(note, 'sine', 0.24, 0.025, now, note * 0.996);

      if (this.musicStep % 2 === 0) {
        const b = this.bass[(this.musicStep / 2) % this.bass.length];
        this.playTone(b, 'triangle', 0.36, 0.018, now, b);
      }
      this.musicStep++;
    }, 390);
  }

  public stopMusic(): void {
    this.isPlayingMusic = false;
    if (this.musicTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private playTone(
    freq: number,
    type: OscillatorType,
    duration: number,
    gainPeak: number,
    startTime: number,
    endFreq?: number
  ): void {
    if (!this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, startTime);
      if (endFreq !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), startTime + duration);
      }
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(gainPeak, startTime + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.02);
    } catch {
      // Audio scheduling safe fallback
    }
  }

  public playClick(): void {
    if (!this.soundEnabled) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.playTone(540, 'triangle', 0.07, 0.07, now, 720);
  }

  public playShoot(): void {
    if (!this.soundEnabled) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.playTone(280, 'sine', 0.13, 0.11, now, 620);
    this.playTone(180, 'triangle', 0.09, 0.06, now, 420);
  }

  public playBounce(): void {
    if (!this.soundEnabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    this.playTone(320, 'sine', 0.06, 0.06, now, 220);
  }

  public playSwap(): void {
    if (!this.soundEnabled) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.playTone(420, 'triangle', 0.08, 0.06, now, 580);
  }

  public playPop(combo = 1): void {
    if (!this.soundEnabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const pitchBoost = 1 + Math.min(combo - 1, 6) * 0.085;
    this.playTone(440 * pitchBoost, 'sine', 0.11, 0.1, now, 860 * pitchBoost);
    this.playTone(660 * pitchBoost, 'triangle', 0.08, 0.05, now + 0.025, 980 * pitchBoost);
  }

  public playRescue(): void {
    if (!this.soundEnabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 'triangle', 0.22, 0.1, now + idx * 0.06, n * 1.02);
    });
  }

  public playExplosion(): void {
    if (!this.soundEnabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    this.playTone(150, 'sawtooth', 0.28, 0.13, now, 38);
    this.playTone(90, 'triangle', 0.34, 0.15, now, 32);
  }

  public playLightning(): void {
    if (!this.soundEnabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    this.playTone(1240, 'sawtooth', 0.18, 0.08, now, 260);
    this.playTone(880, 'triangle', 0.24, 0.09, now + 0.04, 180);
  }

  public playWin(): void {
    if (!this.soundEnabled) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    chord.forEach((n, idx) => {
      this.playTone(n, 'triangle', 0.35, 0.11, now + idx * 0.09, n);
    });
  }

  public playLose(): void {
    if (!this.soundEnabled) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((n, idx) => {
      this.playTone(n, 'sine', 0.28, 0.09, now + idx * 0.12, n * 0.96);
    });
  }

  public playReward(): void {
    if (!this.soundEnabled) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.playTone(587.33, 'triangle', 0.15, 0.09, now, 880);
    this.playTone(880, 'sine', 0.28, 0.1, now + 0.09, 1174.66);
  }

  public dispose(): void {
    this.stopMusic();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
