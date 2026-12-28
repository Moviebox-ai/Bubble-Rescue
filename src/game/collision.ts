import {
  BOARD_LEFT,
  BOARD_RIGHT,
  BOARD_TOP,
  BUBBLE_DIAMETER,
  BUBBLE_RADIUS,
  GRID_COLS_EVEN,
  GRID_COLS_ODD,
  LAUNCHER_X,
  LAUNCHER_Y,
  MAX_VISIBLE_ROWS,
  MIN_AIM_ANGLE_RAD,
  ROW_HEIGHT,
} from './constants';
import { BubbleCell, GridCoord } from './types';

export function getRowCols(row: number): number {
  return row % 2 === 0 ? GRID_COLS_EVEN : GRID_COLS_ODD;
}

export function isValidCell(row: number, col: number): boolean {
  if (row < 0 || row >= MAX_VISIBLE_ROWS) return false;
  const maxCols = getRowCols(row);
  return col >= 0 && col < maxCols;
}

export function cellKey(row: number, col: number): string {
  return `${row},${col}`;
}

export function gridToPixel(row: number, col: number): { x: number; y: number } {
  const isOdd = row % 2 === 1;
  const x = BOARD_LEFT + BUBBLE_RADIUS + (isOdd ? BUBBLE_RADIUS : 0) + col * BUBBLE_DIAMETER;
  const y = BOARD_TOP + BUBBLE_RADIUS + row * ROW_HEIGHT;
  return { x, y };
}

export function getNeighbors(row: number, col: number): GridCoord[] {
  const isOdd = row % 2 === 1;
  const deltas: Array<[number, number]> = isOdd
    ? [
        [0, -1],
        [0, 1],
        [-1, 0],
        [-1, 1],
        [1, 0],
        [1, 1],
      ]
    : [
        [0, -1],
        [0, 1],
        [-1, -1],
        [-1, 0],
        [1, -1],
        [1, 0],
      ];

  const results: GridCoord[] = [];
  for (const [dr, dc] of deltas) {
    const nr = row + dr;
    const nc = col + dc;
    if (isValidCell(nr, nc)) {
      results.push({ row: nr, col: nc });
    }
  }
  return results;
}

/**
 * Clamp aim angle so player always shoots upward with a safe horizontal bounce limit.
 */
export function clampAimAngle(targetX: number, targetY: number): number {
  const dx = targetX - LAUNCHER_X;
  const dy = targetY - LAUNCHER_Y;
  // Screen Y points down; shooting upward means angle in [-PI + min, -min]
  let angle = Math.atan2(dy, dx);
  if (angle > 0) {
    angle = dx >= 0 ? -MIN_AIM_ANGLE_RAD : -Math.PI + MIN_AIM_ANGLE_RAD;
  } else {
    if (angle > -MIN_AIM_ANGLE_RAD) angle = -MIN_AIM_ANGLE_RAD;
    if (angle < -Math.PI + MIN_AIM_ANGLE_RAD) angle = -Math.PI + MIN_AIM_ANGLE_RAD;
  }
  return angle;
}

/** Keep the aiming preview and live projectile collision in sync. */
export const BUBBLE_COLLISION_FACTOR = 0.86;

export interface AimPoint {
  x: number;
  y: number;
}

export interface TrajectoryResult {
  points: AimPoint[];
  hitCoord: GridCoord | null;
  snapCoord: GridCoord | null;
}

/**
 * Find the closest empty valid cell to a world point (preferring cells near occupied bubbles or ceiling).
 */
export function findBestSnapCell(
  x: number,
  y: number,
  grid: Map<string, BubbleCell>
): GridCoord | null {
  const approxRow = Math.round((y - BOARD_TOP - BUBBLE_RADIUS) / ROW_HEIGHT);
  let bestAnchored: GridCoord | null = null;
  let bestAnchoredDistSq = Infinity;
  let bestFallback: GridCoord | null = null;
  let bestFallbackDistSq = Infinity;

  const minR = Math.max(0, approxRow - 2);
  const maxR = Math.min(MAX_VISIBLE_ROWS - 1, approxRow + 2);

  for (let r = minR; r <= maxR; r++) {
    const cols = getRowCols(r);
    for (let c = 0; c < cols; c++) {
      if (grid.has(cellKey(r, c))) continue;
      const pos = gridToPixel(r, c);
      const dx = pos.x - x;
      const dy = pos.y - y;
      const distSq = dx * dx + dy * dy;

      if (distSq < bestFallbackDistSq) {
        bestFallbackDistSq = distSq;
        bestFallback = { row: r, col: c };
      }

      const isAnchored =
        r === 0 || getNeighbors(r, c).some((n) => grid.has(cellKey(n.row, n.col)));
      if (isAnchored && distSq < bestAnchoredDistSq) {
        bestAnchoredDistSq = distSq;
        bestAnchored = { row: r, col: c };
      }
    }
  }

  return bestAnchored ?? bestFallback;
}

/**
 * Check if a projectile center collides with any occupied bubble in the grid.
 */
export function findBubbleCollision(
  x: number,
  y: number,
  grid: Map<string, BubbleCell>,
  collisionFactor = 0.88
): BubbleCell | null {
  const threshold = BUBBLE_DIAMETER * collisionFactor;
  const thresholdSq = threshold * threshold;
  let closest: BubbleCell | null = null;
  let closestDistSq = Infinity;

  for (const bubble of grid.values()) {
    const pos = gridToPixel(bubble.row, bubble.col);
    const dx = pos.x - x;
    const dy = pos.y - y;
    const distSq = dx * dx + dy * dy;
    if (distSq <= thresholdSq && distSq < closestDistSq) {
      closestDistSq = distSq;
      closest = bubble;
    }
  }

  return closest;
}

/**
 * Step a ray from the launcher reflecting off the left/right walls to render the aiming guide.
 */
export function computeAimTrajectory(
  angleRad: number,
  grid: Map<string, BubbleCell>,
  maxBounces = 1,
  maxSteps = 170
): TrajectoryResult {
  const points: AimPoint[] = [{ x: LAUNCHER_X, y: LAUNCHER_Y }];
  let x = LAUNCHER_X;
  let y = LAUNCHER_Y;
  const stepSize = 6;
  let vx = Math.cos(angleRad) * stepSize;
  let vy = Math.sin(angleRad) * stepSize;
  let bounces = 0;
  const minX = BOARD_LEFT + BUBBLE_RADIUS;
  const maxX = BOARD_RIGHT - BUBBLE_RADIUS;
  const ceilingY = BOARD_TOP + BUBBLE_RADIUS;

  for (let i = 0; i < maxSteps; i++) {
    x += vx;
    y += vy;

    if (x < minX) {
      x = minX + (minX - x);
      vx = -vx;
      bounces++;
      points.push({ x, y });
      if (bounces > maxBounces) break;
    } else if (x > maxX) {
      x = maxX - (x - maxX);
      vx = -vx;
      bounces++;
      points.push({ x, y });
      if (bounces > maxBounces) break;
    }

    if (i % 3 === 0) {
      points.push({ x, y });
    }

    const hit = findBubbleCollision(x, y, grid, BUBBLE_COLLISION_FACTOR);
    if (hit) {
      points.push({ x, y });
      return {
        points,
        hitCoord: { row: hit.row, col: hit.col },
        snapCoord: findBestSnapCell(x, y, grid),
      };
    }

    if (y <= ceilingY) {
      y = ceilingY;
      points.push({ x, y });
      return {
        points,
        hitCoord: null,
        snapCoord: findBestSnapCell(x, y, grid),
      };
    }
  }

  return { points, hitCoord: null, snapCoord: null };
}
