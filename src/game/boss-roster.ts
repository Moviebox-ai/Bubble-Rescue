import { spriteAssetUrl, TOTAL_LEVELS } from './constants';
import { BossOrnamentStyle, EXTENDED_BOSS_BY_LEVEL } from './boss-roster-extended';
import type { WorldId } from './types';

export type BossPersonalityId =
  | 'bubble_king'
  | 'emberjaw'
  | 'voltix'
  | 'glopzilla'
  | 'cryonix'
  | 'voidmancer'
  | 'tentaclaw'
  | 'gravok'
  | 'pyrocore'
  | 'nebulord';

export interface BossAnimationAssetSpec {
  state:
    | 'IDLE'
    | 'HIT'
    | 'HEAVY_HIT'
    | 'ATTACK'
    | 'SPECIAL_ATTACK'
    | 'CRITICAL_DAMAGE'
    | 'DEATH';
  frameCount: number;
  minFramePx: number;
  file: string | null;
  mode: 'sprite-sheet' | 'procedural-rig';
}

export interface BossRosterEntry {
  id: string;
  name: string;
  icon: string;
  level: number;
  zone: string;
  worldId: WorldId;
  theme: string;
  colorPalette: string;
  personality: BossPersonalityId;
  specialAttack: string;
  abilityWarning?: string;
  defenseName?: string;
  hitReactionType: string;
  characterImageFile: string;
  characterImageUrl: string;
  portraitFilter?: string;
  ornament?: BossOrnamentStyle;
  accentHex: string;
  barGradient: string;
  barBackground: string;
  healthConfig: {
    baseHealth: number;
    attackEveryShots: number;
    phaseThresholds: [number, number]; // Aggressive <= 0.70, Angry <= 0.40
    criticalThreshold: number; // Critical <= 0.20
  };
  cinematicIntro?: boolean;
  animations: BossAnimationAssetSpec[];
}

function buildAnimationSpec(
  bossId: string,
  hasBubbleKingSheets: boolean
): BossAnimationAssetSpec[] {
  if (hasBubbleKingSheets) {
    return [
      { state: 'IDLE', frameCount: 8, minFramePx: 512, file: 'src/assets/sprites/bubble-king-idle.webp', mode: 'sprite-sheet' },
      { state: 'HIT', frameCount: 6, minFramePx: 512, file: 'src/assets/sprites/bubble-king-damage.webp', mode: 'sprite-sheet' },
      { state: 'HEAVY_HIT', frameCount: 6, minFramePx: 512, file: 'src/assets/sprites/bubble-king-damage.webp', mode: 'sprite-sheet' },
      { state: 'ATTACK', frameCount: 8, minFramePx: 512, file: 'src/assets/sprites/bubble-king-attack.webp', mode: 'sprite-sheet' },
      { state: 'SPECIAL_ATTACK', frameCount: 8, minFramePx: 512, file: 'src/assets/sprites/bubble-king-special.webp', mode: 'sprite-sheet' },
      { state: 'CRITICAL_DAMAGE', frameCount: 6, minFramePx: 512, file: 'src/assets/sprites/bubble-king-damage.webp', mode: 'sprite-sheet' },
      { state: 'DEATH', frameCount: 8, minFramePx: 512, file: 'src/assets/sprites/bubble-king-death.webp', mode: 'sprite-sheet' },
    ];
  }
  const slug = bossId;
  return [
    { state: 'IDLE', frameCount: 8, minFramePx: 512, file: `src/assets/sprites/${slug}.webp`, mode: 'procedural-rig' },
    { state: 'HIT', frameCount: 6, minFramePx: 512, file: `src/assets/sprites/${slug}.webp`, mode: 'procedural-rig' },
    { state: 'HEAVY_HIT', frameCount: 6, minFramePx: 512, file: `src/assets/sprites/${slug}.webp`, mode: 'procedural-rig' },
    { state: 'ATTACK', frameCount: 8, minFramePx: 512, file: `src/assets/sprites/${slug}.webp`, mode: 'procedural-rig' },
    { state: 'SPECIAL_ATTACK', frameCount: 8, minFramePx: 512, file: `src/assets/sprites/${slug}.webp`, mode: 'procedural-rig' },
    { state: 'CRITICAL_DAMAGE', frameCount: 6, minFramePx: 512, file: `src/assets/sprites/${slug}.webp`, mode: 'procedural-rig' },
    { state: 'DEATH', frameCount: 8, minFramePx: 512, file: `src/assets/sprites/${slug}.webp`, mode: 'procedural-rig' },
  ];
}

export const BOSS_ROSTER_100: BossRosterEntry[] = [
  {
    id: 'boss-01',
    name: 'Bubble King',
    icon: '👑',
    level: 10,
    zone: 'Levels 1–10',
    worldId: 'forest',
    theme: 'Crystal Jelly Monarch',
    colorPalette: 'Royal Purple and Gold',
    personality: 'bubble_king',
    specialAttack: 'Rainbow Bubble Explosion',
    hitReactionType: 'Jelly Squash & Bubble Burst',
    characterImageFile: 'bubble-king-hero.webp',
    characterImageUrl: spriteAssetUrl('bubble-king-hero.webp'),
    accentHex: '#A855F7',
    barGradient: 'linear-gradient(90deg, #a855f7 0%, #ec4899 55%, #ffca1a 100%)',
    barBackground: 'linear-gradient(180deg, rgba(61,27,118,0.95) 0%, rgba(33,15,69,0.95) 100%)',
    healthConfig: { baseHealth: 10, attackEveryShots: 3, phaseThresholds: [0.7, 0.4], criticalThreshold: 0.2 },
    animations: buildAnimationSpec('bubble-king-hero', true),
  },
  {
    id: 'boss-02',
    name: 'Emberjaw',
    icon: '🔥',
    level: 20,
    zone: 'Levels 11–20',
    worldId: 'forest',
    theme: 'Molten Lava Beast',
    colorPalette: 'Black, Orange and Red',
    personality: 'emberjaw',
    specialAttack: 'Molten Bubble Cannon',
    hitReactionType: 'Obsidian Recoil & Magma Ember Flare',
    characterImageFile: 'boss-emberjaw.webp',
    characterImageUrl: spriteAssetUrl('boss-emberjaw.webp'),
    accentHex: '#F97316',
    barGradient: 'linear-gradient(90deg, #ea580c 0%, #ef4444 55%, #facc15 100%)',
    barBackground: 'linear-gradient(180deg, rgba(68,20,10,0.95) 0%, rgba(32,10,6,0.95) 100%)',
    healthConfig: { baseHealth: 12, attackEveryShots: 3, phaseThresholds: [0.7, 0.4], criticalThreshold: 0.2 },
    animations: buildAnimationSpec('boss-emberjaw', false),
  },
  {
    id: 'boss-03',
    name: 'Voltix',
    icon: '⚡',
    level: 30,
    zone: 'Levels 21–30',
    worldId: 'ocean',
    theme: 'Magnetic Energy Machine',
    colorPalette: 'Blue, Silver and Cyan',
    personality: 'voltix',
    specialAttack: 'Electric Bubble Storm',
    hitReactionType: 'Mechanical Recoil, Sparks & Visor Flicker',
    characterImageFile: 'boss-voltix.webp',
    characterImageUrl: spriteAssetUrl('boss-voltix.webp'),
    accentHex: '#22D3EE',
    barGradient: 'linear-gradient(90deg, #2563eb 0%, #22d3ee 55%, #e2e8f0 100%)',
    barBackground: 'linear-gradient(180deg, rgba(14,42,88,0.95) 0%, rgba(8,22,48,0.95) 100%)',
    healthConfig: { baseHealth: 14, attackEveryShots: 3, phaseThresholds: [0.7, 0.4], criticalThreshold: 0.2 },
    animations: buildAnimationSpec('boss-voltix', false),
  },
  {
    id: 'boss-04',
    name: 'Glopzilla',
    icon: '🧪',
    level: 40,
    zone: 'Levels 31–40',
    worldId: 'ocean',
    theme: 'Toxic Jelly Creature',
    colorPalette: 'Neon Green and Purple',
    personality: 'glopzilla',
    specialAttack: 'Toxic Bubble Rain',
    hitReactionType: 'Super-Elastic Slime Wobble & Ooze Pop',
    characterImageFile: 'boss-glopzilla.webp',
    characterImageUrl: spriteAssetUrl('boss-glopzilla.webp'),
    accentHex: '#84CC16',
    barGradient: 'linear-gradient(90deg, #65a30d 0%, #a3e635 52%, #a855f7 100%)',
    barBackground: 'linear-gradient(180deg, rgba(24,58,18,0.95) 0%, rgba(36,16,58,0.95) 100%)',
    healthConfig: { baseHealth: 16, attackEveryShots: 3, phaseThresholds: [0.7, 0.4], criticalThreshold: 0.2 },
    animations: buildAnimationSpec('boss-glopzilla', false),
  },
  {
    id: 'boss-05',
    name: 'Cryonix',
    icon: '❄️',
    level: 50,
    zone: 'Levels 41–50',
    worldId: 'snow',
    theme: 'Frozen Crystal Titan',
    colorPalette: 'Ice Blue and White',
    personality: 'cryonix',
    specialAttack: 'Frozen Bubble Prison',
    hitReactionType: 'Heavy Crystal Recoil & Frost Cracks',
    characterImageFile: 'boss-snow-colossus.webp',
    characterImageUrl: spriteAssetUrl('boss-snow-colossus.webp'),
    accentHex: '#38BDF8',
    barGradient: 'linear-gradient(90deg, #0ea5e9 0%, #7dd3fc 52%, #f8fafc 100%)',
    barBackground: 'linear-gradient(180deg, rgba(16,52,92,0.95) 0%, rgba(12,28,58,0.95) 100%)',
    healthConfig: { baseHealth: 18, attackEveryShots: 3, phaseThresholds: [0.7, 0.4], criticalThreshold: 0.2 },
    animations: buildAnimationSpec('boss-snow-colossus', false),
  },
  {
    id: 'boss-06',
    name: 'Voidmancer',
    icon: '🔮',
    level: 60,
    zone: 'Levels 51–60',
    worldId: 'snow',
    theme: 'Shadow Energy Entity',
    colorPalette: 'Dark Violet and Magenta',
    personality: 'voidmancer',
    specialAttack: 'Void Bubble Portal',
    hitReactionType: 'Spectral Phase Flicker & Rune Surge',
    characterImageFile: 'boss-voidmancer.webp',
    characterImageUrl: spriteAssetUrl('boss-voidmancer.webp'),
    accentHex: '#D946EF',
    barGradient: 'linear-gradient(90deg, #581c87 0%, #d946ef 55%, #f0abfc 100%)',
    barBackground: 'linear-gradient(180deg, rgba(46,16,74,0.95) 0%, rgba(22,8,38,0.95) 100%)',
    healthConfig: { baseHealth: 20, attackEveryShots: 3, phaseThresholds: [0.7, 0.4], criticalThreshold: 0.2 },
    animations: buildAnimationSpec('boss-voidmancer', false),
  },
  {
    id: 'boss-07',
    name: 'Tentaclaw',
    icon: '🐙',
    level: 70,
    zone: 'Levels 61–70',
    worldId: 'candy',
    theme: 'Deep Ocean Bubble Beast',
    colorPalette: 'Turquoise and Purple',
    personality: 'tentaclaw',
    specialAttack: 'Whirlpool Bubble Attack',
    hitReactionType: 'Tentacle Lash Recoil & Aqua Splash',
    characterImageFile: 'boss-ocean-kraken.webp',
    characterImageUrl: spriteAssetUrl('boss-ocean-kraken.webp'),
    accentHex: '#06B6D4',
    barGradient: 'linear-gradient(90deg, #06b6d4 0%, #3b82f6 52%, #a855f7 100%)',
    barBackground: 'linear-gradient(180deg, rgba(12,48,88,0.95) 0%, rgba(24,18,62,0.95) 100%)',
    healthConfig: { baseHealth: 22, attackEveryShots: 3, phaseThresholds: [0.7, 0.4], criticalThreshold: 0.2 },
    animations: buildAnimationSpec('boss-ocean-kraken', false),
  },
  {
    id: 'boss-08',
    name: 'Gravok',
    icon: '🪨',
    level: 80,
    zone: 'Levels 71–80',
    worldId: 'candy',
    theme: 'Ancient Gravity Golem',
    colorPalette: 'Stone Grey and Amber',
    personality: 'gravok',
    specialAttack: 'Gravity Bubble Slam',
    hitReactionType: 'Heavy Monolith Stomp & Amber Shock',
    characterImageFile: 'boss-gravok.webp',
    characterImageUrl: spriteAssetUrl('boss-gravok.webp'),
    accentHex: '#F59E0B',
    barGradient: 'linear-gradient(90deg, #78716c 0%, #f59e0b 55%, #fde047 100%)',
    barBackground: 'linear-gradient(180deg, rgba(54,48,44,0.95) 0%, rgba(28,22,18,0.95) 100%)',
    healthConfig: { baseHealth: 24, attackEveryShots: 3, phaseThresholds: [0.7, 0.4], criticalThreshold: 0.2 },
    animations: buildAnimationSpec('boss-gravok', false),
  },
  {
    id: 'boss-09',
    name: 'Pyrocore',
    icon: '🌋',
    level: 90,
    zone: 'Levels 81–90',
    worldId: 'galaxy',
    theme: 'Volcanic Energy Monster',
    colorPalette: 'Obsidian Black and Crimson',
    personality: 'pyrocore',
    specialAttack: 'Supernova Bubble Explosion',
    hitReactionType: 'Violent Obsidian Shake & Crimson Arc Flash',
    characterImageFile: 'boss-pyrocore.webp',
    characterImageUrl: spriteAssetUrl('boss-pyrocore.webp'),
    accentHex: '#EF4444',
    barGradient: 'linear-gradient(90deg, #991b1b 0%, #ef4444 55%, #fbbf24 100%)',
    barBackground: 'linear-gradient(180deg, rgba(64,12,18,0.95) 0%, rgba(20,6,10,0.95) 100%)',
    healthConfig: { baseHealth: 26, attackEveryShots: 3, phaseThresholds: [0.7, 0.4], criticalThreshold: 0.2 },
    animations: buildAnimationSpec('boss-pyrocore', false),
  },
  {
    id: 'boss-10',
    name: 'Nebulord',
    icon: '🌌',
    level: 100,
    zone: 'Levels 91–100',
    worldId: 'galaxy',
    theme: 'Cosmic Bubble Overlord',
    colorPalette: 'Indigo, Rainbow and Neon Blue',
    personality: 'nebulord',
    specialAttack: 'Galactic Rainbow Bubble Apocalypse',
    hitReactionType: 'Prismatic Shockwave Recoil & Star Shatter',
    characterImageFile: 'boss-galaxy-sentinel.webp',
    characterImageUrl: spriteAssetUrl('boss-galaxy-sentinel.webp'),
    accentHex: '#E879F9',
    barGradient: 'linear-gradient(90deg, #4f46e5 0%, #e879f9 38%, #38bdf8 70%, #fde047 100%)',
    barBackground: 'linear-gradient(180deg, rgba(28,16,76,0.96) 0%, rgba(12,8,38,0.96) 100%)',
    healthConfig: { baseHealth: 30, attackEveryShots: 2, phaseThresholds: [0.7, 0.4], criticalThreshold: 0.2 },
    cinematicIntro: true,
    animations: buildAnimationSpec('boss-galaxy-sentinel', false),
  },
];

export const PRESERVED_LEGACY_BOSS_ASSETS = [
  'src/assets/sprites/boss-candy-monarch.webp',
];

const ROMAN_TIERS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

export function getBossRosterEntryByLevel(levelNumber: number): BossRosterEntry | undefined {
  if (
    !Number.isInteger(levelNumber) ||
    levelNumber < 10 ||
    levelNumber > TOTAL_LEVELS ||
    levelNumber % 10 !== 0
  ) {
    return undefined;
  }
  const bossIndex = Math.floor(levelNumber / 10) - 1; // 0..99
  const slot = bossIndex % BOSS_ROSTER_100.length; // 0..9
  const tier = Math.floor(bossIndex / BOSS_ROSTER_100.length); // 0..9
  const base = BOSS_ROSTER_100[slot];

  // Keep Tier 1 (levels 10–100) exact names & identities while making every boss noticeably stronger.
  if (tier === 0) {
    return {
      ...base,
      healthConfig: {
        ...base.healthConfig,
        baseHealth: base.healthConfig.baseHealth + 6 + slot,
      },
    };
  }

  // Strongly escalating HP across levels 110–1000: 48 (L110) -> 118 (L990) -> 140 (Grand Finale L1000)
  const scaledHealth = 48 + Math.ceil((bossIndex - 10) * 0.78) + (levelNumber === TOTAL_LEVELS ? 22 : 0);
  const attackEveryShots = levelNumber === TOTAL_LEVELS ? 1 : 2;
  const ext = EXTENDED_BOSS_BY_LEVEL.get(levelNumber);

  if (ext) {
    const slug = ext.portraitFile.replace(/\.png$/, '');
    return {
      id: `boss-${String(bossIndex + 1).padStart(3, '0')}`,
      name: ext.name,
      icon: ext.icon,
      level: levelNumber,
      zone: `Levels ${levelNumber - 9}–${levelNumber}`,
      worldId: ext.worldId,
      theme: ext.theme,
      colorPalette: ext.colorPalette,
      personality: ext.personality,
      specialAttack: ext.specialAttack,
      abilityWarning: ext.abilityWarning,
      defenseName: ext.defenseName,
      hitReactionType: ext.hitReactionType,
      characterImageFile: ext.portraitFile,
      characterImageUrl: spriteAssetUrl(ext.portraitFile),
      portraitFilter: ext.filterCss,
      ornament: ext.ornament,
      accentHex: ext.accentHex,
      barGradient: ext.barGradient,
      barBackground: ext.barBackground,
      cinematicIntro: ext.cinematicIntro,
      healthConfig: {
        baseHealth: scaledHealth,
        attackEveryShots,
        phaseThresholds: [0.7, 0.4],
        criticalThreshold: 0.2,
      },
      animations: buildAnimationSpec(slug, ext.portraitFile === 'bubble-king-hero.webp'),
    };
  }

  const tierNumeral = ROMAN_TIERS[tier] ?? String(tier + 1);
  return {
    ...base,
    id: `${base.id}-t${tier + 1}`,
    name: `${base.name} ${tierNumeral}`,
    level: levelNumber,
    zone: `Levels ${levelNumber - 9}–${levelNumber}`,
    cinematicIntro: levelNumber % 100 === 0 || base.cinematicIntro,
    healthConfig: {
      ...base.healthConfig,
      baseHealth: scaledHealth,
      attackEveryShots,
    },
  };
}
