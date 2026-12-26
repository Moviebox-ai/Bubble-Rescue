import { ACHIEVEMENTS, ANIMAL_IDS, ANIMALS, DAILY_LOGIN_REWARDS, POWER_UPS } from './constants';
import {
  AnimalId,
  BubbleSkinId,
  PowerUpType,
  SaveData,
} from './types';

const POWER_UP_IDS: PowerUpType[] = POWER_UPS.map((p) => p.id);

const STORAGE_KEY = 'bubble_rescue_save_v1';

export function getTodayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getPreviousDateKey(dateKey: string): string | null {
  const match = /^(\\d{4})-(\\d{2})-(\\d{2})$/.exec(dateKey);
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
    coins: 240,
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
      rewardCoins: 120,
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
  };
}

export function loadSave(): SaveData {
  const today = getTodayKey();
  const fallback = createDefaultSave(today);
  if (typeof window === 'undefined' || !window.localStorage) return fallback;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SaveData>;

    const merged: SaveData = {
      ...fallback,
      ...parsed,
      animalRescueCounts: {
        ...fallback.animalRescueCounts,
        ...(parsed.animalRescueCounts ?? {}),
      },
      powerUps: {
        ...fallback.powerUps,
        ...(parsed.powerUps ?? {}),
      },
      dailyLogin: {
        ...fallback.dailyLogin,
        ...(parsed.dailyLogin ?? {}),
      },
      dailyMission:
        parsed.dailyMission && parsed.dailyMission.dateKey === today
          ? { ...fallback.dailyMission, ...parsed.dailyMission }
          : {
              dateKey: today,
              targetRescues: 5,
              progressRescues: 0,
              rewardCoins: 120,
              claimed: false,
            },
      settings: {
        ...fallback.settings,
        ...(parsed.settings ?? {}),
      },
      monetization: {
        ...fallback.monetization,
        ...(parsed.monetization ?? {}),
      },
      unlockedAnimals: Array.isArray(parsed.unlockedAnimals)
        ? parsed.unlockedAnimals.filter((id): id is AnimalId => ANIMAL_IDS.includes(id))
        : fallback.unlockedAnimals,
      unlockedPowerUps: Array.isArray(parsed.unlockedPowerUps)
        ? parsed.unlockedPowerUps.filter((id): id is PowerUpType => POWER_UP_IDS.includes(id))
        : [],
      unlockedSkins: Array.isArray(parsed.unlockedSkins)
        ? (parsed.unlockedSkins as BubbleSkinId[])
        : fallback.unlockedSkins,
      claimedAchievements: Array.isArray(parsed.claimedAchievements)
        ? parsed.claimedAchievements
        : [],
      leaderboard: Array.isArray(parsed.leaderboard) ? parsed.leaderboard.slice(0, 10) : [],
    };
    if (!merged.unlockedSkins.includes('classic')) merged.unlockedSkins.unshift('classic');
    // Ensure all animals unlocked by the player's current highest level are present
    const levelUnlocked = new Set<AnimalId>(merged.unlockedAnimals);
    for (const animal of ANIMALS) {
      if (animal.unlockLevel <= merged.highestUnlockedLevel) {
        levelUnlocked.add(animal.id);
      }
    }
    merged.unlockedAnimals = Array.from(levelUnlocked);
    return merged;
  } catch {
    return fallback;
  }
}

export function persistSave(data: SaveData): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Storage quota or privacy mode fallback
  }
}

export function resetSave(): SaveData {
  const fresh = createDefaultSave();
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

  const nextHighestLevel = Math.max(data.highestUnlockedLevel, Math.min(100, params.levelNumber + 1));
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
          rewardCoins: 120,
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
  };
  persistSave(updated);
  return updated;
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
