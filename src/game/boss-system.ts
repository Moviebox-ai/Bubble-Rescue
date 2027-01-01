import { BOARD_LEFT, BOARD_RIGHT, BOARD_TOP, BUBBLE_RADIUS, LAUNCHER_X, LAUNCHER_Y } from './constants';
import type { BubbleColor } from './types';

import type { BossPersonalityId } from './boss-roster';

export const BOSS_ARENA_X = LAUNCHER_X;
export const BOSS_ARENA_Y = 236;
export const BOSS_HIT_RADIUS = 94;
export const BOSS_DRAW_SIZE = 286;
export const BOSS_SHIELD_RING_RADIUS = BOSS_HIT_RADIUS + 34;
export const BOSS_SHIELD_BUBBLE_RADIUS = 19;

export type BossShieldFormation =
  | 'orbit_ring'
  | 'front_arc'
  | 'dual_rings'
  | 'breathing_lobes'
  | 'hex_prism'
  | 'phase_ring'
  | 'spiral_arms'
  | 'heavy_plates'
  | 'figure_eight'
  | 'galactic_layers';

export type BossShieldMechanic =
  | 'standard'
  | 'lava_gate'
  | 'chain_arc'
  | 'goo_splash'
  | 'frozen_armor'
  | 'phase_shift'
  | 'tidal_link'
  | 'monolith_plate'
  | 'volatile_core'
  | 'cosmic_prism';

export interface BossShieldProfile {
  personality: BossPersonalityId;
  title: string;
  formation: BossShieldFormation;
  mechanic: BossShieldMechanic;
  count: number;
  bubbleRadius: number;
  maxHits: number;
  ringRadiusX: number;
  ringRadiusY: number;
  innerRadiusX: number;
  innerRadiusY: number;
  orbitSpeed: number;
  innerSpeedRatio: number;
  pulseAmp: number;
  pulseSpeed: number;
  swayAmp: number;
  swaySpeed: number;
  reverses: boolean;
  /** Non-zero for phase-shifting bubbles (Voidmancer). */
  phaseCycleSeconds: number;
  regenCount: number;
  labelOnBlock: string;
  labelOnBreak: string;
  labelOnRegen: string;
  trackColor: string;
  glowColor: string;
}

export interface BossShieldBubble {
  id: number;
  /** Slot angle around the boss center in radians (relative to ring rotation). */
  angle: number;
  color: BubbleColor;
  /** 0..maxSlots slot index so popped bubbles regenerate into open gaps. */
  slot: number;
  radius: number;
  /** 0..1 jiggle animation amplitude after hit or spawn. */
  wobble: number;
  /** True after absorbing at least one hit (hp < maxHp). */
  cracked: boolean;
  /** Current durability hits remaining before shattering. */
  hp: number;
  /** Maximum durability hits for this boss's shield style. */
  maxHp: number;
  /** Orbit layer for dual-ring formations (Voltix, Nebulord). */
  ringLayer: 'outer' | 'inner';
  /** Group/arm/parity index for paired or tentacle mechanics. */
  groupIndex: number;
}

export const BOSS_SHIELD_PROFILES: Record<BossPersonalityId, BossShieldProfile> = {
  bubble_king: {
    personality: 'bubble_king',
    title: 'Royal Crown Ring',
    formation: 'orbit_ring',
    mechanic: 'standard',
    count: 7,
    bubbleRadius: 19,
    maxHits: 3,
    ringRadiusX: BOSS_SHIELD_RING_RADIUS,
    ringRadiusY: BOSS_SHIELD_RING_RADIUS * 0.9,
    innerRadiusX: 0,
    innerRadiusY: 0,
    orbitSpeed: 0.68,
    innerSpeedRatio: 1,
    pulseAmp: 0,
    pulseSpeed: 0,
    swayAmp: 0,
    swaySpeed: 0,
    reverses: false,
    phaseCycleSeconds: 0,
    regenCount: 2,
    labelOnBlock: 'CROWN SHIELD!',
    labelOnBreak: 'SHIELD POP!',
    labelOnRegen: 'CROWN UP!',
    trackColor: '#FDE047',
    glowColor: '#E9D5FF',
  },
  emberjaw: {
    personality: 'emberjaw',
    title: 'Molten Firewall Arc',
    formation: 'front_arc',
    mechanic: 'lava_gate',
    count: 6,
    bubbleRadius: 20,
    maxHits: 3,
    ringRadiusX: BOSS_SHIELD_RING_RADIUS + 4,
    ringRadiusY: BOSS_SHIELD_RING_RADIUS * 0.94,
    innerRadiusX: 0,
    innerRadiusY: 0,
    orbitSpeed: 0,
    innerSpeedRatio: 1,
    pulseAmp: 4,
    pulseSpeed: 4.1,
    swayAmp: 0.72,
    swaySpeed: 1.32,
    reverses: false,
    phaseCycleSeconds: 0,
    regenCount: 2,
    labelOnBlock: 'LAVA WALL!',
    labelOnBreak: 'WALL CRACKED!',
    labelOnRegen: 'MAGMA GATE!',
    trackColor: '#FB923C',
    glowColor: '#FEF08A',
  },
  voltix: {
    personality: 'voltix',
    title: 'Twin Dynamo Rings',
    formation: 'dual_rings',
    mechanic: 'chain_arc',
    count: 8,
    bubbleRadius: 17,
    maxHits: 3,
    ringRadiusX: BOSS_SHIELD_RING_RADIUS + 18,
    ringRadiusY: (BOSS_SHIELD_RING_RADIUS + 18) * 0.88,
    innerRadiusX: BOSS_SHIELD_RING_RADIUS - 14,
    innerRadiusY: (BOSS_SHIELD_RING_RADIUS - 14) * 0.88,
    orbitSpeed: -0.88,
    innerSpeedRatio: -1.68,
    pulseAmp: 0,
    pulseSpeed: 0,
    swayAmp: 0,
    swaySpeed: 0,
    reverses: false,
    phaseCycleSeconds: 0,
    regenCount: 2,
    labelOnBlock: 'ZAP SHIELD!',
    labelOnBreak: 'CHAIN ZAP!',
    labelOnRegen: 'RECHARGE!',
    trackColor: '#22D3EE',
    glowColor: '#E0F2FE',
  },
  glopzilla: {
    personality: 'glopzilla',
    title: 'Elastic Slime Cluster',
    formation: 'breathing_lobes',
    mechanic: 'goo_splash',
    count: 7,
    bubbleRadius: 22,
    maxHits: 3,
    ringRadiusX: BOSS_SHIELD_RING_RADIUS + 4,
    ringRadiusY: BOSS_SHIELD_RING_RADIUS * 0.92,
    innerRadiusX: 0,
    innerRadiusY: 0,
    orbitSpeed: 0.56,
    innerSpeedRatio: 1,
    pulseAmp: 22,
    pulseSpeed: 2.95,
    swayAmp: 0,
    swaySpeed: 0,
    reverses: false,
    phaseCycleSeconds: 0,
    regenCount: 2,
    labelOnBlock: 'GOO BOUNCE!',
    labelOnBreak: 'SLIME SPLASH!',
    labelOnRegen: 'OOZE GROW!',
    trackColor: '#A3E635',
    glowColor: '#E9D5FF',
  },
  cryonix: {
    personality: 'cryonix',
    title: 'Hex Cryo-Fortress',
    formation: 'hex_prism',
    mechanic: 'frozen_armor',
    count: 6,
    bubbleRadius: 20,
    maxHits: 3,
    ringRadiusX: BOSS_SHIELD_RING_RADIUS + 2,
    ringRadiusY: BOSS_SHIELD_RING_RADIUS * 0.94,
    innerRadiusX: 0,
    innerRadiusY: 0,
    orbitSpeed: 0.46,
    innerSpeedRatio: 1,
    pulseAmp: 0,
    pulseSpeed: 0,
    swayAmp: 0,
    swaySpeed: 0,
    reverses: true,
    phaseCycleSeconds: 0,
    regenCount: 2,
    labelOnBlock: 'ICE ARMOR!',
    labelOnBreak: 'FROST SHATTER!',
    labelOnRegen: 'REFREEZE!',
    trackColor: '#7DD3FC',
    glowColor: '#F8FAFC',
  },
  voidmancer: {
    personality: 'voidmancer',
    title: 'Blinking Void Portals',
    formation: 'phase_ring',
    mechanic: 'phase_shift',
    count: 6,
    bubbleRadius: 20,
    maxHits: 3,
    ringRadiusX: BOSS_SHIELD_RING_RADIUS + 10,
    ringRadiusY: BOSS_SHIELD_RING_RADIUS * 0.84,
    innerRadiusX: 0,
    innerRadiusY: 0,
    orbitSpeed: 0.72,
    innerSpeedRatio: 1,
    pulseAmp: 6,
    pulseSpeed: 2.5,
    swayAmp: 0,
    swaySpeed: 0,
    reverses: false,
    phaseCycleSeconds: 2.1,
    regenCount: 2,
    labelOnBlock: 'VOID WARD!',
    labelOnBreak: 'RIFT BREAK!',
    labelOnRegen: 'PORTAL UP!',
    trackColor: '#E879F9',
    glowColor: '#F5D0FE',
  },
  tentaclaw: {
    personality: 'tentaclaw',
    title: 'Twin Tentacle Guards',
    formation: 'spiral_arms',
    mechanic: 'tidal_link',
    count: 6,
    bubbleRadius: 19,
    maxHits: 3,
    ringRadiusX: BOSS_SHIELD_RING_RADIUS + 6,
    ringRadiusY: BOSS_SHIELD_RING_RADIUS * 0.92,
    innerRadiusX: 0,
    innerRadiusY: 0,
    orbitSpeed: 0.22,
    innerSpeedRatio: 1,
    pulseAmp: 9,
    pulseSpeed: 3.3,
    swayAmp: 0.36,
    swaySpeed: 1.75,
    reverses: false,
    phaseCycleSeconds: 0,
    regenCount: 2,
    labelOnBlock: 'TENTACLE!',
    labelOnBreak: 'ARM CRACKED!',
    labelOnRegen: 'REGROW!',
    trackColor: '#22D3EE',
    glowColor: '#C4B5FD',
  },
  gravok: {
    personality: 'gravok',
    title: 'Heavy Monolith Plates',
    formation: 'heavy_plates',
    mechanic: 'monolith_plate',
    count: 5,
    bubbleRadius: 26,
    maxHits: 4,
    ringRadiusX: BOSS_SHIELD_RING_RADIUS + 6,
    ringRadiusY: BOSS_SHIELD_RING_RADIUS * 0.92,
    innerRadiusX: 0,
    innerRadiusY: 0,
    orbitSpeed: 0.42,
    innerSpeedRatio: 1,
    pulseAmp: 0,
    pulseSpeed: 0,
    swayAmp: 0,
    swaySpeed: 0,
    reverses: false,
    phaseCycleSeconds: 0,
    regenCount: 2,
    labelOnBlock: 'STONE PLATE!',
    labelOnBreak: 'PLATE SMASH!',
    labelOnRegen: 'MONOLITH!',
    trackColor: '#F59E0B',
    glowColor: '#FDE68A',
  },
  pyrocore: {
    personality: 'pyrocore',
    title: 'Reactor Figure-8 Loop',
    formation: 'figure_eight',
    mechanic: 'volatile_core',
    count: 8,
    bubbleRadius: 18,
    maxHits: 3,
    ringRadiusX: BOSS_SHIELD_RING_RADIUS + 26,
    ringRadiusY: 82,
    innerRadiusX: 0,
    innerRadiusY: 0,
    orbitSpeed: 0.98,
    innerSpeedRatio: 1,
    pulseAmp: 0,
    pulseSpeed: 0,
    swayAmp: 0,
    swaySpeed: 0,
    reverses: false,
    phaseCycleSeconds: 0,
    regenCount: 2,
    labelOnBlock: 'CORE SHIELD!',
    labelOnBreak: 'REACTOR POP!',
    labelOnRegen: 'OVERHEAT!',
    trackColor: '#EF4444',
    glowColor: '#FCD34D',
  },
  nebulord: {
    personality: 'nebulord',
    title: 'Galactic Tri-Layer Shield',
    formation: 'galactic_layers',
    mechanic: 'cosmic_prism',
    count: 8,
    bubbleRadius: 18,
    maxHits: 3,
    ringRadiusX: BOSS_SHIELD_RING_RADIUS + 22,
    ringRadiusY: (BOSS_SHIELD_RING_RADIUS + 22) * 0.86,
    innerRadiusX: BOSS_SHIELD_RING_RADIUS - 16,
    innerRadiusY: (BOSS_SHIELD_RING_RADIUS - 16) * 0.86,
    orbitSpeed: 0.86,
    innerSpeedRatio: -1.85,
    pulseAmp: 10,
    pulseSpeed: 2.75,
    swayAmp: 0,
    swaySpeed: 0,
    reverses: false,
    phaseCycleSeconds: 0,
    regenCount: 3,
    labelOnBlock: 'COSMIC WARD!',
    labelOnBreak: 'PRISM SHATTER!',
    labelOnRegen: 'STAR ALIGN!',
    trackColor: '#E879F9',
    glowColor: '#7DD3FC',
  },
};

const LEVEL_TO_PERSONALITY: Record<number, BossPersonalityId> = {
  10: 'bubble_king',
  20: 'emberjaw',
  30: 'voltix',
  40: 'glopzilla',
  50: 'cryonix',
  60: 'voidmancer',
  70: 'tentaclaw',
  80: 'gravok',
  90: 'pyrocore',
  100: 'nebulord',
};

/** Resolve the unique shield profile for a boss personality or boss level number. */
export function getBossShieldProfile(personalityOrLevel?: BossPersonalityId | string | number): BossShieldProfile {
  if (typeof personalityOrLevel === 'string' && personalityOrLevel in BOSS_SHIELD_PROFILES) {
    return BOSS_SHIELD_PROFILES[personalityOrLevel as BossPersonalityId];
  }
  if (typeof personalityOrLevel === 'number') {
    const normalized =
      personalityOrLevel > 100
        ? (((Math.floor(personalityOrLevel / 10) - 1) % 10) + 1) * 10
        : personalityOrLevel;
    const mapped = LEVEL_TO_PERSONALITY[normalized];
    if (mapped) return BOSS_SHIELD_PROFILES[mapped];
    if (normalized <= 10) return BOSS_SHIELD_PROFILES.bubble_king;
    if (normalized <= 20) return BOSS_SHIELD_PROFILES.emberjaw;
    if (normalized <= 30) return BOSS_SHIELD_PROFILES.voltix;
    if (normalized <= 40) return BOSS_SHIELD_PROFILES.glopzilla;
    if (normalized <= 50) return BOSS_SHIELD_PROFILES.cryonix;
    if (normalized <= 60) return BOSS_SHIELD_PROFILES.voidmancer;
    if (normalized <= 70) return BOSS_SHIELD_PROFILES.tentaclaw;
    if (normalized <= 80) return BOSS_SHIELD_PROFILES.gravok;
    if (normalized <= 90) return BOSS_SHIELD_PROFILES.pyrocore;
    return BOSS_SHIELD_PROFILES.nebulord;
  }
  return BOSS_SHIELD_PROFILES.bubble_king;
}

/** Number of protective shield bubbles for a boss level. */
export function getBossShieldCount(levelNumber: number, personality?: BossPersonalityId | string): number {
  return getBossShieldProfile(personality ?? levelNumber).count;
}

/** Build slot geometry for a specific boss's unique shield formation. */
export function buildBossShieldSlot(
  profile: BossShieldProfile,
  slot: number,
  color: BubbleColor,
  id: number
): BossShieldBubble {
  const count = profile.count;
  let angle = (slot * Math.PI * 2) / count;
  let ringLayer: 'outer' | 'inner' = 'outer';
  let groupIndex = slot % 2;
  let radius = profile.bubbleRadius;

  if (profile.formation === 'front_arc') {
    // Bottom protective firewall arc centered straight ahead of the launcher (Math.PI / 2)
    const span = Math.PI * 0.86;
    const t = count > 1 ? slot / (count - 1) - 0.5 : 0;
    angle = Math.PI / 2 + t * span;
    groupIndex = 0;
  } else if (profile.formation === 'dual_rings') {
    const outerCount = 4;
    if (slot < outerCount) {
      ringLayer = 'outer';
      angle = (slot * Math.PI * 2) / outerCount;
      groupIndex = slot;
    } else {
      ringLayer = 'inner';
      const idx = slot - outerCount;
      const innerCount = Math.max(1, count - outerCount);
      angle = (idx * Math.PI * 2) / innerCount + Math.PI / innerCount;
      groupIndex = idx;
      radius = Math.max(15, profile.bubbleRadius - 1);
    }
  } else if (profile.formation === 'galactic_layers') {
    const outerCount = 5;
    if (slot < outerCount) {
      ringLayer = 'outer';
      angle = (slot * Math.PI * 2) / outerCount;
      groupIndex = slot % 2;
    } else {
      ringLayer = 'inner';
      const idx = slot - outerCount;
      const innerCount = Math.max(1, count - outerCount);
      angle = (idx * Math.PI * 2) / innerCount - Math.PI / 2;
      groupIndex = 2;
      radius = Math.max(15, profile.bubbleRadius - 2);
    }
  } else if (profile.formation === 'hex_prism') {
    // Flat-bottomed crystal fortress orientation
    angle = (slot * Math.PI * 2) / count + Math.PI / 6;
    groupIndex = slot % 2;
  } else if (profile.formation === 'spiral_arms') {
    // Two distinct curling tentacle arms (left arm: 0,1,2 | right arm: 3,4,5)
    const arm = slot < 3 ? 0 : 1;
    const step = slot % 3; // 0 = near shoulder, 1 = mid, 2 = tip guarding bottom
    groupIndex = arm;
    angle = arm === 0
      ? Math.PI * 0.96 - step * 0.34
      : Math.PI * 0.04 + step * 0.34;
    radius = profile.bubbleRadius + (step === 1 ? 2 : step === 2 ? -1 : 0);
  } else if (profile.formation === 'heavy_plates') {
    angle = (slot * Math.PI * 2) / count + Math.PI / 4;
    groupIndex = slot;
  } else if (profile.formation === 'breathing_lobes') {
    angle = (slot * Math.PI * 2) / count;
    groupIndex = slot % 2; // Alternating lobes pulse slightly out of phase
  }

  return {
    id,
    slot,
    angle,
    color,
    radius,
    wobble: 0.4,
    cracked: false,
    hp: profile.maxHits,
    maxHp: profile.maxHits,
    ringLayer,
    groupIndex,
  };
}

/** Create unique protective colored bubbles for a given boss level/personality. */
export function buildBossShieldBubbles(
  levelNumber: number,
  colors: BubbleColor[],
  startId = 1,
  personality?: BossPersonalityId | string
): BossShieldBubble[] {
  const profile = getBossShieldProfile(personality ?? levelNumber);
  const safeColors: BubbleColor[] = colors.length > 0 ? colors : ['red', 'blue', 'yellow', 'green'];
  const bubbles: BossShieldBubble[] = [];
  for (let i = 0; i < profile.count; i++) {
    bubbles.push(
      buildBossShieldSlot(profile, i, safeColors[i % safeColors.length], startId + i)
    );
  }
  return bubbles;
}

/** True when a Voidmancer phase-shifting bubble is currently ghosted/intangible. */
export function isBossShieldBubblePhased(
  bubble: Pick<BossShieldBubble, 'groupIndex'>,
  profile: BossShieldProfile | undefined,
  time: number
): boolean {
  if (!profile || profile.mechanic !== 'phase_shift' || profile.phaseCycleSeconds <= 0) {
    return false;
  }
  const activeParity = Math.floor(Math.max(0, time) / profile.phaseCycleSeconds) % 2;
  return bubble.groupIndex % 2 !== activeParity;
}

/** Compute the live world position of any boss's protective shield bubble. */
export function getBossShieldBubblePos(
  bossX: number,
  bossY: number,
  bubble: Pick<BossShieldBubble, 'angle' | 'ringLayer' | 'groupIndex' | 'slot'>,
  ringRotation: number,
  profile?: BossShieldProfile,
  time = 0
): { x: number; y: number } {
  const p = profile;
  if (!p) {
    const a = bubble.angle + ringRotation;
    return {
      x: bossX + Math.cos(a) * BOSS_SHIELD_RING_RADIUS,
      y: bossY + Math.sin(a) * (BOSS_SHIELD_RING_RADIUS * 0.9),
    };
  }

  if (p.formation === 'figure_eight') {
    const t = bubble.angle + ringRotation;
    const sinT = Math.sin(t);
    const cosT = Math.cos(t);
    // Horizontal infinity / lemniscate path sweeping right across Pyrocore
    return {
      x: bossX + cosT * p.ringRadiusX,
      y: bossY + sinT * cosT * 2 * p.ringRadiusY + 26,
    };
  }

  if (p.formation === 'spiral_arms') {
    const sway = Math.sin(time * p.swaySpeed + (bubble.groupIndex === 0 ? 0 : Math.PI)) * p.swayAmp;
    const step = bubble.slot % 3;
    const baseRx = p.ringRadiusX + (step === 0 ? 12 : step === 1 ? 2 : -14);
    const baseRy = p.ringRadiusY + (step === 2 ? 12 : 0);
    const wave = Math.sin(time * p.pulseSpeed + bubble.slot * 0.9) * p.pulseAmp;
    const a = bubble.angle + sway * (0.45 + step * 0.35);
    return {
      x: bossX + Math.cos(a) * (baseRx + wave * 0.65),
      y: bossY + Math.sin(a) * (baseRy + wave * 0.45) + 12,
    };
  }

  const isInner = bubble.ringLayer === 'inner';
  const rxBase = isInner ? p.innerRadiusX : p.ringRadiusX;
  const ryBase = isInner ? p.innerRadiusY : p.ringRadiusY;

  let pulse = 0;
  if (p.pulseAmp > 0) {
    const phaseShift = p.formation === 'breathing_lobes' ? bubble.groupIndex * 1.45 : isInner ? Math.PI : 0;
    pulse = Math.sin(time * p.pulseSpeed + phaseShift) * p.pulseAmp;
  }

  let rot = isInner ? ringRotation * p.innerSpeedRatio : ringRotation;
  if (p.formation === 'front_arc' && p.swayAmp > 0) {
    rot = Math.sin(time * p.swaySpeed) * p.swayAmp;
  }

  const a = bubble.angle + rot;
  return {
    x: bossX + Math.cos(a) * (rxBase + pulse),
    y: bossY + Math.sin(a) * (ryBase + pulse * 0.86),
  };
}

/** Find the closest SOLID (non-phased) protective shield bubble colliding with a projectile. */
export function findBossShieldHit(
  px: number,
  py: number,
  projRadius: number,
  bossX: number,
  bossY: number,
  ringRotation: number,
  bubbles: BossShieldBubble[],
  profile?: BossShieldProfile,
  time = 0
): { bubble: BossShieldBubble; x: number; y: number } | null {
  let best: { bubble: BossShieldBubble; x: number; y: number; dist: number } | null = null;
  for (const bubble of bubbles) {
    if (isBossShieldBubblePhased(bubble, profile, time)) continue;
    const pos = getBossShieldBubblePos(bossX, bossY, bubble, ringRotation, profile, time);
    const dist = Math.hypot(px - pos.x, py - pos.y);
    const hitDist = bubble.radius + projRadius * 0.85;
    if (dist <= hitDist && (!best || dist < best.dist)) {
      best = { bubble, x: pos.x, y: pos.y, dist };
    }
  }
  return best ? { bubble: best.bubble, x: best.x, y: best.y } : null;
}

/** Calculate boss damage from a successful bubble clear. */
export function calculateBossDamage(clearedBubbleCount: number, isSpecialShot: boolean): number {
  if (!Number.isFinite(clearedBubbleCount) || clearedBubbleCount <= 0) return 0;
  const cleared = Math.floor(clearedBubbleCount);
  if (cleared <= 0) return 0;
  return isSpecialShot ? Math.max(2, Math.ceil(cleared / 4)) : Math.max(1, Math.ceil(cleared / 6));
}

/** Calculate direct-hit damage when shooting the boss inside the pure boss arena. */
export function computeBossArenaDamage(
  shotColor: BubbleColor,
  weakColor: BubbleColor,
  isSpecialShot: boolean
): { damage: number; isCritical: boolean; label: string } {
  if (isSpecialShot) {
    return { damage: 3, isCritical: true, label: 'SUPER HIT!' };
  }
  if (shotColor === weakColor) {
    return { damage: 2, isCritical: true, label: 'WEAK SPOT!' };
  }
  return { damage: 1, isCritical: false, label: '' };
}

/** Compute how many baby friends burst free from the boss belly at a given HP ratio. */
export function computeExpectedRescuedFromBoss(
  bossHealth: number,
  bossMaxHealth: number,
  rescueTarget: number
): number {
  if (!Number.isFinite(bossMaxHealth) || bossMaxHealth <= 0 || rescueTarget <= 0) return 0;
  const safeHp = Math.max(0, Math.min(bossMaxHealth, bossHealth));
  const progress = 1 - safeHp / bossMaxHealth;
  if (safeHp === 0) return rescueTarget;
  return Math.min(rescueTarget, Math.floor(progress * rescueTarget));
}

/** Compute a wall-bouncing aim trajectory that locks onto protective shield bubbles or the giant boss. */
export function computeBossArenaTrajectory(
  aimAngle: number,
  bossX: number = BOSS_ARENA_X,
  bossY: number = BOSS_ARENA_Y,
  bossRadius: number = BOSS_HIT_RADIUS,
  maxBounces = 2,
  maxSteps = 180,
  shieldCircles?: Array<{ x: number; y: number; radius: number }>
): { points: Array<{ x: number; y: number; bounceIndex: number }>; hitPoint: { x: number; y: number } | null } {
  const stepSize = 8;
  const minX = BOARD_LEFT + BUBBLE_RADIUS;
  const maxX = BOARD_RIGHT - BUBBLE_RADIUS;
  const ceilingY = BOARD_TOP + BUBBLE_RADIUS;

  let x = LAUNCHER_X;
  let y = LAUNCHER_Y;
  let vx = Math.cos(aimAngle) * stepSize;
  let vy = Math.sin(aimAngle) * stepSize;
  let bounceIndex = 0;
  const points: Array<{ x: number; y: number; bounceIndex: number }> = [{ x, y, bounceIndex }];

  for (let i = 0; i < maxSteps; i++) {
    x += vx;
    y += vy;
    if (x < minX) {
      x = minX + (minX - x);
      vx = -vx;
      bounceIndex++;
      if (bounceIndex > maxBounces) break;
    } else if (x > maxX) {
      x = maxX - (x - maxX);
      vx = -vx;
      bounceIndex++;
      if (bounceIndex > maxBounces) break;
    }
    if (shieldCircles && shieldCircles.length > 0) {
      for (const sc of shieldCircles) {
        if (Math.hypot(x - sc.x, y - sc.y) <= sc.radius + BUBBLE_RADIUS * 0.85) {
          points.push({ x, y, bounceIndex });
          return { points, hitPoint: { x: sc.x, y: sc.y } };
        }
      }
    }
    if (Math.hypot(x - bossX, y - bossY) <= bossRadius + BUBBLE_RADIUS * 0.65) {
      points.push({ x, y, bounceIndex });
      return { points, hitPoint: { x, y } };
    }
    if (y <= ceilingY) {
      points.push({ x, y: ceilingY, bounceIndex });
      return { points, hitPoint: null };
    }
    points.push({ x, y, bounceIndex });
  }
  return { points, hitPoint: null };
}

/** True once the boss has reached its configured shot interval. */
export function isBossAttackDue(shotsSinceLastAttack: number, attackEveryShots: number): boolean {
  if (!Number.isFinite(shotsSinceLastAttack) || !Number.isFinite(attackEveryShots)) return false;
  return shotsSinceLastAttack >= Math.max(1, Math.floor(attackEveryShots));
}

export type BossPhase = 1 | 2 | 3;

export interface BossAttackProfile {
  shotsRequired: number;
  frostTargets: number;
  warning: string;
}

/** Bosses become more dangerous at 66% and 33% health, without surprise damage. */
export function getBossPhase(currentHealth: number, maximumHealth: number): BossPhase {
  if (!Number.isFinite(currentHealth) || !Number.isFinite(maximumHealth) || maximumHealth <= 0) return 1;
  const ratio = Math.max(0, Math.min(1, currentHealth / maximumHealth));
  if (ratio <= 1 / 3) return 3;
  if (ratio <= 2 / 3) return 2;
  return 1;
}

/** Deterministic attack profile so difficulty can be tested and tuned. */
export function getBossAttackProfile(phase: BossPhase, baseInterval: number): BossAttackProfile {
  const safeInterval = Number.isFinite(baseInterval) ? Math.max(1, Math.floor(baseInterval)) : 3;
  if (phase === 3) {
    return { shotsRequired: Math.max(1, safeInterval - 1), frostTargets: 3, warning: 'ENRAGED BLIZZARD!' };
  }
  if (phase === 2) {
    return { shotsRequired: Math.max(1, safeInterval - 1), frostTargets: 2, warning: 'POWER SURGE!' };
  }
  return { shotsRequired: safeInterval, frostTargets: 1, warning: 'FROST CURSE!' };
}

/** Unique, data-driven ability identity for each original boss. These profiles
 * describe presentation/targeting intent and do not silently change board rules. */
export interface BossAbilityProfile {
  id: string;
  title: string;
  effect: 'burst' | 'fan' | 'chain' | 'rain' | 'freeze' | 'portal' | 'sweep' | 'slam' | 'pulse' | 'orbit';
  warning: string;
  visual: string;
  targetCount: number;
}

export const BOSS_ABILITY_PROFILES: Record<string, BossAbilityProfile> = {
  bubble_king: { id: 'rainbow_burst', title: 'Rainbow Bubble Burst', effect: 'burst', warning: 'RAINBOW CHARGE!', visual: 'rainbow-ring', targetCount: 3 },
  emberjaw: { id: 'molten_fan', title: 'Molten Fan', effect: 'fan', warning: 'MOLTEN BLAST!', visual: 'ember-cone', targetCount: 3 },
  voltix: { id: 'electric_chain', title: 'Electric Chain', effect: 'chain', warning: 'VOLTAGE SURGE!', visual: 'electric-arcs', targetCount: 4 },
  glopzilla: { id: 'toxic_cluster', title: 'Toxic Cluster', effect: 'rain', warning: 'TOXIC RAIN!', visual: 'goo-droplets', targetCount: 3 },
  cryonix: { id: 'frost_line', title: 'Frost Line', effect: 'freeze', warning: 'FROST LOCK!', visual: 'ice-shards', targetCount: 2 },
  voidmancer: { id: 'void_rift', title: 'Void Rift', effect: 'portal', warning: 'RIFT OPENING!', visual: 'dark-portal', targetCount: 2 },
  tentaclaw: { id: 'tentacle_sweep', title: 'Tentacle Sweep', effect: 'sweep', warning: 'TIDAL SWEEP!', visual: 'aqua-arc', targetCount: 3 },
  gravok: { id: 'gravity_slam', title: 'Gravity Slam', effect: 'slam', warning: 'GRAVITY DROP!', visual: 'amber-shockwave', targetCount: 1 },
  pyrocore: { id: 'reactor_pulse', title: 'Reactor Pulse', effect: 'pulse', warning: 'CORE OVERLOAD!', visual: 'magma-pulse', targetCount: 3 },
  nebulord: { id: 'galactic_orbit', title: 'Galactic Orbit', effect: 'orbit', warning: 'COSMIC ALIGNMENT!', visual: 'nebula-orbits', targetCount: 4 },
};

export function getBossAbilityProfile(personality: string): BossAbilityProfile | null {
  return BOSS_ABILITY_PROFILES[personality] ?? null;
}
