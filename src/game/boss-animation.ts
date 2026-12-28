import type { BubbleKingAnimationId } from './bubble-king-atlas';
import type { WorldId } from './types';

export type BossAnimationState =
  | 'IDLE'
  | 'HIT'
  | 'HEAVY_HIT'
  | 'CRITICAL_HIT'
  | 'ATTACK'
  | 'SPECIAL_ATTACK'
  | 'DEATH';

export type BossHealthStage = 'normal' | 'aggressive' | 'angry' | 'critical' | 'defeated';

export type BossPersonality =
  | 'bubble_king'
  | 'emberjaw'
  | 'voltix'
  | 'glopzilla'
  | 'cryonix'
  | 'voidmancer'
  | 'tentaclaw'
  | 'gravok'
  | 'pyrocore'
  | 'nebulord'
  | 'kraken'
  | 'colossus'
  | 'gummy'
  | 'sentinel';

export type BossFlashColor = 'none' | 'white' | 'red' | 'gold' | 'cyan';

export type BossExpression =
  | 'neutral'
  | 'chuckle'
  | 'wince'
  | 'pain'
  | 'furious'
  | 'roar'
  | 'charge'
  | 'defeated';

export interface BossPersonalityProfile {
  id: BossPersonality;
  /** Idle breathing frequency multiplier (higher = more energetic). */
  breathSpeed: number;
  /** Idle breathing squash/stretch amplitude. */
  breathAmp: number;
  /** Idle vertical bob amplitude in logical pixels. */
  floatAmp: number;
  /** Idle sway tilt amplitude in radians. */
  swayTilt: number;
  /** Multiplier for hit recoil distance. */
  recoilScale: number;
  /** Multiplier for squash & stretch elasticity on hit. */
  squashScale: number;
  /** Spring stiffness (higher = snappier recovery). */
  springStiffness: number;
  /** Spring damping ratio. */
  springDamping: number;
  /** Seconds between natural idle eye blinks. */
  blinkInterval: number;
  /** Primary particle color for ambient aura motes. */
  auraParticleHex: string;
  /** Secondary particle color for magical accents / sparks. */
  accentParticleHex: string;
  /** Flash color on normal / heavy hits. */
  hitFlashColor: BossFlashColor;
}

export const BOSS_PERSONALITIES: Record<BossPersonality, BossPersonalityProfile> = {
  bubble_king: {
    id: 'bubble_king',
    breathSpeed: 2.8,
    breathAmp: 0.036,
    floatAmp: 6.5,
    swayTilt: 0.035,
    recoilScale: 1.15,
    squashScale: 1.25,
    springStiffness: 185,
    springDamping: 11.5,
    blinkInterval: 3.1,
    auraParticleHex: '#D8B4FE',
    accentParticleHex: '#FFE66D',
    hitFlashColor: 'red',
  },
  emberjaw: {
    id: 'emberjaw',
    breathSpeed: 2.1,
    breathAmp: 0.034,
    floatAmp: 4.5,
    swayTilt: 0.03,
    recoilScale: 0.92,
    squashScale: 0.9,
    springStiffness: 205,
    springDamping: 13.0,
    blinkInterval: 3.4,
    auraParticleHex: '#FB923C',
    accentParticleHex: '#FDE047',
    hitFlashColor: 'gold',
  },
  voltix: {
    id: 'voltix',
    breathSpeed: 3.1,
    breathAmp: 0.022,
    floatAmp: 7.0,
    swayTilt: 0.026,
    recoilScale: 1.0,
    squashScale: 0.78,
    springStiffness: 270,
    springDamping: 15.0,
    blinkInterval: 3.8,
    auraParticleHex: '#67E8F9',
    accentParticleHex: '#E0F2FE',
    hitFlashColor: 'cyan',
  },
  glopzilla: {
    id: 'glopzilla',
    breathSpeed: 3.25,
    breathAmp: 0.056,
    floatAmp: 6.8,
    swayTilt: 0.048,
    recoilScale: 1.32,
    squashScale: 1.62,
    springStiffness: 155,
    springDamping: 7.8,
    blinkInterval: 2.5,
    auraParticleHex: '#A3E635',
    accentParticleHex: '#C084FC',
    hitFlashColor: 'gold',
  },
  cryonix: {
    id: 'cryonix',
    breathSpeed: 1.55,
    breathAmp: 0.024,
    floatAmp: 3.8,
    swayTilt: 0.022,
    recoilScale: 0.72,
    squashScale: 0.68,
    springStiffness: 230,
    springDamping: 15.5,
    blinkInterval: 4.4,
    auraParticleHex: '#BAE6FD',
    accentParticleHex: '#FFFFFF',
    hitFlashColor: 'white',
  },
  voidmancer: {
    id: 'voidmancer',
    breathSpeed: 2.2,
    breathAmp: 0.032,
    floatAmp: 10.5,
    swayTilt: 0.06,
    recoilScale: 1.24,
    squashScale: 1.08,
    springStiffness: 175,
    springDamping: 10.8,
    blinkInterval: 3.5,
    auraParticleHex: '#E879F9',
    accentParticleHex: '#A855F7',
    hitFlashColor: 'cyan',
  },
  tentaclaw: {
    id: 'tentaclaw',
    breathSpeed: 2.15,
    breathAmp: 0.042,
    floatAmp: 8.0,
    swayTilt: 0.055,
    recoilScale: 1.05,
    squashScale: 1.12,
    springStiffness: 145,
    springDamping: 10.5,
    blinkInterval: 3.6,
    auraParticleHex: '#67E8F9',
    accentParticleHex: '#C084FC',
    hitFlashColor: 'cyan',
  },
  gravok: {
    id: 'gravok',
    breathSpeed: 1.4,
    breathAmp: 0.02,
    floatAmp: 3.2,
    swayTilt: 0.018,
    recoilScale: 0.62,
    squashScale: 0.58,
    springStiffness: 245,
    springDamping: 17.5,
    blinkInterval: 4.6,
    auraParticleHex: '#FCD34D',
    accentParticleHex: '#A8A29E',
    hitFlashColor: 'gold',
  },
  pyrocore: {
    id: 'pyrocore',
    breathSpeed: 2.95,
    breathAmp: 0.034,
    floatAmp: 5.5,
    swayTilt: 0.036,
    recoilScale: 0.96,
    squashScale: 0.94,
    springStiffness: 235,
    springDamping: 13.5,
    blinkInterval: 3.2,
    auraParticleHex: '#F87171',
    accentParticleHex: '#FDE047',
    hitFlashColor: 'red',
  },
  nebulord: {
    id: 'nebulord',
    breathSpeed: 2.55,
    breathAmp: 0.032,
    floatAmp: 8.2,
    swayTilt: 0.042,
    recoilScale: 1.02,
    squashScale: 1.05,
    springStiffness: 240,
    springDamping: 13.2,
    blinkInterval: 3.4,
    auraParticleHex: '#F0ABFC',
    accentParticleHex: '#38BDF8',
    hitFlashColor: 'cyan',
  },
  kraken: {
    id: 'kraken',
    breathSpeed: 2.15,
    breathAmp: 0.042,
    floatAmp: 8.0,
    swayTilt: 0.055,
    recoilScale: 1.05,
    squashScale: 1.12,
    springStiffness: 145,
    springDamping: 10.5,
    blinkInterval: 3.6,
    auraParticleHex: '#67E8F9',
    accentParticleHex: '#C084FC',
    hitFlashColor: 'cyan',
  },
  colossus: {
    id: 'colossus',
    breathSpeed: 1.55,
    breathAmp: 0.024,
    floatAmp: 3.8,
    swayTilt: 0.022,
    recoilScale: 0.72,
    squashScale: 0.68,
    springStiffness: 230,
    springDamping: 15.5,
    blinkInterval: 4.4,
    auraParticleHex: '#BAE6FD',
    accentParticleHex: '#FFFFFF',
    hitFlashColor: 'white',
  },
  gummy: {
    id: 'gummy',
    breathSpeed: 3.3,
    breathAmp: 0.052,
    floatAmp: 7.5,
    swayTilt: 0.048,
    recoilScale: 1.32,
    squashScale: 1.58,
    springStiffness: 165,
    springDamping: 8.2,
    blinkInterval: 2.6,
    auraParticleHex: '#F9A8D4',
    accentParticleHex: '#FDE047',
    hitFlashColor: 'red',
  },
  sentinel: {
    id: 'sentinel',
    breathSpeed: 2.4,
    breathAmp: 0.026,
    floatAmp: 6.0,
    swayTilt: 0.032,
    recoilScale: 0.92,
    squashScale: 0.88,
    springStiffness: 250,
    springDamping: 14.0,
    blinkInterval: 3.9,
    auraParticleHex: '#F0ABFC',
    accentParticleHex: '#38BDF8',
    hitFlashColor: 'cyan',
  },
};

/** Map each world finale boss to its unique animation personality. */
export function getBossPersonality(worldId: WorldId): BossPersonality {
  switch (worldId) {
    case 'forest':
      return 'bubble_king';
    case 'ocean':
      return 'kraken';
    case 'snow':
      return 'colossus';
    case 'candy':
      return 'gummy';
    case 'galaxy':
    case 'throne':
      return 'sentinel';
    case 'volcano':
    case 'desert':
      return 'bubble_king';
    case 'jungle':
    case 'sakura':
      return 'gummy';
    case 'crystal':
      return 'colossus';
    default:
      return 'bubble_king';
  }
}

/**
 * Derive visual health reaction tier strictly from HP ratio without altering gameplay balance:
 * 100%-70%: normal | 70%-40%: aggressive | 40%-20%: angry | <20%: critical | 0%: defeated
 */
export function getBossHealthStage(currentHealth: number, maxHealth: number): BossHealthStage {
  if (!Number.isFinite(maxHealth) || maxHealth <= 0) return 'normal';
  if (!Number.isFinite(currentHealth) || currentHealth <= 0) return 'defeated';
  const ratio = Math.max(0, Math.min(1, currentHealth / maxHealth));
  if (ratio > 0.7) return 'normal';
  if (ratio > 0.4) return 'aggressive';
  if (ratio > 0.2) return 'angry';
  return 'critical';
}

/** Map the 7 animation states onto Bubble King's 5 real-alpha sprite sheets. */
export function getBossSpriteSheetId(state: BossAnimationState): BubbleKingAnimationId {
  switch (state) {
    case 'HIT':
    case 'HEAVY_HIT':
    case 'CRITICAL_HIT':
      return 'damage';
    case 'ATTACK':
      return 'attack';
    case 'SPECIAL_ATTACK':
      return 'special';
    case 'DEATH':
      return 'death';
    case 'IDLE':
    default:
      return 'idle';
  }
}

/** Duration each transient state holds before blending smoothly back to IDLE. */
export function getBossStateDuration(state: BossAnimationState): number {
  switch (state) {
    case 'HIT':
      return 0.44;
    case 'HEAVY_HIT':
      return 0.68;
    case 'CRITICAL_HIT':
      return 0.86;
    case 'ATTACK':
      return 0.78;
    case 'SPECIAL_ATTACK':
      return 1.05;
    case 'DEATH':
      return 1.35;
    case 'IDLE':
    default:
      return 0;
  }
}

export interface BossAnimationSnapshot {
  state: BossAnimationState;
  spriteSheet: BubbleKingAnimationId;
  personality: BossPersonality;
  healthStage: BossHealthStage;
  healthRatio: number;
  stateTime: number;
  idleTime: number;
  /** 0..1 smooth blend strength of the active transient reaction. */
  transitionBlend: number;
  /** Offset in logical pixels driven by spring-damped directional recoil. */
  recoilX: number;
  recoilY: number;
  /** Final squash & stretch multipliers (already include idle breath + hit deformation). */
  scaleX: number;
  scaleY: number;
  /** Rotation in radians (idle sway + recoil tilt + death tumble). */
  tiltRad: number;
  /** 0..1 impact flash overlay strength. */
  flashIntensity: number;
  flashColor: BossFlashColor;
  /** 0 = eyes wide open, 1 = eyes closed (idle blink or painful wince). */
  blinkFactor: number;
  expression: BossExpression;
  /** 0..1 energy charge intensity for angry/critical aura and SPECIAL_ATTACK. */
  chargeIntensity: number;
  /** 0..1 progression through the unique death sequence. */
  deathProgress: number;
  /** Total hit reactions triggered in the current encounter. */
  hitCount: number;
  /** 0..1 brief glow pulse triggered when crossing a health-stage boundary. */
  stageTransitionFlash: number;
  /** 0..1 alpha multiplier (fades out cleanly at the end of DEATH). */
  alpha: number;
  /** Normalized directional vector of last impact (used for hit sparks & bubble burst). */
  lastImpactDirX: number;
  lastImpactDirY: number;
  /** 0..1 shake amplitude for micro-vibrations during critical HP or heavy/death beats. */
  jitter: number;
}

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

function stageIntensity(stage: BossHealthStage): number {
  switch (stage) {
    case 'aggressive':
      return 0.28;
    case 'angry':
      return 0.62;
    case 'critical':
      return 1.0;
    default:
      return 0;
  }
}

/**
 * Reusable, zero-allocation event-driven boss animation state controller.
 * Keeps a single mutable snapshot object updated in place at any frame rate via clamped delta time.
 */
export class BossAnimationController {
  public readonly snapshot: BossAnimationSnapshot;

  private profile: BossPersonalityProfile = BOSS_PERSONALITIES.bubble_king;
  private holdTimer = 0;
  private stateDuration = 0;

  // Spring-damped recoil state
  private recoilVelX = 0;
  private recoilVelY = 0;
  private squashOffset = 0;
  private squashVel = 0;
  private tiltOffset = 0;
  private tiltVel = 0;

  // Blinking & hit-wince timers
  private blinkTimer = 1.8;
  private blinkPhase = 0;
  private winceTimer = 0;
  private lastStage: BossHealthStage = 'normal';

  constructor() {
    this.snapshot = {
      state: 'IDLE',
      spriteSheet: 'idle',
      personality: 'bubble_king',
      healthStage: 'normal',
      healthRatio: 1,
      stateTime: 0,
      idleTime: 0,
      transitionBlend: 0,
      recoilX: 0,
      recoilY: 0,
      scaleX: 1,
      scaleY: 1,
      tiltRad: 0,
      flashIntensity: 0,
      flashColor: 'none',
      blinkFactor: 0,
      expression: 'neutral',
      chargeIntensity: 0,
      deathProgress: 0,
      hitCount: 0,
      stageTransitionFlash: 0,
      alpha: 1,
      lastImpactDirX: 0,
      lastImpactDirY: -1,
      jitter: 0,
    };
  }

  public reset(
    worldId: WorldId,
    currentHealth: number,
    maxHealth: number,
    personalityOverride?: BossPersonality
  ): void {
    const personality = personalityOverride ?? getBossPersonality(worldId);
    this.profile = BOSS_PERSONALITIES[personality];
    const stage = getBossHealthStage(currentHealth, maxHealth);
    const ratio = maxHealth > 0 ? clamp(currentHealth / maxHealth, 0, 1) : 1;

    this.holdTimer = 0;
    this.stateDuration = 0;
    this.recoilVelX = 0;
    this.recoilVelY = 0;
    this.squashOffset = 0;
    this.squashVel = 0;
    this.tiltOffset = 0;
    this.tiltVel = 0;
    this.blinkTimer = this.profile.blinkInterval * 0.65;
    this.blinkPhase = 0;
    this.winceTimer = 0;
    this.lastStage = stage;

    const s = this.snapshot;
    s.state = stage === 'defeated' ? 'DEATH' : 'IDLE';
    s.spriteSheet = getBossSpriteSheetId(s.state);
    s.personality = personality;
    s.healthStage = stage;
    s.healthRatio = ratio;
    s.stateTime = 0;
    s.idleTime = 0;
    s.transitionBlend = 0;
    s.recoilX = 0;
    s.recoilY = 0;
    s.scaleX = 1;
    s.scaleY = 1;
    s.tiltRad = 0;
    s.flashIntensity = 0;
    s.flashColor = 'none';
    s.blinkFactor = 0;
    s.expression = stage === 'defeated' ? 'defeated' : 'neutral';
    s.chargeIntensity = stageIntensity(stage);
    s.deathProgress = 0;
    s.hitCount = 0;
    s.stageTransitionFlash = 0;
    s.alpha = 1;
    s.lastImpactDirX = 0;
    s.lastImpactDirY = -1;
    s.jitter = 0;
  }

  /** Normal bubble collision reaction: quick bounce, subtle recoil, brief flash & wince. */
  public onBubbleHit(impactDirX = 0, impactDirY = -1): void {
    if (this.snapshot.state === 'DEATH') return;
    this.applyHitReaction('HIT', impactDirX, impactDirY, 1.0);
  }

  /** Heavy hit (e.g. matching weak-color orb): stronger deformation, directional push, crimson/accent flash. */
  public onHeavyBubbleHit(impactDirX = 0, impactDirY = -1): void {
    if (this.snapshot.state === 'DEATH') return;
    this.applyHitReaction('HEAVY_HIT', impactDirX, impactDirY, 1.55);
  }

  /** Critical / Special hit: dramatic squash, bold red/gold flash, big recoil. */
  public onCriticalHit(impactDirX = 0, impactDirY = -1): void {
    if (this.snapshot.state === 'DEATH') return;
    this.applyHitReaction('CRITICAL_HIT', impactDirX, impactDirY, 2.1);
  }

  /** Trigger the boss's standard attack animation (lunge + roar). */
  public onBossAttack(): void {
    if (this.snapshot.state === 'DEATH') return;
    this.enterState('ATTACK');
    // Slight anticipation lift then downward slam velocity
    this.recoilVelY = -120;
    this.squashVel = -1.6;
    this.snapshot.flashColor = 'gold';
    this.snapshot.flashIntensity = Math.max(this.snapshot.flashIntensity, 0.35);
    this.snapshot.expression = 'roar';
  }

  /** Trigger the boss's charged signature special attack (huge aura swell + shockwave). */
  public onBossSpecialAttack(): void {
    if (this.snapshot.state === 'DEATH') return;
    this.enterState('SPECIAL_ATTACK');
    this.recoilVelY = -180;
    this.squashVel = -2.3;
    this.snapshot.flashColor = this.profile.id === 'sentinel' ? 'cyan' : 'gold';
    this.snapshot.flashIntensity = Math.max(this.snapshot.flashIntensity, 0.65);
    this.snapshot.expression = 'charge';
  }

  /** Sync health stage transitions strictly from actual HP updates. */
  public onBossHealthChanged(currentHealth: number, maxHealth: number): void {
    const s = this.snapshot;
    const ratio = maxHealth > 0 ? clamp(currentHealth / maxHealth, 0, 1) : 0;
    const nextStage = getBossHealthStage(currentHealth, maxHealth);
    s.healthRatio = ratio;
    s.healthStage = nextStage;

    if (nextStage === 'defeated') {
      this.onBossDefeated();
      return;
    }

    if (nextStage !== this.lastStage) {
      this.lastStage = nextStage;
      s.stageTransitionFlash = 1.0;
    }
  }

  /** Enter the terminal, non-interruptible boss defeat sequence. */
  public onBossDefeated(): void {
    if (this.snapshot.state === 'DEATH') return;
    this.enterState('DEATH');
    this.snapshot.healthStage = 'defeated';
    this.snapshot.healthRatio = 0;
    this.snapshot.expression = 'defeated';
    this.snapshot.flashColor = 'gold';
    this.snapshot.flashIntensity = 1.0;
    this.snapshot.deathProgress = 0;
    this.snapshot.hitCount += 1;
    this.lastStage = 'defeated';
  }

  /** Advance animation controller with safe clamped delta-time in seconds. */
  public update(rawDt: number): void {
    const dt = clamp(Number.isFinite(rawDt) ? rawDt : 0, 0, 0.05);
    if (dt <= 0) return;

    const s = this.snapshot;
    const p = this.profile;
    const hpAggression = stageIntensity(s.healthStage);
    const speedMult = 1 + hpAggression * 0.45;

    s.idleTime += dt * speedMult;
    s.stateTime += dt;

    // 1. Hold-timer expiration & smooth return to IDLE
    if (s.state !== 'IDLE' && s.state !== 'DEATH') {
      this.holdTimer -= dt;
      if (this.holdTimer <= 0) {
        s.state = 'IDLE';
        s.spriteSheet = 'idle';
        s.stateTime = 0;
        this.stateDuration = 0;
        this.holdTimer = 0;
      }
    }

    // 2. Compute smooth transition blend (0 in IDLE, ramps down gently near end of transient states)
    if (s.state === 'IDLE') {
      s.transitionBlend = Math.max(0, s.transitionBlend - dt * 6);
    } else if (s.state === 'DEATH') {
      s.transitionBlend = 1;
    } else {
      const progress = this.stateDuration > 0 ? clamp(s.stateTime / this.stateDuration, 0, 1) : 1;
      // Fast attack curve, gentle tail ease-out
      s.transitionBlend = progress < 0.14 ? progress / 0.14 : Math.max(0, 1 - (progress - 0.14) / 0.86);
    }

    // 3. Spring-damped directional recoil (x, y), squash & tilt
    const k = p.springStiffness;
    const c = p.springDamping;

    const ax = -k * s.recoilX - c * this.recoilVelX;
    const ay = -k * s.recoilY - c * this.recoilVelY;
    this.recoilVelX += ax * dt;
    this.recoilVelY += ay * dt;
    s.recoilX = clamp(s.recoilX + this.recoilVelX * dt, -30, 30);
    s.recoilY = clamp(s.recoilY + this.recoilVelY * dt, -32, 32);

    const aSq = -k * 1.15 * this.squashOffset - c * 0.85 * this.squashVel;
    this.squashVel += aSq * dt;
    this.squashOffset = clamp(this.squashOffset + this.squashVel * dt, -0.26, 0.34);

    const aTilt = -k * 0.9 * this.tiltOffset - c * 0.95 * this.tiltVel;
    this.tiltVel += aTilt * dt;
    this.tiltOffset = clamp(this.tiltOffset + this.tiltVel * dt, -0.28, 0.28);

    // 4. Natural eye blinking (superseded by painful wince on hits)
    if (this.winceTimer > 0) {
      this.winceTimer = Math.max(0, this.winceTimer - dt);
      s.blinkFactor = clamp(this.winceTimer / 0.12, 0.65, 1);
    } else if (s.state === 'DEATH') {
      s.blinkFactor = 1;
    } else {
      if (this.blinkPhase > 0) {
        this.blinkPhase = Math.max(0, this.blinkPhase - dt * 5.8);
        s.blinkFactor = Math.sin(this.blinkPhase * Math.PI);
      } else {
        s.blinkFactor = 0;
        this.blinkTimer -= dt;
        if (this.blinkTimer <= 0) {
          this.blinkPhase = 1;
          this.blinkTimer = Math.max(1.2, p.blinkInterval - hpAggression * 0.65);
        }
      }
    }

    // 5. Continuous idle breathing + state poses blended together cleanly
    const breathWave = Math.sin(s.idleTime * p.breathSpeed);
    const idleScaleX = 1 + breathWave * p.breathAmp * (1 + hpAggression * 0.35);
    const idleScaleY = 1 - breathWave * p.breathAmp * (1 + hpAggression * 0.35);
    const idleTilt = Math.sin(s.idleTime * 1.45) * p.swayTilt * (1 + hpAggression * 0.4);

    let poseScaleX = idleScaleX + this.squashOffset;
    let poseScaleY = idleScaleY - this.squashOffset * 0.85;
    let poseTilt = idleTilt + this.tiltOffset;
    let jitter = s.healthStage === 'critical' ? 0.38 : 0;
    let alpha = 1;

    if (s.state === 'ATTACK') {
      const u = clamp(s.stateTime / this.stateDuration, 0, 1);
      const lunge = Math.sin(u * Math.PI);
      poseScaleX *= 1 + lunge * 0.08;
      poseScaleY *= 1 + lunge * 0.11;
      s.expression = 'roar';
      jitter = Math.max(jitter, 0.25 * lunge);
    } else if (s.state === 'SPECIAL_ATTACK') {
      const u = clamp(s.stateTime / this.stateDuration, 0, 1);
      const swell = Math.sin(u * Math.PI);
      poseScaleX *= 1 + swell * 0.17;
      poseScaleY *= 1 + swell * 0.17;
      poseTilt += Math.sin(s.stateTime * 22) * 0.05 * swell;
      s.expression = 'charge';
      jitter = Math.max(jitter, 0.55 * swell);
    } else if (s.state === 'CRITICAL_HIT') {
      s.expression = 'pain';
      jitter = Math.max(jitter, 0.88 * s.transitionBlend);
    } else if (s.state === 'HEAVY_HIT') {
      s.expression = 'pain';
      jitter = Math.max(jitter, 0.56 * s.transitionBlend);
    } else if (s.state === 'HIT') {
      s.expression = 'wince';
      jitter = Math.max(jitter, 0.32 * s.transitionBlend);
    } else if (s.state === 'DEATH') {
      const d = clamp(s.stateTime / Math.max(0.1, this.stateDuration), 0, 1);
      s.deathProgress = d;
      const swellPop = d < 0.36 ? 1 + d * 0.55 : Math.max(0.08, 1.2 - (d - 0.36) * 1.72);
      poseScaleX = swellPop;
      poseScaleY = swellPop;
      poseTilt = Math.sin(s.stateTime * 19) * 0.28 * (1 - d * 0.35);
      alpha = d < 0.28 ? 1 : Math.max(0, 1 - (d - 0.28) / 0.72);
      s.expression = 'defeated';
      jitter = Math.max(0.2, 1.0 - d * 0.5);
    } else {
      // Idle expression scales with health stage + subtle chuckle wave at high HP
      if (s.healthStage === 'critical' || s.healthStage === 'angry') {
        s.expression = 'furious';
      } else if (s.healthStage === 'aggressive') {
        s.expression = 'roar';
      } else {
        s.expression = Math.sin(s.idleTime * 1.25) > 0.65 ? 'chuckle' : 'neutral';
      }
    }

    s.scaleX = poseScaleX;
    s.scaleY = poseScaleY;
    s.tiltRad = poseTilt;
    s.alpha = alpha;
    s.jitter = jitter;

    // 6. Flash & charge decay
    s.flashIntensity = Math.max(0, s.flashIntensity - dt * (s.state === 'CRITICAL_HIT' ? 2.8 : 3.8));
    if (s.flashIntensity <= 0.01) {
      s.flashIntensity = 0;
      if (s.state === 'IDLE') s.flashColor = 'none';
    }
    s.stageTransitionFlash = Math.max(0, s.stageTransitionFlash - dt * 1.65);

    const targetCharge =
      s.state === 'SPECIAL_ATTACK'
        ? 1
        : s.state === 'ATTACK'
        ? Math.max(0.65, hpAggression)
        : hpAggression;
    s.chargeIntensity += (targetCharge - s.chargeIntensity) * Math.min(1, dt * 6);
  }

  private enterState(state: BossAnimationState): void {
    const s = this.snapshot;
    s.state = state;
    s.spriteSheet = getBossSpriteSheetId(state);
    s.stateTime = 0;
    const dur = getBossStateDuration(state);
    this.stateDuration = dur;
    this.holdTimer = state === 'IDLE' || state === 'DEATH' ? 0 : dur;
  }

  private applyHitReaction(
    state: 'HIT' | 'HEAVY_HIT' | 'CRITICAL_HIT',
    rawDirX: number,
    rawDirY: number,
    power: number
  ): void {
    const len = Math.hypot(rawDirX, rawDirY);
    const dirX = len > 0.001 ? rawDirX / len : 0;
    const dirY = len > 0.001 ? rawDirY / len : -1;

    const p = this.profile;
    const s = this.snapshot;

    // Re-trigger cleanly even if already in a hit reaction (never freeze or stall).
    this.enterState(state);
    s.hitCount += 1;
    s.lastImpactDirX = dirX;
    s.lastImpactDirY = dirY;

    // Push slightly backward away from impact (upward bias since shots come from below).
    const recoilImpulse = 190 * power * p.recoilScale;
    this.recoilVelX = clamp(this.recoilVelX * 0.35 + dirX * recoilImpulse, -460, 460);
    this.recoilVelY = clamp(this.recoilVelY * 0.35 + Math.min(-0.45, dirY) * recoilImpulse, -480, 320);

    // Squash wide & short on impact, then spring back organically.
    this.squashVel = clamp(this.squashVel * 0.25 + 2.35 * power * p.squashScale, -6, 7.5);
    this.squashOffset = clamp(this.squashOffset + 0.06 * power * p.squashScale, -0.22, 0.26);

    // Directional lean away from where the bubble struck.
    const tiltDir = dirX >= 0 ? 1 : -1;
    this.tiltVel = clamp(this.tiltVel * 0.25 + tiltDir * 1.4 * power, -5, 5);

    // Brief painful wince / eye blink + distinct hit flash color.
    this.winceTimer = state === 'CRITICAL_HIT' ? 0.34 : state === 'HEAVY_HIT' ? 0.25 : 0.16;
    s.flashIntensity = state === 'CRITICAL_HIT' ? 1.0 : state === 'HEAVY_HIT' ? 0.8 : 0.56;
    s.flashColor = state === 'CRITICAL_HIT' ? 'red' : state === 'HEAVY_HIT' ? p.hitFlashColor : 'white';
    s.expression = state === 'HIT' ? 'wince' : 'pain';
  }
}
