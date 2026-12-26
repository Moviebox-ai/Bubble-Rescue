import { ANIMALS } from './constants';
import { gridToPixel } from './collision';
import { AnimalId, BubbleCell, RescuedAnimalAnim } from './types';

export interface RescueEvent {
  animal: AnimalId;
  x: number;
  y: number;
}

/**
 * Extract rescued animal events from popped or dropped bubbles.
 * Animals are ONLY rescued when their containing rescue bubble is actually cleared.
 */
export function collectRescueEvents(clearedCells: BubbleCell[]): RescueEvent[] {
  const events: RescueEvent[] = [];
  for (const cell of clearedCells) {
    if (cell.animal) {
      const pos = gridToPixel(cell.row, cell.col);
      events.push({ animal: cell.animal, x: pos.x, y: pos.y });
    }
  }
  return events;
}

/**
 * Build animated celebration trajectories flying rescued baby animals gently toward the rescue basket HUD area.
 */
export function createRescueAnimations(
  events: RescueEvent[],
  targetX: number,
  targetY: number
): RescuedAnimalAnim[] {
  return events.map((ev, idx) => ({
    animal: ev.animal,
    startX: ev.x,
    startY: ev.y,
    x: ev.x,
    y: ev.y,
    targetX: targetX + (idx % 3 - 1) * 14,
    targetY,
    t: -idx * 0.08, // Stagger slightly when rescuing multiple friends at once
    duration: 1.05,
    scale: 1,
  }));
}

export function getAnimalName(id: AnimalId): string {
  return ANIMALS.find((a) => a.id === id)?.name ?? 'Friend';
}


export interface RescueEventBonus {
  bonusScore: number;
  title: string;
  color: string;
}

/**
 * Award a one-shot celebration bonus for rescuing multiple friends together.
 * A single rescue keeps the normal scoring path unchanged.
 */
export function getRescueEventBonus(rescuedCount: number): RescueEventBonus {
  if (!Number.isFinite(rescuedCount) || rescuedCount < 2) {
    return { bonusScore: 0, title: '', color: '#FFE46B' };
  }
  if (rescuedCount >= 3) {
    return { bonusScore: 500, title: 'GOLDEN RESCUE!', color: '#FFD700' };
  }
  return { bonusScore: 250, title: 'RESCUE RALLY!', color: '#FFE46B' };
}
