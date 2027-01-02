import { ACHIEVEMENTS, ANIMAL_IDS, ANIMALS, BUBBLE_SKINS, DAILY_LOGIN_REWARDS, POWER_UPS, TOTAL_LEVELS } from './constants';
import {
  deletePlaygamaStorage,
  isPlaygamaPlatformActive,
  savePlaygamaStorage,
} from '../platform/playgama-service';
import { unwrapSignedSave, wrapSignedSave } from '../security/save-integrity';
import {
  AnimalId,
  BubbleSkinId,
  PowerUpType,
  SaveData,
  SpecialBubbleType,
} from './types';

const POWER_UP_IDS: PowerUpType[] = POWER_UPS.map((p) => p.id);

export const STORAGE_KEY = 'bubble_rescue_save_v1';

export function getTodayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getPreviousDateKey(dateKey: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) return null;
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

export function createDefaultSave(todayKey: string = getTodayKey()): SaveData {
  return {
    version: 1,
    coins: 100,
    highestUnlockedLevel: 1,
    levelStars: {},
    levelBestScores: {},
    highScore: 0,
    totalAnimalsRescued: 0,
    animalRescueCounts: {
      panda: 0,
      rabbit: 0,
      kitten: 0,
      puppy: 0,
      fox: 0,
      penguin: 0,
      koala: 0,
      duckling: 0,
      bear: 0,
      owl: 0,
      hamster: 0,
      unicorn: 0,
    },
    unlockedAnimals: ['panda'],
    powerUps: {
      rainbow: 2,
      bomb: 2,
      lightning: 1,
      fire: 1,
      extra_moves: 1,
      aim_booster: 2,
    },
    unlockedPowerUps: [],
    powerUpsUsed: 0,
    bestCombo: 0,
    unlockedSkins: ['classic'],
    equippedSkin: 'classic',
    claimedAchievements: [],
    dailyLogin: {
      lastClaimDate: null,
      streak: 0,
    },
    dailyMission: {
      dateKey: todayKey,
      targetRescues: 5,
      progressRescues: 0,
      rewardCoins: 75,
      claimed: false,
    },
    leaderboard: [],
    settings: {
      soundEnabled: true,
      musicEnabled: true,
      colorblindSymbols: true,
    },
    monetization: {
      adsRemoved: false,
      premiumPackOwned: false,
    },
    levelsClearedSinceInterstitial: 0,
    winStreak: 0,
    tutorialDone: false,
    endlessHighScore: 0,
  };
}


function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function boundedInt(value: unknown, fallback: number, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(value)));
}

function validDateKey(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function sanitizeNumberRecord(value: unknown, maxLevel: number, maxValue: number): Record<number, number> {
  const result: Record<number, number> = {};
  if (!isRecord(value)) return result;
  for (const [key, entry] of Object.entries(value)) {
    const id = Number(key);
    if (!Number.isInteger(id) || id < 1 || id > maxLevel || String(id) !== key) continue;
    if (typeof entry !== 'number' || !Number.isFinite(entry)) continue;
    result[id] = boundedInt(entry, 0, 0, maxValue);
  }
  return result;
}

/**
 * localStorage is user-controlled input. Rebuild the save from known fields,
 * whitelist identifiers, and clamp every persisted numeric value before use.
 * This prevents malformed/tampered saves from poisoning runtime game state;
 * it is not an anti-cheat or purchase-verification boundary.
 */
export function sanitizeSaveData(input: unknown, todayKey: string = getTodayKey()): SaveData {
  const fallback = createDefaultSave(todayKey);
  if (!isRecord(input)) return fallback;

  const levelStars = sanitizeNumberRecord(input.levelStars, TOTAL_LEVELS, 3);
  const levelBestScores = sanitizeNumberRecord(input.levelBestScores, TOTAL_LEVELS, 1_000_000_000);
  const rawAnimalCounts = isRecord(input.animalRescueCounts) ? input.animalRescueCounts : {};
  const animalRescueCounts = { ...fallback.animalRescueCounts };
  for (const id of ANIMAL_IDS) animalRescueCounts[id] = boundedInt(rawAnimalCounts[id], 0, 0, 1_000_000_000);

  const rawPowerUps = isRecord(input.powerUps) ? input.powerUps : {};
  const powerUps = { ...fallback.powerUps };
  for (const id of POWER_UP_IDS) powerUps[id] = boundedInt(rawPowerUps[id], fallback.powerUps[id], 0, 999);

  const skinIds = BUBBLE_SKINS.map((skin) => skin.id);
  const unlockedSkins = Array.isArray(input.unlockedSkins)
    ? Array.from(new Set(input.unlockedSkins.filter((id): id is BubbleSkinId => typeof id === 'string' && skinIds.includes(id as BubbleSkinId))))
    : [...fallback.unlockedSkins];
  if (!unlockedSkins.includes('classic')) unlockedSkins.unshift('classic');
  const equippedSkin = typeof input.equippedSkin === 'string' && unlockedSkins.includes(input.equippedSkin as BubbleSkinId)
    ? input.equippedSkin as BubbleSkinId
    : 'classic';

  const unlockedAnimals = Array.isArray(input.unlockedAnimals)
    ? Array.from(new Set(input.unlockedAnimals.filter((id): id is AnimalId => typeof id === 'string' && ANIMAL_IDS.includes(id as AnimalId))))
    : [...fallback.unlockedAnimals];
  const unlockedPowerUps = Array.isArray(input.unlockedPowerUps)
    ? Array.from(new Set(input.unlockedPowerUps.filter((id): id is PowerUpType => typeof id === 'string' && POWER_UP_IDS.includes(id as PowerUpType))))
    : [];
  const achievementIds = ACHIEVEMENTS.map((achievement) => achievement.id);
  const claimedAchievements = Array.isArray(input.claimedAchievements)
    ? Array.from(new Set(input.claimedAchievements.filter((id): id is string => typeof id === 'string' && achievementIds.includes(id))))
    : [];

  const rawLogin = isRecord(input.dailyLogin) ? input.dailyLogin : {};
  const lastClaimDate = rawLogin.lastClaimDate === null || validDateKey(rawLogin.lastClaimDate)
    ? rawLogin.lastClaimDate
    : null;
  const dailyLogin = { lastClaimDate, streak: boundedInt(rawLogin.streak, 0, 0, 7) };

  const rawMission = isRecord(input.dailyMission) ? input.dailyMission : {};
  const targetRescues = boundedInt(rawMission.targetRescues, fallback.dailyMission.targetRescues, 1, 100);
  const dailyMission = rawMission.dateKey === todayKey
    ? {
        dateKey: todayKey,
        targetRescues,
        progressRescues: boundedInt(rawMission.progressRescues, 0, 0, targetRescues),
        rewardCoins: boundedInt(rawMission.rewardCoins, fallback.dailyMission.rewardCoins, 0, 10_000),
        claimed: typeof rawMission.claimed === 'boolean' ? rawMission.claimed : false,
      }
    : { ...fallback.dailyMission };

  const leaderboard = Array.isArray(input.leaderboard)
    ? input.leaderboard.filter((entry): entry is Record<string, unknown> => isRecord(entry))
        .slice(0, 10)
        .filter((entry) => validDateKey(entry.date))
        .map((entry) => ({
          level: boundedInt(entry.level, 1, 1, TOTAL_LEVELS),
          score: boundedInt(entry.score, 0, 0, 1_000_000_000),
          stars: boundedInt(entry.stars, 0, 0, 3),
          date: entry.date as string,
        }))
    : [];

  const rawSettings = isRecord(input.settings) ? input.settings : {};
  const rawMonetization = isRecord(input.monetization) ? input.monetization : {};
  const highestUnlockedLevel = boundedInt(input.highestUnlockedLevel, 1, 1, TOTAL_LEVELS);
  const levelUnlockedAnimals = new Set<AnimalId>(unlockedAnimals);
  for (const animal of ANIMALS) {
    if (animal.unlockLevel <= highestUnlockedLevel) levelUnlockedAnimals.add(animal.id);
  }

  return {
    version: 1,
    coins: boundedInt(input.coins, fallback.coins, 0, 1_000_000_000),
    highestUnlockedLevel,
    levelStars,
    levelBestScores,
    highScore: boundedInt(input.highScore, 0, 0, 1_000_000_000),
    totalAnimalsRescued: boundedInt(input.totalAnimalsRescued, 0, 0, 1_000_000_000),
    animalRescueCounts,
    unlockedAnimals: Array.from(levelUnlockedAnimals),
    powerUps,
    unlockedPowerUps,
    powerUpsUsed: boundedInt(input.powerUpsUsed, 0, 0, 1_000_000_000),
    bestCombo: boundedInt(input.bestCombo, 0, 0, 10_000),
    unlockedSkins,
    equippedSkin,
    claimedAchievements,
    dailyLogin,
    dailyMission,
    leaderboard,
    settings: {
      soundEnabled: typeof rawSettings.soundEnabled === 'boolean' ? rawSettings.soundEnabled : fallback.settings.soundEnabled,
      musicEnabled: typeof rawSettings.musicEnabled === 'boolean' ? rawSettings.musicEnabled : fallback.settings.musicEnabled,
      colorblindSymbols: typeof rawSettings.colorblindSymbols === 'boolean' ? rawSettings.colorblindSymbols : fallback.settings.colorblindSymbols,
      language:
        rawSettings.language === 'en' || rawSettings.language === 'hi' || rawSettings.language === 'auto'
          ? rawSettings.language
          : 'auto',
      personalizedAdsConsent:
        typeof rawSettings.personalizedAdsConsent === 'boolean'
          ? rawSettings.personalizedAdsConsent
          : false,
    },
    // These client-side flags are not verified purchase entitlements.
    monetization: {
      adsRemoved: typeof rawMonetization.adsRemoved === 'boolean' ? rawMonetization.adsRemoved : false,
      premiumPackOwned: typeof rawMonetization.premiumPackOwned === 'boolean' ? rawMonetization.premiumPackOwned : false,
    },
    levelsClearedSinceInterstitial: boundedInt(input.levelsClearedSinceInterstitial, 0, 0, 1_000_000),
    winStreak: boundedInt(input.winStreak, 0, 0, 999),
    tutorialDone: typeof input.tutorialDone === 'boolean' ? input.tutorialDone : false,
    endlessHighScore: boundedInt(input.endlessHighScore, 0, 0, 1_000_000_000),
  };
}

let hydratedPlaygamaSave: SaveData | null = null;

/**
 * Populates the in-memory save cache from Playgama Bridge Storage during app boot
 * so subsequent synchronous `loadSave()` calls restore cloud/platform progress.
 */
export function hydrateSaveFromStorage(raw: unknown): SaveData {
  const today = getTodayKey();
  const unwrapped = unwrapSignedSave(raw);
  if (unwrapped.status === 'tampered' || unwrapped.status === 'invalid' || !unwrapped.data) {
    hydratedPlaygamaSave = createDefaultSave(today);
    return hydratedPlaygamaSave;
  }
  hydratedPlaygamaSave = sanitizeSaveData(unwrapped.data, today);
  return hydratedPlaygamaSave;
}

export function loadSave(): SaveData {
  const today = getTodayKey();
  const fallback = createDefaultSave(today);
  if (typeof window === 'undefined') return fallback;

  if (isPlaygamaPlatformActive()) {
    return hydratedPlaygamaSave ? sanitizeSaveData(hydratedPlaygamaSave, today) : fallback;
  }

  try {
    const storage = window.localStorage;
    if (!storage) return fallback;
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const unwrapped = unwrapSignedSave(raw);
    if (unwrapped.status === 'tampered' || unwrapped.status === 'invalid' || !unwrapped.data) {
      return fallback;
    }
    return sanitizeSaveData(unwrapped.data, today);
  } catch {
    return fallback;
  }
}

export function persistSave(data: SaveData): void {
  if (typeof window === 'undefined') return;
  const sanitized = sanitizeSaveData(data);
  const signedPayload = wrapSignedSave(JSON.stringify(sanitized));

  if (isPlaygamaPlatformActive()) {
    hydratedPlaygamaSave = sanitized;
    void savePlaygamaStorage(STORAGE_KEY, signedPayload);
    return;
  }

  try {
    const storage = window.localStorage;
    if (!storage) return;
    storage.setItem(STORAGE_KEY, signedPayload);
  } catch {
    // Storage quota or privacy mode fallback
  }
}

export function resetSave(): SaveData {
  const fresh = createDefaultSave();
  if (isPlaygamaPlatformActive()) {
    hydratedPlaygamaSave = fresh;
    void deletePlaygamaStorage(STORAGE_KEY);
    return fresh;
  }
  persistSave(fresh);
  return fresh;
}

export function getTotalStars(data: SaveData): number {
  return Object.values(data.levelStars).reduce((sum, s) => sum + s, 0);
}

export function getLevelsCleared(data: SaveData): number {
  return Object.keys(data.levelStars).length;
}

export function canClaimDailyLogin(data: SaveData, today: string = getTodayKey()): boolean {
  return data.dailyLogin.lastClaimDate !== today;
}

export function claimDailyLoginReward(data: SaveData, today: string = getTodayKey()): {
  updated: SaveData;
  rewardCoins: number;
  streak: number;
} {
  if (!canClaimDailyLogin(data, today)) {
    return { updated: data, rewardCoins: 0, streak: data.dailyLogin.streak };
  }
  const previousDay = getPreviousDateKey(today);
  const wasConsecutive = previousDay !== null && data.dailyLogin.lastClaimDate === previousDay;
  const nextStreak = wasConsecutive && data.dailyLogin.streak < 7 ? data.dailyLogin.streak + 1 : 1;
  const rewardCoins = DAILY_LOGIN_REWARDS[(nextStreak - 1) % DAILY_LOGIN_REWARDS.length];
  const updated: SaveData = {
    ...data,
    coins: data.coins + rewardCoins,
    dailyLogin: {
      lastClaimDate: today,
      streak: nextStreak,
    },
  };
  persistSave(updated);
  return { updated, rewardCoins, streak: nextStreak };
}

export function claimDailyMissionReward(data: SaveData): {
  updated: SaveData;
  rewardCoins: number;
} {
  if (data.dailyMission.claimed || data.dailyMission.progressRescues < data.dailyMission.targetRescues) {
    return { updated: data, rewardCoins: 0 };
  }
  const rewardCoins = data.dailyMission.rewardCoins;
  const updated: SaveData = {
    ...data,
    coins: data.coins + rewardCoins,
    dailyMission: {
      ...data.dailyMission,
      claimed: true,
    },
  };
  persistSave(updated);
  return { updated, rewardCoins };
}

export function getAchievementMetric(data: SaveData, metric: string): number {
  switch (metric) {
    case 'levels_cleared':
      return getLevelsCleared(data);
    case 'animals_rescued':
      return data.totalAnimalsRescued;
    case 'total_stars':
      return getTotalStars(data);
    case 'high_score':
      return data.highScore;
    case 'best_combo':
      return data.bestCombo;
    case 'powerups_used':
      return data.powerUpsUsed;
    default:
      return 0;
  }
}

export function claimAchievement(data: SaveData, id: string): { updated: SaveData; rewardCoins: number } {
  const def = ACHIEVEMENTS.find((a) => a.id === id);
  if (!def || data.claimedAchievements.includes(id)) {
    return { updated: data, rewardCoins: 0 };
  }
  if (getAchievementMetric(data, def.metric) < def.target) {
    return { updated: data, rewardCoins: 0 };
  }
  const updated: SaveData = {
    ...data,
    coins: data.coins + def.rewardCoins,
    claimedAchievements: [...data.claimedAchievements, id],
  };
  persistSave(updated);
  return { updated, rewardCoins: def.rewardCoins };
}

export function recordLevelVictory(
  data: SaveData,
  params: {
    levelNumber: number;
    score: number;
    stars: number;
    rewardCoins: number;
    rescuedAnimals: AnimalId[];
    maxCombo: number;
  }
): SaveData {
  const prevStars = data.levelStars[params.levelNumber] ?? 0;
  const prevBest = data.levelBestScores[params.levelNumber] ?? 0;

  const nextHighestLevel = Math.max(data.highestUnlockedLevel, Math.min(TOTAL_LEVELS, params.levelNumber + 1));
  const newRescueCounts = { ...data.animalRescueCounts };
  const unlockedSet = new Set<AnimalId>(data.unlockedAnimals);
  for (const a of params.rescuedAnimals) {
    newRescueCounts[a] = (newRescueCounts[a] ?? 0) + 1;
    unlockedSet.add(a);
  }
  // Level-up unlocks: grant any adorable friend whose unlockLevel has been reached
  for (const animal of ANIMALS) {
    if (animal.unlockLevel <= nextHighestLevel) {
      unlockedSet.add(animal.id);
    }
  }

  const today = getTodayKey();
  const mission =
    data.dailyMission.dateKey === today
      ? {
          ...data.dailyMission,
          progressRescues: Math.min(
            data.dailyMission.targetRescues,
            data.dailyMission.progressRescues + params.rescuedAnimals.length
          ),
        }
      : {
          dateKey: today,
          targetRescues: 5,
          progressRescues: Math.min(5, params.rescuedAnimals.length),
          rewardCoins: 75,
          claimed: false,
        };

  const nextLeaderboard = [
    ...data.leaderboard,
    {
      level: params.levelNumber,
      score: params.score,
      stars: params.stars,
      date: today,
    },
  ]
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);

  const updated: SaveData = {
    ...data,
    coins: data.coins + params.rewardCoins,
    highestUnlockedLevel: nextHighestLevel,
    levelStars: {
      ...data.levelStars,
      [params.levelNumber]: Math.max(prevStars, params.stars),
    },
    levelBestScores: {
      ...data.levelBestScores,
      [params.levelNumber]: Math.max(prevBest, params.score),
    },
    highScore: Math.max(data.highScore, params.score),
    totalAnimalsRescued: data.totalAnimalsRescued + params.rescuedAnimals.length,
    animalRescueCounts: newRescueCounts,
    unlockedAnimals: Array.from(unlockedSet),
    bestCombo: Math.max(data.bestCombo, params.maxCombo),
    dailyMission: mission,
    leaderboard: nextLeaderboard,
    levelsClearedSinceInterstitial: data.levelsClearedSinceInterstitial + 1,
    winStreak: Math.min(999, (data.winStreak ?? 0) + 1),
  };
  persistSave(updated);
  return updated;
}

export function recordLevelDefeat(data: SaveData): SaveData {
  if ((data.winStreak ?? 0) === 0) return data;
  const updated: SaveData = {
    ...data,
    winStreak: 0,
  };
  persistSave(updated);
  return updated;
}

export function getWinStreakBonus(streak: number): {
  bonusMoves: number;
  starterSpecial: SpecialBubbleType | null;
  bonusCoinsPct: number;
} {
  if (streak >= 5) return { bonusMoves: 0, starterSpecial: null, bonusCoinsPct: 50 };
  if (streak >= 3) return { bonusMoves: 0, starterSpecial: null, bonusCoinsPct: 25 };
  if (streak >= 2) return { bonusMoves: 0, starterSpecial: null, bonusCoinsPct: 15 };
  return { bonusMoves: 0, starterSpecial: null, bonusCoinsPct: 0 };
}

export function adjustPowerUpStock(data: SaveData, type: PowerUpType, delta: number, coinCost = 0): SaveData {
  const nextCount = Math.max(0, (data.powerUps[type] ?? 0) + delta);
  const updated: SaveData = {
    ...data,
    coins: Math.max(0, data.coins - coinCost),
    powerUps: {
      ...data.powerUps,
      [type]: nextCount,
    },
    powerUpsUsed: delta < 0 ? data.powerUpsUsed + 1 : data.powerUpsUsed,
  };
  persistSave(updated);
  return updated;
}

/**
 * Unlocks a power-up (if locked) after a completed Rewarded Ad and grants bonus stock.
 */
export function unlockPowerUpWithRewardedAd(
  data: SaveData,
  type: PowerUpType,
  bonusStock = 1
): SaveData {
  const unlockedSet = new Set<PowerUpType>(data.unlockedPowerUps);
  const wasLocked = !unlockedSet.has(type);
  unlockedSet.add(type);
  const currentStock = data.powerUps[type] ?? 0;
  const nextStock = wasLocked ? Math.max(currentStock, bonusStock) : currentStock + bonusStock;

  const updated: SaveData = {
    ...data,
    unlockedPowerUps: Array.from(unlockedSet),
    powerUps: {
      ...data.powerUps,
      [type]: nextStock,
    },
  };
  persistSave(updated);
  return updated;
}

export function addBonusCoins(data: SaveData, amount: number): SaveData {
  const safeAmount = Math.max(0, Math.min(10_000, Math.floor(amount)));
  if (safeAmount <= 0) return data;
  const updated: SaveData = {
    ...data,
    coins: Math.min(1_000_000_000, data.coins + safeAmount),
  };
  persistSave(updated);
  return updated;
}

export function markTutorialDone(data: SaveData): SaveData {
  if (data.tutorialDone) return data;
  const updated: SaveData = {
    ...data,
    tutorialDone: true,
  };
  persistSave(updated);
  return updated;
}

export function updateEndlessHighScore(data: SaveData, score: number): SaveData {
  const safeScore = Math.max(0, Math.min(1_000_000_000, Math.floor(score)));
  if (safeScore <= (data.endlessHighScore ?? 0)) return data;
  const updated: SaveData = {
    ...data,
    endlessHighScore: safeScore,
    highScore: Math.max(data.highScore, safeScore),
  };
  persistSave(updated);
  return updated;
}
