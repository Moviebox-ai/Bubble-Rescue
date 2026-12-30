import {
  AchievementDef,
  AnimalDef,
  AnimalId,
  BubbleColor,
  BubbleSkinDef,
  PowerUpDef,
  WorldDef,
} from './types';

// Board geometry constants (logical world coordinates, scaled dynamically to any viewport)
export const GRID_COLS_EVEN = 10;
export const GRID_COLS_ODD = 9;
export const MAX_VISIBLE_ROWS = 14;
export const BUBBLE_RADIUS = 22;
export const BUBBLE_DIAMETER = BUBBLE_RADIUS * 2;
export const ROW_HEIGHT = BUBBLE_RADIUS * Math.sqrt(3); // ~38.1px tight hex packing

export const BOARD_LEFT = 24;
export const BOARD_WIDTH = GRID_COLS_EVEN * BUBBLE_DIAMETER; // 440px
export const BOARD_RIGHT = BOARD_LEFT + BOARD_WIDTH; // 464px
export const BOARD_TOP = 30;
export const DANGER_LINE_ROW = 11.0;
export const DANGER_LINE_Y = BOARD_TOP + DANGER_LINE_ROW * ROW_HEIGHT;
export const LAUNCHER_X = BOARD_LEFT + BOARD_WIDTH / 2; // 244px
export const LAUNCHER_Y = 566;
export const CANVAS_LOGICAL_WIDTH = BOARD_RIGHT + BOARD_LEFT; // 488px
export const CANVAS_LOGICAL_HEIGHT = 640;
export const PROJECTILE_SPEED = 940; // px/sec
export const MIN_AIM_ANGLE_RAD = 0.16; // ~9 deg above horizontal so shots never bounce forever sideways
export const TOTAL_LEVELS = 1000;
export const LEVELS_PER_WORLD = 200;

export const ALL_COLORS: BubbleColor[] = ['red', 'blue', 'yellow', 'green', 'purple', 'orange'];

export interface BubblePaletteEntry {
  main: string;
  light: string;
  dark: string;
  rim: string;
  glow: string;
  label: string;
  symbol: 'heart' | 'drop' | 'star' | 'leaf' | 'diamond' | 'sun';
}

export const BUBBLE_PALETTE: Record<BubbleColor, BubblePaletteEntry> = {
  red: {
    main: '#F44353',
    light: '#FF9DA5',
    dark: '#A41328',
    rim: '#730A1A',
    glow: 'rgba(244, 67, 83, 0.45)',
    label: 'Coral',
    symbol: 'heart',
  },
  blue: {
    main: '#249EFF',
    light: '#A1DCFF',
    dark: '#0A52A6',
    rim: '#07356E',
    glow: 'rgba(36, 158, 255, 0.45)',
    label: 'Sky',
    symbol: 'drop',
  },
  yellow: {
    main: '#FFCA1A',
    light: '#FFF39E',
    dark: '#C47700',
    rim: '#824C00',
    glow: 'rgba(255, 202, 26, 0.45)',
    label: 'Sunny',
    symbol: 'star',
  },
  green: {
    main: '#26CE67',
    light: '#9BF7BD',
    dark: '#0F7A3B',
    rim: '#094E25',
    glow: 'rgba(38, 206, 103, 0.45)',
    label: 'Emerald',
    symbol: 'leaf',
  },
  purple: {
    main: '#9D5BFF',
    light: '#DEC0FF',
    dark: '#5720A8',
    rim: '#391073',
    glow: 'rgba(157, 91, 255, 0.45)',
    label: 'Berry',
    symbol: 'diamond',
  },
  orange: {
    main: '#FF841F',
    light: '#FFD09A',
    dark: '#B54400',
    rim: '#782A00',
    glow: 'rgba(255, 132, 31, 0.45)',
    label: 'Peach',
    symbol: 'sun',
  },
};

const ASSET_BASE =
  (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/';

export function resolveAssetUrl(relativePath: string, base: string = ASSET_BASE): string {
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const normalizedPath = relativePath.replace(/^\/+/, '');
  return `${normalizedBase}${normalizedPath}`;
}

export const spriteAssetUrl = (file: string): string =>
  resolveAssetUrl(`src/assets/sprites/${file}`);

const worldBg = (file: string): string =>
  resolveAssetUrl(`src/assets/images/${file}`);

export const WORLDS: WorldDef[] = [
  {
    id: 'forest',
    name: 'Green Forest',
    startLevel: 1,
    endLevel: 20,
    backgroundUrl: worldBg('bg_green_forest_1798210901753.webp'),
    accentHex: '#25B860',
    secondaryHex: '#A7E8A8',
    frameColor: '#5B3D22',
    tintOverlay: 'rgba(24, 58, 38, 0.16)',
    description: 'Sunlit mossy groves where baby friends first got tangled in bubbles.',
    ambientParticle: 'pollen',
  },
  {
    id: 'ocean',
    name: 'Ocean Adventure',
    startLevel: 21,
    endLevel: 40,
    backgroundUrl: worldBg('bg_ocean_adventure_1798210903738.webp'),
    accentHex: '#1598E2',
    secondaryHex: '#92E7FF',
    frameColor: '#1E5B75',
    tintOverlay: 'rgba(12, 56, 78, 0.16)',
    description: 'Glowing coral reefs bathed in turquoise rays and sea-breeze currents.',
    ambientParticle: 'sparkle',
  },
  {
    id: 'snow',
    name: 'Snow Kingdom',
    startLevel: 41,
    endLevel: 60,
    backgroundUrl: worldBg('bg_snow_kingdom_1798210904276.webp'),
    accentHex: '#5EA8F0',
    secondaryHex: '#DCEEFF',
    frameColor: '#3C5B7A',
    tintOverlay: 'rgba(28, 46, 74, 0.14)',
    description: 'Sparkling aurora valleys with frosty double-ring bubbles to crack.',
    ambientParticle: 'snow',
  },
  {
    id: 'candy',
    name: 'Candy Land',
    startLevel: 61,
    endLevel: 80,
    backgroundUrl: worldBg('bg_candy_land_1798210902317.webp'),
    accentHex: '#EE5B96',
    secondaryHex: '#FFD2E4',
    frameColor: '#8B4566',
    tintOverlay: 'rgba(84, 34, 62, 0.12)',
    description: 'Strawberry hills and frosting pines packed with colorful clusters.',
    ambientParticle: 'sprinkle',
  },
  {
    id: 'galaxy',
    name: 'Magic Galaxy',
    startLevel: 81,
    endLevel: 100,
    backgroundUrl: worldBg('bg_magic_galaxy_1798210906102.webp'),
    accentHex: '#8E5BF5',
    secondaryHex: '#E0C7FF',
    frameColor: '#48346B',
    tintOverlay: 'rgba(28, 18, 56, 0.2)',
    description: 'Starlight crystal arches where classic rescue masters shine.',
    ambientParticle: 'star',
  },
  {
    id: 'volcano',
    name: 'Volcano Peaks',
    startLevel: 101,
    endLevel: 250,
    backgroundUrl: worldBg('bg_volcano_peaks_1798393658432.webp'),
    accentHex: '#F97316',
    secondaryHex: '#FDE68A',
    frameColor: '#6D2B1B',
    tintOverlay: 'rgba(58, 22, 12, 0.18)',
    description: 'Glowing amber magma falls and ember winds testing true aim.',
    ambientParticle: 'sparkle',
  },
  {
    id: 'desert',
    name: 'Golden Desert',
    startLevel: 251,
    endLevel: 400,
    backgroundUrl: worldBg('bg_golden_desert_1798393662342.webp'),
    accentHex: '#EAB308',
    secondaryHex: '#FEF08A',
    frameColor: '#8A5D24',
    tintOverlay: 'rgba(64, 42, 12, 0.15)',
    description: 'Sun-baked dunes and turquoise oasis ruins packed with icy traps.',
    ambientParticle: 'pollen',
  },
  {
    id: 'jungle',
    name: 'Jungle Ruins',
    startLevel: 401,
    endLevel: 550,
    backgroundUrl: worldBg('bg_jungle_ruins_1798393662219.webp'),
    accentHex: '#10B981',
    secondaryHex: '#A7F3D0',
    frameColor: '#1E5242',
    tintOverlay: 'rgba(14, 48, 36, 0.18)',
    description: 'Ancient vine-draped temple arches guarding dense color puzzles.',
    ambientParticle: 'pollen',
  },
  {
    id: 'crystal',
    name: 'Crystal Caverns',
    startLevel: 551,
    endLevel: 700,
    backgroundUrl: worldBg('bg_crystal_caverns_1798393661913.webp'),
    accentHex: '#06B6D4',
    secondaryHex: '#C4B5FD',
    frameColor: '#3D2F6E',
    tintOverlay: 'rgba(24, 16, 54, 0.2)',
    description: 'Prism-lit underground vaults with armored frost formations.',
    ambientParticle: 'sparkle',
  },
  {
    id: 'sakura',
    name: 'Sakura Sky',
    startLevel: 701,
    endLevel: 850,
    backgroundUrl: worldBg('bg_sakura_sky_1798393663861.webp'),
    accentHex: '#F472B6',
    secondaryHex: '#FBCFE8',
    frameColor: '#7C4359',
    tintOverlay: 'rgba(56, 26, 46, 0.14)',
    description: 'Floating blossom islands and lantern bridges high above the clouds.',
    ambientParticle: 'sprinkle',
  },
  {
    id: 'throne',
    name: 'Starlight Throne',
    startLevel: 851,
    endLevel: 1000,
    backgroundUrl: worldBg('bg_starlight_throne_1798393661589.webp'),
    accentHex: '#A855F7',
    secondaryHex: '#7DD3FC',
    frameColor: '#2E2366',
    tintOverlay: 'rgba(16, 12, 48, 0.24)',
    description: 'The ultimate celestial citadel crowned by Astraeon at Level 1000.',
    ambientParticle: 'star',
  },
];

export const ANIMALS: AnimalDef[] = [
  {
    id: 'panda',
    name: 'Baby Panda',
    worldId: 'forest',
    unlockLevel: 1,
    furPrimary: '#FFFFFF',
    furSecondary: '#2C282B',
    accent: '#78C864',
    bio: 'Gentle bamboo nibbler who loves soft naps inside sunlit mossy hollows.',
    unlockGoal: 10,
  },
  {
    id: 'rabbit',
    name: 'Cute Rabbit',
    worldId: 'forest',
    unlockLevel: 2,
    furPrimary: '#F7ECE6',
    furSecondary: '#F6A6B6',
    accent: '#F59E0B',
    bio: 'Floppy-eared hopper who collects clover blossoms along forest trails.',
    unlockGoal: 15,
  },
  {
    id: 'kitten',
    name: 'Little Kitten',
    worldId: 'candy',
    unlockLevel: 5,
    furPrimary: '#FFD29E',
    furSecondary: '#E88A40',
    accent: '#F45D8B',
    bio: 'Curious tabby purrer who chases floating sunbeams across every meadow.',
    unlockGoal: 15,
  },
  {
    id: 'puppy',
    name: 'Baby Puppy',
    worldId: 'ocean',
    unlockLevel: 8,
    furPrimary: '#E3B07F',
    furSecondary: '#8A5430',
    accent: '#309EF5',
    bio: 'Cheerful tail-wagger who splashes bravely near shallow coral tidepools.',
    unlockGoal: 15,
  },
  {
    id: 'fox',
    name: 'Baby Fox',
    worldId: 'galaxy',
    unlockLevel: 12,
    furPrimary: '#F27D36',
    furSecondary: '#FFF3E4',
    accent: '#9D5BFF',
    bio: 'Playful star-watcher with fluffy ear tufts and a bright glowing smile.',
    unlockGoal: 20,
  },
  {
    id: 'penguin',
    name: 'Little Penguin',
    worldId: 'snow',
    unlockLevel: 16,
    furPrimary: '#364A66',
    furSecondary: '#FFFFFF',
    accent: '#FF9E2C',
    bio: 'Waddling snow explorer who slides down aurora-lit crystal hills.',
    unlockGoal: 20,
  },
  {
    id: 'koala',
    name: 'Sleepy Koala',
    worldId: 'forest',
    unlockLevel: 22,
    furPrimary: '#AEB6BE',
    furSecondary: '#F5F1EC',
    accent: '#4EB87D',
    bio: 'Cuddly eucalyptus dreamer with fuzzy round ears and cozy hugs.',
    unlockGoal: 18,
  },
  {
    id: 'duckling',
    name: 'Tiny Duckling',
    worldId: 'ocean',
    unlockLevel: 30,
    furPrimary: '#FFE047',
    furSecondary: '#FFF6B8',
    accent: '#FF8A2B',
    bio: 'Chirpy puddle-splasher with a bouncy feather curl and sunny giggle.',
    unlockGoal: 20,
  },
  {
    id: 'bear',
    name: 'Baby Bear',
    worldId: 'forest',
    unlockLevel: 38,
    furPrimary: '#B8784A',
    furSecondary: '#F4DFC8',
    accent: '#D97706',
    bio: 'Sweet honey-lover who gives the warmest teddy hugs after every rescue.',
    unlockGoal: 20,
  },
  {
    id: 'owl',
    name: 'Little Owl',
    worldId: 'snow',
    unlockLevel: 48,
    furPrimary: '#8E73B8',
    furSecondary: '#F7EFFF',
    accent: '#7C5CFF',
    bio: 'Wise moonlit floof who twinkles softly above frosted pine treetops.',
    unlockGoal: 22,
  },
  {
    id: 'hamster',
    name: 'Sweet Hamster',
    worldId: 'candy',
    unlockLevel: 60,
    furPrimary: '#F2B872',
    furSecondary: '#FFF7EB',
    accent: '#F05B9E',
    bio: 'Rosy-cheeked seed collector who hides tiny candy crumbs in her pouches.',
    unlockGoal: 22,
  },
  {
    id: 'unicorn',
    name: 'Starry Unicorn',
    worldId: 'galaxy',
    unlockLevel: 75,
    furPrimary: '#FFF9FF',
    furSecondary: '#FFD6F5',
    accent: '#C06CFF',
    bio: 'Magical comet foal whose golden horn paints rainbows across the galaxy.',
    unlockGoal: 25,
  },
];

export const ANIMAL_IDS: AnimalId[] = ANIMALS.map((a) => a.id);

export const POWER_UPS: PowerUpDef[] = [
  {
    id: 'rainbow',
    name: 'Rainbow',
    shortDesc: 'Matches any color group it touches',
    coinCost: 220,
    keyHint: '1',
    color: '#FF5AA5',
    isProjectile: true,
  },
  {
    id: 'bomb',
    name: 'Bomb',
    shortDesc: 'Blasts a wide ring of nearby bubbles',
    coinCost: 300,
    keyHint: '2',
    color: '#465063',
    isProjectile: true,
  },
  {
    id: 'lightning',
    name: 'Lightning',
    shortDesc: 'Clears the entire vertical column',
    coinCost: 350,
    keyHint: '3',
    color: '#2FB8FF',
    isProjectile: true,
  },
  {
    id: 'fire',
    name: 'Fire',
    shortDesc: 'Explodes a blazing cluster and melts frost',
    coinCost: 420,
    keyHint: '4',
    color: '#FF6B24',
    isProjectile: true,
  },
  {
    id: 'extra_moves',
    name: '+5 Moves',
    shortDesc: 'Adds 5 extra shots to this level',
    coinCost: 250,
    keyHint: '5',
    color: '#22B862',
    isProjectile: false,
  },
  {
    id: 'aim_booster',
    name: 'Aim Guide',
    shortDesc: 'Extended multi-bounce guide for 3 shots',
    coinCost: 150,
    keyHint: '6',
    color: '#9B5BFF',
    isProjectile: false,
  },
];

export const BUBBLE_SKINS: BubbleSkinDef[] = [
  {
    id: 'classic',
    name: 'Classic Gloss',
    costCoins: 0,
    description: 'Vibrant cartoon shine with crisp double specular highlights.',
  },
  {
    id: 'crystal',
    name: 'Crystal Gem',
    costCoins: 800,
    description: 'Faceted prism reflections that sparkle brightly across the board.',
  },
  {
    id: 'starry',
    name: 'Starry Glow',
    costCoins: 1500,
    description: 'Twinkling night-sky flecks floating inside each translucent shell.',
  },
  {
    id: 'pearl',
    name: 'Pearl Pastel',
    costCoins: 2400,
    description: 'Soft iridescent sheen inspired by sunlit ocean lagoons.',
  },
  {
    id: 'candy',
    name: 'Candy Swirl',
    costCoins: 3500,
    description: 'Playful peppermint spiral curves painted on every glossy orb.',
  },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_rescue',
    title: 'First Friend Free',
    description: 'Rescue your first baby animal.',
    rewardCoins: 60,
    target: 1,
    metric: 'animals_rescued',
  },
  {
    id: 'forest_hero',
    title: 'Forest Protector',
    description: 'Clear 10 levels on the world map.',
    rewardCoins: 120,
    target: 10,
    metric: 'levels_cleared',
  },
  {
    id: 'animal_champion',
    title: 'Kind Heart',
    description: 'Rescue 25 adorable baby animals.',
    rewardCoins: 160,
    target: 25,
    metric: 'animals_rescued',
  },
  {
    id: 'star_collector',
    title: 'Star Collector',
    description: 'Earn 30 total stars across levels.',
    rewardCoins: 180,
    target: 30,
    metric: 'total_stars',
  },
  {
    id: 'combo_spark',
    title: 'Chain Master',
    description: 'Reach a 4x combo streak in a single level.',
    rewardCoins: 100,
    target: 4,
    metric: 'best_combo',
  },
  {
    id: 'power_player',
    title: 'Magic Specialist',
    description: 'Use 5 special power-ups during gameplay.',
    rewardCoins: 90,
    target: 5,
    metric: 'powerups_used',
  },
  {
    id: 'high_scorer',
    title: 'Bubble Ace',
    description: 'Score 5,000 points in a single level.',
    rewardCoins: 200,
    target: 5000,
    metric: 'high_score',
  },
];

export const DAILY_LOGIN_REWARDS = [50, 60, 75, 90, 110, 140, 200];
