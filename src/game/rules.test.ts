import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isPlaygamaHostEnvironment,
  resolvePlaygamaBannerAction,
  resolveRewardedStateResult,
} from '../platform/playgama-service';
import { isHostAllowed, parseAllowedHosts } from '../security/domain-guard';
import { unwrapSignedSave, wrapSignedSave } from '../security/save-integrity';
import {
  detectLanguageFromTag,
  nextLanguagePreference,
  resolveAppLanguage,
} from '../i18n/translations';
import { AudioManager, shouldPlayBackgroundMusic } from './audio-manager';
import {
  addBonusCoins,
  getWinStreakBonus,
  hydrateSaveFromStorage,
  markTutorialDone,
  updateEndlessHighScore,
} from './save-manager';
import {
  applyClearToCells,
  calculateShotScore,
  calculateStars,
  evaluateBoardOutcome,
  findFloatingBubbles,
  findMatchCluster,
  findRainbowMatches,
} from './bubble-engine';
import { BUBBLE_COLLISION_FACTOR, cellKey, clampAimAngle, computeAimTrajectory, findBestSnapCell, findBubbleCollision, getNeighbors, gridToPixel } from './collision';
import { ANIMALS, BUBBLE_DIAMETER, resolveAssetUrl, TOTAL_LEVELS, WORLDS } from './constants';
import { createLevelAttempt, getAllLevels, getBossConfig } from './level-manager';
import { getMapBackgroundUrls, getMapForLevel, LEVEL_MAPS } from './level-maps';
import {
  BOSS_ABILITY_PROFILES,
  BOSS_ARENA_X,
  BOSS_ARENA_Y,
  BOSS_HIT_RADIUS,
  buildBossShieldBubbles,
  calculateBossDamage,
  computeBossArenaDamage,
  computeBossArenaTrajectory,
  computeExpectedRescuedFromBoss,
  findBossShieldHit,
  getBossAbilityProfile,
  getBossAttackProfile,
  getBossPhase,
  getBossShieldBubblePos,
  getBossShieldCount,
  getBossShieldProfile,
  isBossAttackDue,
  isBossShieldBubblePhased,
} from './boss-system';
import { createBossAbilityVfx } from './boss-abilities';
import {
  BOSS_DEFENSE_PROFILES,
  evaluateBossDefense,
  getBossDefenseCooldown,
  getBossDefenseProfile,
} from './boss-defense';
import {
  BOSS_PERSONALITIES,
  BossAnimationController,
  getBossHealthStage,
  getBossPersonality,
  getBossSpriteSheetId,
} from './boss-animation';
import { BOSS_ROSTER_100, PRESERVED_LEGACY_BOSS_ASSETS } from './boss-roster';
import {
  advanceAnimationTime,
  BUBBLE_KING_SHEETS,
  clampSpriteFps,
  getBubbleKingFrameRect,
  validateSpriteSheetGrid,
} from './bubble-king-atlas';
import { UNITY_ADS_CONFIG, monetizationService } from './monetization';
import { resolveSpecialPowerUpTargets } from './powerups';
import { collectRescueEvents, getRescueEventBonus } from './rescue-system';
import {
  claimAchievement,
  claimDailyLoginReward,
  createDefaultSave,
  recordLevelVictory,
  sanitizeSaveData,
  unlockPowerUpWithRewardedAd,
} from './save-manager';
import { BubbleCell } from './types';

function makeCell(
  row: number,
  col: number,
  color: BubbleCell['color'],
  extra?: Partial<BubbleCell>
): BubbleCell {
  return {
    id: row * 100 + col + 1,
    row,
    col,
    color,
    ...extra,
  };
}


test('background music follows visibility, screen, preference, and active game phase', () => {
  const base = {
    screen: 'playing' as const,
    phase: 'playing' as const,
    musicEnabled: true,
    visibilityState: 'visible' as DocumentVisibilityState,
  };

  assert.equal(shouldPlayBackgroundMusic(base), true);
  assert.equal(shouldPlayBackgroundMusic({ ...base, phase: 'paused' }), false);
  assert.equal(shouldPlayBackgroundMusic({ ...base, phase: 'victory' }), false);
  assert.equal(shouldPlayBackgroundMusic({ ...base, phase: 'gameover' }), false);
  assert.equal(shouldPlayBackgroundMusic({ ...base, visibilityState: 'hidden' }), false);
  assert.equal(shouldPlayBackgroundMusic({ ...base, musicEnabled: false }), false);
  assert.equal(shouldPlayBackgroundMusic({ ...base, screen: 'home' }), false);
});

test('hex neighbor symmetry holds across even and odd rows', () => {
  const nEven = getNeighbors(2, 4);
  assert.equal(nEven.length, 6);
  for (const nb of nEven) {
    const back = getNeighbors(nb.row, nb.col);
    assert.ok(
      back.some((c) => c.row === 2 && c.col === 4),
      `Expected (2,4) in neighbors of (${nb.row},${nb.col})`
    );
  }
});

test('clampAimAngle always points upward within safe reflection range', () => {
  const left = clampAimAngle(-500, 900);
  const right = clampAimAngle(1200, 900);
  assert.ok(left < 0 && left > -Math.PI);
  assert.ok(right < 0 && right > -Math.PI);
  const up = clampAimAngle(244, 100);
  assert.ok(Math.abs(up + Math.PI / 2) < 0.05);
});

test('findMatchCluster returns connected same-color components only', () => {
  const grid = new Map<string, BubbleCell>();
  [
    makeCell(0, 0, 'red'),
    makeCell(0, 1, 'red'),
    makeCell(0, 2, 'blue'),
    makeCell(1, 0, 'red'),
    makeCell(0, 5, 'red'), // disconnected red
  ].forEach((c) => grid.set(cellKey(c.row, c.col), c));

  const cluster = findMatchCluster(grid, { row: 0, col: 0 }, 'red');
  assert.equal(cluster.length, 3);
});

test('findRainbowMatches clears adjacent matching color clusters', () => {
  const grid = new Map<string, BubbleCell>();
  [
    makeCell(0, 2, 'blue'),
    makeCell(1, 2, 'blue'), // adjacent to (2,2)
    makeCell(1, 1, 'green'), // adjacent to (2,2)
    makeCell(2, 1, 'green'), // adjacent to (2,2)
    makeCell(2, 2, 'yellow'), // rainbow landing spot touching blue & green pairs
  ].forEach((c) => grid.set(cellKey(c.row, c.col), c));

  const matched = findRainbowMatches(grid, { row: 2, col: 2 });
  assert.equal(matched.length, 5);
});

test('findFloatingBubbles detects islands disconnected from row 0 ceiling', () => {
  const grid = new Map<string, BubbleCell>();
  // Anchored pair
  grid.set(cellKey(0, 0), makeCell(0, 0, 'red'));
  grid.set(cellKey(1, 0), makeCell(1, 0, 'blue'));
  // Floating island at rows 3 and 4
  grid.set(cellKey(3, 5), makeCell(3, 5, 'green', { animal: 'panda' }));
  grid.set(cellKey(4, 5), makeCell(4, 5, 'yellow'));

  const floating = findFloatingBubbles(grid);
  assert.equal(floating.length, 2);
  const rescues = collectRescueEvents(floating);
  assert.equal(rescues.length, 1);
  assert.equal(rescues[0].animal, 'panda');
});

test('frost bubbles crack once on normal match and pop cleanly on bomb', () => {
  const grid = new Map<string, BubbleCell>();
  const frosted = makeCell(0, 3, 'blue', { frost: true });
  grid.set(cellKey(0, 3), frosted);

  const normalHit = applyClearToCells(grid, [frosted], false);
  assert.equal(normalHit.cracked.length, 1);
  assert.equal(normalHit.popped.length, 0);
  assert.equal(grid.get(cellKey(0, 3))?.frost, false);

  const bombHit = applyClearToCells(grid, [frosted], true);
  assert.equal(bombHit.popped.length, 1);
  assert.equal(grid.size, 0);
});

test('bomb, lightning, and fire power-ups target expected grid shapes', () => {
  const grid = new Map<string, BubbleCell>();
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 9; c++) {
      grid.set(cellKey(r, c), makeCell(r, c, 'red'));
    }
  }
  const bombRes = resolveSpecialPowerUpTargets('bomb', { row: 2, col: 4 }, grid);
  assert.ok(bombRes.targets.length >= 10);
  assert.equal(bombRes.ignoreFrost, true);

  const lightRes = resolveSpecialPowerUpTargets('lightning', { row: 2, col: 4 }, grid);
  assert.ok(lightRes.targets.length >= 6);
  const impactX = gridToPixel(2, 4).x;
  assert.ok(lightRes.targets.every((c) => Math.abs(gridToPixel(c.row, c.col).x - impactX) < 35));

  const fireRes = resolveSpecialPowerUpTargets('fire', { row: 2, col: 4 }, grid);
  assert.ok(fireRes.targets.length >= bombRes.targets.length);
});


test('aim preview and live projectile share one collision radius', () => {
  const bubble = makeCell(0, 0, 'red');
  const grid = new Map<string, BubbleCell>([[cellKey(0, 0), bubble]]);
  const center = gridToPixel(0, 0);
  const collisionDistance = BUBBLE_DIAMETER * BUBBLE_COLLISION_FACTOR;

  assert.equal(
    findBubbleCollision(center.x + collisionDistance - 0.5, center.y, grid, BUBBLE_COLLISION_FACTOR)?.id,
    bubble.id
  );
  assert.equal(
    findBubbleCollision(center.x + collisionDistance + 0.5, center.y, grid, BUBBLE_COLLISION_FACTOR),
    null
  );
});

test('trajectory reflection bounces cleanly off walls and stops at bubble hit', () => {
  const grid = new Map<string, BubbleCell>();
  grid.set(cellKey(0, 4), makeCell(0, 4, 'red'));
  const straight = computeAimTrajectory(-Math.PI / 2, grid, 1, 200);
  assert.ok(straight.points.length > 5);
  assert.ok(straight.hitCoord !== null);

  const angled = computeAimTrajectory(-0.38, grid, 2, 220);
  assert.ok(angled.points.length > 10);
});

test('win/loss evaluation and star/score calculations behave accurately', () => {
  assert.equal(
    evaluateBoardOutcome({
      remainingRescueCount: 0,
      movesLeft: 3,
      dangerLineCrossed: false,
      totalRemainingBubbles: 10,
    }),
    'victory'
  );
  assert.equal(
    evaluateBoardOutcome({
      remainingRescueCount: 2,
      movesLeft: 0,
      dangerLineCrossed: false,
      totalRemainingBubbles: 12,
    }),
    'gameover'
  );
  assert.equal(
    evaluateBoardOutcome({
      remainingRescueCount: 1,
      movesLeft: 8,
      dangerLineCrossed: true,
      totalRemainingBubbles: 8,
    }),
    'gameover'
  );
  assert.equal(
    evaluateBoardOutcome({
      remainingRescueCount: 1,
      movesLeft: 5,
      dangerLineCrossed: false,
      totalRemainingBubbles: 8,
    }),
    'playing'
  );

  assert.equal(calculateStars(1000, [800, 1200, 1800]), 1);
  assert.equal(calculateStars(1500, [800, 1200, 1800]), 2);
  assert.equal(calculateStars(2100, [800, 1200, 1800]), 3);
  assert.ok(calculateShotScore(4, 2, 1, 2) > calculateShotScore(4, 0, 0, 1));
});

test('boss damage scales with cleared bubbles and special shots', () => {
  assert.equal(calculateBossDamage(0, false), 0);
  assert.equal(calculateBossDamage(3, false), 1);
  assert.equal(calculateBossDamage(12, false), 2);
  assert.equal(calculateBossDamage(3, true), 2);
  assert.equal(calculateBossDamage(12, true), 3);
  assert.equal(calculateBossDamage(Number.NaN, true), 0);
  assert.equal(isBossAttackDue(2, 3), false);
  assert.equal(isBossAttackDue(3, 3), true);
  assert.equal(isBossAttackDue(1, 0), true);
});

test('boss encounters assign 10 unique bosses every 10 levels with increasing health and full animation specs', () => {
  const expected = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
  const seenNames = new Set<string>();
  const seenPortraits = new Set<string>();
  const seenPersonalities = new Set<string>();
  let prevHp = 0;

  for (let level = 1; level <= 100; level++) {
    const boss = getBossConfig(level);
    assert.equal(Boolean(boss), expected.includes(level), `Unexpected boss assignment at level ${level}`);
    if (boss) {
      assert.ok(boss.name.length > 0);
      assert.ok(boss.icon.length > 0);
      assert.ok(boss.portraitUrl.endsWith('.webp'));
      assert.ok(boss.health > prevHp, `Boss HP must strictly increase at level ${level}: ${boss.health} <= ${prevHp}`);
      prevHp = boss.health;
      assert.ok(boss.specialAttack && boss.specialAttack.length > 0);
      assert.ok(boss.personality && boss.personality in BOSS_PERSONALITIES);
      assert.ok(!seenNames.has(boss.name), `Duplicate boss name: ${boss.name}`);
      assert.ok(!seenPortraits.has(boss.portraitUrl), `Duplicate boss portrait: ${boss.portraitUrl}`);
      assert.ok(!seenPersonalities.has(boss.personality!), `Duplicate boss personality: ${boss.personality}`);
      seenNames.add(boss.name);
      seenPortraits.add(boss.portraitUrl);
      seenPersonalities.add(boss.personality!);
      if (level === 100) {
        assert.equal(boss.name, 'Nebulord');
        assert.equal(boss.cinematicIntro, true);
        assert.equal(boss.attackEveryShots, 2);
      } else {
        assert.equal(boss.attackEveryShots, 3);
      }
    }
  }
  assert.equal(seenNames.size, 10);
  assert.equal(seenPortraits.size, 10);
  assert.equal(seenPersonalities.size, 10);
  assert.equal(BOSS_ROSTER_100.length, 10);
  assert.ok(PRESERVED_LEGACY_BOSS_ASSETS.includes('src/assets/sprites/boss-candy-monarch.webp'));

  for (const entry of BOSS_ROSTER_100) {
    assert.equal(entry.animations.length, 7, `${entry.name} must catalog all 7 animation states`);
    const frameMap = Object.fromEntries(entry.animations.map((a) => [a.state, a.frameCount]));
    assert.deepEqual(frameMap, {
      IDLE: 8,
      HIT: 6,
      HEAVY_HIT: 6,
      ATTACK: 8,
      SPECIAL_ATTACK: 8,
      CRITICAL_DAMAGE: 6,
      DEATH: 8,
    });
  }
  assert.equal(getBossConfig(0), undefined);
  assert.equal(getBossConfig(101), undefined);
  assert.equal(getBossConfig(1001), undefined);

  // Verify all 100 boss encounters (levels 10–1000) have 100 completely unique names (zero repeated bosses)
  const all100Names = new Set<string>();
  for (let lvl = 10; lvl <= 1000; lvl += 10) {
    const b = getBossConfig(lvl);
    assert.ok(b, `Expected boss at level ${lvl}`);
    assert.ok(!all100Names.has(b.name), `Duplicate boss name across 1000 levels at L${lvl}: ${b.name}`);
    all100Names.add(b.name);
    if (lvl >= 110) {
      assert.ok(b.portraitFilter && b.portraitFilter.includes('hue-rotate'), `Expected distinct visual filter at L${lvl}`);
      assert.ok(b.ornament && b.ornament !== 'none', `Expected distinct silhouette ornament at L${lvl}`);
      assert.ok(b.defenseName && b.defenseName.length > 0, `Expected custom defense name at L${lvl}`);
      assert.ok(b.abilityWarning && b.abilityWarning.length > 0, `Expected custom ability warning at L${lvl}`);
    }
  }
  assert.equal(all100Names.size, 100);

  // Verify scaling milestones across levels 110–1000 with Astraeon Grand Finale
  const midBoss = getBossConfig(500);
  assert.ok(midBoss);
  assert.equal(midBoss.name, 'Oaxalon');
  assert.ok(midBoss.health > prevHp);
  assert.equal(midBoss.attackEveryShots, 2);

  const finalBoss = getBossConfig(1000);
  assert.ok(finalBoss);
  assert.equal(finalBoss.name, 'Astraeon');
  assert.ok(finalBoss.health > midBoss.health);
  assert.equal(finalBoss.attackEveryShots, 1);
  assert.equal(finalBoss.cinematicIntro, true);
});

test('boss phases escalate attacks at two health thresholds', () => {
  assert.equal(getBossPhase(100, 100), 1);
  assert.equal(getBossPhase(67, 100), 1);
  assert.equal(getBossPhase(66, 100), 2);
  assert.equal(getBossPhase(34, 100), 2);
  assert.equal(getBossPhase(33, 100), 3);
  assert.equal(getBossPhase(0, 100), 3);
  assert.equal(getBossPhase(Number.NaN, 100), 1);

  assert.deepEqual(getBossAttackProfile(1, 3), {
    shotsRequired: 3,
    frostTargets: 1,
    warning: 'FROST CURSE!',
  });
  assert.deepEqual(getBossAttackProfile(2, 3), {
    shotsRequired: 2,
    frostTargets: 2,
    warning: 'POWER SURGE!',
  });
  assert.deepEqual(getBossAttackProfile(3, 3), {
    shotsRequired: 2,
    frostTargets: 3,
    warning: 'ENRAGED BLIZZARD!',
  });
  assert.equal(getBossAttackProfile(3, 1).shotsRequired, 1);
});

test('each level attempt randomizes bubble positions without losing anchors or rescue targets', () => {
  const seededRandom = (seed: number): (() => number) => {
    let state = seed >>> 0;
    return () => {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 4294967296;
    };
  };

  for (const levelNumber of [1, 20, 21, 40, 60, 80, 100]) {
    const first = createLevelAttempt(levelNumber, seededRandom(1234 + levelNumber));
    const second = createLevelAttempt(levelNumber, seededRandom(9876 + levelNumber));
    const original = getAllLevels()[levelNumber - 1];

    assert.equal(first.bubbles.length, original.bubbles.length);
    assert.equal(first.bubbles.filter((bubble) => bubble.row === 0).length,
      original.bubbles.filter((bubble) => bubble.row === 0).length);
    assert.equal(first.bubbles.filter((bubble) => bubble.animal).length, original.rescueTarget);
    assert.equal(second.bubbles.filter((bubble) => bubble.animal).length, original.rescueTarget);

    for (const attempt of [first, second]) {
      const occupied = new Set(attempt.bubbles.map((bubble) => `${bubble.row},${bubble.col}`));
      assert.equal(occupied.size, attempt.bubbles.length, `Duplicate spawn position in level ${levelNumber}`);
      assert.ok(attempt.bubbles.every((bubble) => bubble.row >= 0 && bubble.col >= 0));
    }

    const positions = (attempt: typeof first) =>
      attempt.bubbles.map((bubble) => `${bubble.row},${bubble.col}`).join('|');
    assert.notEqual(positions(first), positions(second), `Expected fresh layouts for level ${levelNumber}`);
    assert.deepEqual(original.bubbles.map((bubble) => [bubble.row, bubble.col]),
      getAllLevels()[levelNumber - 1].bubbles.map((bubble) => [bubble.row, bubble.col]));
  }
});

test('all 1000 level configs are valid, balanced, and contain reachable rescue targets', () => {
  const levels = getAllLevels();
  assert.equal(levels.length, TOTAL_LEVELS);
  assert.equal(levels.filter((l) => l.isHandcrafted).length, 20);

  for (const lvl of levels) {
    assert.ok(lvl.moves >= 15, `Level ${lvl.levelNumber} moves too low: ${lvl.moves}`);
    assert.ok(lvl.rescueTarget >= 2, `Level ${lvl.levelNumber} needs rescue targets`);
    assert.ok(lvl.colors.length >= 3, `Level ${lvl.levelNumber} needs at least 3 colors`);
    const actualAnimals = lvl.bubbles.filter((b) => b.animal).length;
    assert.equal(actualAnimals, lvl.rescueTarget, `Level ${lvl.levelNumber} animal count mismatch`);
    assert.equal(Boolean(lvl.boss), lvl.levelNumber % 10 === 0, `Level ${lvl.levelNumber} boss mismatch`);
    assert.ok(
      lvl.bubbles.some((b) => b.row === 0),
      `Level ${lvl.levelNumber} missing row 0 anchor bubbles`
    );
  }
  // Confirm high-tier difficulty scaling (6 colors, higher frost, higher boss HP)
  assert.equal(levels[499].colors.length, 6);
  assert.ok(levels[999].bubbles.some((b) => b.frost));
  assert.ok(levels[999].boss && levels[999].boss.health >= 80);

  // Confirm 11 separate world maps (5 classic 20-level maps + 6 new 150-level maps with unique backgrounds)
  assert.equal(WORLDS.length, 11);
  assert.equal(new Set(WORLDS.map((w) => w.backgroundUrl)).size, 11);
  for (const w of WORLDS.slice(0, 5)) {
    assert.equal(levels.filter((l) => l.worldId === w.id).length, 20);
  }
  // Confirm 50 separate 20-level maps (1–20 ... 981–1000) with 17 unique painted backgrounds and zero adjacent repeats
  assert.equal(LEVEL_MAPS.length, 50);
  assert.equal(getMapBackgroundUrls().length, 17);
  for (let i = 0; i < LEVEL_MAPS.length; i++) {
    const m = LEVEL_MAPS[i];
    assert.equal(m.startLevel, i * 20 + 1);
    assert.equal(m.endLevel, (i + 1) * 20);
    if (i > 0) {
      assert.notEqual(
        m.backgroundUrl,
        LEVEL_MAPS[i - 1].backgroundUrl,
        `Adjacent maps ${i} and ${i + 1} share the same background image`
      );
    }
  }
  assert.notEqual(getMapForLevel(100).mapKey, getMapForLevel(101).mapKey);
  assert.notEqual(getMapForLevel(120).mapKey, getMapForLevel(121).mapKey);
  assert.equal(getMapForLevel(1000).name, 'Astral Sovereign');
});

test('save sanitizer rejects malformed and tampered persisted values while preserving valid progress', () => {
  const clean = sanitizeSaveData({
    coins: -999,
    highestUnlockedLevel: 9999,
    levelStars: { '1': 9, '1001': 3 },
    levelBestScores: { '2': Number.POSITIVE_INFINITY },
    animalRescueCounts: { panda: -1, rabbit: 8_000_000_000, unknown: 99 },
    unlockedAnimals: ['panda', 'not-an-animal'],
    powerUps: { bomb: 100_000, rainbow: -2 },
    unlockedPowerUps: ['bomb', 'not-a-power-up'],
    unlockedSkins: ['classic', 'https://attacker.invalid/skin'],
    equippedSkin: 'https://attacker.invalid/skin',
    claimedAchievements: ['first_rescue', 'admin'],
    dailyLogin: { lastClaimDate: '2026-99-99', streak: 999 },
    dailyMission: { dateKey: '2026-12-26', targetRescues: 2, progressRescues: 999, rewardCoins: 9_999_999, claimed: false },
    leaderboard: [{ level: 9999, score: -1, stars: 99, date: '2026-12-26' }, { level: 1, score: 50, stars: 2, date: 'invalid' }],
    settings: { soundEnabled: 'yes', musicEnabled: false, colorblindSymbols: true },
    monetization: { adsRemoved: 'yes', premiumPackOwned: false },
  }, '2026-12-26');
  assert.equal(clean.coins, 0);
  assert.equal(clean.highestUnlockedLevel, TOTAL_LEVELS);
  assert.deepEqual(clean.levelStars, { 1: 3 });
  assert.deepEqual(clean.levelBestScores, {});
  assert.equal(clean.animalRescueCounts.panda, 0);
  assert.equal(clean.animalRescueCounts.rabbit, 1_000_000_000);
  assert.deepEqual([...clean.unlockedAnimals].sort(), ANIMALS.map((a) => a.id).sort());
  assert.equal(clean.powerUps.bomb, 999);
  assert.equal(clean.powerUps.rainbow, 0);
  assert.deepEqual(clean.unlockedPowerUps, ['bomb']);
  assert.deepEqual(clean.unlockedSkins, ['classic']);
  assert.equal(clean.equippedSkin, 'classic');
  assert.deepEqual(clean.claimedAchievements, ['first_rescue']);
  assert.equal(clean.dailyLogin.lastClaimDate, null);
  assert.equal(clean.dailyLogin.streak, 7);
  assert.equal(clean.dailyMission.progressRescues, 2);
  assert.equal(clean.dailyMission.rewardCoins, 10_000);
  assert.deepEqual(clean.leaderboard, [{ level: TOTAL_LEVELS, score: 0, stars: 3, date: '2026-12-26' }]);
  assert.equal(clean.settings.soundEnabled, true);
  assert.equal(clean.settings.musicEnabled, false);
  assert.equal(clean.monetization.adsRemoved, false);
  assert.equal(clean.monetization.premiumPackOwned, false);
});

test('save sanitizer accepts non-object data as a fresh save', () => {
  assert.deepEqual(sanitizeSaveData(null, '2026-12-26'), createDefaultSave('2026-12-26'));
  assert.deepEqual(sanitizeSaveData('invalid', '2026-12-26'), createDefaultSave('2026-12-26'));
});

test('progression save helpers update daily rewards, victories, and achievements', () => {
  const base = createDefaultSave('2026-12-25');
  const login = claimDailyLoginReward(base, '2026-12-25');
  assert.equal(login.rewardCoins, 50);
  assert.equal(login.streak, 1);

  const loginAgain = claimDailyLoginReward(login.updated, '2026-12-25');
  assert.equal(loginAgain.rewardCoins, 0);

  const nextDayLogin = claimDailyLoginReward(login.updated, '2026-12-26');
  assert.equal(nextDayLogin.streak, 2);
  const missedDayLogin = claimDailyLoginReward(login.updated, '2026-12-27');
  assert.equal(missedDayLogin.streak, 1);
  const invalidDateLogin = claimDailyLoginReward(login.updated, 'not-a-date');
  assert.equal(invalidDateLogin.streak, 1);

  const afterWin = recordLevelVictory(login.updated, {
    levelNumber: 1,
    score: 2200,
    stars: 3,
    rewardCoins: 65,
    rescuedAnimals: ['panda', 'rabbit'],
    maxCombo: 4,
  });
  assert.equal(afterWin.highestUnlockedLevel, 2);
  assert.equal(afterWin.levelStars[1], 3);
  assert.ok(afterWin.unlockedAnimals.includes('rabbit'));

  const ach = claimAchievement(afterWin, 'first_rescue');
  assert.equal(ach.rewardCoins, 60);
});

test('12 cute animals unlock progressively as player levels up', () => {
  assert.equal(ANIMALS.length, 12);
  let prevLvl = 0;
  for (const a of ANIMALS) {
    assert.ok(a.unlockLevel >= prevLvl, `Expected ascending unlockLevel for ${a.id}`);
    assert.ok(a.unlockLevel >= 1 && a.unlockLevel <= 100);
    prevLvl = a.unlockLevel;
  }

  let save = createDefaultSave('2026-12-25');
  assert.deepEqual(save.unlockedAnimals, ['panda']);

  // Clearing level 21 advances highestUnlockedLevel to 22 -> unlocks Koala & all earlier friends
  save = recordLevelVictory(save, {
    levelNumber: 21,
    score: 2600,
    stars: 3,
    rewardCoins: 80,
    rescuedAnimals: ['puppy'],
    maxCombo: 2,
  });
  assert.equal(save.highestUnlockedLevel, 22);
  assert.ok(save.unlockedAnimals.includes('kitten'));
  assert.ok(save.unlockedAnimals.includes('fox'));
  assert.ok(save.unlockedAnimals.includes('penguin'));
  assert.ok(save.unlockedAnimals.includes('koala'));
  assert.equal(save.unlockedAnimals.includes('unicorn'), false);

  // Clearing level 74 advances highestUnlockedLevel to 75 -> unlocks all 12 including Starry Unicorn
  save = recordLevelVictory(save, {
    levelNumber: 74,
    score: 4800,
    stars: 3,
    rewardCoins: 120,
    rescuedAnimals: ['panda'],
    maxCombo: 3,
  });
  assert.equal(save.unlockedAnimals.length, 12);
  assert.ok(save.unlockedAnimals.includes('duckling'));
  assert.ok(save.unlockedAnimals.includes('bear'));
  assert.ok(save.unlockedAnimals.includes('owl'));
  assert.ok(save.unlockedAnimals.includes('hamster'));
  assert.ok(save.unlockedAnimals.includes('unicorn'));
});

test('all power-ups start locked until unlocked via rewarded ad and obey ad policy rules', () => {
  const fresh = createDefaultSave('2026-12-25');
  assert.deepEqual(fresh.unlockedPowerUps, []);

  // Victory does not bypass rewarded-ad locks, and increments winStreak
  const afterWin = recordLevelVictory(fresh, {
    levelNumber: 1,
    score: 2000,
    stars: 3,
    rewardCoins: 60,
    rescuedAnimals: ['panda'],
    maxCombo: 2,
  });
  assert.deepEqual(afterWin.unlockedPowerUps, []);
  assert.equal(afterWin.winStreak, 1);

  // Watching rewarded ad unlocks the power-up and ensures at least 1 usable charge
  const unlocked = unlockPowerUpWithRewardedAd(afterWin, 'lightning', 1);
  assert.ok(unlocked.unlockedPowerUps.includes('lightning'));
  assert.ok(unlocked.powerUps.lightning >= 1);

  // Refilling an already-unlocked power-up adds +1 charge without duplicating unlock ID
  const refilled = unlockPowerUpWithRewardedAd(unlocked, 'lightning', 1);
  assert.equal(refilled.unlockedPowerUps.filter((id) => id === 'lightning').length, 1);
  assert.equal(refilled.powerUps.lightning, unlocked.powerUps.lightning + 1);

  // Interstitial policy checks: none in L1-2, none in first 2 min, >= 90s cooldown
  const t0 = 1_000_000;
  monetizationService.resetInterstitialTimers(t0);
  assert.equal(monetizationService.shouldShowInterstitial(2, true, 5, t0 + 180_000), false);
  assert.equal(monetizationService.shouldShowInterstitial(1, false, 5, t0 + 180_000), false);
  assert.equal(monetizationService.shouldShowInterstitial(2, false, 1, t0 + 180_000), false);
  assert.equal(monetizationService.shouldShowInterstitial(2, false, 2, t0 + 180_000), false);
  assert.equal(monetizationService.shouldShowInterstitial(2, false, 3, t0 + 119_000), false);
  assert.equal(monetizationService.shouldShowInterstitial(2, false, 3, t0 + 120_000), true);
  monetizationService.markInterstitialShown(t0 + 120_000);
  assert.equal(monetizationService.shouldShowInterstitial(2, false, 4, t0 + 120_000 + 89_000), false);
  assert.equal(monetizationService.shouldShowInterstitial(2, false, 4, t0 + 120_000 + 90_000), true);
  monetizationService.markRewardedCompleted(10000);
  assert.equal(monetizationService.canShowRewardedNow(10500), false);
  assert.equal(monetizationService.canShowRewardedNow(12000), true);
});

test('AudioManager stops music immediately when muted and never restarts while disabled', () => {
  const manager = new AudioManager();
  let stoppedCount = 0;
  let lastMusicGain = 1;

  const mockGain = {
    gain: {
      cancelScheduledValues() {},
      setValueAtTime(v: number) {
        lastMusicGain = v;
      },
      linearRampToValueAtTime() {},
      exponentialRampToValueAtTime() {},
    },
    connect() {},
    disconnect() {},
  };

  const mockOsc = {
    type: 'sine' as OscillatorType,
    onended: null as (() => void) | null,
    frequency: {
      setValueAtTime() {},
      exponentialRampToValueAtTime() {},
    },
    connect() {},
    disconnect() {},
    start() {},
    stop() {
      stoppedCount++;
    },
  };

  const mockCtx = {
    currentTime: 0,
    state: 'running',
    destination: {},
    createGain: () => mockGain,
    createOscillator: () => mockOsc,
    resume: () => Promise.resolve(),
    close: () => Promise.resolve(),
  };

  const internal = manager as unknown as {
    ctx: typeof mockCtx;
    musicGain: typeof mockGain | null;
    activeMusicOscs: Set<typeof mockOsc>;
    isPlayingMusic: boolean;
  };
  internal.ctx = mockCtx;
  internal.musicGain = mockGain;
  internal.isPlayingMusic = true;
  internal.activeMusicOscs.add(mockOsc);

  // Turning music off must silence gain to 0 and immediately stop active oscillators
  manager.setPreferences(true, false);
  assert.equal(manager.isMusicActive(), false);
  assert.equal(lastMusicGain, 0);
  assert.equal(stoppedCount, 1);
  assert.equal(internal.activeMusicOscs.size, 0);

  // Calling startMusic while disabled must keep music inactive and muted
  manager.startMusic();
  assert.equal(manager.isMusicActive(), false);
  assert.equal(lastMusicGain, 0);
  manager.dispose();
});


test('special rescue events award tiered one-shot bonus scores', () => {
  assert.deepEqual(getRescueEventBonus(0), {
    bonusScore: 0,
    title: '',
    color: '#FFE46B',
  });
  assert.equal(getRescueEventBonus(1).bonusScore, 0);

  const rally = getRescueEventBonus(2);
  assert.equal(rally.bonusScore, 250);
  assert.equal(rally.title, 'RESCUE RALLY!');

  const golden = getRescueEventBonus(3);
  assert.equal(golden.bonusScore, 500);
  assert.equal(golden.title, 'GOLDEN RESCUE!');
  assert.equal(getRescueEventBonus(8).bonusScore, 500);

  assert.equal(getRescueEventBonus(Number.NaN).bonusScore, 0);
  assert.equal(getRescueEventBonus(-1).bonusScore, 0);
});

test('Bubble King sprite sheets form valid uniform non-overlapping 3x2 grids', () => {
  assert.equal(BUBBLE_KING_SHEETS.length, 5);
  for (const sheet of BUBBLE_KING_SHEETS) {
    assert.equal(sheet.frameCount, 6);
    assert.equal(sheet.frameWidth, 512);
    assert.equal(sheet.frameHeight, 512);
    assert.equal(sheet.sheetWidth, 1536);
    assert.equal(sheet.sheetHeight, 1024);
    assert.deepEqual(validateSpriteSheetGrid(sheet), { valid: true });
    assert.equal(getBubbleKingFrameRect(sheet.id, 0).sx, 0);
    assert.equal(getBubbleKingFrameRect(sheet.id, 0).sy, 0);
    assert.equal(getBubbleKingFrameRect(sheet.id, 5).sx, 1024);
    assert.equal(getBubbleKingFrameRect(sheet.id, 5).sy, 512);
  }
});

test('Bubble King animation stepper wraps looping sheets and stops on death finale', () => {
  assert.equal(clampSpriteFps(0), 1);
  assert.equal(clampSpriteFps(99), 24);
  assert.equal(clampSpriteFps(Number.NaN), 6);

  const idleStep = advanceAnimationTime('idle', 0.9, 0.25, 6);
  assert.equal(idleStep.finished, false);
  assert.ok(idleStep.nextTime >= 0 && idleStep.nextTime < 1);
  assert.equal(idleStep.frameIndex, 0);

  const deathMid = advanceAnimationTime('death', 0.5, 0.2, 6);
  assert.equal(deathMid.finished, false);
  assert.equal(deathMid.frameIndex, 4);

  const deathEnd = advanceAnimationTime('death', 0.85, 0.5, 6);
  assert.equal(deathEnd.finished, true);
  assert.equal(deathEnd.frameIndex, 5);
});

test('resolveAssetUrl builds valid root and GitHub Pages subpath URLs', () => {
  assert.equal(resolveAssetUrl('src/assets/sprites/bubble-king-idle.webp', '/'), '/src/assets/sprites/bubble-king-idle.webp');
  assert.equal(
    resolveAssetUrl('src/assets/sprites/bubble-king-idle.webp', '/Bubble-Rescue/'),
    '/Bubble-Rescue/src/assets/sprites/bubble-king-idle.webp'
  );
  assert.equal(
    resolveAssetUrl('/src/assets/sprites/boss-ocean-kraken.webp', '/Bubble-Rescue'),
    '/Bubble-Rescue/src/assets/sprites/boss-ocean-kraken.webp'
  );
  for (const sheet of BUBBLE_KING_SHEETS) {
    assert.ok(sheet.fileUrl.endsWith(`src/assets/sprites/${sheet.fileName}`));
  }
});

test('boss arena damage, rescue progression, and bouncing aim lock behave accurately', () => {
  assert.deepEqual(computeBossArenaDamage('red', 'blue', false), {
    damage: 1,
    isCritical: false,
    label: '',
  });
  assert.deepEqual(computeBossArenaDamage('blue', 'blue', false), {
    damage: 2,
    isCritical: true,
    label: 'WEAK SPOT!',
  });
  assert.deepEqual(computeBossArenaDamage('red', 'blue', true), {
    damage: 3,
    isCritical: true,
    label: 'SUPER HIT!',
  });

  assert.equal(computeExpectedRescuedFromBoss(12, 12, 6), 0);
  assert.equal(computeExpectedRescuedFromBoss(6, 12, 6), 3);
  assert.equal(computeExpectedRescuedFromBoss(0, 12, 6), 6);

  const straightHit = computeBossArenaTrajectory(-Math.PI / 2, BOSS_ARENA_X, BOSS_ARENA_Y, BOSS_HIT_RADIUS, 2, 180);
  assert.ok(straightHit.hitPoint !== null, 'Straight upward shot must lock onto boss inside the arena');
  assert.ok(straightHit.points.length > 5);

  const missFarCorner = computeBossArenaTrajectory(-0.18, BOSS_ARENA_X, BOSS_ARENA_Y, BOSS_HIT_RADIUS, 0, 180);
  assert.equal(missFarCorner.hitPoint, null);
});

test('boss health stages map accurately across all five HP tiers', () => {
  assert.equal(getBossHealthStage(10, 10), 'normal');
  assert.equal(getBossHealthStage(8, 10), 'normal');
  assert.equal(getBossHealthStage(7, 10), 'aggressive');
  assert.equal(getBossHealthStage(5, 10), 'aggressive');
  assert.equal(getBossHealthStage(4, 10), 'angry');
  assert.equal(getBossHealthStage(2.5, 10), 'angry');
  assert.equal(getBossHealthStage(2, 10), 'critical');
  assert.equal(getBossHealthStage(0.5, 10), 'critical');
  assert.equal(getBossHealthStage(0, 10), 'defeated');
  assert.equal(getBossHealthStage(-2, 10), 'defeated');
});

test('every boss world maps to a distinct animation personality and valid sprite sheet', () => {
  const worlds = ['forest', 'ocean', 'snow', 'candy', 'galaxy'] as const;
  const seen = new Set(worlds.map((w) => getBossPersonality(w)));
  assert.equal(seen.size, 5, 'All 5 bosses must have distinct animation personalities');

  // Gummy Monarch must be more elastic/bouncy than heavy stone Frost Colossus
  assert.ok(BOSS_PERSONALITIES.gummy.squashScale > BOSS_PERSONALITIES.colossus.squashScale);
  assert.ok(BOSS_PERSONALITIES.gummy.recoilScale > BOSS_PERSONALITIES.colossus.recoilScale);

  assert.equal(getBossSpriteSheetId('IDLE'), 'idle');
  assert.equal(getBossSpriteSheetId('HIT'), 'damage');
  assert.equal(getBossSpriteSheetId('HEAVY_HIT'), 'damage');
  assert.equal(getBossSpriteSheetId('CRITICAL_HIT'), 'damage');
  assert.equal(getBossSpriteSheetId('ATTACK'), 'attack');
  assert.equal(getBossSpriteSheetId('SPECIAL_ATTACK'), 'special');
  assert.equal(getBossSpriteSheetId('DEATH'), 'death');
});

test('BossAnimationController handles normal, heavy, critical, repeated hits, and returns cleanly to IDLE', () => {
  const ctrl = new BossAnimationController();
  ctrl.reset('forest', 12, 12);
  assert.equal(ctrl.snapshot.state, 'IDLE');
  assert.equal(ctrl.snapshot.hitCount, 0);

  // Idle breathing and blinking update smoothly over time
  const initialScaleX = ctrl.snapshot.scaleX;
  for (let i = 0; i < 12; i++) ctrl.update(0.03);
  assert.notEqual(ctrl.snapshot.scaleX, initialScaleX);

  // Normal hit triggers HIT state, flash, wince, and directional recoil
  ctrl.onBubbleHit(0.6, -0.8);
  assert.equal(ctrl.snapshot.state, 'HIT');
  assert.equal(ctrl.snapshot.hitCount, 1);
  assert.ok(ctrl.snapshot.flashIntensity > 0.4);
  ctrl.update(0.04);
  assert.ok(ctrl.snapshot.recoilY < 0, 'Hit recoil should push boss slightly backward');
  assert.ok(ctrl.snapshot.blinkFactor > 0.5, 'Boss should wince/close eyes on hit');

  // Repeated rapid hits increment count smoothly and escalate cleanly without freezing
  ctrl.onHeavyBubbleHit(-0.4, -0.9);
  assert.equal(ctrl.snapshot.state, 'HEAVY_HIT');
  assert.equal(ctrl.snapshot.hitCount, 2);
  assert.ok(ctrl.snapshot.flashIntensity >= 0.75);

  ctrl.onCriticalHit(0, -1);
  assert.equal(ctrl.snapshot.state, 'CRITICAL_HIT');
  assert.equal(ctrl.snapshot.hitCount, 3);
  assert.equal(ctrl.snapshot.flashColor, 'red');
  assert.equal(ctrl.snapshot.flashIntensity, 1.0);

  // Advance past reaction duration -> cleanly returns to IDLE and resets flash
  for (let i = 0; i < 30; i++) ctrl.update(0.04);
  assert.equal(ctrl.snapshot.state, 'IDLE');
  assert.equal(ctrl.snapshot.flashIntensity, 0);
  assert.ok(Math.abs(ctrl.snapshot.recoilX) < 4);
  assert.ok(Math.abs(ctrl.snapshot.recoilY) < 4);
});

test('BossAnimationController tracks health stage transitions, attacks, and terminal DEATH lock', () => {
  const ctrl = new BossAnimationController();
  ctrl.reset('forest', 12, 12);

  ctrl.onBossHealthChanged(8, 12); // ~66% -> aggressive
  assert.equal(ctrl.snapshot.healthStage, 'aggressive');
  assert.equal(ctrl.snapshot.stageTransitionFlash, 1);

  ctrl.onBossAttack();
  assert.equal(ctrl.snapshot.state, 'ATTACK');
  ctrl.onBossSpecialAttack();
  assert.equal(ctrl.snapshot.state, 'SPECIAL_ATTACK');

  ctrl.onBossHealthChanged(2, 12); // ~16% -> critical
  assert.equal(ctrl.snapshot.healthStage, 'critical');

  // Death is terminal: subsequent hits/attacks cannot interrupt DEATH
  ctrl.onBossDefeated();
  assert.equal(ctrl.snapshot.state, 'DEATH');
  assert.equal(ctrl.snapshot.healthStage, 'defeated');
  ctrl.onBubbleHit(0, -1);
  ctrl.onBossAttack();
  ctrl.onCriticalHit(0, -1);
  assert.equal(ctrl.snapshot.state, 'DEATH');

  for (let i = 0; i < 40; i++) ctrl.update(0.04);
  assert.equal(ctrl.snapshot.state, 'DEATH');
  assert.equal(ctrl.snapshot.deathProgress, 1);
  assert.equal(ctrl.snapshot.alpha, 0);
});

test('every boss receives a unique protective shield formation and mechanic', () => {
  const formations = new Set<string>();
  const mechanics = new Set<string>();

  for (const level of [10, 20, 30, 40, 50, 60, 70, 80, 90, 100]) {
    const profile = getBossShieldProfile(level);
    formations.add(profile.formation);
    mechanics.add(profile.mechanic);
    const shield = buildBossShieldBubbles(level, ['red', 'blue', 'yellow', 'green']);
    assert.equal(shield.length, getBossShieldCount(level));
    assert.ok(shield.length >= 4 && shield.length <= 8);
    assert.ok(shield.every((b) => !b.cracked && b.radius > 0 && b.hp === profile.maxHits));
  }

  // All 10 bosses must have distinct formations and distinct mechanics
  assert.equal(formations.size, 10);
  assert.equal(mechanics.size, 10);

  // Gravok uses chunky 4-HP monolith plates
  const gravokShield = buildBossShieldBubbles(80, ['red', 'blue', 'yellow', 'green']);
  assert.equal(gravokShield.length, 5);
  assert.ok(gravokShield.every((b) => b.maxHp === 4 && b.hp === 4 && b.radius >= 26));

  // Emberjaw front arc shields the bottom directly in front of the boss
  const emberProfile = getBossShieldProfile(20);
  const emberShield = buildBossShieldBubbles(20, ['red', 'blue', 'yellow', 'green']);
  assert.ok(
    emberShield.every(
      (b) => getBossShieldBubblePos(BOSS_ARENA_X, BOSS_ARENA_Y, b, 0, emberProfile, 0).y > BOSS_ARENA_Y
    )
  );

  // Voltix & Nebulord use dual counter-rotating inner/outer rings
  assert.ok(buildBossShieldBubbles(30, ['red', 'blue']).some((b) => b.ringLayer === 'inner'));
  assert.ok(buildBossShieldBubbles(100, ['red', 'blue']).some((b) => b.ringLayer === 'inner'));

  // Voidmancer phases alternating bubbles out so shots pass straight through ghosted bubbles
  const voidProfile = getBossShieldProfile(60);
  const voidShield = buildBossShieldBubbles(60, ['red', 'blue', 'yellow', 'green']);
  assert.equal(isBossShieldBubblePhased(voidShield[0], voidProfile, 0), false);
  assert.equal(isBossShieldBubblePhased(voidShield[1], voidProfile, 0), true);
  assert.equal(isBossShieldBubblePhased(voidShield[0], voidProfile, voidProfile.phaseCycleSeconds + 0.1), true);
  const ghostPos = getBossShieldBubblePos(BOSS_ARENA_X, BOSS_ARENA_Y, voidShield[1], 0, voidProfile, 0);
  assert.equal(
    findBossShieldHit(ghostPos.x, ghostPos.y, 18, BOSS_ARENA_X, BOSS_ARENA_Y, 0, voidShield, voidProfile, 0),
    null
  );

  // Solid collision + aim locking still stay 1:1 aligned when rotated straight in front of launcher
  const solidPos = getBossShieldBubblePos(BOSS_ARENA_X, BOSS_ARENA_Y, voidShield[0], Math.PI / 2, voidProfile, 0);
  const directHit = findBossShieldHit(
    solidPos.x,
    solidPos.y,
    18,
    BOSS_ARENA_X,
    BOSS_ARENA_Y,
    Math.PI / 2,
    voidShield,
    voidProfile,
    0
  );
  assert.ok(directHit);
  assert.equal(directHit.bubble.id, voidShield[0].id);

  const traj = computeBossArenaTrajectory(
    -Math.PI / 2,
    BOSS_ARENA_X,
    BOSS_ARENA_Y,
    BOSS_HIT_RADIUS,
    2,
    180,
    [{ x: solidPos.x, y: solidPos.y, radius: voidShield[0].radius }]
  );
  assert.ok(traj.hitPoint);
  assert.equal(Math.round(traj.hitPoint.x), Math.round(solidPos.x));
  assert.equal(Math.round(traj.hitPoint.y), Math.round(solidPos.y));
});

test('findBestSnapCell prefers anchored cells over closer unanchored floating positions', () => {
  const grid = new Map<string, BubbleCell>();
  // Single anchored bubble on ceiling at (0, 2)
  grid.set(cellKey(0, 2), makeCell(0, 2, 'red'));

  // Position near (2, 2), which is detached from (0, 2) — nearest anchored empty cell is in row 1 or row 0
  const detachedPos = gridToPixel(2, 2);
  const snapped = findBestSnapCell(detachedPos.x, detachedPos.y, grid);
  assert.ok(snapped);
  const isAnchored =
    snapped.row === 0 || getNeighbors(snapped.row, snapped.col).some((n) => grid.has(cellKey(n.row, n.col)));
  assert.equal(isAnchored, true, `Expected anchored snap cell, got (${snapped.row}, ${snapped.col})`);
});

test('all 10 bosses map to distinct signature ability profiles and valid VFX payloads', () => {
  const seenEffects = new Set<string>();
  const seenIds = new Set<string>();

  assert.equal(Object.keys(BOSS_ABILITY_PROFILES).length, 10);
  for (const entry of BOSS_ROSTER_100) {
    const ability = getBossAbilityProfile(entry.personality);
    assert.ok(ability, `Missing ability profile for ${entry.name} (${entry.personality})`);
    assert.ok(!seenEffects.has(ability.effect), `Duplicate ability effect: ${ability.effect}`);
    assert.ok(!seenIds.has(ability.id), `Duplicate ability id: ${ability.id}`);
    seenEffects.add(ability.effect);
    seenIds.add(ability.id);

    const normalVfx = createBossAbilityVfx({
      id: 1,
      effect: ability.effect,
      title: ability.title,
      bossX: BOSS_ARENA_X,
      bossY: BOSS_ARENA_Y,
      accentHex: entry.accentHex,
      isSpecial: false,
      phase: 1,
    });
    const specialVfx = createBossAbilityVfx({
      id: 2,
      effect: ability.effect,
      title: ability.title,
      bossX: BOSS_ARENA_X,
      bossY: BOSS_ARENA_Y,
      accentHex: entry.accentHex,
      isSpecial: true,
      phase: 3,
    });
    assert.equal(normalVfx.age, 0);
    assert.ok(normalVfx.duration > 0.5);
    assert.ok(specialVfx.duration > normalVfx.duration, `Special cast should hold longer for ${entry.name}`);
    assert.ok(normalVfx.secondaryHex.startsWith('#'));
  }
  assert.equal(seenEffects.size, 10);
});

test('every boss has a unique reactive defense power with fair cooldowns and pierce counters', () => {
  const seenKinds = new Set<string>();
  const seenNames = new Set<string>();

  assert.equal(Object.keys(BOSS_DEFENSE_PROFILES).length, 10);
  for (const entry of BOSS_ROSTER_100) {
    const profile = getBossDefenseProfile(entry.personality);
    assert.ok(!seenKinds.has(profile.kind), `Duplicate defense kind: ${profile.kind}`);
    assert.ok(!seenNames.has(profile.name), `Duplicate defense name: ${profile.name}`);
    seenKinds.add(profile.kind);
    seenNames.add(profile.name);

    const cd1 = getBossDefenseCooldown(profile, 1);
    const cd3 = getBossDefenseCooldown(profile, 3);
    assert.ok(cd3 <= cd1 && cd3 >= 2.6, `Expected fair phase-3 cooldown for ${entry.name}`);

    // Approaching normal shot triggers the boss's signature defense when off cooldown
    const resNormal = evaluateBossDefense({
      profile,
      phase: 1,
      bossX: BOSS_ARENA_X,
      bossY: BOSS_ARENA_Y,
      boardLeft: 24,
      boardRight: 464,
      bossHitRadius: BOSS_HIT_RADIUS,
      projectile: { x: BOSS_ARENA_X + 12, y: BOSS_ARENA_Y + 96, vx: 0, vy: -900, color: 'red' },
      weakColor: 'blue',
      cooldownRemaining: 0,
    });
    assert.equal(resNormal.triggered, true, `${entry.name} defense should trigger on normal shot`);
    assert.notEqual(resNormal.outcome, 'none');
    assert.notEqual(resNormal.outcome, 'pierced');
    assert.ok(resNormal.nextCooldown >= 2.6);

    // On cooldown, shots pass cleanly through
    const resCooldown = evaluateBossDefense({
      profile,
      phase: 1,
      bossX: BOSS_ARENA_X,
      bossY: BOSS_ARENA_Y,
      boardLeft: 24,
      boardRight: 464,
      bossHitRadius: BOSS_HIT_RADIUS,
      projectile: { x: BOSS_ARENA_X + 12, y: BOSS_ARENA_Y + 96, vx: 0, vy: -900, color: 'red' },
      weakColor: 'blue',
      cooldownRemaining: 1.5,
    });
    assert.equal(resCooldown.triggered, false);

    // Weak-color orb pierces through with PIERCE!
    const resWeak = evaluateBossDefense({
      profile,
      phase: 1,
      bossX: BOSS_ARENA_X,
      bossY: BOSS_ARENA_Y,
      boardLeft: 24,
      boardRight: 464,
      bossHitRadius: BOSS_HIT_RADIUS,
      projectile: { x: BOSS_ARENA_X, y: BOSS_ARENA_Y + 96, vx: 0, vy: -900, color: 'blue' },
      weakColor: 'blue',
      cooldownRemaining: 0,
    });
    assert.equal(resWeak.outcome, 'pierced');
    assert.equal(resWeak.popupText, 'PIERCE!');

    // Special power-up breaks through with GUARD BREAK! and longer cooldown
    const resSpecial = evaluateBossDefense({
      profile,
      phase: 1,
      bossX: BOSS_ARENA_X,
      bossY: BOSS_ARENA_Y,
      boardLeft: 24,
      boardRight: 464,
      bossHitRadius: BOSS_HIT_RADIUS,
      projectile: { x: BOSS_ARENA_X, y: BOSS_ARENA_Y + 96, vx: 0, vy: -900, color: 'red', special: 'bomb' },
      weakColor: 'blue',
      cooldownRemaining: 0,
    });
    assert.equal(resSpecial.outcome, 'pierced');
    assert.equal(resSpecial.popupText, 'GUARD BREAK!');
    assert.ok(resSpecial.nextCooldown > resNormal.nextCooldown);
  }
  assert.equal(seenKinds.size, 10);
});

test('domain guard allows all hosts when unset and enforces exact/subdomain matches when configured', () => {
  assert.deepEqual(parseAllowedHosts(''), []);
  assert.deepEqual(parseAllowedHosts(' *.Playgama.com , localhost , '), ['playgama.com', 'localhost']);

  assert.equal(isHostAllowed('anything.example', 'https:', ''), true);
  assert.equal(isHostAllowed('anything.example', 'https:', undefined), true);

  const allowList = 'playgama.com, appassets.androidplatform.net, localhost';
  assert.equal(isHostAllowed('playgama.com', 'https:', allowList), true);
  assert.equal(isHostAllowed('games.playgama.com', 'https:', allowList), true);
  assert.equal(isHostAllowed('appassets.androidplatform.net', 'https:', allowList), true);
  assert.equal(isHostAllowed('', 'capacitor:', allowList), true);
  assert.equal(isHostAllowed('', 'file:', allowList), true);

  // Reject unauthorized clones and lookalike suffixes
  assert.equal(isHostAllowed('evil-playgama.com', 'https:', allowList), false);
  assert.equal(isHostAllowed('playgama.com.evil.net', 'https:', allowList), false);
  assert.equal(isHostAllowed('clone.example.org', 'https:', allowList), false);
  assert.equal(isHostAllowed('', 'https:', allowList), false);
});

test('resolveAssetUrl supports relative Playgama base path', () => {
  assert.equal(
    resolveAssetUrl('src/assets/sprites/bubble-king-idle.webp', './'),
    './src/assets/sprites/bubble-king-idle.webp'
  );
  assert.equal(
    resolveAssetUrl('/src/assets/images/bg_green_forest_1798210901753.webp', '.'),
    './src/assets/images/bg_green_forest_1798210901753.webp'
  );
});

test('Playgama rewarded state grants reward only when rewarded state was emitted and ad closed cleanly', () => {
  assert.deepEqual(resolveRewardedStateResult(false, 'closed'), {
    completed: false,
    rewarded: false,
    state: 'closed',
  });
  assert.deepEqual(resolveRewardedStateResult(false, 'failed'), {
    completed: false,
    rewarded: false,
    state: 'failed',
  });
  assert.deepEqual(resolveRewardedStateResult(true, 'failed'), {
    completed: false,
    rewarded: false,
    state: 'failed',
  });
  assert.deepEqual(resolveRewardedStateResult(false, 'opened'), {
    completed: false,
    rewarded: false,
    state: 'opened',
  });
  assert.deepEqual(resolveRewardedStateResult(true, 'closed'), {
    completed: true,
    rewarded: true,
    state: 'closed',
  });
  assert.deepEqual(resolveRewardedStateResult(true, ' CLOSED '), {
    completed: true,
    rewarded: true,
    state: 'closed',
  });
});

test('hydrateSaveFromStorage safely restores valid JSON and falls back on malformed payloads', () => {
  const restored = hydrateSaveFromStorage(
    JSON.stringify({ highestUnlockedLevel: 12, coins: 350, settings: { soundEnabled: false, musicEnabled: true } })
  );
  assert.equal(restored.highestUnlockedLevel, 12);
  assert.equal(restored.coins, 350);
  assert.equal(restored.settings.soundEnabled, false);
  assert.equal(restored.settings.musicEnabled, true);

  const fallback = hydrateSaveFromStorage('{bad-json');
  assert.equal(fallback.highestUnlockedLevel, 1);
  assert.equal(fallback.settings.soundEnabled, true);

  const empty = hydrateSaveFromStorage(null);
  assert.equal(empty.highestUnlockedLevel, 1);
});

test('AudioManager platform mute gate silences music without losing user preferences', () => {
  const audio = new AudioManager();
  audio.setPreferences(true, true);
  audio.setPlatformAudioEnabled(false);
  audio.startMusic();
  assert.equal(audio.isMusicActive(), false);
  audio.setPlatformAudioEnabled(true);
  // Music remains stopped until startMusic() is explicitly called again on resume
  assert.equal(audio.isMusicActive(), false);
});

test('signed save envelope accepts valid/legacy saves and rejects tampered payloads or digests', () => {
  const payload = JSON.stringify({ highestUnlockedLevel: 7, coins: 250 });
  const signed = wrapSignedSave(payload);

  const valid = unwrapSignedSave(signed);
  assert.equal(valid.status, 'valid');
  assert.deepEqual(valid.data, { highestUnlockedLevel: 7, coins: 250 });

  // Modifying coins without updating signature must fail verification
  const tamperedObj = JSON.parse(signed) as { v: number; p: string; s: string };
  tamperedObj.p = JSON.stringify({ highestUnlockedLevel: 7, coins: 999999 });
  assert.equal(unwrapSignedSave(JSON.stringify(tamperedObj)).status, 'tampered');
  assert.equal(hydrateSaveFromStorage(JSON.stringify(tamperedObj)).coins, 100);

  // Corrupting signature must fail verification
  const badSig = { ...JSON.parse(signed), s: '0000000000000000' };
  assert.equal(unwrapSignedSave(JSON.stringify(badSig)).status, 'tampered');

  // Legacy plain JSON remains accepted for seamless upgrade
  const legacy = unwrapSignedSave(payload);
  assert.equal(legacy.status, 'legacy');
  assert.deepEqual(legacy.data, { highestUnlockedLevel: 7, coins: 250 });

  // Malformed JSON rejected safely
  assert.equal(unwrapSignedSave('{broken').status, 'invalid');
});

test('i18n detects Hindi/English from Playgama platform language and respects user override', () => {
  assert.equal(detectLanguageFromTag('hi'), 'hi');
  assert.equal(detectLanguageFromTag('hi-IN'), 'hi');
  assert.equal(detectLanguageFromTag('hi_IN'), 'hi');
  assert.equal(detectLanguageFromTag('en-US'), 'en');
  assert.equal(detectLanguageFromTag('fr'), 'en');
  assert.equal(detectLanguageFromTag(undefined), 'en');

  assert.equal(resolveAppLanguage('auto', 'hi', 'en-US'), 'hi');
  assert.equal(resolveAppLanguage('auto', 'en', 'hi-IN'), 'en');
  assert.equal(resolveAppLanguage('auto', undefined, 'hi-IN'), 'hi');
  assert.equal(resolveAppLanguage('en', 'hi', 'hi-IN'), 'en');
  assert.equal(resolveAppLanguage('hi', 'en', 'en-US'), 'hi');

  assert.equal(nextLanguagePreference('auto'), 'en');
  assert.equal(nextLanguagePreference('en'), 'hi');
  assert.equal(nextLanguagePreference('hi'), 'auto');
});

test('AudioManager switches cleanly between normal and boss music modes', () => {
  const audio = new AudioManager();
  assert.equal(audio.getMusicMode(), 'normal');
  audio.setMusicMode('boss');
  assert.equal(audio.getMusicMode(), 'boss');
  audio.setMusicMode('normal');
  assert.equal(audio.getMusicMode(), 'normal');
});

test('Unity Ads config uses production IDs and routes native JavascriptInterface callbacks', async () => {
  assert.equal(UNITY_ADS_CONFIG.gameId, '800573544');
  assert.equal(UNITY_ADS_CONFIG.bannerPlacementId, 'BP_Banner_Android');
  assert.equal(UNITY_ADS_CONFIG.interstitialPlacementId, 'BP_Interstitial_Android');
  assert.equal(UNITY_ADS_CONFIG.rewardedPowerUpPlacementId, 'BP_Rewarded_Android');
  assert.equal(UNITY_ADS_CONFIG.rewardedExtraMovesPlacementId, 'BP_Rewarded_Android');

  const prevWindow = (globalThis as unknown as { window?: unknown }).window;
  let capturedInterstitialCalls = 0;
  let capturedInterstitialPlacement = '';
  let capturedRewardedPlacement = '';
  let capturedBannerPlacement = '';
  let capturedBannerVisible: boolean | null = null;

  const mockWindow: {
    AndroidAdBridgeNative: {
      showRewardedAd: (requestId: string, placementId: string, placement: string) => void;
      showInterstitialAd: (placementId: string) => void;
      setBannerVisible: (placementId: string, visible: boolean) => void;
    };
    __gublooOnRewardedResult?: (requestId: string, earnedReward: boolean) => void;
  } = {
    AndroidAdBridgeNative: {
      showRewardedAd(requestId, placementId, placement) {
        capturedRewardedPlacement = placementId;
        mockWindow.__gublooOnRewardedResult?.(requestId, placement === 'unlock_powerup');
      },
      showInterstitialAd(placementId) {
        capturedInterstitialCalls++;
        capturedInterstitialPlacement = placementId;
      },
      setBannerVisible(placementId, visible) {
        capturedBannerPlacement = placementId;
        capturedBannerVisible = visible;
      },
    },
  };

  (globalThis as unknown as { window: unknown }).window = mockWindow;
  try {
    assert.equal(monetizationService.isNativeAndroidBridge(), true);

    monetizationService.setBannerVisible(true, false);
    assert.equal(capturedBannerPlacement, 'BP_Banner_Android');
    assert.equal(capturedBannerVisible, true);

    monetizationService.setBannerVisible(true, true);
    assert.equal(capturedBannerVisible, false);

    const inter = await monetizationService.showInterstitialIfAllowed(3, false);
    assert.equal(inter.completed, true);
    assert.equal(inter.isBrowserStub, false);
    assert.equal(capturedInterstitialCalls, 1);
    assert.equal(capturedInterstitialPlacement, 'BP_Interstitial_Android');

    const granted = await monetizationService.tryRewardedAd('unlock_powerup', 'bomb');
    assert.ok(granted);
    assert.equal(granted.completed, true);
    assert.equal(granted.isBrowserStub, false);
    assert.equal(capturedRewardedPlacement, 'BP_Rewarded_Android');

    const skipped = await monetizationService.tryRewardedAd('extra_moves');
    assert.ok(skipped);
    assert.equal(skipped.completed, false);
    assert.equal(skipped.isBrowserStub, false);
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as unknown as { window?: unknown }).window;
    } else {
      (globalThis as unknown as { window: unknown }).window = prevWindow;
    }
  }
});

test('Playgama banner transition helper avoids duplicate calls and respects support flag', () => {
  assert.equal(resolvePlaygamaBannerAction(false, true, true), 'show');
  assert.equal(resolvePlaygamaBannerAction(true, true, true), 'noop');
  assert.equal(resolvePlaygamaBannerAction(true, false, true), 'hide');
  assert.equal(resolvePlaygamaBannerAction(false, false, true), 'noop');
  assert.equal(resolvePlaygamaBannerAction(false, true, false), 'noop');
  assert.equal(resolvePlaygamaBannerAction(true, true, false), 'hide');
});

test('Playgama host environment helper detects Playgama domains and non-mock platform_id', () => {
  assert.equal(isPlaygamaHostEnvironment('?platform_id=playgama_sandbox', 'example.com'), true);
  assert.equal(isPlaygamaHostEnvironment('?platform_id=qa_tool', 'localhost'), true);
  assert.equal(isPlaygamaHostEnvironment('', 'sb-th3c67ad2or3b4.games.playgama.net'), true);
  assert.equal(isPlaygamaHostEnvironment('', 'playgama.ai'), true);
  assert.equal(isPlaygamaHostEnvironment('', 'sub.playgama.com'), true);
  assert.equal(isPlaygamaHostEnvironment('?platform_id=mock', 'localhost'), false);
  assert.equal(isPlaygamaHostEnvironment('', 'moviebox-ai.github.io'), false);
  assert.equal(isPlaygamaHostEnvironment('', 'notplaygama.ai'), false);
});

test('sanitizeSaveData resets stale dailyMission progress and defaults personalizedAdsConsent to false', () => {
  const stale = sanitizeSaveData(
    {
      dailyMission: {
        dateKey: '2026-12-30',
        targetRescues: 5,
        progressRescues: 4,
        rewardCoins: 75,
        claimed: true,
      },
      settings: {
        soundEnabled: true,
        musicEnabled: false,
        colorblindSymbols: true,
      },
    },
    '2026-12-31'
  );
  assert.equal(stale.dailyMission.dateKey, '2026-12-31');
  assert.equal(stale.dailyMission.progressRescues, 0);
  assert.equal(stale.dailyMission.claimed, false);
  assert.equal(stale.settings.personalizedAdsConsent, false);

  const optedIn = sanitizeSaveData(
    {
      settings: { personalizedAdsConsent: true },
    },
    '2026-12-31'
  );
  assert.equal(optedIn.settings.personalizedAdsConsent, true);
});

test('GublooAdBridge WebMessageListener handles banner, privacy consent, and rewarded calls', async () => {
  const prevWindow = (globalThis as unknown as { window?: unknown }).window;
  const messages: string[] = [];
  try {
    const winObj: Record<string, unknown> = {
      location: { search: '', hostname: 'appassets.androidplatform.net' },
      GublooAdBridge: {
        postMessage(raw: string) {
          messages.push(raw);
          const parsed = JSON.parse(raw) as { action?: string; requestId?: string };
          if (parsed.action === 'showRewardedAd' && parsed.requestId) {
            const cb = winObj.__gublooOnRewardedResult as ((requestId: string, ok: boolean) => void) | undefined;
            cb?.(parsed.requestId, true);
          }
        },
      },
    };
    (globalThis as unknown as { window: unknown }).window = winObj;

    assert.equal(monetizationService.isNativeAndroidBridge(), true);
    monetizationService.setPrivacyConsent(true);
    monetizationService.setBannerVisible(true, false);
    const rewarded = await monetizationService.tryRewardedAd('unlock_powerup', 'rainbow');
    assert.equal(rewarded?.completed, true);
    assert.ok(messages.some((m) => m.includes('"action":"setPrivacyConsent"') && m.includes('"granted":true')));
    assert.ok(messages.some((m) => m.includes('"action":"setBannerVisible"') && m.includes('"visible":true')));
    assert.ok(messages.some((m) => m.includes('"action":"showRewardedAd"')));
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as unknown as { window?: unknown }).window;
    } else {
      (globalThis as unknown as { window: unknown }).window = prevWindow;
    }
  }
});

test('deflect_dome deflects downward away from boss and continuous fields preserve projectile speed', () => {
  const domeRes = evaluateBossDefense({
    profile: getBossDefenseProfile('bubble_king'),
    phase: 1,
    bossX: 244,
    bossY: 220,
    boardLeft: 20,
    boardRight: 468,
    bossHitRadius: 68,
    projectile: { x: 260, y: 310, vx: 60, vy: -760, color: 'blue' },
    weakColor: 'red',
    cooldownRemaining: 0,
  });
  assert.equal(domeRes.outcome, 'deflected');
  assert.ok((domeRes.newVy ?? -1) > 0, 'deflect_dome must send shot downward away from boss');

  const speed = Math.hypot(80, -760);
  const magRes = evaluateBossDefense({
    profile: getBossDefenseProfile('voltix'),
    phase: 1,
    bossX: 244,
    bossY: 220,
    boardLeft: 20,
    boardRight: 468,
    bossHitRadius: 68,
    projectile: { x: 264, y: 360, vx: 80, vy: -760, color: 'blue' },
    weakColor: 'red',
    cooldownRemaining: 0,
  });
  assert.equal(magRes.outcome, 'deflected');
  const deflectedSpeed = Math.hypot(magRes.newVx ?? 0, magRes.newVy ?? 0);
  assert.ok(Math.abs(deflectedSpeed - speed * 0.98) < 2, `Expected normalized speed ~${speed * 0.98}, got ${deflectedSpeed}`);
});

test('addBonusCoins safely clamps amounts and getWinStreakBonus grants coins only without free power-ups', () => {
  const base = createDefaultSave('2027-01-01');
  const doubled = addBonusCoins(base, 120);
  assert.equal(doubled.coins, base.coins + 120);
  assert.equal(addBonusCoins(base, -50).coins, base.coins);
  assert.equal(addBonusCoins(base, 999_999).coins, base.coins + 10_000);

  for (const streak of [0, 1, 2, 3, 5, 10]) {
    const bonus = getWinStreakBonus(streak);
    assert.equal(bonus.bonusMoves, 0, `Streak ${streak} must not grant free moves`);
    assert.equal(bonus.starterSpecial, null, `Streak ${streak} must not grant free specials`);
  }
  assert.equal(getWinStreakBonus(2).bonusCoinsPct, 15);
  assert.equal(getWinStreakBonus(3).bonusCoinsPct, 25);
  assert.equal(getWinStreakBonus(5).bonusCoinsPct, 50);
});

test('markTutorialDone and updateEndlessHighScore update save progress cleanly', () => {
  const fresh = createDefaultSave('2027-01-02');
  assert.equal(fresh.tutorialDone, false);
  assert.equal(fresh.endlessHighScore, 0);

  const afterTutorial = markTutorialDone(fresh);
  assert.equal(afterTutorial.tutorialDone, true);
  assert.equal(markTutorialDone(afterTutorial), afterTutorial);

  const scored = updateEndlessHighScore(afterTutorial, 2450);
  assert.equal(scored.endlessHighScore, 2450);
  assert.ok(scored.highScore >= 2450);
  // Lower score does not overwrite higher endless best
  assert.equal(updateEndlessHighScore(scored, 1200).endlessHighScore, 2450);
  assert.equal(updateEndlessHighScore(scored, -50).endlessHighScore, 2450);
});
