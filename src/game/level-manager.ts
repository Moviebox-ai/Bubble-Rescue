import { ANIMAL_IDS, ALL_COLORS, spriteAssetUrl, TOTAL_LEVELS, WORLDS } from './constants';
import { getBossRosterEntryByLevel } from './boss-roster';
import { getRowCols } from './collision';
import { AnimalId, BubbleColor, LevelConfig, WorldId } from './types';

const COLOR_CODES: Record<string, BubbleColor> = {
  R: 'red',
  B: 'blue',
  Y: 'yellow',
  G: 'green',
  P: 'purple',
  O: 'orange',
};

const ANIMAL_CODES: Record<string, AnimalId> = {
  a: 'panda',
  r: 'rabbit',
  k: 'kitten',
  d: 'puppy',
  f: 'fox',
  p: 'penguin',
  o: 'koala',
  u: 'duckling',
  b: 'bear',
  w: 'owl',
  h: 'hamster',
  n: 'unicorn',
};

function getWorldForLevel(levelNumber: number): WorldId {
  const found = WORLDS.find((w) => levelNumber >= w.startLevel && levelNumber <= w.endLevel);
  return found ? found.id : 'throne';
}

export const WORLD_BOSS_DEFS: Record<
  WorldId,
  {
    name: string;
    icon: string;
    portraitUrl: string;
    accentHex: string;
    barGradient: string;
    barBackground: string;
  }
> = {
  forest: {
    name: 'Bubble King',
    icon: '👑',
    portraitUrl: spriteAssetUrl('bubble-king-hero.webp'),
    accentHex: '#A855F7',
    barGradient: 'linear-gradient(90deg, #a855f7 0%, #ec4899 55%, #ffca1a 100%)',
    barBackground: 'linear-gradient(180deg, rgba(61,27,118,0.95) 0%, rgba(33,15,69,0.95) 100%)',
  },
  ocean: {
    name: 'Abyssal Kraken',
    icon: '🐙',
    portraitUrl: spriteAssetUrl('boss-ocean-kraken.webp'),
    accentHex: '#06B6D4',
    barGradient: 'linear-gradient(90deg, #0ea5e9 0%, #06b6d4 52%, #a855f7 100%)',
    barBackground: 'linear-gradient(180deg, rgba(12,48,96,0.95) 0%, rgba(9,26,64,0.95) 100%)',
  },
  snow: {
    name: 'Frost Colossus',
    icon: '❄️',
    portraitUrl: spriteAssetUrl('boss-snow-colossus.webp'),
    accentHex: '#38BDF8',
    barGradient: 'linear-gradient(90deg, #38bdf8 0%, #a5f3fc 52%, #6366f1 100%)',
    barBackground: 'linear-gradient(180deg, rgba(22,56,99,0.95) 0%, rgba(16,32,64,0.95) 100%)',
  },
  candy: {
    name: 'Gummy Monarch',
    icon: '🍬',
    portraitUrl: spriteAssetUrl('boss-candy-monarch.webp'),
    accentHex: '#F43F5E',
    barGradient: 'linear-gradient(90deg, #f43f5e 0%, #f472b6 55%, #facc15 100%)',
    barBackground: 'linear-gradient(180deg, rgba(122,22,68,0.95) 0%, rgba(72,14,44,0.95) 100%)',
  },
  galaxy: {
    name: 'Cosmic Sentinel',
    icon: '🌌',
    portraitUrl: spriteAssetUrl('boss-galaxy-sentinel.webp'),
    accentHex: '#E879F9',
    barGradient: 'linear-gradient(90deg, #6366f1 0%, #e879f9 55%, #fbbf24 100%)',
    barBackground: 'linear-gradient(180deg, rgba(36,18,86,0.95) 0%, rgba(16,10,48,0.95) 100%)',
  },
  volcano: {
    name: 'Emberjaw',
    icon: '🔥',
    portraitUrl: spriteAssetUrl('boss-emberjaw.webp'),
    accentHex: '#F97316',
    barGradient: 'linear-gradient(90deg, #ea580c 0%, #ef4444 55%, #facc15 100%)',
    barBackground: 'linear-gradient(180deg, rgba(68,20,10,0.95) 0%, rgba(32,10,6,0.95) 100%)',
  },
  desert: {
    name: 'Gravok',
    icon: '🪨',
    portraitUrl: spriteAssetUrl('boss-gravok.webp'),
    accentHex: '#EAB308',
    barGradient: 'linear-gradient(90deg, #a16207 0%, #f59e0b 55%, #fde047 100%)',
    barBackground: 'linear-gradient(180deg, rgba(64,44,12,0.95) 0%, rgba(32,22,8,0.95) 100%)',
  },
  jungle: {
    name: 'Glopzilla',
    icon: '🧪',
    portraitUrl: spriteAssetUrl('boss-glopzilla.webp'),
    accentHex: '#10B981',
    barGradient: 'linear-gradient(90deg, #059669 0%, #84cc16 52%, #a855f7 100%)',
    barBackground: 'linear-gradient(180deg, rgba(16,52,32,0.95) 0%, rgba(12,32,22,0.95) 100%)',
  },
  crystal: {
    name: 'Cryonix',
    icon: '❄️',
    portraitUrl: spriteAssetUrl('boss-snow-colossus.webp'),
    accentHex: '#06B6D4',
    barGradient: 'linear-gradient(90deg, #06b6d4 0%, #818cf8 55%, #f0abfc 100%)',
    barBackground: 'linear-gradient(180deg, rgba(22,30,78,0.95) 0%, rgba(14,16,48,0.95) 100%)',
  },
  sakura: {
    name: 'Voidmancer',
    icon: '🔮',
    portraitUrl: spriteAssetUrl('boss-voidmancer.webp'),
    accentHex: '#F472B6',
    barGradient: 'linear-gradient(90deg, #ec4899 0%, #f472b6 55%, #fde047 100%)',
    barBackground: 'linear-gradient(180deg, rgba(72,22,48,0.95) 0%, rgba(36,12,28,0.95) 100%)',
  },
  throne: {
    name: 'Nebulord',
    icon: '🌌',
    portraitUrl: spriteAssetUrl('boss-galaxy-sentinel.webp'),
    accentHex: '#A855F7',
    barGradient: 'linear-gradient(90deg, #4f46e5 0%, #e879f9 38%, #38bdf8 70%, #fde047 100%)',
    barBackground: 'linear-gradient(180deg, rgba(28,16,76,0.96) 0%, rgba(12,8,38,0.96) 100%)',
  },
};

export function getBossConfig(levelNumber: number): LevelConfig['boss'] {
  const entry = getBossRosterEntryByLevel(levelNumber);
  if (!entry) return undefined;
  return {
    id: entry.id,
    zone: entry.zone,
    theme: entry.theme,
    personality: entry.personality,
    specialAttack: entry.specialAttack,
    abilityWarning: entry.abilityWarning,
    defenseName: entry.defenseName,
    cinematicIntro: entry.cinematicIntro,
    worldId: entry.worldId,
    name: entry.name,
    icon: entry.icon,
    portraitUrl: entry.characterImageUrl,
    portraitFilter: entry.portraitFilter,
    ornament: entry.ornament,
    accentHex: entry.accentHex,
    barGradient: entry.barGradient,
    barBackground: entry.barBackground,
    health: entry.healthConfig.baseHealth,
    attackEveryShots: entry.healthConfig.attackEveryShots,
  };
}

/**
 * Parse compact ASCII level maps into typed Bubble placements.
 * Each token is either `.` (empty), a color char (`R`, `B`, `Y`, `G`, `P`, `O`),
 * or a color + animal code (e.g. `Ra` = red bubble trapping baby panda),
 * or `*` suffix for frost ring (e.g. `B*` or `Bp*`).
 */
function parseHandcraftedRows(
  rows: string[],
  levelNumber: number,
  name: string,
  moves: number
): LevelConfig {
  const bubbles: LevelConfig['bubbles'] = [];
  const usedColors = new Set<BubbleColor>();
  let rescueTarget = 0;

  rows.forEach((line, row) => {
    const tokens = line.trim().split(/\s+/);
    const maxCols = getRowCols(row);
    for (let col = 0; col < Math.min(tokens.length, maxCols); col++) {
      const tok = tokens[col];
      if (!tok || tok === '.') continue;
      const frost = tok.endsWith('*');
      const clean = frost ? tok.slice(0, -1) : tok;
      const color = COLOR_CODES[clean[0]];
      if (!color) continue;
      usedColors.add(color);
      const animal = clean[1] ? ANIMAL_CODES[clean[1]] : undefined;
      if (animal) rescueTarget++;
      bubbles.push({ row, col, color, animal, frost });
    }
  });

  const colors = Array.from(usedColors);
  const boss = getBossConfig(levelNumber);
  // Make early handcrafted levels noticeably harder with tighter move budgets and added frost bubbles from Level 6+
  const tightenedMoves = Math.max(
    15,
    boss ? Math.max(20, moves - 2) : moves - (levelNumber >= 12 ? 6 : levelNumber >= 6 ? 5 : 5)
  );
  if (levelNumber >= 4) {
    bubbles.forEach((b, idx) => {
      if (b.row >= 1 && !b.animal && !b.frost) {
        const stride = levelNumber >= 14 ? 5 : levelNumber >= 6 ? 7 : 9;
        if ((idx + levelNumber) % stride === 0) b.frost = true;
      }
    });
  }
  const baseScore = Math.max(1050, bubbles.length * 48 + rescueTarget * 310);
  const starThresholds: [number, number, number] = [
    Math.round(baseScore * 0.8),
    Math.round(baseScore * 1.25),
    Math.round(baseScore * 1.8),
  ];

  return {
    levelNumber,
    worldId: getWorldForLevel(levelNumber),
    name,
    moves: tightenedMoves,
    colors: colors.length >= 3 ? colors : ['red', 'blue', 'yellow', 'green'],
    starThresholds,
    rewardCoins: 15 + Math.floor(levelNumber * 1.2) + rescueTarget * 4,
    isHandcrafted: true,
    bubbles,
    rescueTarget,
    boss,
  };
}

/**
 * 20 manually designed Green Forest levels with distinct geometric silhouettes and gentle difficulty curve.
 */
const HANDCRAFTED_BLUEPRINTS: Array<{ name: string; moves: number; rows: string[] }> = [
  // Level 1: Warm welcome arch with 2 Baby Pandas
  {
    name: 'Sunlit Entry',
    moves: 22,
    rows: [
      'R R B B Y Y G G R R',
      'R Ra B B Y G G Ga G',
      '. R R B B Y Y G G .',
      '. . R B B Y G . .',
    ],
  },
  // Level 2: Twin Berries
  {
    name: 'Mossy Twins',
    moves: 24,
    rows: [
      'G G R R B B R R G G',
      'G Gr R R B R R Gr G',
      '. G G R Y Y R G G .',
      '. . G Y Y Y G . .',
      '. . . Y Ya Y . . . .',
    ],
  },
  // Level 3: Clover Bridge
  {
    name: 'Clover Bridge',
    moves: 25,
    rows: [
      'B B B G G G G B B B',
      'B Ba Y G G G Y Ba B',
      '. Y Y R R R R Y Y .',
      '. . R R Rr R R . .',
      '. . . . G G . . . .',
    ],
  },
  // Level 4: Little Diamond
  {
    name: 'Dewdrop Diamond',
    moves: 25,
    rows: [
      '. . . R R R R . . .',
      '. . R R Ya R R . .',
      '. B B B Y Y B B B .',
      '. B Br G G G Br B',
      '. . G G G G G . .',
      '. . . P P P . . .',
    ],
  },
  // Level 5: Forest Heart
  {
    name: 'Fernwood Heart',
    moves: 26,
    rows: [
      '. R R R . . R R R .',
      'R Ra R R . R R Ra R',
      'R R Y Y Y Y Y Y R R',
      '. Y Y G G G G Y .',
      '. . G G Gk G G . .',
      '. . . . B B . . . .',
    ],
  },
  // Level 6: Twin Pillars
  {
    name: 'Cedar Pillars',
    moves: 26,
    rows: [
      'Y Y Y . G G . Y Y Y',
      'Y Ya B . G G . B Ya Y',
      'B B B R R R R B B B',
      '. B R R G G R B .',
      '. . . G Gd G . . .',
      '. . . . R R . . . .',
    ],
  },
  // Level 7: Firefly Cascade
  {
    name: 'Firefly Steps',
    moves: 26,
    rows: [
      'G G G B B B R R R R',
      'G Ga B B R R Y Y R',
      'P P G G B B Y Y . .',
      '. P P G G B Ba . .',
      '. . P Pa G G . . .',
      '. . . . Y Y . . . .',
    ],
  },
  // Level 8: Canopy Crown
  {
    name: 'Canopy Crown',
    moves: 27,
    rows: [
      'Y . . P P P P . . Y',
      'Y Y . P Pa P . Y Y',
      'R R Y Y B B Y Y R R',
      'R Ra B B G G B Ra R',
      '. . G G G G G G . .',
      '. . . . P P . . . .',
    ],
  },
  // Level 9: Acorn Cup
  {
    name: 'Hollow Acorn',
    moves: 26,
    rows: [
      'B B B B Y Y B B B B',
      'B G G G Y G G G B',
      '. G Gr R R R Gr G .',
      '. . R R P P R . .',
      '. . . P Pa P . . .',
      '. . . . O O . . . .',
    ],
  },
  // Level 10: Meadow Ring
  {
    name: 'Fairy Ring',
    moves: 28,
    rows: [
      '. G G R R R R G G .',
      'G Ga . . B B . . Ga G',
      'Y Y . . B B . . Y Y',
      'Y Y B . . . . B Y',
      '. . P P P P P P . .',
      '. . P Pk P P Pk P',
    ],
  },
  // Level 11: Winding Brook
  {
    name: 'Winding Brook',
    moves: 27,
    rows: [
      'B B G G Y Y R R P P',
      'B Ba G G Y R R Pa P',
      'G G Y Y R R P P . .',
      '. B B G G Y Y . .',
      '. . . B B G G . . .',
      '. . . . Rr R . . .',
    ],
  },
  // Level 12: Lantern Arch
  {
    name: 'Lantern Arch',
    moves: 28,
    rows: [
      'O O R R R R R R O O',
      'O Oa R . . . R Oa O',
      '. B B . Y Y . B B .',
      '. B B Y Ya Y B B .',
      '. . G G G G G G . .',
      '. . . G Gd G . . .',
    ],
  },
  // Level 13: Striped Canopy
  {
    name: 'Pine Stripes',
    moves: 28,
    rows: [
      'G G G G G G G G G G',
      'R R R R R R R R R',
      'B Ba B B Y Y B Ba B B',
      '. G G P P P G G .',
      '. . P Pa P Pa P . .',
      '. . . Y Y Y . . .',
    ],
  },
  // Level 14: Three Nests
  {
    name: 'Three Nests',
    moves: 29,
    rows: [
      'R R R . G G . B B B',
      'R Ra R . G . B Ba B',
      'Y Y Y R G G B Y Y Y',
      '. . Y G Ga G Y . .',
      '. . . P P P P . . .',
      '. . . . Pr P . . .',
    ],
  },
  // Level 15: Bramble Gate
  {
    name: 'Bramble Gate',
    moves: 29,
    rows: [
      'P P G G O O G G P P',
      'P Pa G O O O G Pa P',
      '. R R B B B B R R .',
      '. R B B Y Y B B R',
      '. . . G Gk G G . . .',
      '. . . . O O . . . .',
    ],
  },
  // Level 16: Woodland Pyramid
  {
    name: 'Moss Pyramid',
    moves: 28,
    rows: [
      '. . . . G G . . . .',
      '. . . G Ga G . . .',
      '. . . R R R R . . .',
      '. . B B Y B B . .',
      '. Y Y P Pa P Y Y .',
      '. O O O R O O O .',
      '. . R R Rf R R . .',
    ],
  },
  // Level 17: Checker Grove
  {
    name: 'Checker Grove',
    moves: 30,
    rows: [
      'R R B B G G Y Y P P',
      'B B G G Y Y P P R',
      'G Ga Y Y P P R Ra B B',
      'Y Y P P R R B B G',
      '. . . O Od O O . . .',
      '. . . . G G . . . .',
    ],
  },
  // Level 18: Twin Wings
  {
    name: 'Butterfly Grove',
    moves: 30,
    rows: [
      'P P Y . . . . Y P P',
      'P Pa Y Y . Y Y Pa P',
      'R R B B G G B B R R',
      '. R R G Ga G R R .',
      '. . O O B B O O . .',
      '. . . Y Yk Y . . .',
    ],
  },
  // Level 19: Whispering Columns
  {
    name: 'Whispering Pines',
    moves: 30,
    rows: [
      'G G . R R . B B . G',
      'G Ga . R . B Ba . G',
      'Y Y G G R R B B O O',
      '. Y P P P P P Y .',
      '. . . P Pr P . . .',
      '. . . . R R . . . .',
      '. . . . Oa O . . . .',
    ],
  },
  // Level 20: Heartwood Sanctuary (Forest Finale!)
  {
    name: 'Heartwood Finale',
    moves: 32,
    rows: [
      'G G R R Y Y R R G G',
      'G Ga R B B B R Ga G',
      'P P B B Y Y B B P P',
      'P Pr O O G O O Pr P',
      '. . O O Rf O O . .',
      '. . . B B B . . .',
      '. . . . Pa P . . .',
    ],
  },
];

// Deterministic PRNG (Mulberry32) so procedural levels 21-100 are 100% consistent & reproducible!
function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const WORLD_LEVEL_NAMES: Record<WorldId, string[]> = {
  forest: [],
  ocean: [
    'Coral Gate', 'Pearl Lagoon', 'Kelp Arch', 'Tidepool Drift', 'Sunray Basin',
    'Starfish Ring', 'Anemone Spire', 'Blue Grotto', 'Shell Bridge', 'Lagoon Crest',
    'Seagrass Step', 'Aqua Terrace', 'Bubble Current', 'Surf Pillars', 'Reef Diamond',
    'Seafoam Crown', 'Mermaid Cove', 'Calm Trench', 'Golden Atoll', 'Ocean Finale',
  ],
  snow: [
    'Frost Porch', 'Icicle Arch', 'Pine Flurry', 'Aurora Hill', 'Crystal Drift',
    'Glacier Twins', 'Snowbell Ring', 'Winter Gate', 'Silver Brook', 'Frostbite Peak',
    'Igloo Dome', 'Chilly Terrace', 'Sleigh Track', 'Snowflake Star', 'Ice Bridge',
    'Velvet Tundra', 'Polar Lantern', 'Rime Citadel', 'Shimmer Pass', 'Snow Finale',
  ],
  candy: [
    'Sugar Swirl', 'Mint Path', 'Gumdrop Arch', 'Caramel Step', 'Berry Tart',
    'Wafer Bridge', 'Frosting Peak', 'Macaron Ring', 'Sprinkle Gate', 'Cocoa Meadow',
    'Lollipop Row', 'Cotton Hill', 'Toffee Tower', 'Jelly Heart', 'Truffle Nest',
    'Syrup Cascade', 'Marzipan Crest', 'Sweet Plaza', 'Ribbon Arch', 'Candy Finale',
  ],
  galaxy: [
    'Starlight Gate', 'Lunar Arch', 'Nebula Drift', 'Comet Bridge', 'Orbit Ring',
    'Crystal Moon', 'Velvet Dusk', 'Astral Steps', 'Glow Lantern', 'Meteor Field',
    'Halo Crown', 'Twilight Spire', 'Prism Hollow', 'Aurora Path', 'Pulsar Twins',
    'Cloud Zenith', 'Nova Diamond', 'Celestial Dome', 'Starborne Hall', 'Galaxy Finale',
  ],
  volcano: [
    'Ember Gate', 'Lava Falls', 'Cinder Arch', 'Obsidian Step', 'Magma Bridge',
    'Ash Hollow', 'Pyro Crest', 'Basalt Ring', 'Sulfur Ridge', 'Flame Spire',
    'Scorched Path', 'Brimstone Bay', 'Inferno Steps', 'Molten Dome', 'Spark Crater',
    'Soot Terrace', 'Heatwave Pass', 'Core Chamber', 'Blaze Citadel', 'Volcano Finale',
  ],
  desert: [
    'Dune Gate', 'Oasis Pool', 'Sun Arch', 'Mirage Step', 'Sand Bridge',
    'Palm Crest', 'Sphinx Hollow', 'Amber Drift', 'Canyon Ring', 'Cactus Spire',
    'Solar Terrace', 'Dusty Pass', 'Scarab Hall', 'Gilded Dome', 'Sirocco Twin',
    'Sandstone Way', 'Topaz Basin', 'Relic Vault', 'Sunfire Keep', 'Desert Finale',
  ],
  jungle: [
    'Vine Gate', 'Moss Temple', 'Canopy Arch', 'Fern Steps', 'Lagoon Bridge',
    'Orchid Crest', 'Totem Hollow', 'River Drift', 'Jade Ring', 'Emerald Spire',
    'Rainforest Pass', 'Idol Terrace', 'Sunbeam Pool', 'Tangle Dome', 'Bamboo Twins',
    'Mystic Altar', 'Mist Falls', 'Serpent Hall', 'Shrine Keep', 'Jungle Finale',
  ],
  crystal: [
    'Prism Gate', 'Quartz Arch', 'Amethyst Step', 'Sapphire Pool', 'Geode Bridge',
    'Shard Crest', 'Echo Hollow', 'Gem Drift', 'Opal Ring', 'Topaz Spire',
    'Facet Terrace', 'Mirror Pass', 'Diamond Hall', 'Luster Dome', 'Ruby Twins',
    'Glow Cavern', 'Crystal Falls', 'Vaulted Spire', 'Prism Throne', 'Cavern Finale',
  ],
  sakura: [
    'Petal Gate', 'Blossom Arch', 'Lantern Step', 'Cloud Bridge', 'Torii Crest',
    'Peach Hollow', 'Silk Drift', 'Breeze Ring', 'Lotus Spire', 'Shrine Path',
    'Rose Terrace', 'Sky Pagoda', 'Dawn Pass', 'Feather Dome', 'Koi Twins',
    'Twilight Gate', 'Wind Chime', 'Bloom Sanctum', 'Cloud Keep', 'Sakura Finale',
  ],
  throne: [
    'Astral Gate', 'Crown Arch', 'Nova Steps', 'Zenith Bridge', 'Eclipse Crest',
    'Comet Hall', 'Starlight Way', 'Orbit Vault', 'Halo Ring', 'Pulsar Spire',
    'Aurora Steps', 'Prism Court', 'Nebula Keep', 'Sovereign Dome', 'Cosmic Twins',
    'Eternal Arch', 'Radiant Hall', 'Apex Sanctum', 'Throne Approach', 'Grand Finale',
  ],
};

function generateProceduralLevel(levelNumber: number): LevelConfig {
  const rng = createSeededRng(levelNumber * 9973 + 4219);
  const worldId = getWorldForLevel(levelNumber);
  const worldDef = WORLDS.find((w) => w.id === worldId) ?? WORLDS[0];
  const worldIdx = WORLDS.findIndex((w) => w.id === worldId);
  const offsetInWorld = Math.max(0, levelNumber - worldDef.startLevel);
  const localIdx = offsetInWorld % 20;
  const tier = Math.floor((levelNumber - 1) / 100); // 0..9 across 1000 levels
  const worldNames = WORLD_LEVEL_NAMES[worldId];
  const baseName = worldNames[localIdx] ?? `${worldDef.name} ${offsetInWorld + 1}`;
  const stageNum = Math.floor(offsetInWorld / 20) + 1;
  const name = stageNum > 1 ? `${baseName} ${stageNum}` : baseName;

  // Hard difficulty curve: 5 colors quickly (L21–40), full 6 colors from L41 onward!
  const colorCount = levelNumber <= 40 ? 5 : 6;
  const palettePool = [...ALL_COLORS].sort(() => rng() - 0.5).slice(0, colorCount);

  // Taller boards (6 to 9 rows) while staying safely above DANGER_LINE_ROW (11)
  const rowCount = Math.min(
    9,
    6 + (levelNumber >= 60 ? 1 : 0) + (tier >= 2 ? 1 : 0) + (tier >= 5 || worldIdx >= 4 ? 1 : 0)
  );
  const patternType = (localIdx + tier) % 5; // 0: scalloped, 1: twin towers, 2: diamond, 3: arches, 4: checkerboard

  const bubbles: LevelConfig['bubbles'] = [];
  const candidatePositions: Array<{ row: number; col: number }> = [];

  // Higher levels mix colors more tightly so giant accidental matches are rare
  const chaos = Math.min(1, 0.35 + tier * 0.08 + (levelNumber / TOTAL_LEVELS) * 0.25);

  for (let row = 0; row < rowCount; row++) {
    const cols = getRowCols(row);
    for (let col = 0; col < cols; col++) {
      let place = true;
      const center = (cols - 1) / 2;
      const dist = Math.abs(col - center);

      if (patternType === 1 && row >= 1 && row <= rowCount - 2 && dist < 1.0) {
        place = false;
      } else if (patternType === 2) {
        const radius = Math.min(cols / 2, row + 2.4);
        if (row > 2 && dist > radius - (row - 2) * 0.5) place = false;
      } else if (patternType === 3 && row >= 2 && row <= rowCount - 2 && dist > 1.1 && dist < 2.4) {
        place = row % 2 === 0;
      } else if (patternType === 4 && row >= 1 && (row + col) % 5 === 4 && row >= rowCount - 2) {
        place = false;
      }

      if (row === 0 && (col === 0 || col === cols - 1) && rng() < 0.2) {
        place = false;
      }

      if (!place) continue;

      const color =
        rng() < chaos
          ? palettePool[Math.floor(rng() * palettePool.length)]
          : palettePool[
              Math.abs(Math.floor(((col + row * 1.45) * 0.95 + rng() * 1.8))) % palettePool.length
            ];

      // Frost double-hit ice starts right at level 21 and ramps up to 38% in late tiers
      const frostChance = Math.min(0.38, 0.1 + tier * 0.028 + (levelNumber / TOTAL_LEVELS) * 0.08);
      const frost = row >= 1 && row < rowCount - 1 && rng() < frostChance;

      bubbles.push({ row, col, color, frost });
      if (row >= 1 && row <= rowCount - 1) {
        candidatePositions.push({ row, col });
      }
    }
  }

  // Guarantee top anchor bubbles exist
  if (!bubbles.some((b) => b.row === 0)) {
    for (let col = 1; col < getRowCols(0) - 1; col++) {
      bubbles.push({ row: 0, col, color: palettePool[col % palettePool.length] });
    }
  }

  // More rescue targets (4 up to 9 trapped baby friends)
  const rescueTarget = Math.min(
    9,
    Math.min(
      candidatePositions.length,
      Math.max(4, 4 + Math.floor(localIdx / 6) + Math.floor(tier / 2) + (worldIdx >= 3 ? 1 : 0))
    )
  );
  const shuffledCandidates = [...candidatePositions].sort(() => rng() - 0.5);
  const chosenSet = new Set<string>();
  const worldFavAnimals: Record<WorldId, AnimalId[]> = {
    forest: ['panda', 'rabbit', 'koala', 'bear'],
    ocean: ['puppy', 'duckling', 'penguin', 'rabbit'],
    snow: ['penguin', 'owl', 'fox', 'panda'],
    candy: ['kitten', 'hamster', 'rabbit', 'puppy'],
    galaxy: ['unicorn', 'fox', 'owl', 'kitten', 'panda'],
    volcano: ['fox', 'bear', 'puppy', 'panda'],
    desert: ['hamster', 'rabbit', 'kitten', 'duckling'],
    jungle: ['koala', 'panda', 'owl', 'bear'],
    crystal: ['penguin', 'unicorn', 'owl', 'rabbit'],
    sakura: ['kitten', 'rabbit', 'hamster', 'unicorn'],
    throne: ['unicorn', 'fox', 'owl', 'panda', 'penguin'],
  };
  const preferred = worldFavAnimals[worldId];

  const availablePool = ANIMAL_IDS.filter((id) => {
    if (levelNumber >= 70) return true;
    if (id === 'unicorn') return levelNumber >= 65;
    if (id === 'hamster') return levelNumber >= 50;
    if (id === 'owl') return levelNumber >= 40;
    if (id === 'bear') return levelNumber >= 30;
    if (id === 'duckling') return levelNumber >= 22;
    if (id === 'koala') return levelNumber >= 20;
    return true;
  });

  let placed = 0;
  for (const cand of shuffledCandidates) {
    if (placed >= rescueTarget) break;
    const key = `${cand.row},${cand.col}`;
    if (chosenSet.has(key)) continue;
    const targetBubble = bubbles.find((b) => b.row === cand.row && b.col === cand.col);
    if (!targetBubble) continue;
    const filteredPreferred = preferred.filter((id) => availablePool.includes(id));
    const pickFrom =
      placed < filteredPreferred.length ? filteredPreferred : availablePool;
    targetBubble.animal =
      placed < filteredPreferred.length
        ? filteredPreferred[placed % filteredPreferred.length]
        : pickFrom[Math.floor(rng() * pickFrom.length)];
    chosenSet.add(key);
    placed++;
  }

  const boss = getBossConfig(levelNumber);
  // Tight move budgets on normal levels (18–28); fair scaled moves on high-HP boss battles
  const normalMoves = Math.max(
    18,
    Math.min(28, 22 + Math.floor(rescueTarget * 0.9) - Math.floor(tier * 0.5) - (localIdx > 12 ? 2 : 0))
  );
  const moves = boss
    ? Math.max(normalMoves, Math.ceil(boss.health * 0.56) + 7)
    : normalMoves;

  const baseScore = Math.max(1400, bubbles.length * 52 + rescueTarget * 340);

  return {
    levelNumber,
    worldId,
    name,
    moves,
    colors: palettePool,
    starThresholds: [
      Math.round(baseScore * 0.8),
      Math.round(baseScore * 1.28),
      Math.round(baseScore * 1.85),
    ],
    // Keep coin economy balanced even up to level 1000
    rewardCoins: Math.min(180, 18 + Math.floor(levelNumber * 0.14) + rescueTarget * 4),
    isHandcrafted: false,
    bubbles,
    rescueTarget: placed,
    boss,
  };
}

/**
 * Create a fresh attempt layout without mutating the cached level blueprint.
 * The top-row anchors stay on row 0; every other bubble is reassigned to a
 * randomly shuffled valid board coordinate so replaying a level feels fresh.
 */
export function createLevelAttempt(
  levelNumber: number,
  random: () => number = Math.random
): LevelConfig {
  const base = getLevelConfig(levelNumber);
  const bubbles = base.bubbles.map((bubble) => ({ ...bubble }));
  if (bubbles.length < 2) {
    return { ...base, bubbles };
  }

  const topRowBubbles = bubbles.filter((bubble) => bubble.row === 0);
  const lowerBubbles = bubbles.filter((bubble) => bubble.row !== 0);
  const maxRow = bubbles.reduce((max, bubble) => Math.max(max, bubble.row), 0);

  const shuffle = <T,>(items: T[]): T[] => {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
      const sample = random();
      const safeSample = Number.isFinite(sample) ? Math.min(0.999999999, Math.max(0, sample)) : 0;
      const j = Math.floor(safeSample * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  };

  const topPositions = shuffle(
    Array.from({ length: getRowCols(0) }, (_, col) => ({ row: 0, col }))
  ).slice(0, topRowBubbles.length);
  const lowerPositions: Array<{ row: number; col: number }> = [];
  for (let row = 1; row <= maxRow; row++) {
    for (let col = 0; col < getRowCols(row); col++) {
      lowerPositions.push({ row, col });
    }
  }
  const shuffledLowerPositions = shuffle(lowerPositions).slice(0, lowerBubbles.length);

  topRowBubbles.forEach((bubble, index) => {
    bubble.row = topPositions[index].row;
    bubble.col = topPositions[index].col;
  });
  lowerBubbles.forEach((bubble, index) => {
    bubble.row = shuffledLowerPositions[index].row;
    bubble.col = shuffledLowerPositions[index].col;
  });

  // Avoid returning the exact authored layout if a random shuffle happens to
  // reproduce it (for example, on a small board).
  const unchanged = bubbles.every((bubble, index) =>
    bubble.row === base.bubbles[index].row && bubble.col === base.bubbles[index].col
  );
  if (unchanged && lowerBubbles.length >= 2) {
    const first = lowerBubbles[0];
    const second = lowerBubbles[1];
    [first.row, second.row] = [second.row, first.row];
    [first.col, second.col] = [second.col, first.col];
  } else if (unchanged && topRowBubbles.length >= 2) {
    [topRowBubbles[0].col, topRowBubbles[1].col] = [
      topRowBubbles[1].col,
      topRowBubbles[0].col,
    ];
  }

  return { ...base, bubbles };
}

let cachedLevels: LevelConfig[] | null = null;

export function getAllLevels(): LevelConfig[] {
  if (cachedLevels) return cachedLevels;
  const levels: LevelConfig[] = [];
  for (let i = 0; i < 20; i++) {
    const bp = HANDCRAFTED_BLUEPRINTS[i];
    levels.push(parseHandcraftedRows(bp.rows, i + 1, bp.name, bp.moves));
  }
  for (let n = 21; n <= TOTAL_LEVELS; n++) {
    levels.push(generateProceduralLevel(n));
  }
  cachedLevels = levels;
  return levels;
}

export function getLevelConfig(levelNumber: number): LevelConfig {
  const levels = getAllLevels();
  const idx = Math.max(0, Math.min(levels.length - 1, levelNumber - 1));
  return levels[idx];
}

export function getLevelsForWorld(worldId: WorldId): LevelConfig[] {
  return getAllLevels().filter((l) => l.worldId === worldId);
}
