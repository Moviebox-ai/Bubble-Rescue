import { BOARD_LEFT, BOARD_RIGHT, BOARD_TOP, BUBBLE_RADIUS, LAUNCHER_X, LAUNCHER_Y } from './constants';
import type { BubbleColor } from './types';

export const BOSS_ARENA_X = LAUNCHER_X;
export const BOSS_ARENA_Y = 236;
export const BOSS_HIT_RADIUS = 94;
export const BOSS_DRAW_SIZE = 286;
export const BOSS_SHIELD_RING_RADIUS = BOSS_HIT_RADIUS + 34;
export const BOSS_SHIELD_BUBBLE_RADIUS = 19;

export interface BossShieldBubble {
  id: number;
  /** Slot angle around the boss center in radians (relative to ring rotation). */
  angle: number;
  color: BubbleColor;
  /** 1..maxSlots slot index so popped bubbles regenerate into open gaps. */
  slot: number;
  radius: number;
  /** 0..1 jiggle animation amplitude after hit or spawn. */
  wobble: number;
  /** True after absorbing a non-matching shot; next hit pops it cleanly. */
  cracked: boolean;
}

/** Number of protective shield bubbles orbiting each boss across levels 10..100. */
export function getBossShieldCount(levelNumber: number): number {
  if (!Number.isFinite(levelNumber) || levelNumber <= 30) return 6;
  if (levelNumber <= 70) return 7;
  return 8;
}

/** Create evenly spaced protective colored bubbles orbiting a boss. */
export function buildBossShieldBubbles(
  levelNumber: number,
  colors: BubbleColor[],
  startId = 1
): BossShieldBubble[] {
  const count = getBossShieldCount(levelNumber);
  const safeColors: BubbleColor[] = colors.length > 0 ? colors : ['red', 'blue', 'yellow', 'green'];
  const bubbles: BossShieldBubble[] = [];
  for (let i = 0; i < count; i++) {
    bubbles.push({
      id: startId + i,
      slot: i,
      angle: (i * Math.PI * 2) / count,
      color: safeColors[i % safeColors.length],
      radius: BOSS_SHIELD_BUBBLE_RADIUS,
      wobble: 0.35,
      cracked: false,
    });
  }
  return bubbles;
}

/** World position of a protective shield bubble orbiting around (bossX, bossY). */
export function getBossShieldBubblePos(
  bossX: number,
  bossY: number,
  bubble: Pick<BossShieldBubble, 'angle'>,
  ringRotation: number
): { x: number; y: number } {
  const a = bubble.angle + ringRotation;
  return {
    x: bossX + Math.cos(a) * BOSS_SHIELD_RING_RADIUS,
    y: bossY + Math.sin(a) * (BOSS_SHIELD_RING_RADIUS * 0.9),
  };
}

/** Find the closest protective shield bubble colliding with a point/projectile. */
export function findBossShieldHit(
  px: number,
  py: number,
  projRadius: number,
  bossX: number,
  bossY: number,
  ringRotation: number,
  bubbles: BossShieldBubble[]
): { bubble: BossShieldBubble; x: number; y: number } | null {
  let best: { bubble: BossShieldBubble; x: number; y: number; dist: number } | null = null;
  for (const bubble of bubbles) {
    const pos = getBossShieldBubblePos(bossX, bossY, bubble, ringRotation);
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
