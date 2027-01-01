import type { ActiveGamePhase, ScreenName } from './types';

export function shouldPlayBackgroundMusic(state: {
  screen: ScreenName;
  phase: ActiveGamePhase;
  musicEnabled: boolean;
  visibilityState: DocumentVisibilityState;
}): boolean {
  return state.screen === 'playing' && state.phase === 'playing' &&
    state.musicEnabled && state.visibilityState === 'visible';
}

/**
 * Procedural Web Audio API sound effects and gentle background music loop.
 * Routes music through a dedicated GainNode and tracks active oscillators so
 * muting or stopping music silences playback instantaneously.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private activeMusicOscs = new Set<OscillatorNode>();
  private soundEnabled = true;
  private musicEnabled = true;
  private platformAudioEnabled = true;
  private musicMode: 'normal' | 'boss' = 'normal';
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

  // Dramatic D-minor boss battle arpeggio and driving bass pulse (Hz)
  private readonly bossMelody = [
    293.66, 349.23, 440.0, 523.25, 440.0, 349.23, 466.16, 440.0,
    392.0, 440.0, 587.33, 523.25, 466.16, 440.0, 349.23, 329.63,
  ];
  private readonly bossBass = [
    146.83, 146.83, 174.61, 174.61, 116.54, 116.54, 110.0, 130.81,
  ];

  public isMusicActive(): boolean {
    return (
      this.isPlayingMusic &&
      this.musicEnabled &&
      this.platformAudioEnabled &&
      this.musicTimer !== null
    );
  }

  public getMusicMode(): 'normal' | 'boss' {
    return this.musicMode;
  }

  public setMusicMode(mode: 'normal' | 'boss'): void {
    if (this.musicMode === mode) return;
    this.musicMode = mode;
    this.musicStep = 0;
    if (this.isPlayingMusic && this.musicTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
      this.startMusic();
    }
  }

  public setPreferences(soundEnabled: boolean, musicEnabled: boolean): void {
    this.soundEnabled = soundEnabled;
    this.musicEnabled = musicEnabled;
    if (!musicEnabled || !this.platformAudioEnabled) {
      this.stopMusic();
    } else {
      this.setMusicGainValue(1);
    }
  }

  /**
   * Temporary host-level mute override (e.g. Playgama ad open, tab switch, or
   * platform `audio_state_changed`). Preserves saved SFX/music preferences.
   */
  public setPlatformAudioEnabled(enabled: boolean): void {
    this.platformAudioEnabled = enabled;
    if (!enabled) {
      this.stopMusic();
    } else if (this.musicEnabled) {
      this.setMusicGainValue(1);
    }
  }

  private ensureMusicBus(): GainNode | null {
    if (!this.ctx) return null;
    if (!this.musicGain) {
      try {
        const bus = this.ctx.createGain();
        bus.gain.setValueAtTime(
          this.musicEnabled && this.platformAudioEnabled ? 1 : 0,
          this.ctx.currentTime
        );
        bus.connect(this.ctx.destination);
        this.musicGain = bus;
      } catch {
        this.musicGain = null;
      }
    }
    return this.musicGain;
  }

  private setMusicGainValue(value: number): void {
    if (!this.ctx || !this.musicGain) return;
    try {
      const now = this.ctx.currentTime;
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setValueAtTime(value, now);
    } catch {
      // Safe fallback for restricted audio contexts
    }
  }

  private silenceActiveMusicNodes(): void {
    this.setMusicGainValue(0);
    for (const osc of this.activeMusicOscs) {
      try {
        osc.onended = null;
        osc.stop();
        osc.disconnect();
      } catch {
        // Oscillator may already be stopped
      }
    }
    this.activeMusicOscs.clear();
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        try {
          this.ctx = new AudioCtx();
          this.ensureMusicBus();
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
    // Mobile browsers may keep JavaScript alive briefly after backgrounding.
    // Never create a music interval while the document is hidden.
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
      return;
    }
    if (!this.musicEnabled || !this.platformAudioEnabled) {
      this.stopMusic();
      return;
    }
    this.isPlayingMusic = true;
    this.setMusicGainValue(1);
    if (this.musicTimer !== null || typeof window === 'undefined') return;
    const isBoss = this.musicMode === 'boss';
    const intervalMs = isBoss ? 260 : 390;
    this.musicTimer = window.setInterval(() => {
      if (
        !this.musicEnabled ||
        !this.platformAudioEnabled ||
        !this.isPlayingMusic ||
        !this.ctx ||
        this.ctx.state !== 'running'
      ) {
        return;
      }
      const now = this.ctx.currentTime;
      if (this.musicMode === 'boss') {
        const note = this.bossMelody[this.musicStep % this.bossMelody.length];
        this.playTone(note, 'sawtooth', 0.16, 0.016, now, note * 0.992, 'music');
        if (this.musicStep % 2 === 0) {
          const b = this.bossBass[(this.musicStep / 2) % this.bossBass.length];
          this.playTone(b, 'triangle', 0.24, 0.028, now, b * 0.98, 'music');
        }
      } else {
        const note = this.melody[this.musicStep % this.melody.length];
        this.playTone(note, 'sine', 0.24, 0.025, now, note * 0.996, 'music');
        if (this.musicStep % 2 === 0) {
          const b = this.bass[(this.musicStep / 2) % this.bass.length];
          this.playTone(b, 'triangle', 0.36, 0.018, now, b, 'music');
        }
      }
      this.musicStep++;
    }, intervalMs);
  }

  public stopMusic(): void {
    this.isPlayingMusic = false;
    if (this.musicTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.silenceActiveMusicNodes();
  }

  private playTone(
    freq: number,
    type: OscillatorType,
    duration: number,
    gainPeak: number,
    startTime: number,
    endFreq?: number,
    channel: 'sfx' | 'music' = 'sfx'
  ): void {
    if (!this.ctx || !this.platformAudioEnabled) return;
    if (channel === 'music' && (!this.musicEnabled || !this.isPlayingMusic)) return;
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

      if (channel === 'music') {
        const bus = this.ensureMusicBus();
        if (!bus) return;
        gain.connect(bus);
        this.activeMusicOscs.add(osc);
        osc.onended = () => {
          this.activeMusicOscs.delete(osc);
          try {
            osc.disconnect();
            gain.disconnect();
          } catch {
            // Safe cleanup
          }
        };
      } else {
        gain.connect(this.ctx.destination);
      }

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

  public playDefenseBlock(): void {
    if (!this.soundEnabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    this.playTone(620, 'square', 0.08, 0.055, now, 310);
    this.playTone(930, 'triangle', 0.14, 0.07, now + 0.02, 520);
  }

  public playFeverReady(): void {
    if (!this.soundEnabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((n, idx) => {
      this.playTone(n, idx % 2 === 0 ? 'triangle' : 'sine', 0.24, 0.095, now + idx * 0.045, n * 1.04);
    });
  }

  public playAvalanche(count = 4): void {
    if (!this.soundEnabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const steps = Math.min(6, Math.max(3, count));
    const scale = [587.33, 659.25, 783.99, 880, 1046.5, 1318.51];
    for (let i = 0; i < steps; i++) {
      this.playTone(scale[i], 'sine', 0.14, 0.08, now + i * 0.038, scale[i] * 1.08);
    }
  }

  public playGuardBreak(): void {
    if (!this.soundEnabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    this.playTone(210, 'sawtooth', 0.18, 0.11, now, 65);
    this.playTone(1040, 'triangle', 0.16, 0.09, now + 0.02, 420);
    this.playTone(1480, 'sine', 0.2, 0.075, now + 0.05, 880);
  }

  public playBossWarning(): void {
    if (!this.soundEnabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    this.playTone(146.83, 'sawtooth', 0.24, 0.065, now, 110);
    this.playTone(185.0, 'sawtooth', 0.22, 0.055, now + 0.14, 138.59);
  }

  public playBossDefeated(): void {
    if (!this.soundEnabled) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const fanfare = [392.0, 523.25, 659.25, 783.99, 1046.5, 1318.5];
    fanfare.forEach((n, idx) => {
      this.playTone(n, 'triangle', 0.42, 0.12, now + idx * 0.085, n * 1.01);
    });
    this.playTone(261.63, 'sawtooth', 0.65, 0.05, now + 0.34, 261.63);
  }

  public dispose(): void {
    this.stopMusic();
    if (this.musicGain) {
      try {
        this.musicGain.disconnect();
      } catch {
        // Safe cleanup
      }
      this.musicGain = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
