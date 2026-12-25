import { cellKey, getNeighbors, gridToPixel, isValidCell } from './collision';
import { DANGER_LINE_Y } from './constants';
import { AnimalId, BubbleCell, BubbleColor, GridCoord } from './types';

/**
 * BFS connected component of matching colors starting at `start`.
 */
export function findMatchCluster(
  grid: Map<string, BubbleCell>,
  start: GridCoord,
  matchColor: BubbleColor
): BubbleCell[] {
  const startCell = grid.get(cellKey(start.row, start.col));
  if (!startCell) return [];

  const visited = new Set<string>();
  const queue: GridCoord[] = [start];
  const matched: BubbleCell[] = [];
  visited.add(cellKey(start.row, start.col));

  while (queue.length > 0) {
    const curr = queue.shift()!;
    const cell = grid.get(cellKey(curr.row, curr.col));
    if (!cell) continue;
    if (cell.color !== matchColor) continue;

    matched.push(cell);

    for (const n of getNeighbors(curr.row, curr.col)) {
      const k = cellKey(n.row, n.col);
      if (visited.has(k)) continue;
      visited.add(k);
      const neighborCell = grid.get(k);
      if (neighborCell && neighborCell.color === matchColor) {
        queue.push(n);
      }
    }
  }

  return matched;
}

/**
 * Rainbow wildcard matches the largest connected same-color group(s) among adjacent bubbles!
 */
export function findRainbowMatches(
  grid: Map<string, BubbleCell>,
  origin: GridCoord
): BubbleCell[] {
  const originCell = grid.get(cellKey(origin.row, origin.col));
  const neighbors = getNeighbors(origin.row, origin.col);
  const adjacentColors = new Set<BubbleColor>();

  for (const n of neighbors) {
    const nc = grid.get(cellKey(n.row, n.col));
    if (nc) adjacentColors.add(nc.color);
  }

  const uniqueMatched = new Map<string, BubbleCell>();
  if (originCell) {
    uniqueMatched.set(cellKey(origin.row, origin.col), originCell);
  }

  for (const color of adjacentColors) {
    for (const n of neighbors) {
      const nc = grid.get(cellKey(n.row, n.col));
      if (nc && nc.color === color) {
        const cluster = findMatchCluster(grid, n, color);
        if (cluster.length >= 2 || adjacentColors.size === 1) {
          for (const item of cluster) {
            uniqueMatched.set(cellKey(item.row, item.col), item);
          }
        }
      }
    }
  }

  // Fallback: if rainbow only touches singletons, pop all immediate neighbors too
  if (uniqueMatched.size <= 1) {
    for (const n of neighbors) {
      const nc = grid.get(cellKey(n.row, n.col));
      if (nc) uniqueMatched.set(cellKey(nc.row, nc.col), nc);
    }
  }

  return Array.from(uniqueMatched.values());
}

/**
 * Connected components from row 0 ceiling: any bubble NOT reachable from the ceiling floats & falls!
 */
export function findFloatingBubbles(grid: Map<string, BubbleCell>): BubbleCell[] {
  const anchored = new Set<string>();
  const queue: GridCoord[] = [];

  for (const cell of grid.values()) {
    if (cell.row === 0) {
      const k = cellKey(cell.row, cell.col);
      anchored.add(k);
      queue.push({ row: cell.row, col: cell.col });
    }
  }

  while (queue.length > 0) {
    const curr = queue.shift()!;
    for (const n of getNeighbors(curr.row, curr.col)) {
      const k = cellKey(n.row, n.col);
      if (anchored.has(k)) continue;
      if (grid.has(k)) {
        anchored.add(k);
        queue.push(n);
      }
    }
  }

  const floating: BubbleCell[] = [];
  for (const [k, cell] of grid.entries()) {
    if (!anchored.has(k)) {
      floating.push(cell);
    }
  }

  return floating;
}

/**
 * Pick a smart next color from colors currently remaining on the board (so player never gets dead colors).
 */
export function getAvailableBoardColors(
  grid: Map<string, BubbleCell>,
  fallbackColors: BubbleColor[]
): BubbleColor[] {
  const present = new Set<BubbleColor>();
  for (const cell of grid.values()) {
    present.add(cell.color);
  }
  return present.size > 0 ? Array.from(present) : [...fallbackColors];
}

export function pickRandomColor(
  colors: BubbleColor[],
  rng: () => number = Math.random
): BubbleColor {
  if (colors.length === 0) return 'red';
  return colors[Math.floor(rng() * colors.length) % colors.length];
}

/**
 * Check whether any bubble crossed the danger line near the launcher.
 */
export function hasBubbleCrossedDangerLine(grid: Map<string, BubbleCell>): boolean {
  for (const cell of grid.values()) {
    const pos = gridToPixel(cell.row, cell.col);
    if (pos.y >= DANGER_LINE_Y) return true;
  }
  return false;
}

/**
 * Collect all remaining trapped animals on the board.
 */
export function getRemainingAnimals(grid: Map<string, BubbleCell>): AnimalId[] {
  const list: AnimalId[] = [];
  for (const cell of grid.values()) {
    if (cell.animal) list.push(cell.animal);
  }
  return list;
}

/**
 * Pure scoring formula for a turn.
 */
export function calculateShotScore(
  poppedCount: number,
  droppedCount: number,
  rescuedCount: number,
  combo: number
): number {
  const multiplier = 1 + Math.min(combo, 8) * 0.25;
  const base = poppedCount * 50 + droppedCount * 90 + rescuedCount * 250;
  return Math.round(base * multiplier);
}

/**
 * Calculate 1-3 star rating from final score & thresholds.
 */
export function calculateStars(
  score: number,
  thresholds: [number, number, number]
): number {
  if (score >= thresholds[2]) return 3;
  if (score >= thresholds[1]) return 2;
  if (score >= thresholds[0]) return 1;
  return 1; // Clearing all targets guarantees at least 1 star
}

/**
 * Evaluate end-of-shot win/loss outcome.
 */
export function evaluateBoardOutcome(params: {
  remainingRescueCount: number;
  movesLeft: number;
  dangerLineCrossed: boolean;
  totalRemainingBubbles: number;
}): 'playing' | 'victory' | 'gameover' {
  if (params.remainingRescueCount <= 0 || params.totalRemainingBubbles <= 0) {
    return 'victory';
  }
  if (params.dangerLineCrossed || params.movesLeft <= 0) {
    return 'gameover';
  }
  return 'playing';
}

/**
 * Apply frost damage or pop removal to a list of cells.
 * Returns { popped, cracked } so the engine can update the grid cleanly.
 */
export function applyClearToCells(
  grid: Map<string, BubbleCell>,
  cells: BubbleCell[],
  ignoreFrost = false
): { popped: BubbleCell[]; cracked: BubbleCell[] } {
  const popped: BubbleCell[] = [];
  const cracked: BubbleCell[] = [];
  const seen = new Set<string>();

  for (const cell of cells) {
    const k = cellKey(cell.row, cell.col);
    if (seen.has(k)) continue;
    seen.add(k);
    if (!isValidCell(cell.row, cell.col)) continue;
    const live = grid.get(k);
    if (!live) continue;

    if (live.frost && !ignoreFrost) {
      live.frost = false;
      cracked.push(live);
    } else {
      grid.delete(k);
      popped.push(live);
    }
  }

  return { popped, cracked };
}
