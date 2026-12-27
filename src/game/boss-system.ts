/** Calculate boss damage from a successful bubble clear. */
export function calculateBossDamage(clearedBubbleCount: number, isSpecialShot: boolean): number {
  if (!Number.isFinite(clearedBubbleCount) || clearedBubbleCount <= 0) return 0;
  const cleared = Math.floor(clearedBubbleCount);
  if (cleared <= 0) return 0;
  return isSpecialShot ? Math.max(2, Math.ceil(cleared / 4)) : Math.max(1, Math.ceil(cleared / 6));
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
