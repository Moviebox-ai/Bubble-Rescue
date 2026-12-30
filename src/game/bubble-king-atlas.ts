import { spriteAssetUrl } from './constants';

export type BubbleKingAnimationId = 'idle' | 'attack' | 'damage' | 'special' | 'death';

export interface BubbleKingFrameRect {
  index: number;
  col: number;
  row: number;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  pivotX: number;
  pivotY: number;
}

export interface BubbleKingSheetSpec {
  id: BubbleKingAnimationId;
  label: string;
  shortLabel: string;
  fileUrl: string;
  fileName: string;
  sheetWidth: number;
  sheetHeight: number;
  frameWidth: number;
  frameHeight: number;
  columns: number;
  rows: number;
  frameCount: number;
  defaultFps: number;
  loop: boolean;
  pivotY: number;
  accentHex: string;
  description: string;
  frameNotes: string[];
}

export const BUBBLE_KING_HERO_URL = spriteAssetUrl('bubble-king-hero.webp');
export const BUBBLE_KING_ATLAS_JSON_URL = spriteAssetUrl('bubble-king-atlas.json');

export const BUBBLE_KING_SHEETS: BubbleKingSheetSpec[] = [
  {
    id: 'idle',
    label: 'Sprite Sheet 1 – Idle',
    shortLabel: 'Idle',
    fileUrl: spriteAssetUrl('bubble-king-idle.webp'),
    fileName: 'bubble-king-idle.webp',
    sheetWidth: 1536,
    sheetHeight: 1024,
    frameWidth: 512,
    frameHeight: 512,
    columns: 3,
    rows: 2,
    frameCount: 6,
    defaultFps: 6,
    loop: true,
    pivotY: 0.5,
    accentHex: '#9D5BFF',
    description: 'Floating up and down, jelly belly bounce, blinking eyes, drifting cape, and evil laugh.',
    frameNotes: [
      'Neutral grin',
      'Bob up · cape left',
      'Half blink chuckle',
      'Closed-eye bounce',
      'Squash · cape right',
      'Evil laugh + bubbles',
    ],
  },
  {
    id: 'attack',
    label: 'Sprite Sheet 2 – Attack',
    shortLabel: 'Attack',
    fileUrl: spriteAssetUrl('bubble-king-attack.webp'),
    fileName: 'bubble-king-attack.webp',
    sheetWidth: 1536,
    sheetHeight: 1024,
    frameWidth: 512,
    frameHeight: 512,
    columns: 3,
    rows: 2,
    frameCount: 6,
    defaultFps: 8,
    loop: true,
    pivotY: 0.94,
    accentHex: '#FF4D6D',
    description: 'Raises both fists, roars wide, charges a glowing purple orb, and blasts magic bubbles.',
    frameNotes: [
      'Wind-up snarl',
      'Fists raised roar',
      'Purple orb charge',
      'Lightning surge',
      'Bubble volley blast',
      'Follow-through rings',
    ],
  },
  {
    id: 'damage',
    label: 'Sprite Sheet 3 – Damage',
    shortLabel: 'Damage',
    fileUrl: spriteAssetUrl('bubble-king-damage.webp'),
    fileName: 'bubble-king-damage.webp',
    sheetWidth: 1536,
    sheetHeight: 1024,
    frameWidth: 512,
    frameHeight: 512,
    columns: 3,
    rows: 2,
    frameCount: 6,
    defaultFps: 8,
    loop: true,
    pivotY: 0.94,
    accentHex: '#FF7043',
    description: 'Squash-and-stretch impact, crimson hit flash, shaking eyes, and bursting belly bubbles.',
    frameNotes: [
      'Impact red rim',
      'Squash hit flash',
      'Stretch burst pop',
      'Pink-red wobble',
      'Dizzy recovery',
      'Angry shake-off',
    ],
  },
  {
    id: 'special',
    label: 'Sprite Sheet 4 – Special Attack',
    shortLabel: 'Special',
    fileUrl: spriteAssetUrl('bubble-king-special.webp'),
    fileName: 'bubble-king-special.webp',
    sheetWidth: 1536,
    sheetHeight: 1024,
    frameWidth: 512,
    frameHeight: 512,
    columns: 3,
    rows: 2,
    frameCount: 6,
    defaultFps: 7,
    loop: true,
    pivotY: 0.94,
    accentHex: '#28D9D0',
    description: 'Grows giant, conjures a massive rainbow bubble, and unleashes a prismatic shockwave.',
    frameNotes: [
      'Lightning inflate',
      'Rainbow orb summon',
      'Giant lift charge',
      'Prismatic pulse',
      'Shockwave burst',
      'Rainbow shards',
    ],
  },
  {
    id: 'death',
    label: 'Sprite Sheet 5 – Death',
    shortLabel: 'Death',
    fileUrl: spriteAssetUrl('bubble-king-death.webp'),
    fileName: 'bubble-king-death.webp',
    sheetWidth: 1536,
    sheetHeight: 1024,
    frameWidth: 512,
    frameHeight: 512,
    columns: 3,
    rows: 2,
    frameCount: 6,
    defaultFps: 6,
    loop: false,
    pivotY: 0.94,
    accentHex: '#F6B91A',
    description: 'Violent shaking, crown tumbling off, blazing energy cracks, bubble burst, and fade-out.',
    frameNotes: [
      'Dizzy violent shake',
      'Crown pops off',
      'Blazing cracks',
      'Bubble explosion',
      'Ghost ring fade',
      'Sparkle vanish',
    ],
  },
];

export const BUBBLE_KING_SHEET_MAP: Record<BubbleKingAnimationId, BubbleKingSheetSpec> = {
  idle: BUBBLE_KING_SHEETS[0],
  attack: BUBBLE_KING_SHEETS[1],
  damage: BUBBLE_KING_SHEETS[2],
  special: BUBBLE_KING_SHEETS[3],
  death: BUBBLE_KING_SHEETS[4],
};

/** Clamp playback speed into a safe, smooth animation range. */
export function clampSpriteFps(fps: number): number {
  if (!Number.isFinite(fps)) return 6;
  return Math.max(1, Math.min(24, Math.round(fps)));
}

/** Return the exact pixel source rectangle for a given animation frame. */
export function getBubbleKingFrameRect(
  animId: BubbleKingAnimationId,
  frameIndex: number
): BubbleKingFrameRect {
  const sheet = BUBBLE_KING_SHEET_MAP[animId];
  const safeIndex = Math.max(
    0,
    Math.min(sheet.frameCount - 1, Math.floor(Number.isFinite(frameIndex) ? frameIndex : 0))
  );
  const col = safeIndex % sheet.columns;
  const row = Math.floor(safeIndex / sheet.columns);
  return {
    index: safeIndex,
    col,
    row,
    sx: col * sheet.frameWidth,
    sy: row * sheet.frameHeight,
    sw: sheet.frameWidth,
    sh: sheet.frameHeight,
    pivotX: 0.5,
    pivotY: sheet.pivotY,
  };
}

/** Advance sprite animation time deterministically, honoring loop flags. */
export function advanceAnimationTime(
  animId: BubbleKingAnimationId,
  currentTimeSec: number,
  dtSec: number,
  fpsOverride?: number
): { nextTime: number; frameIndex: number; finished: boolean } {
  const sheet = BUBBLE_KING_SHEET_MAP[animId];
  const fps = clampSpriteFps(fpsOverride ?? sheet.defaultFps);
  const duration = sheet.frameCount / fps;
  const safeCurrent = Math.max(0, Number.isFinite(currentTimeSec) ? currentTimeSec : 0);
  const safeDt = Math.max(0, Number.isFinite(dtSec) ? dtSec : 0);
  const rawNext = safeCurrent + safeDt;

  if (sheet.loop) {
    const wrapped = rawNext % duration;
    const frameIndex = Math.min(sheet.frameCount - 1, Math.floor(wrapped * fps));
    return { nextTime: wrapped, frameIndex, finished: false };
  }

  if (rawNext >= duration) {
    return { nextTime: duration, frameIndex: sheet.frameCount - 1, finished: true };
  }
  const frameIndex = Math.min(sheet.frameCount - 1, Math.floor(rawNext * fps));
  return { nextTime: rawNext, frameIndex, finished: false };
}

/** Validate that a sprite sheet grid has identical frame sizes, fits its sheet, and never overlaps. */
export function validateSpriteSheetGrid(sheet: BubbleKingSheetSpec): {
  valid: boolean;
  reason?: string;
} {
  if (sheet.columns < 1 || sheet.rows < 1 || sheet.frameCount < 1) {
    return { valid: false, reason: 'Grid dimensions must be positive' };
  }
  if (sheet.frameCount > sheet.columns * sheet.rows) {
    return { valid: false, reason: 'Frame count exceeds grid capacity' };
  }
  if (sheet.columns * sheet.frameWidth !== sheet.sheetWidth) {
    return { valid: false, reason: 'Sheet width does not match columns * frameWidth' };
  }
  if (sheet.rows * sheet.frameHeight !== sheet.sheetHeight) {
    return { valid: false, reason: 'Sheet height does not match rows * frameHeight' };
  }
  const seen = new Set<string>();
  for (let i = 0; i < sheet.frameCount; i++) {
    const rect = getBubbleKingFrameRect(sheet.id, i);
    const key = `${rect.sx}:${rect.sy}`;
    if (seen.has(key)) return { valid: false, reason: `Overlapping frame rect at ${key}` };
    seen.add(key);
    if (rect.sx + rect.sw > sheet.sheetWidth || rect.sy + rect.sh > sheet.sheetHeight) {
      return { valid: false, reason: `Frame ${i} exceeds sheet bounds` };
    }
  }
  return { valid: true };
}
