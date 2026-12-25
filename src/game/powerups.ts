import { findRainbowMatches } from './bubble-engine';
import { cellKey, gridToPixel } from './collision';
import { BUBBLE_DIAMETER } from './constants';
import { BubbleCell, GridCoord, SpecialBubbleType } from './types';

/**
 * Pure blast target selection for special projectile power-ups.
 */
export function resolveSpecialPowerUpTargets(
  special: SpecialBubbleType,
  impact: GridCoord,
  grid: Map<string, BubbleCell>
): { targets: BubbleCell[]; ignoreFrost: boolean } {
  const impactPos = gridToPixel(impact.row, impact.col);

  if (special === 'rainbow') {
    const matched = findRainbowMatches(grid, impact);
    return { targets: matched, ignoreFrost: false };
  }

  if (special === 'bomb') {
    // Radius ~2.15 bubbles around impact
    const maxDist = BUBBLE_DIAMETER * 2.15;
    const maxDistSq = maxDist * maxDist;
    const targets: BubbleCell[] = [];
    for (const cell of grid.values()) {
      const pos = gridToPixel(cell.row, cell.col);
      const dx = pos.x - impactPos.x;
      const dy = pos.y - impactPos.y;
      if (dx * dx + dy * dy <= maxDistSq) {
        targets.push(cell);
      }
    }
    return { targets, ignoreFrost: true };
  }

  if (special === 'lightning') {
    // Clears a vertical bolt path spanning ~1.1 bubble diameter width across all rows
    const halfBand = BUBBLE_DIAMETER * 0.72;
    const targets: BubbleCell[] = [];
    for (const cell of grid.values()) {
      const pos = gridToPixel(cell.row, cell.col);
      if (Math.abs(pos.x - impactPos.x) <= halfBand) {
        targets.push(cell);
      }
    }
    return { targets, ignoreFrost: true };
  }

  // Fire bubble: explodes a blazing wide cluster (slightly wider than bomb + melts all frost)
  const maxDist = BUBBLE_DIAMETER * 2.45;
  const maxDistSq = maxDist * maxDist;
  const targets: BubbleCell[] = [];
  for (const cell of grid.values()) {
    const pos = gridToPixel(cell.row, cell.col);
    const dx = pos.x - impactPos.x;
    const dy = pos.y - impactPos.y;
    if (dx * dx + dy * dy <= maxDistSq) {
      targets.push(cell);
    }
  }
  const impactCell = grid.get(cellKey(impact.row, impact.col));
  if (impactCell && !targets.includes(impactCell)) {
    targets.push(impactCell);
  }
  return { targets, ignoreFrost: true };
}

export const EXTRA_MOVES_AMOUNT = 5;
export const AIM_BOOSTER_SHOTS = 3;
export const AIM_BOOSTER_MAX_BOUNCES = 3;
export const AIM_BOOSTER_MAX_STEPS = 290;
export const DEFAULT_AIM_MAX_BOUNCES = 1;
export const DEFAULT_AIM_MAX_STEPS = 165;
