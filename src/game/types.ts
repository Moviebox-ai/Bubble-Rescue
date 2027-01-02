export type BubbleColor = 'red' | 'blue' | 'yellow' | 'green' | 'purple' | 'orange';

export type PowerUpType =
  | 'rainbow'
  | 'bomb'
  | 'lightning'
  | 'fire'
  | 'extra_moves'
  | 'aim_booster';

export type SpecialBubbleType = 'rainbow' | 'bomb' | 'lightning' | 'fire';

export type AnimalId =
  | 'panda'
  | 'rabbit'
  | 'kitten'
  | 'puppy'
  | 'fox'
  | 'penguin'
  | 'koala'
  | 'duckling'
  | 'bear'
  | 'owl'
  | 'hamster'
  | 'unicorn';

export type WorldId =
  | 'forest'
  | 'ocean'
  | 'snow'
  | 'candy'
  | 'galaxy'
  | 'volcano'
  | 'desert'
  | 'jungle'
  | 'crystal'
  | 'sakura'
  | 'throne';

export type BubbleSkinId = 'classic' | 'crystal' | 'starry' | 'pearl' | 'candy';

export type ScreenName =
  | 'splash'
  | 'home'
  | 'worlds'
  | 'playing'
  | 'collection'
  | 'rewards'
  | 'settings';

export interface GridCoord {
  row: number;
  col: number;
}

export interface BubbleCell {
  id: number;
  row: number;
  col: number;
  color: BubbleColor;
  animal?: AnimalId;
  frost?: boolean; // Optional sturdy outer frost ring (cracks once before popping)
  special?: SpecialBubbleType;
  wobble?: number;
}

export interface WorldDef {
  id: WorldId;
  name: string;
  startLevel: number;
  endLevel: number;
  backgroundUrl: string;
  accentHex: string;
  secondaryHex: string;
  frameColor: string;
  tintOverlay: string;
  description: string;
  ambientParticle: 'pollen' | 'sparkle' | 'snow' | 'sprinkle' | 'star';
  mapNumber?: number;
  mapKey?: string;
  bgFilter?: string;
  biomeId?: WorldId;
}

export interface AnimalDef {
  id: AnimalId;
  name: string;
  worldId: WorldId;
  unlockLevel: number; // Player level (highestUnlockedLevel) that automatically unlocks this friend
  furPrimary: string;
  furSecondary: string;
  accent: string;
  bio: string;
  unlockGoal: number; // Rescued count to reach mastery badge
}

export interface PowerUpDef {
  id: PowerUpType;
  name: string;
  shortDesc: string;
  coinCost: number;
  keyHint: string;
  color: string;
  isProjectile: boolean;
}

export interface BubbleSkinDef {
  id: BubbleSkinId;
  name: string;
  costCoins: number;
  description: string;
  premiumLabel?: string;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  rewardCoins: number;
  target: number;
  metric: 'levels_cleared' | 'animals_rescued' | 'total_stars' | 'high_score' | 'best_combo' | 'powerups_used';
}

export interface BossConfig {
  id?: string;
  zone?: string;
  theme?: string;
  personality?:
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
  specialAttack?: string;
  abilityWarning?: string;
  defenseName?: string;
  cinematicIntro?: boolean;
  worldId: WorldId;
  name: string;
  icon: string;
  portraitUrl: string;
  portraitFilter?: string;
  ornament?: 'none' | 'halo' | 'horns' | 'eclipse' | 'crown' | 'spires' | 'petals' | 'prism';
  accentHex: string;
  barGradient: string;
  barBackground: string;
  health: number;
  attackEveryShots: number;
}

export interface LevelConfig {
  levelNumber: number;
  worldId: WorldId;
  name: string;
  moves: number;
  colors: BubbleColor[];
  starThresholds: [number, number, number];
  rewardCoins: number;
  isHandcrafted: boolean;
  bubbles: Array<{
    row: number;
    col: number;
    color: BubbleColor;
    animal?: AnimalId;
    frost?: boolean;
  }>;
  rescueTarget: number;
  boss?: BossConfig;
}

export interface LeaderboardEntry {
  level: number;
  score: number;
  stars: number;
  date: string;
}

export interface DailyMissionState {
  dateKey: string;
  targetRescues: number;
  progressRescues: number;
  rewardCoins: number;
  claimed: boolean;
}

export interface SaveData {
  version: number;
  coins: number;
  highestUnlockedLevel: number;
  levelStars: Record<number, number>;
  levelBestScores: Record<number, number>;
  highScore: number;
  totalAnimalsRescued: number;
  animalRescueCounts: Record<AnimalId, number>;
  unlockedAnimals: AnimalId[];
  powerUps: Record<PowerUpType, number>;
  unlockedPowerUps: PowerUpType[];
  powerUpsUsed: number;
  bestCombo: number;
  unlockedSkins: BubbleSkinId[];
  equippedSkin: BubbleSkinId;
  claimedAchievements: string[];
  dailyLogin: {
    lastClaimDate: string | null;
    streak: number;
  };
  dailyMission: DailyMissionState;
  leaderboard: LeaderboardEntry[];
  settings: {
    soundEnabled: boolean;
    musicEnabled: boolean;
    colorblindSymbols: boolean;
    language?: 'auto' | 'en' | 'hi';
    personalizedAdsConsent?: boolean;
  };
  monetization: {
    adsRemoved: boolean;
    premiumPackOwned: boolean;
  };
  levelsClearedSinceInterstitial: number;
  winStreak?: number;
  tutorialDone?: boolean;
  endlessHighScore?: number;
}

export interface FlyingProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: BubbleColor;
  special?: SpecialBubbleType;
  radius: number;
  trail: Array<{ x: number; y: number; alpha: number }>;
}

export interface FallingBubble {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: BubbleColor;
  animal?: AnimalId;
  rotation: number;
  vRot: number;
  scale: number;
}

export interface RescuedAnimalAnim {
  animal: AnimalId;
  startX: number;
  startY: number;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  t: number;
  duration: number;
  scale: number;
}

export interface FloatingPopup {
  text: string;
  x: number;
  y: number;
  vy: number;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export type ActiveGamePhase = 'playing' | 'paused' | 'victory' | 'gameover';

export interface HudSnapshot {
  phase: ActiveGamePhase;
  levelNumber: number;
  levelName: string;
  worldId: WorldId;
  score: number;
  bestScore: number;
  movesLeft: number;
  maxMoves: number;
  rescuedCount: number;
  rescueTarget: number;
  remainingAnimals: AnimalId[];
  combo: number;
  starsEarned: number;
  starThresholds: [number, number, number];
  rewardCoinsEarned: number;
  currentColor: BubbleColor;
  nextColor: BubbleColor;
  activeSpecial: SpecialBubbleType | null;
  aimBoosterShots: number;
  powerUpInventory: Record<PowerUpType, number>;
  unlockedPowerUps: PowerUpType[];
  canShoot: boolean;
  isResolving: boolean;
  extraMovesAdUsed: boolean;
  rescuedThisLevel: AnimalId[];
  mutedSfx: boolean;
  mutedMusic: boolean;
  bossName: string | null;
  bossIcon: string | null;
  bossWorldId: WorldId | null;
  bossPortraitUrl: string | null;
  bossAccentHex: string | null;
  bossBarGradient: string | null;
  bossBarBackground: string | null;
  bossHealth: number;
  bossMaxHealth: number;
  bossAttacks: number;
  bossPhase: 1 | 2 | 3;
  bossWeakColor: BubbleColor | null;
  bossZone: string | null;
  bossSpecialAttack: string | null;
  bossIntroActive: boolean;
  bossAbilityTitle?: string | null;
  bossAbilityCharging?: boolean;
  bossChargeProgress?: number;
  bossDefenseName?: string | null;
  bossDefenseReady?: boolean;
  bossDefenseCooldownRatio?: number;
  bossPortraitFilter?: string | null;
  feverCharge?: number;
  feverSpecialReady?: SpecialBubbleType | null;
  winStreak?: number;
  shotsFired?: number;
  isNewBest?: boolean;
  doubleCoinsAdUsed?: boolean;
  tutorialActive?: boolean;
  lastFiveWarning?: boolean;
  endlessMode?: boolean;
  rowsUntilDrop?: number;
}
