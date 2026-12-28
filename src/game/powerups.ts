import { findMatchCluster, findRainbowMatches } from './bubble-engine';
import { cellKey, gridToPixel } from './collision';
import { BUBBLE_DIAMETER } from './constants';
import { BubbleCell, BubbleColor, GridCoord, SpecialBubbleType } from './types';

export const BOMB_BLAST_RADIUS = BUBBLE_DIAMETER * 2.15;
export const FIRE_BLAST_RADIUS = BUBBLE_DIAMETER * 2.45;
export const LIGHTNING_HALF_BAND = BUBBLE_DIAMETER * 0.72;

export interface AimImpactPreview {
  targets: GridCoord[];
  willMatch: boolean;
  blastRadius: number | null;
  lightningColumnX: number | null;
}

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
    const maxDist = BOMB_BLAST_RADIUS;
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
    const halfBand = LIGHTNING_HALF_BAND;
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
  const maxDist = FIRE_BLAST_RADIUS;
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

/**
 * Pure non-mutating preview of which cells will pop or be affected when aiming at `snap`.
 */
export function previewAimImpactTargets(
  snap: GridCoord | null,
  color: BubbleColor,
  special: SpecialBubbleType | null,
  grid: Map<string, BubbleCell>
): AimImpactPreview {
  if (!snap) {
    return { targets: [], willMatch: false, blastRadius: null, lightningColumnX: null };
  }

  if (special) {
    const { targets } = resolveSpecialPowerUpTargets(special, snap, grid);
    const impactPos = gridToPixel(snap.row, snap.col);
    return {
      targets: targets.map((c) => ({ row: c.row, col: c.col })),
      willMatch: targets.length > 0,
      blastRadius:
        special === 'bomb'
          ? BOMB_BLAST_RADIUS
          : special === 'fire'
          ? FIRE_BLAST_RADIUS
          : null,
      lightningColumnX: special === 'lightning' ? impactPos.x : null,
    };
  }

  const key = cellKey(snap.row, snap.col);
  if (grid.has(key)) {
    return { targets: [], willMatch: false, blastRadius: null, lightningColumnX: null };
  }

  // Clone map reference and insert a virtual bubble so callers' live grid stays untouched.
  const virtualGrid = new Map(grid);
  virtualGrid.set(key, {
    id: -1,
    row: snap.row,
    col: snap.col,
    color,
  });
  const cluster = findMatchCluster(virtualGrid, snap, color);
  if (cluster.length >= 3) {
    return {
      targets: cluster
        .filter((c) => c.id !== -1)
        .map((c) => ({ row: c.row, col: c.col })),
      willMatch: true,
      blastRadius: null,
      lightningColumnX: null,
    };
  }

  return { targets: [], willMatch: false, blastRadius: null, lightningColumnX: null };
}

export const EXTRA_MOVES_AMOUNT = 5;
export const AIM_BOOSTER_SHOTS = 3;
export const AIM_BOOSTER_MAX_BOUNCES = 3;
export const AIM_BOOSTER_MAX_STEPS = 290;
export const DEFAULT_AIM_MAX_BOUNCES = 1;
export const DEFAULT_AIM_MAX_STEPS = 165;
