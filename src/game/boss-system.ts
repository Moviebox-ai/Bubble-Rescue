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
