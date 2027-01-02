import { prefersReducedMotion, triggerHaptic } from './feedback';
import { AudioManager } from './audio-manager';
import {
  applyClearToCells,
  calculateShotScore,
  calculateStars,
  evaluateBoardOutcome,
  findFloatingBubbles,
  findMatchCluster,
  getAvailableBoardColors,
  getRemainingAnimals,
  hasBubbleCrossedDangerLine,
  pickRandomColor,
} from './bubble-engine';
import {
  CanvasRenderer,
  LightningBeam,
  PooledParticle,
  ShockwaveRing,
} from './canvas-renderer';
import {
  BUBBLE_COLLISION_FACTOR,
  cellKey,
  clampAimAngle,
  computeAimTrajectory,
  findBestSnapCell,
  findBubbleCollision,
  gridToPixel,
} from './collision';
import {
  BOARD_LEFT,
  BOARD_RIGHT,
  BOARD_TOP,
  BUBBLE_PALETTE,
  BUBBLE_RADIUS,
  LAUNCHER_X,
  LAUNCHER_Y,
  PROJECTILE_SPEED,
  WORLDS,
} from './constants';
import { createLevelAttempt, getLevelConfig } from './level-manager';
import { getMapForLevel } from './level-maps';
import {
  BOSS_ARENA_X,
  BOSS_ARENA_Y,
  BOSS_DRAW_SIZE,
  BOSS_HIT_RADIUS,
  BossShieldBubble,
  BossShieldProfile,
  buildBossShieldBubbles,
  buildBossShieldSlot,
  calculateBossDamage,
  computeBossArenaDamage,
  computeBossArenaTrajectory,
  computeExpectedRescuedFromBoss,
  findBossShieldHit,
  getBossAttackProfile,
  getBossAbilityProfile,
  getBossPhase,
  getBossShieldBubblePos,
  getBossShieldProfile,
  isBossAttackDue,
  isBossShieldBubblePhased,
} from './boss-system';
import {
  ActiveBossAbilityVfx,
  BossAbilityTelegraph,
  createBossAbilityVfx,
} from './boss-abilities';
import {
  ActiveBossDefenseVfx,
  BossDefenseProfile,
  evaluateBossDefense,
  getBossDefenseCooldown,
  getBossDefenseProfile,
} from './boss-defense';
import { BossAnimationController, BossHealthStage } from './boss-animation';
import { BubbleKingAnimationId } from './bubble-king-atlas';
import {
  AIM_BOOSTER_MAX_BOUNCES,
  AIM_BOOSTER_MAX_STEPS,
  AIM_BOOSTER_SHOTS,
  DEFAULT_AIM_MAX_BOUNCES,
  DEFAULT_AIM_MAX_STEPS,
  EXTRA_MOVES_AMOUNT,
  resolveSpecialPowerUpTargets,
} from './powerups';
import { collectRescueEvents, createRescueAnimations, getRescueEventBonus } from './rescue-system';
import {
  ActiveGamePhase,
  AnimalId,
  BubbleCell,
  BubbleColor,
  BubbleSkinId,
  FallingBubble,
  FloatingPopup,
  FlyingProjectile,
  HudSnapshot,
  LevelConfig,
  PowerUpType,
  RescuedAnimalAnim,
  SpecialBubbleType,
} from './types';

const PARTICLE_POOL_SIZE = 220;
const SHOCKWAVE_POOL_SIZE = 10;
const POP_ANIMATION_DURATION = 0.2;

export interface GameControllerCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onVictory: (result: {
    levelNumber: number;
    score: number;
    stars: number;
    rewardCoins: number;
    rescuedAnimals: AnimalId[];
    maxCombo: number;
  }) => void;
  onGameOver: (result: {
    levelNumber: number;
    score: number;
    rescuedCount: number;
    rescueTarget: number;
  }) => void;
  onPowerUpConsumed: (type: PowerUpType) => void;
  onPowerUpLocked?: (type: PowerUpType) => void;
  onFirstShot?: () => void;
  onTutorialDone?: () => void;
}

export class GameController {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private renderer = new CanvasRenderer();
  private audio: AudioManager;
  private callbacks: GameControllerCallbacks;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private elapsed = 0;
  private hitstopTimer = 0;
  private slowMoTimer = 0;
  private trauma = 0;
  private launcherRecoil = 0;
  private swapAnim = 0;
  private resizeObserver: ResizeObserver | null = null;
  private lastTransform = { scale: 1, offsetX: 0, offsetY: 0 };
  private safeTopExtra = 0;
  private safeBottomExtra = 0;
  private previousTouchAction = '';

  private phase: ActiveGamePhase = 'playing';
  private level: LevelConfig = getLevelConfig(1);
  private grid = new Map<string, BubbleCell>();
  private nextId = 1;
  private skin: BubbleSkinId = 'classic';
  private showSymbols = true;
  private soundEnabled = true;
  private powerUpInventory: Record<PowerUpType, number> = {
    rainbow: 0,
    bomb: 0,
    lightning: 0,
    fire: 0,
    extra_moves: 0,
    aim_booster: 0,
  };
  private unlockedPowerUps = new Set<PowerUpType>();

  private score = 0;
  private bestScore = 0;
  private movesLeft = 20;
  private rescuedCount = 0;
  private rescuedThisLevel: AnimalId[] = [];
  private combo = 0;
  private maxCombo = 0;
  private feverCharge = 0;
  private feverBoostTimer = 0;
  private feverTriggerCount = 0;
  private shotsFired = 0;
  private winStreak = 0;
  private activeSpecialIsFree = false;
  private levelElapsed = 0;
  private tutorialDone = false;
  private firstShotReported = false;
  private lastFiveAlerted = false;
  private endlessMode = false;
  private shotsUntilDrop = 5;
  private extraMovesAdUsed = false;
  private doubleCoinsAdUsed = false;
  private isNewBest = false;
  private starsEarned = 0;
  private rewardCoinsEarned = 0;
  private bossHealth = 0;
  private bossAttacks = 0;
  private bossShotsSinceAttack = 0;
  private bossAnim = new BossAnimationController();
  private pendingBossAttackTimer = 0;
  private pendingBossAttackDuration = 0;
  private pendingBossAttackSpecial = false;
  private bossAbilityVfx: ActiveBossAbilityVfx[] = [];
  private bossAbilityVfxNextId = 1;
  private bossDefenseProfile: BossDefenseProfile | null = null;
  private bossDefenseCooldown = 0;
  private bossDefenseMaxCooldown = 4.5;
  private bossDefenseVfx: ActiveBossDefenseVfx[] = [];
  private bossDefenseVfxNextId = 1;
  private bossDefenseEvaluatedShot: FlyingProjectile | null = null;
  private bossVoidPhaseOffset = 0;
  private bossShieldSpeedBoost = 0;
  private bossIntroTimer = 0;
  private bossX = BOSS_ARENA_X;
  private bossY = BOSS_ARENA_Y;
  private bossDodgeShot: FlyingProjectile | null = null;
  private bossDodgeOffset = 0;
  private bossBlinkOffset = 0;
  private bossDodgeTarget = 0;
  private bossDodgeCooldown = 0;
  private bossDodgeHold = 0;
  private bossWeakColor: BubbleColor = 'red';
  private bossArenaAnimals: AnimalId[] = [];
  private bossShield: BossShieldBubble[] = [];
  private bossShieldProfile: BossShieldProfile | null = null;
  private bossShieldAngle = 0;
  private bossShieldNextId = 1;
  private bossGuardPulse = 0;
  private bossThreatLevel = 0;
  private bossDodgeDir = 0;
  private bossBlastFlash = 0;
  private bossBlastColor = '#FFE66D';
  private bossDeathSeqActive = false;
  private bossDeathSeqTime = 0;
  private bossDeathSeqStage = 0;
  private bossDeathOriginX = BOSS_ARENA_X;
  private bossDeathOriginY = BOSS_ARENA_Y;

  private currentColor: BubbleColor = 'red';
  private nextColor: BubbleColor = 'blue';
  private activeSpecial: SpecialBubbleType | null = null;
  private aimBoosterShots = 0;
  private aimAngle = -Math.PI / 2;
  private isPointerAiming = false;
  private activePointerId: number | null = null;
  private keysHeld = new Set<string>();
  private isResolving = false;
  private pendingOutcomeTimer: number | null = null;
  private pendingOutcome: 'victory' | 'gameover' | null = null;

  private projectile: FlyingProjectile | null = null;
  private fallingBubbles: FallingBubble[] = [];
  private popAnimations: Array<{ x: number; y: number; color: BubbleColor; age: number }> = [];
  private rescuedAnims: RescuedAnimalAnim[] = [];
  private popups: FloatingPopup[] = [];
  private particles: PooledParticle[] = [];
  private particleCursor = 0;
  private shockwaves: ShockwaveRing[] = [];
  private shockwaveCursor = 0;
  private lightningBeam: LightningBeam = { active: false, x: 0, life: 0, maxLife: 0.32 };

  constructor(
    canvas: HTMLCanvasElement,
    audio: AudioManager,
    callbacks: GameControllerCallbacks
  ) {
    this.canvas = canvas;
    this.previousTouchAction = canvas.style.touchAction;
    canvas.style.touchAction = 'none';
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.audio = audio;
    this.callbacks = callbacks;

    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        life: 0,
        maxLife: 1,
        radius: 4,
        color: '#fff',
        shape: 'circle',
        gravity: 340,
      });
    }
    for (let i = 0; i < SHOCKWAVE_POOL_SIZE; i++) {
      this.shockwaves.push({
        active: false,
        x: 0,
        y: 0,
        radius: 0,
        maxRadius: 100,
        color: '#fff',
        life: 0,
        maxLife: 0.35,
      });
    }

    this.attachEvents();
    this.syncCanvasSize();
    this.startLoop();
  }

  public syncExternalState(params: {
    skin: BubbleSkinId;
    showSymbols: boolean;
    powerUpInventory: Record<PowerUpType, number>;
    unlockedPowerUps: PowerUpType[];
    bestScore: number;
    soundEnabled?: boolean;
  }): void {
    this.skin = params.skin;
    this.showSymbols = params.showSymbols;
    if (params.soundEnabled !== undefined) this.soundEnabled = params.soundEnabled;
    this.powerUpInventory = { ...params.powerUpInventory };
    this.unlockedPowerUps = new Set(params.unlockedPowerUps);
    this.bestScore = params.bestScore;
    this.emitHud();
  }

  public loadLevel(
    levelNumber: number,
    options: {
      bestScore: number;
      skin: BubbleSkinId;
      showSymbols: boolean;
      powerUpInventory: Record<PowerUpType, number>;
      unlockedPowerUps: PowerUpType[];
      winStreak?: number;
      bonusMoves?: number;
      starterSpecial?: SpecialBubbleType | null;
      tutorialDone?: boolean;
      soundEnabled?: boolean;
      endlessMode?: boolean;
    }
  ): void {
    this.endlessMode = Boolean(options.endlessMode);
    this.level = createLevelAttempt(this.endlessMode ? 1 : levelNumber);
    if (this.endlessMode) {
      this.level = {
        ...this.level,
        name: 'Endless Rescue',
        moves: 999,
        colors: ['red', 'blue', 'yellow', 'green', 'purple'],
        rescueTarget: 999,
        boss: undefined,
      };
    }
    this.renderer.preloadWorldBackground(getMapForLevel(this.endlessMode ? 1 : levelNumber).backgroundUrl);
    if (!this.endlessMode && levelNumber < 1000) {
      this.renderer.preloadWorldBackground(getMapForLevel(levelNumber + 1).backgroundUrl);
    }
    if (this.level.boss) {
      this.renderer.preloadBossAssets(this.level.boss.portraitUrl, this.level.boss.personality);
    }
    this.audio.setMusicMode(this.level.boss ? 'boss' : 'normal');
    this.grid.clear();
    this.nextId = 1;
    this.bossArenaAnimals = [];
    if (this.endlessMode) {
      const palette: BubbleColor[] = ['red', 'blue', 'yellow', 'green', 'purple'];
      for (let r = 0; r < 5; r++) {
        const cols = r % 2 === 0 ? 10 : 9;
        for (let c = 0; c < cols; c++) {
          const color = palette[Math.floor(Math.random() * palette.length)];
          const hasAnimal = r >= 1 && r <= 3 && c % 4 === (r % 2 === 0 ? 2 : 1);
          this.grid.set(cellKey(r, c), {
            id: this.nextId++,
            row: r,
            col: c,
            color,
            animal: hasAnimal ? (['panda', 'rabbit', 'kitten', 'fox'] as AnimalId[])[(r + c) % 4] : undefined,
            wobble: 0,
          });
        }
      }
    } else if (this.level.boss) {
      // Pure Boss Arena: clear the bubble wall so the giant animated boss dominates the board.
      // Trapped baby friends sit inside the boss belly and burst free as the boss loses HP!
      for (const b of this.level.bubbles) {
        if (b.animal) this.bossArenaAnimals.push(b.animal);
      }
    } else {
      for (const b of this.level.bubbles) {
        this.grid.set(cellKey(b.row, b.col), {
          id: this.nextId++,
          row: b.row,
          col: b.col,
          color: b.color,
          animal: b.animal,
          frost: b.frost,
          wobble: 0,
        });
      }
    }

    this.skin = options.skin;
    this.showSymbols = options.showSymbols;
    if (options.soundEnabled !== undefined) this.soundEnabled = options.soundEnabled;
    this.powerUpInventory = { ...options.powerUpInventory };
    this.unlockedPowerUps = new Set(options.unlockedPowerUps);
    this.bestScore = options.bestScore;
    this.score = 0;
    this.winStreak = options.winStreak ?? 0;
    const bonusMoves = this.endlessMode ? 0 : options.bonusMoves ?? 0;
    this.movesLeft = this.endlessMode ? 999 : this.level.moves + bonusMoves;
    this.rescuedCount = 0;
    this.rescuedThisLevel = [];
    this.combo = 0;
    this.maxCombo = 0;
    this.feverCharge = 0;
    this.feverBoostTimer = 0;
    this.feverTriggerCount = 0;
    this.shotsFired = 0;
    this.levelElapsed = 0;
    this.slowMoTimer = 0;
    this.tutorialDone = this.endlessMode ? true : Boolean(options.tutorialDone);
    this.lastFiveAlerted = false;
    this.shotsUntilDrop = 5;
    this.extraMovesAdUsed = false;
    this.doubleCoinsAdUsed = false;
    this.isNewBest = false;
    this.starsEarned = 0;
    this.rewardCoinsEarned = 0;
    this.bossHealth = this.level.boss?.health ?? 0;
    this.bossAttacks = 0;
    this.bossShotsSinceAttack = 0;
    this.pendingBossAttackTimer = 0;
    this.pendingBossAttackDuration = 0;
    this.pendingBossAttackSpecial = false;
    this.bossAbilityVfx = [];
    this.bossDefenseProfile = this.level.boss
      ? getBossDefenseProfile(this.level.boss.personality ?? '')
      : null;
    this.bossDefenseMaxCooldown = this.bossDefenseProfile
      ? getBossDefenseCooldown(this.bossDefenseProfile, 1)
      : 4.5;
    this.bossDefenseCooldown = this.level.boss ? 0.4 : 0;
    this.bossDefenseVfx = [];
    this.bossDefenseEvaluatedShot = null;
    this.bossVoidPhaseOffset = 0;
    this.bossShieldSpeedBoost = 0;
    this.bossIntroTimer = this.level.boss?.cinematicIntro ? 2.6 : 0;
    this.bossAnim.reset(
      this.level.boss?.worldId ?? 'forest',
      this.bossHealth,
      this.level.boss?.health ?? 0,
      this.level.boss?.personality
    );
    this.bossX = BOSS_ARENA_X;
    this.bossY = BOSS_ARENA_Y;
    this.bossDodgeShot = null;
    this.bossDodgeOffset = 0;
    this.bossBlinkOffset = 0;
    this.bossDodgeTarget = 0;
    this.bossDodgeCooldown = 0;
    this.bossDodgeHold = 0;
    this.bossWeakColor = pickRandomColor(this.level.colors);
    this.bossShieldAngle = 0;
    this.bossShieldNextId = 1;
    this.bossGuardPulse = 0;
    this.bossThreatLevel = 0;
    this.bossDodgeDir = 0;
    this.bossBlastFlash = 0;
    this.bossDeathSeqActive = false;
    this.bossDeathSeqTime = 0;
    this.bossDeathSeqStage = 0;
    if (this.level.boss) {
      this.bossShieldProfile = getBossShieldProfile(this.level.boss.personality ?? this.level.levelNumber);
      this.bossShield = buildBossShieldBubbles(
        this.level.levelNumber,
        this.level.colors,
        this.bossShieldNextId,
        this.level.boss.personality
      );
      this.bossShieldNextId += this.bossShield.length + 1;
    } else {
      this.bossShieldProfile = null;
      this.bossShield = [];
    }
    this.activeSpecial = options.starterSpecial ?? null;
    this.activeSpecialIsFree = Boolean(options.starterSpecial);
    this.aimBoosterShots = 0;
    this.aimAngle = -Math.PI / 2;
    this.projectile = null;
    this.fallingBubbles = [];
    this.popAnimations = [];
    this.rescuedAnims = [];
    this.popups = [];
    if (bonusMoves > 0 || options.starterSpecial) {
      const label = options.starterSpecial
        ? `🔥 Streak +${bonusMoves} & Free ${options.starterSpecial.toUpperCase()}!`
        : `🔥 Streak Bonus +${bonusMoves} Moves!`;
      this.spawnPopup(label, LAUNCHER_X, LAUNCHER_Y - 76, '#FFE066', 1.05);
    }
    this.isResolving = false;
    this.pendingOutcomeTimer = null;
    this.pendingOutcome = null;
    this.keysHeld.clear();
    this.isPointerAiming = false;
    this.activePointerId = null;
    this.phase = 'playing';
    this.trauma = 0;
    this.hitstopTimer = 0;
    this.launcherRecoil = 0;
    this.swapAnim = 0;

    for (const p of this.particles) p.active = false;
    for (const r of this.shockwaves) r.active = false;
    this.lightningBeam.active = false;

    const avail = getAvailableBoardColors(this.grid, this.level.colors);
    this.currentColor = pickRandomColor(avail);
    this.nextColor = pickRandomColor(avail);

    this.syncBodyState();
    this.emitHud();
  }

  public setPhase(phase: ActiveGamePhase): void {
    this.phase = phase;
    this.keysHeld.clear();
    this.isPointerAiming = false;
    this.activePointerId = null;
    this.syncBodyState();
    this.emitHud();
  }

  public swapBubbles(): void {
    if (this.phase !== 'playing' || this.projectile || this.isResolving || this.pendingOutcome) return;
    if (this.activeSpecial) {
      // Clear equipped special back into inventory without consuming it
      this.activeSpecial = null;
    }
    const tmp = this.currentColor;
    this.currentColor = this.nextColor;
    this.nextColor = tmp;
    this.swapAnim = 1;
    this.audio.playSwap();
    this.emitHud();
  }

  public activatePowerUp(type: PowerUpType): boolean {
    if (this.phase !== 'playing' || this.projectile || this.isResolving || this.pendingOutcome) return false;

    if (!this.unlockedPowerUps.has(type)) {
      this.callbacks.onPowerUpLocked?.(type);
      return false;
    }

    if (type === 'rainbow' || type === 'bomb' || type === 'lightning' || type === 'fire') {
      // Toggle off if already selected (keep free special loaded)
      if (this.activeSpecial === type) {
        if (!this.activeSpecialIsFree) {
          this.activeSpecial = null;
          this.audio.playClick();
          this.emitHud();
        }
        return true;
      }
      if ((this.powerUpInventory[type] ?? 0) <= 0) {
        this.callbacks.onPowerUpLocked?.(type);
        return false;
      }
      this.activeSpecial = type;
      this.activeSpecialIsFree = false;
      this.audio.playSwap();
      this.emitHud();
      return true;
    }

    if ((this.powerUpInventory[type] ?? 0) <= 0) {
      this.callbacks.onPowerUpLocked?.(type);
      return false;
    }

    if (type === 'extra_moves') {
      this.movesLeft += EXTRA_MOVES_AMOUNT;
      this.powerUpInventory.extra_moves = Math.max(0, this.powerUpInventory.extra_moves - 1);
      this.callbacks.onPowerUpConsumed(type);
      this.spawnPopup(`+${EXTRA_MOVES_AMOUNT} Moves!`, LAUNCHER_X, LAUNCHER_Y - 56, '#7CFFB0', 1.15);
      this.audio.playReward();
      this.emitHud();
      return true;
    }

    if (type === 'aim_booster') {
      this.aimBoosterShots += AIM_BOOSTER_SHOTS;
      this.powerUpInventory.aim_booster = Math.max(0, this.powerUpInventory.aim_booster - 1);
      this.callbacks.onPowerUpConsumed(type);
      this.spawnPopup('Aim Guide Extended!', LAUNCHER_X, LAUNCHER_Y - 56, '#E2C4FF', 1.05);
      this.audio.playReward();
      this.emitHud();
      return true;
    }

    return false;
  }

  public grantExtraMovesFromReward(amount = EXTRA_MOVES_AMOUNT): void {
    this.movesLeft += amount;
    this.extraMovesAdUsed = true;
    this.pendingOutcome = null;
    this.pendingOutcomeTimer = null;
    this.phase = 'playing';
    this.spawnPopup(`+${amount} Moves!`, LAUNCHER_X, LAUNCHER_Y - 64, '#FFE169', 1.25);
    this.audio.playReward();
    this.syncBodyState();
    this.emitHud();
  }

  public fireShot(): void {
    if (
      this.phase !== 'playing' ||
      this.projectile ||
      this.isResolving ||
      this.movesLeft <= 0 ||
      this.pendingOutcome
    ) {
      return;
    }

    if (this.bossIntroTimer > 0) {
      this.bossIntroTimer = 0;
    }

    this.audio.unlock();
    this.audio.playShoot();

    const specialToFire = this.activeSpecial;
    if (specialToFire) {
      if (!this.activeSpecialIsFree) {
        this.powerUpInventory[specialToFire] = Math.max(0, (this.powerUpInventory[specialToFire] ?? 0) - 1);
        this.callbacks.onPowerUpConsumed(specialToFire);
      }
      this.activeSpecial = null;
      this.activeSpecialIsFree = false;
    }

    this.shotsFired++;
    if (!this.firstShotReported) {
      this.firstShotReported = true;
      this.callbacks.onFirstShot?.();
    }
    if (!this.tutorialDone && this.level.levelNumber === 1 && !this.endlessMode) {
      this.tutorialDone = true;
      this.callbacks.onTutorialDone?.();
    }

    if (this.aimBoosterShots > 0) {
      this.aimBoosterShots--;
    }

    this.projectile = {
      x: LAUNCHER_X,
      y: LAUNCHER_Y,
      vx: Math.cos(this.aimAngle) * PROJECTILE_SPEED,
      vy: Math.sin(this.aimAngle) * PROJECTILE_SPEED,
      color: this.currentColor,
      special: specialToFire ?? undefined,
      radius: BUBBLE_RADIUS,
      trail: [],
    };
    if (!this.endlessMode) {
      this.movesLeft = Math.max(0, this.movesLeft - 1);
    }
    this.launcherRecoil = 1;
    this.spawnParticles(
      LAUNCHER_X + Math.cos(this.aimAngle) * 28,
      LAUNCHER_Y + Math.sin(this.aimAngle) * 28,
      '#FFF8D4',
      6,
      140,
      'spark'
    );
    this.emitHud();
  }

  public getHudSnapshot(): HudSnapshot {
    const remainingAnimals = this.level.boss
      ? this.bossArenaAnimals.slice(this.rescuedCount)
      : getRemainingAnimals(this.grid);
    return {
      phase: this.phase,
      levelNumber: this.level.levelNumber,
      levelName: this.level.name,
      worldId: this.level.worldId,
      score: Math.round(this.score),
      bestScore: Math.round(Math.max(this.bestScore, this.score)),
      movesLeft: this.movesLeft,
      maxMoves: this.level.moves,
      rescuedCount: this.rescuedCount,
      rescueTarget: this.level.rescueTarget,
      remainingAnimals,
      combo: this.combo,
      starsEarned: this.starsEarned,
      starThresholds: this.level.starThresholds,
      rewardCoinsEarned: this.rewardCoinsEarned,
      currentColor: this.currentColor,
      nextColor: this.nextColor,
      activeSpecial: this.activeSpecial,
      aimBoosterShots: this.aimBoosterShots,
      powerUpInventory: { ...this.powerUpInventory },
      unlockedPowerUps: Array.from(this.unlockedPowerUps),
      canShoot: this.phase === 'playing' && !this.projectile && !this.isResolving && !this.pendingOutcome,
      isResolving: this.isResolving,
      extraMovesAdUsed: this.extraMovesAdUsed,
      rescuedThisLevel: [...this.rescuedThisLevel],
      mutedSfx: false,
      mutedMusic: false,
      bossName: this.level.boss?.name ?? null,
      bossIcon: this.level.boss?.icon ?? null,
      bossWorldId: this.level.boss?.worldId ?? null,
      bossPortraitUrl: this.level.boss?.portraitUrl ?? null,
      bossAccentHex: this.level.boss?.accentHex ?? null,
      bossBarGradient: this.level.boss?.barGradient ?? null,
      bossBarBackground: this.level.boss?.barBackground ?? null,
      bossHealth: this.bossHealth,
      bossMaxHealth: this.level.boss?.health ?? 0,
      bossAttacks: this.bossAttacks,
      bossPhase: getBossPhase(this.bossHealth, this.level.boss?.health ?? 0),
      bossWeakColor: this.level.boss ? this.bossWeakColor : null,
      bossZone: this.level.boss?.zone ?? null,
      bossSpecialAttack: this.level.boss?.specialAttack ?? null,
      bossIntroActive: this.bossIntroTimer > 0,
      bossAbilityTitle: this.level.boss
        ? (getBossAbilityProfile(this.level.boss.personality ?? '')?.title ?? this.level.boss.specialAttack ?? null)
        : null,
      bossAbilityCharging: Boolean(this.level.boss && this.bossHealth > 0 && this.pendingBossAttackTimer > 0),
      bossChargeProgress:
        this.pendingBossAttackDuration > 0 && this.pendingBossAttackTimer > 0
          ? Math.max(0, Math.min(1, 1 - this.pendingBossAttackTimer / this.pendingBossAttackDuration))
          : 0,
      bossDefenseName: this.level.boss?.defenseName ?? this.bossDefenseProfile?.name ?? null,
      bossDefenseReady: Boolean(this.level.boss && this.bossHealth > 0 && this.bossDefenseCooldown <= 0),
      bossDefenseCooldownRatio:
        this.bossDefenseMaxCooldown > 0
          ? Math.max(0, Math.min(1, this.bossDefenseCooldown / this.bossDefenseMaxCooldown))
          : 0,
      bossPortraitFilter: this.level.boss?.portraitFilter ?? null,
      feverCharge: this.feverCharge,
      feverSpecialReady: this.feverBoostTimer > 0 ? 'bomb' : null,
      winStreak: this.winStreak,
      shotsFired: this.shotsFired,
      isNewBest: this.isNewBest,
      doubleCoinsAdUsed: this.doubleCoinsAdUsed,
      tutorialActive:
        !this.endlessMode &&
        !this.tutorialDone &&
        this.level.levelNumber === 1 &&
        this.shotsFired === 0 &&
        this.phase === 'playing',
      lastFiveWarning: !this.endlessMode && this.movesLeft > 0 && this.movesLeft <= 5,
      endlessMode: this.endlessMode,
      rowsUntilDrop: this.shotsUntilDrop,
    };
  }

  public skipTutorial(): void {
    if (this.tutorialDone) return;
    this.tutorialDone = true;
    this.callbacks.onTutorialDone?.();
    this.emitHud();
  }

  public markDoubleCoinsClaimed(): void {
    this.doubleCoinsAdUsed = true;
    this.audio.playReward();
    this.emitHud();
  }

  private addFeverCharge(amount: number): void {
    if (this.level.boss && this.bossHealth <= 0) return;
    if (amount < 0) {
      this.feverCharge = Math.max(0, this.feverCharge + amount);
      return;
    }
    if (this.feverBoostTimer > 0) {
      this.score += 120;
      return;
    }
    this.feverCharge += amount;
    if (this.feverCharge >= 100) {
      this.feverCharge = 0;
      this.feverBoostTimer = 6;
      this.feverTriggerCount++;
      this.score += 300;
      this.audio.playFeverReady();
      this.trauma = Math.min(1, this.trauma + 0.3);
      this.spawnShockwave(LAUNCHER_X, LAUNCHER_Y, 96, '#FFE066');
      this.spawnParticles(LAUNCHER_X, LAUNCHER_Y, '#FFE066', 18, 220, 'star');
      this.spawnPopup('FEVER! 2× SCORE!', LAUNCHER_X, LAUNCHER_Y - 72, '#FFE066', 1.2);
    }
  }

  private computeFirstShotHint(): { x: number; y: number } | null {
    if (
      this.phase !== 'playing' ||
      this.endlessMode ||
      this.tutorialDone ||
      this.level.boss ||
      this.level.levelNumber > 1 ||
      this.shotsFired > 0 ||
      this.isPointerAiming ||
      this.projectile ||
      this.isResolving
    ) {
      return null;
    }
    let best: { x: number; y: number; score: number } | null = null;
    for (const cell of this.grid.values()) {
      if (cell.color !== this.currentColor) continue;
      const pos = gridToPixel(cell.row, cell.col);
      // Prefer lower, closer, animal-adjacent matching bubbles on the first shot
      const score = pos.y + (cell.animal ? 180 : 0) - Math.abs(pos.x - LAUNCHER_X) * 0.15;
      if (!best || score > best.score) {
        best = { x: pos.x, y: pos.y, score };
      }
    }
    return best ? { x: best.x, y: best.y } : null;
  }

  private emitHud(): void {
    this.callbacks.onHudUpdate(this.getHudSnapshot());
  }

  private syncBodyState(): void {
    if (typeof document === 'undefined') return;
    if (this.phase === 'victory' || this.phase === 'gameover') {
      document.body.dataset.state = 'gameover';
    } else {
      document.body.dataset.state = this.phase;
    }
    if (this.level.boss) {
      document.body.dataset.bossState = this.bossAnim.snapshot.state;
      document.body.dataset.bossHpStage = this.bossAnim.snapshot.healthStage;
      document.body.dataset.bossHits = String(this.bossAnim.snapshot.hitCount);
    } else {
      delete document.body.dataset.bossState;
      delete document.body.dataset.bossHpStage;
      delete document.body.dataset.bossHits;
    }
  }

  private screenToWorld(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: (sx - this.lastTransform.offsetX) / Math.max(0.01, this.lastTransform.scale),
      y: (sy - this.lastTransform.offsetY) / Math.max(0.01, this.lastTransform.scale),
    };
  }

  private handlePointerMove = (e: PointerEvent): void => {
    if (this.phase !== 'playing') return;
    // Touch pointers only adjust aim during their own active drag; mouse hover remains supported.
    if (e.pointerType === 'touch' && (!this.isPointerAiming || e.pointerId !== this.activePointerId)) return;
    const pt = this.screenToWorld(e.clientX, e.clientY);
    if (pt.y < LAUNCHER_Y + 20) {
      this.aimAngle = clampAimAngle(pt.x, pt.y);
    }
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.phase !== 'playing' || !e.isPrimary || this.isPointerAiming) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    const pt = this.screenToWorld(e.clientX, e.clientY);

    // Check click on SWAP pedestal (left of launcher)
    const nextX = LAUNCHER_X - 84;
    const nextY = LAUNCHER_Y + 6;
    if (Math.hypot(pt.x - nextX, pt.y - nextY) <= 34) {
      this.swapBubbles();
      return;
    }

    if (pt.y < LAUNCHER_Y + 20) {
      this.aimAngle = clampAimAngle(pt.x, pt.y);
      this.isPointerAiming = true;
      this.activePointerId = e.pointerId;
      // Keep receiving aim updates if a finger or mouse moves beyond the canvas edge.
      try {
        this.canvas.setPointerCapture(e.pointerId);
      } catch {
        // Pointer capture is optional; window-level pointerup remains the fallback.
      }
    }
  };

  private handlePointerCancel = (e: PointerEvent): void => {
    if (!this.isPointerAiming || e.pointerId !== this.activePointerId) return;
    // A browser may cancel a touch gesture (for example, when the OS takes over).
    // Clear only the cancelled pointer so another finger cannot complete its shot.
    this.isPointerAiming = false;
    this.activePointerId = null;
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (!this.isPointerAiming || e.pointerId !== this.activePointerId) return;
    this.isPointerAiming = false;
    this.activePointerId = null;
    if (this.phase !== 'playing') return;
    const pt = this.screenToWorld(e.clientX, e.clientY);
    if (pt.y < LAUNCHER_Y + 20) {
      this.aimAngle = clampAimAngle(pt.x, pt.y);
      this.fireShot();
    }
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (this.phase !== 'playing') return;

    // Let focused HUD controls and form fields handle their own keyboard input.
    // Otherwise Enter/Space could trigger both a native button click and a shot.
    const target = e.target;
    if (
      target instanceof HTMLElement &&
      target.closest('button, a, input, select, textarea, [contenteditable="true"], [role="button"]')
    ) {
      return;
    }

    const key = e.key.toLowerCase();
    this.keysHeld.add(key);

    // Ignore auto-repeat for one-shot actions so holding a key cannot rapidly
    // consume multiple moves or toggle/activate power-ups repeatedly.
    if (e.repeat) return;

    if (key === ' ' || key === 'enter') {
      e.preventDefault();
      this.fireShot();
    } else if (key === 's' || key === 'shift') {
      this.swapBubbles();
    } else if (key === '1') {
      this.activatePowerUp('rainbow');
    } else if (key === '2') {
      this.activatePowerUp('bomb');
    } else if (key === '3') {
      this.activatePowerUp('lightning');
    } else if (key === '4') {
      this.activatePowerUp('fire');
    } else if (key === '5') {
      this.activatePowerUp('extra_moves');
    } else if (key === '6') {
      this.activatePowerUp('aim_booster');
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keysHeld.delete(e.key.toLowerCase());
  };

  private handleWindowBlur = (): void => {
    this.keysHeld.clear();
    this.isPointerAiming = false;
    this.activePointerId = null;
  };

  private handleContextMenu = (e: MouseEvent): void => {
    if (this.phase !== 'playing') return;
    e.preventDefault();
    this.swapBubbles();
  };

  private handleTouchBlock = (e: TouchEvent): void => {
    if (e.cancelable) e.preventDefault();
  };

  private attachEvents(): void {
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    this.canvas.addEventListener('contextmenu', this.handleContextMenu);
    this.canvas.addEventListener('touchstart', this.handleTouchBlock, { passive: false });
    this.canvas.addEventListener('touchmove', this.handleTouchBlock, { passive: false });
    window.addEventListener('pointercancel', this.handlePointerCancel);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);

    (window as unknown as { __gublooOnSafeInsetsChanged?: () => void }).__gublooOnSafeInsetsChanged =
      this.syncCanvasSize;
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.syncCanvasSize());
      this.resizeObserver.observe(this.canvas.parentElement ?? this.canvas);
    } else {
      window.addEventListener('resize', this.syncCanvasSize);
    }
  }

  private syncCanvasSize = (): void => {
    const rootStyle = document.documentElement.style;
    const computedStyle = getComputedStyle(document.documentElement);
    const readCssPx = (prop: string) =>
      parseFloat(rootStyle.getPropertyValue(prop) || computedStyle.getPropertyValue(prop)) || 0;
    const nativeTop = readCssPx('--native-safe-top');
    const nativeBottom = readCssPx('--native-safe-bottom');
    const nativeBannerH = readCssPx('--native-banner-height');
    this.safeTopExtra = Math.max(0, nativeTop - 8);
    this.safeBottomExtra = Math.max(0, nativeBottom + nativeBannerH);

    const parent = this.canvas.parentElement;
    const width = parent ? parent.clientWidth : window.innerWidth;
    const height = parent ? parent.clientHeight : window.innerHeight;
    const maxDpr = 2;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    const pixelWidth = Math.max(1, Math.floor(width * dpr));
    const pixelHeight = Math.max(1, Math.floor(height * dpr));

    // Avoid resetting the canvas backing store when only a redundant resize fires.
    if (this.canvas.width !== pixelWidth || this.canvas.height !== pixelHeight) {
      this.canvas.width = pixelWidth;
      this.canvas.height = pixelHeight;
    }
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  private handleVisibilityChange = (): void => {
    this.handleWindowBlur();
    if (document.hidden) {
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      return;
    }
    this.startLoop();
  };

  private startLoop(): void {
    if (document.hidden || this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      this.rafId = null;
      if (document.hidden) return;

      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

      this.update(dt);
      this.render();
      if (!document.hidden) {
        this.rafId = requestAnimationFrame(tick);
      }
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private update(dt: number): void {
    let simDt = dt;
    if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - dt);
      if (!prefersReducedMotion()) {
        simDt = dt * 0.42;
      }
    }
    this.elapsed += simDt;
    dt = simDt;

    // Smooth decay of juice timers even during hitstop
    this.trauma = Math.max(0, this.trauma - dt * 2.4);
    this.launcherRecoil = Math.max(0, this.launcherRecoil - dt * 6);
    this.swapAnim = Math.max(0, this.swapAnim - dt * 4.5);

    if (this.phase === 'paused') return;
    if (this.phase === 'playing') {
      this.levelElapsed += dt;
      if (this.feverBoostTimer > 0) {
        this.feverBoostTimer = Math.max(0, this.feverBoostTimer - dt);
      }
    }

    // Keyboard fine aiming
    if (this.phase === 'playing') {
      const aimSpeed = 1.6;
      if (this.keysHeld.has('arrowleft') || this.keysHeld.has('a')) {
        this.aimAngle = Math.max(-Math.PI + 0.16, this.aimAngle - aimSpeed * dt);
      }
      if (this.keysHeld.has('arrowright') || this.keysHeld.has('d')) {
        this.aimAngle = Math.min(-0.16, this.aimAngle + aimSpeed * dt);
      }
    }

    // Visual effects always animate cleanly
    this.updateParticles(dt);
    this.updatePopAnimations(dt);
    this.updateShockwaves(dt);
    this.updateFallingBubbles(dt);
    this.updateRescuedAnims(dt);
    this.updatePopups(dt);
    this.updateBossBlastFinale(dt);

    if (this.lightningBeam.active) {
      this.lightningBeam.life -= dt;
      if (this.lightningBeam.life <= 0) this.lightningBeam.active = false;
    }

    for (const cell of this.grid.values()) {
      if (cell.wobble && cell.wobble > 0) {
        cell.wobble = Math.max(0, cell.wobble - dt * 2.5);
      }
    }

    // Always advance the giant boss's live animation controller and gentle arena patrol sway
    if (this.level.boss) {
      if (this.bossIntroTimer > 0) {
        this.bossIntroTimer = Math.max(0, this.bossIntroTimer - dt);
        if (this.bossIntroTimer === 0) this.emitHud();
      }
      this.bossAnim.update(dt);
      const snap = this.bossAnim.snapshot;
      if (this.bossHealth > 0) {
        const phase = getBossPhase(this.bossHealth, this.level.boss.health);
        const tierBoost = 1 + Math.min(0.45, Math.floor((this.level.levelNumber - 1) / 100) * 0.05);
        const stageBoost =
          (snap.healthStage === 'critical'
            ? 1.38
            : snap.healthStage === 'angry'
            ? 1.18
            : snap.healthStage === 'aggressive'
            ? 1.06
            : 1.0) * tierBoost;
        const swayAmp = Math.min(64, (phase === 3 ? 52 : phase === 2 ? 34 : 20) + Math.floor((this.level.levelNumber - 1) / 200) * 3);
        const swaySpeed = (1.02 + phase * 0.34) * stageBoost;
        const patrolX = BOSS_ARENA_X + Math.sin(this.elapsed * swaySpeed) * swayAmp;
        this.bossY = BOSS_ARENA_Y + Math.sin(this.elapsed * 2.35 * stageBoost) * 11;
        this.bossDodgeCooldown = Math.max(0, this.bossDodgeCooldown - dt);
        this.bossDodgeHold = Math.max(0, this.bossDodgeHold - dt);
        const shot = this.projectile;
        // React once per incoming shot, with a cooldown and a bounded sidestep.
        // Only predict shots already approaching the boss; do not teleport.
        if (shot && shot !== this.bossDodgeShot && shot.vy < -1 &&
            shot.y > this.bossY && shot.y - this.bossY < 260 &&
            this.bossDodgeCooldown === 0 && this.bossIntroTimer <= 0) {
          const timeToBoss = (shot.y - this.bossY) / -shot.vy;
          const predictedX = shot.x + shot.vx * timeToBoss;
          if (predictedX >= BOARD_LEFT && predictedX <= BOARD_RIGHT &&
              Math.abs(predictedX - this.bossX) < BOSS_HIT_RADIUS + shot.radius) {
            const direction = predictedX >= this.bossX ? -1 : 1;
            this.bossDodgeShot = shot;
            this.bossDodgeTarget = direction * (phase === 3 ? 78 : phase === 2 ? 62 : 48);
            this.bossDodgeHold = 0.32;
            this.bossDodgeCooldown = Math.max(
              0.52,
              (phase === 3 ? 0.85 : phase === 2 ? 1.15 : 1.48) / tierBoost
            );
            this.bossGuardPulse = Math.max(this.bossGuardPulse, 0.85);
            this.spawnParticles(this.bossX - direction * 34, this.bossY + 18, this.level.boss.accentHex, 7, 150, 'spark');
            this.spawnPopup('DODGE!', this.bossX, Math.max(96, this.bossY - 88), '#E0F2FE', 0.92);
          }
        }
        if (!shot && this.bossDodgeHold <= 0) {
          this.bossDodgeTarget = 0;
          this.bossDodgeShot = null;
        }
        this.bossDodgeOffset += (this.bossDodgeTarget - this.bossDodgeOffset) * Math.min(1, dt * 12);
        const targetDodgeDir = Math.abs(this.bossDodgeTarget) > 4 ? Math.sign(this.bossDodgeTarget) : 0;
        this.bossDodgeDir += (targetDodgeDir - this.bossDodgeDir) * Math.min(1, dt * 10);

        // Live threat intensity rises as an incoming projectile nears the boss so limbs raise into guard stance
        const targetThreat =
          shot && shot.vy < -1 && shot.y > this.bossY
            ? Math.max(0, Math.min(1, 1 - (shot.y - this.bossY) / 380))
            : 0;
        this.bossThreatLevel += (targetThreat - this.bossThreatLevel) * Math.min(1, dt * 12);
        this.bossGuardPulse = Math.max(0, this.bossGuardPulse - dt * 2.2);

        this.bossBlinkOffset += (0 - this.bossBlinkOffset) * Math.min(1, dt * 1.4);
        if (Math.abs(this.bossBlinkOffset) < 0.25) this.bossBlinkOffset = 0;

        this.bossX = Math.max(
          BOARD_LEFT + BOSS_HIT_RADIUS,
          Math.min(BOARD_RIGHT - BOSS_HIT_RADIUS, patrolX + this.bossDodgeOffset + this.bossBlinkOffset)
        );
        // Drive each boss's unique shield orbit motion (reverse, figure-8, dual-ring, sway, pulse)
        const sProfile = this.bossShieldProfile;
        this.bossShieldSpeedBoost = Math.max(0, this.bossShieldSpeedBoost - dt * 0.45);
        if (sProfile) {
          const speedBoost = (1 + (phase - 1) * 0.24) * stageBoost * (1 + this.bossShieldSpeedBoost * 0.85);
          const dir = sProfile.reverses ? Math.sin(this.elapsed * 0.55) : 1;
          this.bossShieldAngle += dt * sProfile.orbitSpeed * speedBoost * dir;
        }
        for (const sb of this.bossShield) {
          if (sb.wobble > 0) sb.wobble = Math.max(0, sb.wobble - dt * 2.8);
        }
      }

      // Tick active boss defense cooldown & emit HUD cleanly when it comes back online
      if (this.bossHealth > 0 && this.bossDefenseCooldown > 0) {
        const wasCooling = this.bossDefenseCooldown > 0;
        this.bossDefenseCooldown = Math.max(0, this.bossDefenseCooldown - dt);
        if (wasCooling && this.bossDefenseCooldown === 0) {
          this.emitHud();
        }
      }

      // Advance active signature boss defense barrier VFX instances
      for (let i = this.bossDefenseVfx.length - 1; i >= 0; i--) {
        const dvfx = this.bossDefenseVfx[i];
        dvfx.age += dt;
        if (dvfx.kind !== 'void_blink' && dvfx.kind !== 'ice_mirror') {
          dvfx.bossX = this.bossX;
          dvfx.bossY = this.bossY;
        }
        if (dvfx.age >= dvfx.duration) {
          this.bossDefenseVfx.splice(i, 1);
        }
      }

      // Advance active signature boss ability VFX instances
      for (let i = this.bossAbilityVfx.length - 1; i >= 0; i--) {
        const vfx = this.bossAbilityVfx[i];
        vfx.age += dt;
        // Keep moving effects anchored cleanly to the boss during patrol/recoil
        vfx.bossX = this.bossX;
        vfx.bossY = this.bossY;
        if (vfx.age >= vfx.duration) {
          this.bossAbilityVfx.splice(i, 1);
        }
      }

      // Fire any queued boss counterattack right AFTER the hit reaction & telegraph visibly complete
      if (this.pendingBossAttackTimer > 0 && this.bossHealth > 0) {
        this.pendingBossAttackTimer -= dt;
        if (this.pendingBossAttackTimer <= 0) {
          this.pendingBossAttackTimer = 0;
          this.pendingBossAttackDuration = 0;
          const isSpecial = this.pendingBossAttackSpecial;
          this.pendingBossAttackSpecial = false;
          this.fireBossCounterattackVisuals(isSpecial);
          this.emitHud();
        }
      }

      if (typeof document !== 'undefined') {
        if (document.body.dataset.bossState !== snap.state) {
          document.body.dataset.bossState = snap.state;
        }
        if (document.body.dataset.bossHpStage !== snap.healthStage) {
          document.body.dataset.bossHpStage = snap.healthStage;
        }
        const hitStr = String(snap.hitCount);
        if (document.body.dataset.bossHits !== hitStr) {
          document.body.dataset.bossHits = hitStr;
        }
      }
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    // Handle short celebratory/defeat beat before showing status modal
    if (this.pendingOutcome && this.pendingOutcomeTimer !== null) {
      this.pendingOutcomeTimer -= dt;
      if (this.pendingOutcomeTimer <= 0) {
        const outcome = this.pendingOutcome;
        this.pendingOutcome = null;
        this.pendingOutcomeTimer = null;
        this.finalizeOutcome(outcome);
      }
      return;
    }

    // Projectile physics with substepping to prevent tunneling
    if (this.projectile) {
      this.stepProjectile(dt);
    }
  }

  private stepProjectile(dt: number): void {
    const proj = this.projectile;
    if (!proj) return;

    const substeps = 4;
    const stepDt = dt / substeps;
    const minX = BOARD_LEFT + BUBBLE_RADIUS;
    const maxX = BOARD_RIGHT - BUBBLE_RADIUS;
    const ceilingY = BOARD_TOP + BUBBLE_RADIUS;

    for (let s = 0; s < substeps; s++) {
      proj.x += proj.vx * stepDt;
      proj.y += proj.vy * stepDt;

      if (proj.x < minX) {
        proj.x = minX + (minX - proj.x);
        proj.vx = -proj.vx;
        this.audio.playBounce();
        this.spawnParticles(minX, proj.y, '#FFFFFF', 4, 90, 'circle');
      } else if (proj.x > maxX) {
        proj.x = maxX - (proj.x - maxX);
        proj.vx = -proj.vx;
        this.audio.playBounce();
        this.spawnParticles(maxX, proj.y, '#FFFFFF', 4, 90, 'circle');
      }

      // In Boss Arena mode, check protective shield bubbles first, then active defense power, then the boss hitbox
      if (this.level.boss && this.bossHealth > 0) {
        // Handle projectiles deflected downward off the boss's active defense barrier
        if (proj.vy > 0 && proj.y > LAUNCHER_Y + 46) {
          this.projectile = null;
          this.bossDefenseEvaluatedShot = null;
          this.spawnParticles(proj.x, LAUNCHER_Y + 18, BUBBLE_PALETTE[proj.color].light, 10, 150, 'circle');
          this.combo = 0;
          this.advanceTurnAfterResolution(false);
          return;
        }

        if (this.bossShield.length > 0 && proj.vy < 0) {
          const shieldHit = findBossShieldHit(
            proj.x,
            proj.y,
            proj.radius,
            this.bossX,
            this.bossY,
            this.bossShieldAngle,
            this.bossShield,
            this.bossShieldProfile ?? undefined,
            this.elapsed + this.bossVoidPhaseOffset
          );
          if (shieldHit) {
            this.resolveBossShieldHit(shieldHit.bubble, shieldHit.x, shieldHit.y, proj.color, proj.special);
            return;
          }
        }

        // Reactive per-boss active defense power!
        if (
          this.bossDefenseProfile &&
          this.bossDefenseCooldown <= 0 &&
          proj !== this.bossDefenseEvaluatedShot &&
          this.bossIntroTimer <= 0
        ) {
          const phase = getBossPhase(this.bossHealth, this.level.boss.health);
          const defRes = evaluateBossDefense({
            profile: this.bossDefenseProfile,
            phase,
            bossX: this.bossX,
            bossY: this.bossY,
            boardLeft: BOARD_LEFT,
            boardRight: BOARD_RIGHT,
            bossHitRadius: BOSS_HIT_RADIUS,
            projectile: proj,
            weakColor: this.bossWeakColor,
            cooldownRemaining: this.bossDefenseCooldown,
          });
          if (defRes.triggered) {
            this.bossDefenseEvaluatedShot = proj;
            this.bossDefenseCooldown = defRes.nextCooldown;
            this.bossDefenseMaxCooldown = Math.max(0.5, defRes.nextCooldown);
            const oldBossX = this.bossX;
            const oldBossY = this.bossY;

            if (defRes.outcome === 'blunk' && defRes.blinkTargetX !== undefined) {
              this.bossBlinkOffset += defRes.blinkTargetX - this.bossX;
              this.bossX = defRes.blinkTargetX;
              this.bossDodgeTarget = 0;
              this.bossDodgeOffset = 0;
            }

            this.bossDefenseVfx.push({
              id: this.bossDefenseVfxNextId++,
              kind: this.bossDefenseProfile.kind,
              bossX: this.bossX,
              bossY: this.bossY,
              impactX: defRes.outcome === 'blunk' ? oldBossX : proj.x,
              impactY: defRes.outcome === 'blunk' ? oldBossY : proj.y,
              color: this.bossDefenseProfile.color,
              accentColor: this.bossDefenseProfile.accentColor,
              age: 0,
              duration: defRes.vfxDuration,
              side: proj.x >= oldBossX ? 1 : -1,
            });
            this.bossGuardPulse = 1.0;
            this.spawnPopup(
              defRes.popupText,
              defRes.outcome === 'blunk' ? oldBossX : proj.x,
              Math.max(92, proj.y - 26),
              defRes.popupColor,
              defRes.outcome === 'pierced' ? 1.24 : 1.08
            );
            this.emitHud();

            if (defRes.outcome === 'pierced') {
              this.hitstopTimer = 0.04;
              this.trauma = Math.min(1, this.trauma + 0.25);
              this.spawnShockwave(proj.x, proj.y, 72, defRes.popupColor);
              this.spawnParticles(proj.x, proj.y, defRes.popupColor, 14, 240, 'spark');
              this.audio.playGuardBreak();
              // Fall through so the weak-color or special shot smashes right into the boss!
            } else if (defRes.outcome === 'deflected') {
              if (defRes.newVx !== undefined) proj.vx = defRes.newVx;
              if (defRes.newVy !== undefined) proj.vy = defRes.newVy;
              this.combo = 0;
              this.trauma = Math.min(1, this.trauma + 0.16);
              this.spawnShockwave(proj.x, proj.y, 58, this.bossDefenseProfile.color);
              this.spawnParticles(proj.x, proj.y, this.bossDefenseProfile.accentColor, 12, 200, 'spark');
              this.audio.playDefenseBlock();
              continue;
            } else if (defRes.outcome === 'burned') {
              this.projectile = null;
              this.bossDefenseEvaluatedShot = null;
              this.combo = 0;
              this.trauma = Math.min(1, this.trauma + 0.22);
              this.spawnShockwave(proj.x, proj.y, 68, '#F97316');
              this.spawnParticles(proj.x, proj.y, '#FDE047', 16, 220, 'spark');
              this.spawnParticles(proj.x, proj.y, '#EF4444', 12, 180, 'circle');
              this.audio.playExplosion();
              this.advanceTurnAfterResolution(false);
              return;
            } else if (defRes.outcome === 'absorbed') {
              this.projectile = null;
              this.bossDefenseEvaluatedShot = null;
              this.combo = 0;
              this.trauma = Math.min(1, this.trauma + 0.24);
              this.spawnShockwave(this.bossX, this.bossY + 6, 124, '#EF4444');
              this.spawnParticles(proj.x, proj.y, '#FCD34D', 18, 240, 'spark');
              this.audio.playDefenseBlock();
              this.advanceTurnAfterResolution(false);
              return;
            } else if (defRes.outcome === 'blunk') {
              this.spawnShockwave(oldBossX, oldBossY, 84, '#E879F9');
              this.spawnParticles(oldBossX, oldBossY, '#F0ABFC', 14, 210, 'star');
              this.spawnParticles(this.bossX, this.bossY, '#E879F9', 14, 210, 'star');
              this.audio.playSwap();
              continue;
            }
          }
        }

        const distToBoss = Math.hypot(proj.x - this.bossX, proj.y - this.bossY);
        if (proj.vy < 0 && distToBoss <= BOSS_HIT_RADIUS + proj.radius * 0.65) {
          this.bossDefenseEvaluatedShot = null;
          this.resolveBossArenaHit(proj.x, proj.y, proj.color, proj.special);
          return;
        }
        if (proj.y <= ceilingY) {
          this.projectile = null;
          this.bossDefenseEvaluatedShot = null;
          this.spawnParticles(proj.x, ceilingY, BUBBLE_PALETTE[proj.color].light, 10, 150, 'circle');
          this.spawnPopup('MISS!', proj.x, ceilingY + 26, '#FFE0B2', 0.95);
          this.combo = 0;
          if (this.level.boss && this.bossHealth > 0) {
            this.bossShotsSinceAttack++;
            const phase = getBossPhase(this.bossHealth, this.level.boss.health);
            const attack = getBossAttackProfile(phase, this.level.boss.attackEveryShots);
            if (isBossAttackDue(this.bossShotsSinceAttack, attack.shotsRequired)) {
              this.bossShotsSinceAttack = 0;
              this.bossAttacks++;
              this.pendingBossAttackSpecial = phase >= 2;
              this.pendingBossAttackDuration = phase >= 2 ? 0.68 : 0.54;
              this.pendingBossAttackTimer = this.pendingBossAttackDuration;
              this.audio.playBossWarning();
            } else {
              this.regenerateBossShieldBubbles(1);
            }
          }
          this.advanceTurnAfterResolution(false);
          return;
        }
        continue;
      }

      const hit = findBubbleCollision(proj.x, proj.y, this.grid, BUBBLE_COLLISION_FACTOR);
      if (hit || proj.y <= ceilingY) {
        if (proj.y <= ceilingY) proj.y = ceilingY;
        this.resolveShotLanding(proj.x, proj.y, proj.color, proj.special);
        return;
      }
    }

    proj.trail.push({ x: proj.x, y: proj.y, alpha: 1 });
    if (proj.trail.length > 8) proj.trail.shift();
    for (const tr of proj.trail) tr.alpha *= 0.88;
  }

  private resolveShotLanding(
    x: number,
    y: number,
    color: BubbleColor,
    special?: SpecialBubbleType
  ): void {
    this.projectile = null;
    const snap = findBestSnapCell(x, y, this.grid);
    if (!snap) {
      this.resolveBossTurn(0, undefined, false);
      this.advanceTurnAfterResolution(false);
      return;
    }

    const landedCell: BubbleCell = {
      id: this.nextId++,
      row: snap.row,
      col: snap.col,
      color,
      special,
      wobble: 1,
    };
    this.grid.set(cellKey(snap.row, snap.col), landedCell);

    const snapPos = gridToPixel(snap.row, snap.col);
    let poppedCells: BubbleCell[] = [];
    let crackedCells: BubbleCell[] = [];
    let didClear = false;

    if (special) {
      const { targets, ignoreFrost } = resolveSpecialPowerUpTargets(special, snap, this.grid);
      const res = applyClearToCells(this.grid, targets, ignoreFrost);
      poppedCells = res.popped;
      crackedCells = res.cracked;
      didClear = poppedCells.length > 0;
      if (didClear) {
        this.combo++;
        this.maxCombo = Math.max(this.maxCombo, this.combo);
        this.addFeverCharge(20 + Math.min(poppedCells.length * 3, 20));
      } else {
        this.combo = 0;
      }

      if (special === 'bomb' || special === 'fire') {
        this.audio.playExplosion();
        this.trauma = Math.min(1, this.trauma + 0.58);
        this.hitstopTimer = 0.055;
        this.spawnShockwave(snapPos.x, snapPos.y, special === 'fire' ? 125 : 108, special === 'fire' ? '#FF9A2B' : '#FFE074');
        this.spawnParticles(snapPos.x, snapPos.y, special === 'fire' ? '#FF6B24' : '#FFDF59', 26, 260, 'star');
      } else if (special === 'lightning') {
        this.audio.playLightning();
        this.trauma = Math.min(1, this.trauma + 0.48);
        this.hitstopTimer = 0.05;
        this.lightningBeam = { active: true, x: snapPos.x, life: 0.36, maxLife: 0.36 };
        this.spawnParticles(snapPos.x, snapPos.y, '#9CE8FF', 22, 220, 'spark');
      } else {
        this.audio.playPop(3);
        this.hitstopTimer = 0.04;
        this.spawnShockwave(snapPos.x, snapPos.y, 92, '#FF8AE2');
      }
      // Always ensure the special launcher bubble itself is removed after detonation
      this.grid.delete(cellKey(snap.row, snap.col));
    } else {
      const cluster = findMatchCluster(this.grid, snap, color);
      if (cluster.length >= 3) {
        const res = applyClearToCells(this.grid, cluster, false);
        poppedCells = res.popped;
        crackedCells = res.cracked;
        didClear = true;
        this.combo++;
        this.maxCombo = Math.max(this.maxCombo, this.combo);
        this.addFeverCharge(28 + Math.min(poppedCells.length * 4, 24));
        this.audio.playPop(this.combo);
        this.trauma = Math.min(1, this.trauma + (cluster.length >= 5 ? 0.32 : 0.14));
        if (cluster.length >= 5) this.hitstopTimer = 0.04;
      } else {
        this.combo = 0;
        this.addFeverCharge(-10);
        // Gently wobble adjacent neighbors for juicy impact feedback
        for (const cell of this.grid.values()) {
          const p = gridToPixel(cell.row, cell.col);
          if (Math.hypot(p.x - snapPos.x, p.y - snapPos.y) <= BUBBLE_RADIUS * 2.5) {
            cell.wobble = 0.7;
          }
        }
      }
    }

    // Visual bursts for popped & cracked frost bubbles (with expanding soap-ring FX!)
    for (const c of poppedCells) {
      const p = gridToPixel(c.row, c.col);
      this.popAnimations.push({ x: p.x, y: p.y, color: c.color, age: 0 });
      this.spawnParticles(p.x, p.y, BUBBLE_PALETTE[c.color].light, 7, 195, 'circle');
      this.spawnParticles(p.x, p.y, BUBBLE_PALETTE[c.color].main, 4, 165, 'star');
      this.spawnParticles(p.x, p.y, '#FFFFFF', 1, 20, 'ring');
    }
    for (const c of crackedCells) {
      const p = gridToPixel(c.row, c.col);
      this.spawnParticles(p.x, p.y, '#D9F5FF', 9, 185, 'spark');
      this.spawnParticles(p.x, p.y, '#FFFFFF', 1, 15, 'ring');
    }

    // Calculate disconnected floating islands (connected components to ceiling row 0)
    const floating = didClear ? findFloatingBubbles(this.grid) : [];
    for (const fb of floating) {
      this.grid.delete(cellKey(fb.row, fb.col));
      const p = gridToPixel(fb.row, fb.col);
      this.fallingBubbles.push({
        x: p.x,
        y: p.y,
        vx: (Math.random() - 0.5) * 110,
        vy: -110 - Math.random() * 90,
        color: fb.color,
        animal: fb.animal,
        rotation: 0,
        vRot: (Math.random() - 0.5) * 5,
        scale: 1,
      });
    }

    // Check rescued baby animals from popped + falling rescue bubbles
    const allCleared = [...poppedCells, ...floating];
    const rescueEvents = collectRescueEvents(allCleared);
    if (rescueEvents.length > 0) {
      this.audio.playRescue();
      triggerHaptic([16, 22, 24], this.soundEnabled);
      this.rescuedCount += rescueEvents.length;
      for (const ev of rescueEvents) {
        this.rescuedThisLevel.push(ev.animal);
        // Two warm expanding rings make each rescued friend feel like a distinct reward.
        this.spawnShockwave(ev.x, ev.y, 72, '#FFE87A');
        this.spawnParticles(ev.x, ev.y, '#FFE87A', 12, 220, 'star');
        this.spawnParticles(ev.x, ev.y, '#FFFFFF', 5, 145, 'spark');
      }
      const anims = createRescueAnimations(rescueEvents, LAUNCHER_X, 24);
      this.rescuedAnims.push(...anims);
      this.spawnPopup(
        rescueEvents.length > 1 ? `Saved ${rescueEvents.length} Friends!` : 'Friend Rescued!',
        snapPos.x,
        Math.max(70, snapPos.y - 24),
        '#FFE46B',
        1.12
      );

      const rescueBonus = getRescueEventBonus(rescueEvents.length);
      if (rescueBonus.bonusScore > 0) {
        this.score += rescueBonus.bonusScore;
        this.spawnPopup(
          `${rescueBonus.title} +${rescueBonus.bonusScore}`,
          snapPos.x,
          Math.max(104, snapPos.y - 62),
          rescueBonus.color,
          1.38
        );
        for (const ev of rescueEvents) {
          this.spawnShockwave(ev.x, ev.y, 94, rescueBonus.color);
          this.spawnParticles(ev.x, ev.y, rescueBonus.color, 18, 260, 'star');
        }
      }
    }

    if (floating.length >= 3) {
      const avalancheBonus = floating.length * 65 * (this.feverBoostTimer > 0 ? 2 : 1);
      this.score += avalancheBonus;
      this.audio.playAvalanche(floating.length);
      triggerHaptic(floating.length >= 4 ? [24, 18, 36] : 18, this.soundEnabled);
      if (floating.length >= 4) {
        this.slowMoTimer = 0.55;
      }
      this.trauma = Math.min(1, this.trauma + 0.24);
      this.bossBlastFlash = Math.max(this.bossBlastFlash, 0.24);
      this.bossBlastColor = '#FFE066';
      this.spawnShockwave(snapPos.x, snapPos.y, 128, '#FFE066');
      this.spawnPopup(
        `AVALANCHE! ×${floating.length} +${avalancheBonus}`,
        LAUNCHER_X,
        Math.max(175, snapPos.y + 18),
        '#7CF7FF',
        1.26
      );
    }

    if (didClear) {
      if (floating.length < 3 && rescueEvents.length === 0) {
        triggerHaptic(12, this.soundEnabled);
      }
      const feverActive = this.feverBoostTimer > 0;
      const baseGained = calculateShotScore(
        poppedCells.length,
        floating.length,
        rescueEvents.length,
        this.combo
      );
      const gained = feverActive ? baseGained * 2 : baseGained;
      this.score += gained;
      const comboPraise =
        this.combo >= 6
          ? 'LEGENDARY!'
          : this.combo === 5
          ? 'GODLIKE!'
          : this.combo === 4
          ? 'UNSTOPPABLE!'
          : this.combo === 3
          ? 'AMAZING!'
          : this.combo === 2
          ? 'SWEET!'
          : '';
      const comboText = this.combo >= 2 ? ` ${this.combo}×` : '';
      const feverTag = feverActive ? ' (2×)' : '';
      if (this.combo >= 2) {
        const comboIntensity = Math.min(this.combo, 6);
        this.spawnShockwave(
          snapPos.x,
          snapPos.y,
          76 + comboIntensity * 14,
          this.combo >= 5 ? '#FF8BE8' : '#FFE66D'
        );
        this.spawnParticles(
          snapPos.x,
          snapPos.y,
          this.combo >= 5 ? '#FFB3F1' : '#FFF1A6',
          6 + comboIntensity * 2,
          160 + comboIntensity * 16,
          'spark'
        );
        if (this.combo >= 4) {
          this.bossBlastFlash = Math.max(this.bossBlastFlash, 0.22);
          this.bossBlastColor = this.combo >= 5 ? '#FF70D8' : '#FFE066';
        }
      }
      this.spawnPopup(
        `+${gained}${comboText}${feverTag}`,
        snapPos.x,
        snapPos.y,
        feverActive ? '#FEF08A' : this.combo >= 2 ? '#FFE66D' : '#FFFFFF',
        this.combo >= 2 || feverActive ? 1.24 : 0.98
      );
      if (comboPraise) {
        this.spawnPopup(
          comboPraise,
          LAUNCHER_X,
          Math.max(140, snapPos.y - 38),
          this.combo >= 5 ? '#FF9CF0' : '#FFF5B2',
          this.combo >= 5 ? 1.44 : 1.32
        );
      }
    }

    this.resolveBossTurn(poppedCells.length + floating.length, snapPos, Boolean(special));
    this.advanceTurnAfterResolution(didClear);
  }

  private resolveBossTurn(
    clearedBubbleCount: number,
    impact?: { x: number; y: number },
    isSpecialShot = false
  ): void {
    const boss = this.level.boss;
    if (!boss || this.bossHealth <= 0) return;

    if (clearedBubbleCount > 0) {
      const damage = calculateBossDamage(clearedBubbleCount, isSpecialShot);
      this.bossHealth = Math.max(0, this.bossHealth - damage);
      const x = impact?.x ?? LAUNCHER_X;
      const y = impact?.y ?? LAUNCHER_Y - 120;
      this.spawnPopup(`-${damage} BOSS HP`, x, Math.max(88, y - 48), '#FFE46B', 1.18);
      this.spawnShockwave(x, y, 86, '#FFE46B');
      this.spawnParticles(x, y, '#FFE46B', 14, 220, 'star');
      if (this.bossHealth === 0) {
        this.triggerBossBlastFinale(boss.name, boss.accentHex, LAUNCHER_X, 180);
      } else {
        this.triggerBossAnimation('damage');
      }
    }

    if (this.bossHealth <= 0) return;
    const phase = getBossPhase(this.bossHealth, boss.health);
    const attack = getBossAttackProfile(phase, boss.attackEveryShots);
    const uniqueAbility = getBossAbilityProfile(boss.personality ?? '');
    this.bossShotsSinceAttack++;
    if (!isBossAttackDue(this.bossShotsSinceAttack, attack.shotsRequired)) return;
    this.bossShotsSinceAttack = 0;
    this.bossAttacks++;

    // Phase 1 triggers Attack (purple orb roar); Phase 2 & 3 trigger Special Attack (rainbow shockwave)
    this.triggerBossAnimation(phase >= 2 ? 'special' : 'attack');

    // Each phase freezes more exposed bubbles. The warning popup gives players a readable response window.
    const targets = [...this.grid.values()]
      .filter((cell) => !cell.frost)
      .sort((a, b) => b.row - a.row || Math.abs(a.col - 4) - Math.abs(b.col - 4))
      .slice(0, Math.max(1, Math.min(5, uniqueAbility?.targetCount ?? attack.frostTargets)));
    for (const target of targets) {
      target.frost = true;
      target.wobble = 1;
      const point = gridToPixel(target.row, target.col);
      this.spawnShockwave(point.x, point.y, phase === 3 ? 82 : 66, phase === 3 ? '#FF7C91' : '#9CE8FF');
      this.spawnParticles(point.x, point.y, phase === 3 ? '#FFB0C0' : '#B8F0FF', 12, 180, 'spark');
    }
    this.spawnPopup(uniqueAbility?.warning ?? attack.warning, LAUNCHER_X, 108, phase === 3 ? '#FF9BAE' : (boss.accentHex ?? '#A8EFFF'), 1.2);
    this.audio.playLightning();
  }

  private triggerBossAnimation(state: BubbleKingAnimationId): void {
    switch (state) {
      case 'death':
        this.bossAnim.onBossDefeated();
        break;
      case 'special':
        this.bossAnim.onBossSpecialAttack();
        break;
      case 'attack':
        this.bossAnim.onBossAttack();
        break;
      case 'damage':
        this.bossAnim.onHeavyBubbleHit(0, -1);
        break;
      case 'idle':
      default:
        break;
    }
  }

  private fireBossCounterattackVisuals(isSpecial: boolean): void {
    const boss = this.level.boss;
    if (!boss || this.bossHealth <= 0) return;
    if (isSpecial) {
      this.bossAnim.onBossSpecialAttack();
    } else {
      this.bossAnim.onBossAttack();
    }
    const phase = getBossPhase(this.bossHealth, boss.health);
    const ability = getBossAbilityProfile(boss.personality ?? '');
    const effect = ability?.effect ?? 'burst';
    const title = ability?.title ?? boss.specialAttack ?? 'BOSS ROAR';
    const warning =
      boss.abilityWarning ??
      ability?.warning ??
      (phase === 3 ? 'BOSS ENRAGED!' : `${title.toUpperCase()}!`);

    // Spawn the boss's unique multi-layered arena ability VFX
    this.bossAbilityVfx.push(
      createBossAbilityVfx({
        id: this.bossAbilityVfxNextId++,
        effect,
        title,
        bossX: this.bossX,
        bossY: this.bossY,
        accentHex: boss.accentHex,
        isSpecial,
        phase,
      })
    );

    // Distinct tactile arena reaction, SFX, and fair gameplay twist per boss!
    const repairOneCrackedShield = (color: string) => {
      const cracked = this.bossShield.find((b) => b.cracked);
      if (cracked) {
        cracked.hp = cracked.maxHp;
        cracked.cracked = false;
        cracked.wobble = 1;
        const pos = getBossShieldBubblePos(
          this.bossX,
          this.bossY,
          cracked,
          this.bossShieldAngle,
          this.bossShieldProfile ?? undefined,
          this.elapsed + this.bossVoidPhaseOffset
        );
        this.spawnShockwave(pos.x, pos.y, 48, color);
        this.spawnParticles(pos.x, pos.y, color, 10, 175, 'spark');
      }
    };

    switch (effect) {
      case 'burst': {
        // Bubble King: rainbow burst shifts weak orb & pops celebratory confetti ring
        const alt = this.level.colors.filter((c) => c !== this.bossWeakColor);
        if (alt.length > 0) this.bossWeakColor = pickRandomColor(alt);
        this.bossBlastColor = '#FFE66D';
        this.bossBlastFlash = Math.max(this.bossBlastFlash, isSpecial ? 0.36 : 0.22);
        this.trauma = Math.min(1, this.trauma + 0.32);
        this.spawnParticles(this.bossX, this.bossY, '#FFE66D', 18, 250, 'star');
        this.audio.playPop(5);
        break;
      }
      case 'fan': {
        // Emberjaw: molten fire blast with orange heat flash & rising embers
        this.bossBlastColor = '#F97316';
        this.bossBlastFlash = Math.max(this.bossBlastFlash, isSpecial ? 0.45 : 0.28);
        this.trauma = Math.min(1, this.trauma + 0.46);
        this.spawnParticles(this.bossX, this.bossY + 68, '#FDE047', 20, 270, 'spark');
        this.audio.playExplosion();
        break;
      }
      case 'chain': {
        // Voltix: jagged lightning storm beams flashing across the arena
        this.lightningBeam = { active: true, x: this.bossX, life: 0.36, maxLife: 0.36 };
        this.bossBlastColor = '#22D3EE';
        this.bossBlastFlash = Math.max(this.bossBlastFlash, isSpecial ? 0.44 : 0.26);
        this.trauma = Math.min(1, this.trauma + 0.42);
        this.spawnParticles(this.bossX, this.bossY, '#E0F2FE', 22, 280, 'spark');
        this.audio.playLightning();
        break;
      }
      case 'rain': {
        // Glopzilla: toxic slime splatter wobbles shield & bursts goo particles
        for (const sb of this.bossShield) sb.wobble = 1;
        this.spawnParticles(this.bossX, this.bossY + 120, '#A3E635', 22, 230, 'circle');
        this.spawnParticles(this.bossX, this.bossY + 120, '#C084FC', 10, 180, 'circle');
        this.trauma = Math.min(1, this.trauma + 0.28);
        this.audio.playPop(3);
        break;
      }
      case 'freeze': {
        // Cryonix: glacial lance hardens a cracked shield back into full ice armor
        repairOneCrackedShield('#BAE6FD');
        this.bossBlastColor = '#7DD3FC';
        this.bossBlastFlash = Math.max(this.bossBlastFlash, isSpecial ? 0.38 : 0.24);
        this.trauma = Math.min(1, this.trauma + 0.34);
        this.spawnParticles(this.bossX, this.bossY + 90, '#E0F2FE', 22, 240, 'spark');
        this.audio.playLightning();
        break;
      }
      case 'portal': {
        // Voidmancer: dimensional rift immediately flips shield phase parity!
        this.bossVoidPhaseOffset += this.bossShieldProfile?.phaseCycleSeconds ?? 2.6;
        this.bossBlastColor = '#D946EF';
        this.bossBlastFlash = Math.max(this.bossBlastFlash, isSpecial ? 0.42 : 0.26);
        this.trauma = Math.min(1, this.trauma + 0.36);
        this.spawnParticles(this.bossX, this.bossY + 42, '#F0ABFC', 22, 250, 'star');
        this.audio.playSwap();
        break;
      }
      case 'sweep': {
        // Tentaclaw: sweeping aqua wave sends foam spray across the arena
        this.spawnParticles(this.bossX, this.bossY + 95, '#67E8F9', 24, 290, 'circle');
        this.trauma = Math.min(1, this.trauma + 0.38);
        this.audio.playShoot();
        break;
      }
      case 'slam': {
        // Gravok: massive seismic quake + reinforces 1 stone monolith plate
        repairOneCrackedShield('#F59E0B');
        this.bossBlastColor = '#F59E0B';
        this.bossBlastFlash = Math.max(this.bossBlastFlash, 0.32);
        this.trauma = Math.min(1, this.trauma + 0.78);
        this.spawnParticles(this.bossX, LAUNCHER_Y - 120, '#FDE68A', 22, 300, 'spark');
        this.audio.playExplosion();
        break;
      }
      case 'pulse': {
        // Pyrocore: supernova reactor wave with heavy flash & crimson sparks
        this.bossBlastColor = '#EF4444';
        this.bossBlastFlash = Math.max(this.bossBlastFlash, isSpecial ? 0.56 : 0.34);
        this.trauma = Math.min(1, this.trauma + 0.62);
        this.spawnParticles(this.bossX, this.bossY, '#FDE047', 26, 310, 'star');
        this.audio.playExplosion();
        break;
      }
      case 'orbit': {
        // Nebulord: cosmic alignment shifts weak orb & boosts dual-ring rotation speed!
        const alt = this.level.colors.filter((c) => c !== this.bossWeakColor);
        if (alt.length > 0) this.bossWeakColor = pickRandomColor(alt);
        this.bossShieldSpeedBoost = 1.0;
        this.bossBlastColor = '#E879F9';
        this.bossBlastFlash = Math.max(this.bossBlastFlash, isSpecial ? 0.5 : 0.3);
        this.trauma = Math.min(1, this.trauma + 0.48);
        this.spawnParticles(this.bossX, this.bossY, '#7DD3FC', 24, 300, 'star');
        this.audio.playReward();
        break;
      }
    }

    this.spawnShockwave(
      this.bossX,
      this.bossY,
      phase === 3 ? 172 : isSpecial ? 152 : 128,
      phase === 3 ? '#FF6B85' : isSpecial ? '#FFE66D' : boss.accentHex
    );
    this.spawnPopup(
      warning,
      this.bossX,
      Math.max(112, this.bossY - 76),
      phase === 3 ? '#FF9BAE' : (boss.accentHex ?? '#A8EFFF'),
      1.22
    );
    const regenBase = this.bossShieldProfile?.regenCount ?? 1;
    const tierRegenBonus = this.level.levelNumber >= 600 ? 2 : this.level.levelNumber >= 300 ? 1 : 0;
    this.regenerateBossShieldBubbles(regenBase + (phase === 3 ? 1 : 0) + tierRegenBonus);
  }

  private getShieldTime(): number {
    return this.elapsed + this.bossVoidPhaseOffset;
  }

  private regenerateBossShieldBubbles(amount: number): void {
    const profile = this.bossShieldProfile ?? getBossShieldProfile(this.level.boss?.personality ?? this.level.levelNumber);
    const maxCount = profile.count;
    const usedSlots = new Set(this.bossShield.map((b) => b.slot));
    const openSlots: number[] = [];
    for (let s = 0; s < maxCount; s++) {
      if (!usedSlots.has(s)) openSlots.push(s);
    }
    if (openSlots.length === 0) return;

    const shieldTime = this.getShieldTime();
    const toAdd = Math.min(amount, openSlots.length);
    for (let i = 0; i < toAdd; i++) {
      const slot = openSlots[i];
      const newBubble = buildBossShieldSlot(
        profile,
        slot,
        pickRandomColor(this.level.colors),
        this.bossShieldNextId++
      );
      newBubble.wobble = 1;
      this.bossShield.push(newBubble);
      const pos = getBossShieldBubblePos(
        this.bossX,
        this.bossY,
        newBubble,
        this.bossShieldAngle,
        profile,
        shieldTime
      );
      this.spawnShockwave(pos.x, pos.y, 44, profile.trackColor);
      this.spawnParticles(pos.x, pos.y, BUBBLE_PALETTE[newBubble.color].light, 7, 130, 'spark');
    }
    this.spawnPopup(profile.labelOnRegen, this.bossX, Math.max(76, this.bossY - 126), profile.trackColor, 0.96);
  }

  private resolveBossShieldHit(
    target: BossShieldBubble,
    hitX: number,
    hitY: number,
    color: BubbleColor,
    special?: SpecialBubbleType
  ): void {
    const boss = this.level.boss;
    if (!boss) return;
    this.projectile = null;

    const profile = this.bossShieldProfile ?? getBossShieldProfile(boss.personality ?? this.level.levelNumber);
    const shieldTime = this.getShieldTime();
    const isMatch = color === target.color;
    const isSpecial = Boolean(special);
    const hitDamage = isSpecial
      ? target.hp
      : isMatch
      ? profile.mechanic === 'monolith_plate'
        ? 2
        : target.hp
      : 1;

    target.hp = Math.max(0, target.hp - hitDamage);
    target.cracked = target.hp < target.maxHp;

    if (target.hp > 0) {
      target.wobble = 1;
      this.combo = 0;
      this.bossGuardPulse = 1.0;
      // Subtle defensive brace jolt so the boss visibly reacts even when blocking with its shield!
      this.bossAnim.onBubbleHit((this.bossX - hitX) * 0.45, (this.bossY - hitY) * 0.45);
      this.audio.playBounce();
      this.trauma = Math.min(1, this.trauma + 0.14);
      this.spawnShockwave(hitX, hitY, 54, profile.trackColor);
      this.spawnParticles(hitX, hitY, profile.glowColor, 10, 175, 'spark');
      const blockText =
        profile.mechanic === 'monolith_plate' && target.hp === 2
          ? 'STONE PLATE!'
          : profile.mechanic === 'monolith_plate' && target.hp === 1
          ? 'CRACKED!'
          : profile.labelOnBlock;
      this.spawnPopup(blockText, hitX, Math.max(82, hitY - 24), profile.glowColor, 1.02);
      this.bossShotsSinceAttack++;
      const phase = getBossPhase(this.bossHealth, boss.health);
      const attack = getBossAttackProfile(phase, boss.attackEveryShots);
      if (isBossAttackDue(this.bossShotsSinceAttack, attack.shotsRequired)) {
        this.bossShotsSinceAttack = 0;
        this.bossAttacks++;
        this.pendingBossAttackSpecial = phase >= 2;
        this.pendingBossAttackDuration = phase >= 2 ? 0.68 : 0.54;
        this.pendingBossAttackTimer = this.pendingBossAttackDuration;
        this.audio.playBossWarning();
      }
      this.advanceTurnAfterResolution(false);
      return;
    }

    // Determine which protective bubbles shatter / weaken based on the boss's unique mechanic
    const isPhased = (b: BossShieldBubble) => isBossShieldBubblePhased(b, profile, shieldTime);
    const toPopIds = new Set<number>([target.id]);
    if (special === 'rainbow') {
      for (const b of this.bossShield) {
        if (!isPhased(b) && b.color === target.color) toPopIds.add(b.id);
      }
    } else if (special === 'bomb' || special === 'fire') {
      const sorted = [...this.bossShield]
        .filter((b) => b.id !== target.id && !isPhased(b))
        .map((b) => {
          const p = getBossShieldBubblePos(this.bossX, this.bossY, b, this.bossShieldAngle, profile, shieldTime);
          return { b, d: Math.hypot(p.x - hitX, p.y - hitY) };
        })
        .sort((a, b) => a.d - b.d)
        .slice(0, special === 'fire' ? 3 : 2);
      for (const item of sorted) toPopIds.add(item.b.id);
    } else if (special === 'lightning') {
      const sorted = [...this.bossShield]
        .filter((b) => b.id !== target.id && !isPhased(b))
        .slice(0, 3);
      for (const b of sorted) toPopIds.add(b.id);
    } else if (profile.mechanic === 'chain_arc') {
      // Voltix: popping any bubble discharges electric arcs into its paired opposite ring bubble
      const paired = this.bossShield.find(
        (b) => b.id !== target.id && !isPhased(b) && b.ringLayer !== target.ringLayer && b.groupIndex === target.groupIndex
      );
      if (paired) {
        if (isMatch || paired.cracked) toPopIds.add(paired.id);
        else {
          paired.hp = Math.max(1, paired.hp - 1);
          paired.cracked = true;
          paired.wobble = 1;
        }
        const pp = getBossShieldBubblePos(this.bossX, this.bossY, paired, this.bossShieldAngle, profile, shieldTime);
        this.spawnShockwave(pp.x, pp.y, 46, '#22D3EE');
        this.spawnParticles(pp.x, pp.y, '#E0F2FE', 8, 175, 'spark');
      }
    } else if (profile.mechanic === 'cosmic_prism' && (isMatch || target.color === this.bossWeakColor)) {
      // Nebulord: cosmic resonance shatters matching colors across BOTH inner and outer rings!
      for (const b of this.bossShield) {
        if (!isPhased(b) && b.color === target.color) toPopIds.add(b.id);
      }
    } else if (profile.mechanic === 'goo_splash') {
      // Glopzilla: popping splashes acid onto the closest neighbor, cracking it
      const nearest = [...this.bossShield]
        .filter((b) => b.id !== target.id && !isPhased(b))
        .map((b) => {
          const p = getBossShieldBubblePos(this.bossX, this.bossY, b, this.bossShieldAngle, profile, shieldTime);
          return { b, d: Math.hypot(p.x - hitX, p.y - hitY) };
        })
        .sort((a, b) => a.d - b.d)[0];
      if (nearest) {
        nearest.b.hp = Math.max(1, nearest.b.hp - 1);
        nearest.b.cracked = true;
        nearest.b.wobble = 1;
        const np = getBossShieldBubblePos(this.bossX, this.bossY, nearest.b, this.bossShieldAngle, profile, shieldTime);
        this.spawnParticles(np.x, np.y, '#A3E635', 8, 140, 'circle');
      }
    } else if (profile.mechanic === 'tidal_link') {
      // Tentaclaw: breaking a bubble on one tentacle arm cracks the remaining bubbles on that arm
      for (const b of this.bossShield) {
        if (b.id !== target.id && !isPhased(b) && b.groupIndex === target.groupIndex) {
          b.hp = Math.max(1, b.hp - 1);
          b.cracked = true;
          b.wobble = 1;
        }
      }
    } else if (profile.mechanic === 'volatile_core') {
      // Pyrocore: popping triggers a fiery shockwave that cracks the closest neighbor
      const nearest = [...this.bossShield]
        .filter((b) => b.id !== target.id && !isPhased(b))
        .map((b) => {
          const p = getBossShieldBubblePos(this.bossX, this.bossY, b, this.bossShieldAngle, profile, shieldTime);
          return { b, d: Math.hypot(p.x - hitX, p.y - hitY) };
        })
        .sort((a, b) => a.d - b.d)[0];
      if (nearest) {
        nearest.b.hp = Math.max(1, nearest.b.hp - 1);
        nearest.b.cracked = true;
        nearest.b.wobble = 1;
      }
    } else if (isMatch) {
      // Standard / lava / ice: bonus pop any immediately neighboring shield bubble of the same color
      for (const b of this.bossShield) {
        if (b.id === target.id || isPhased(b) || b.color !== target.color) continue;
        const p = getBossShieldBubblePos(this.bossX, this.bossY, b, this.bossShieldAngle, profile, shieldTime);
        if (Math.hypot(p.x - hitX, p.y - hitY) <= 135) {
          toPopIds.add(b.id);
        }
      }
    }

    const popped: BossShieldBubble[] = [];
    this.bossShield = this.bossShield.filter((b) => {
      if (toPopIds.has(b.id)) {
        popped.push(b);
        return false;
      }
      return true;
    });

    for (const pb of popped) {
      const p = getBossShieldBubblePos(this.bossX, this.bossY, pb, this.bossShieldAngle, profile, shieldTime);
      this.popAnimations.push({ x: p.x, y: p.y, color: pb.color, age: 0 });
      this.spawnParticles(p.x, p.y, BUBBLE_PALETTE[pb.color].light, 10, 210, 'circle');
      this.spawnParticles(p.x, p.y, profile.trackColor, 5, 160, 'star');
      this.spawnShockwave(p.x, p.y, 60, profile.trackColor);
    }

    // Wobble remaining protective bubbles for tactile feedback
    for (const rem of this.bossShield) rem.wobble = Math.max(rem.wobble, 0.58);

    // Chip damage scales up for Pyrocore volatile explosions & monolith shatters
    const prevStage = this.bossAnim.snapshot.healthStage;
    const chipDamage =
      profile.mechanic === 'volatile_core'
        ? isSpecial
          ? 3
          : isMatch
          ? 2
          : 1
        : profile.mechanic === 'monolith_plate' && isSpecial
        ? 3
        : isSpecial
        ? 2
        : 1;
    this.bossHealth = Math.max(0, this.bossHealth - chipDamage);
    this.combo++;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.addFeverCharge(32);
    const bossHitScore =
      (popped.length * 140 + chipDamage * 180) * (this.feverBoostTimer > 0 ? 2 : 1);
    this.score += bossHitScore;

    this.audio.playPop(Math.max(2, this.combo));
    if (special === 'bomb' || special === 'fire' || profile.mechanic === 'volatile_core') {
      this.audio.playExplosion();
    } else if (special === 'lightning' || profile.mechanic === 'chain_arc') {
      this.audio.playLightning();
      this.lightningBeam = { active: true, x: hitX, life: 0.34, maxLife: 0.34 };
    }

    this.hitstopTimer = isSpecial ? 0.055 : 0.032;
    this.trauma = Math.min(1, this.trauma + (isSpecial ? 0.45 : 0.24));
    this.spawnPopup(
      popped.length > 1 ? `${profile.labelOnBreak.replace('!', '')} x${popped.length}!` : profile.labelOnBreak,
      hitX,
      Math.max(82, hitY - 24),
      profile.trackColor,
      isSpecial ? 1.24 : 1.1
    );
    this.spawnPopup(`-${chipDamage} HP`, this.bossX, Math.max(114, this.bossY - 56), '#FFE66D', 1.1);

    // Release trapped baby friends if HP threshold crossed
    const expectedRescued = computeExpectedRescuedFromBoss(
      this.bossHealth,
      boss.health,
      this.level.rescueTarget
    );
    const newlyFreedCount = Math.max(0, expectedRescued - this.rescuedCount);
    if (newlyFreedCount > 0) {
      this.audio.playRescue();
      const events = [];
      for (let i = 0; i < newlyFreedCount; i++) {
        const animal = this.bossArenaAnimals[this.rescuedCount + i] ?? 'panda';
        this.rescuedThisLevel.push(animal);
        events.push({
          animal,
          x: this.bossX + (i - (newlyFreedCount - 1) / 2) * 28,
          y: this.bossY + 18,
          color: this.bossWeakColor,
        });
      }
      this.rescuedCount += newlyFreedCount;
      this.rescuedAnims.push(...createRescueAnimations(events, LAUNCHER_X, 24));
    }

    if (this.bossHealth === 0) {
      this.triggerBossBlastFinale(boss.name, boss.accentHex, this.bossX, this.bossY);
    } else {
      this.bossAnim.onBubbleHit(this.bossX - hitX, this.bossY - hitY);
      this.bossAnim.onBossHealthChanged(this.bossHealth, boss.health);
      const nextStage = this.bossAnim.snapshot.healthStage;
      if (nextStage !== prevStage) this.spawnHealthStagePopup(nextStage);
    }

    this.advanceTurnAfterResolution(true);
  }

  private spawnHealthStagePopup(stage: BossHealthStage): void {
    if (stage === 'aggressive') {
      this.spawnPopup('BOSS AGGRESSIVE!', this.bossX, Math.max(106, this.bossY - 88), '#FCD34D', 1.12);
      this.spawnShockwave(this.bossX, this.bossY, 138, '#FBBF24');
    } else if (stage === 'angry') {
      this.spawnPopup('BOSS ANGRY!', this.bossX, Math.max(106, this.bossY - 88), '#FB7185', 1.24);
      this.spawnShockwave(this.bossX, this.bossY, 156, '#FB7185');
      this.spawnParticles(this.bossX, this.bossY, '#FDA4AF', 22, 260, 'spark');
    } else if (stage === 'critical') {
      this.spawnPopup('CRITICAL HP!', this.bossX, Math.max(106, this.bossY - 88), '#FF4D6D', 1.34);
      this.spawnShockwave(this.bossX, this.bossY, 178, '#FF4D6D');
      this.spawnParticles(this.bossX, this.bossY, '#FFE66D', 28, 300, 'star');
    }
  }

  private resolveBossArenaHit(
    x: number,
    y: number,
    color: BubbleColor,
    special?: SpecialBubbleType
  ): void {
    const boss = this.level.boss;
    if (!boss) return;
    this.projectile = null;

    const hit = computeBossArenaDamage(color, this.bossWeakColor, Boolean(special));
    const prevStage = this.bossAnim.snapshot.healthStage;
    const isCriticalHit = Boolean(special);
    const isHeavyHit = !isCriticalHit && hit.isCritical;

    // Direction away from the exact collision impact point so recoil pushes backward organically.
    const impactDirX = this.bossX - x;
    const impactDirY = this.bossY - y;

    this.bossHealth = Math.max(0, this.bossHealth - hit.damage);
    this.combo = hit.isCritical ? this.combo + 1 : 1;
    this.maxCombo = Math.max(this.maxCombo, this.combo);

    const gained = Math.round(hit.damage * 240 * (hit.isCritical ? 1.5 : 1) + this.combo * 45);
    this.score += gained;

    // Distinct hitstop & screen shake by impact severity
    this.hitstopTimer = isCriticalHit ? 0.068 : isHeavyHit ? 0.05 : 0.032;
    this.trauma = Math.min(1, this.trauma + (isCriticalHit ? 0.64 : isHeavyHit ? 0.44 : 0.24));
    this.audio.playPop(hit.isCritical ? Math.max(3, this.combo) : 1);
    if (special === 'bomb' || special === 'fire') {
      this.audio.playExplosion();
    } else if (special === 'lightning') {
      this.audio.playLightning();
      this.lightningBeam = { active: true, x: this.bossX, life: 0.34, maxLife: 0.34 };
    }

    // Impact-point colorful bubble burst + hit sparks scaled by Normal / Heavy / Critical tier
    const burstColor = BUBBLE_PALETTE[color].light;
    const burstMain = BUBBLE_PALETTE[color].main;
    this.spawnShockwave(
      x,
      y,
      isCriticalHit ? 142 : isHeavyHit ? 114 : 78,
      isCriticalHit ? '#FF4D6D' : isHeavyHit ? '#FFE66D' : burstColor
    );
    this.spawnParticles(x, y, burstColor, isCriticalHit ? 20 : isHeavyHit ? 14 : 8, isCriticalHit ? 260 : 195, 'circle');
    this.spawnParticles(x, y, burstMain, isCriticalHit ? 14 : isHeavyHit ? 10 : 5, isCriticalHit ? 220 : 165, 'ring');
    this.spawnParticles(
      x,
      y,
      isCriticalHit ? '#FFE66D' : isHeavyHit ? '#FFF5B2' : burstColor,
      isCriticalHit ? 18 : isHeavyHit ? 10 : 5,
      isCriticalHit ? 290 : 210,
      'star'
    );

    this.spawnPopup(
      `-${hit.damage} HP`,
      x,
      Math.max(96, y - 34),
      isCriticalHit ? '#FF9BAE' : isHeavyHit ? '#FFE66D' : '#FFFFFF',
      isCriticalHit ? 1.42 : isHeavyHit ? 1.28 : 1.06
    );
    if (hit.label) {
      this.spawnPopup(hit.label, this.bossX, Math.max(118, this.bossY - 64), special ? '#FF9BF5' : '#8AFFB8', 1.24);
    }

    // Release trapped baby friends straight out of the boss's belly as it takes damage!
    const expectedRescued = computeExpectedRescuedFromBoss(
      this.bossHealth,
      boss.health,
      this.level.rescueTarget
    );
    const newlyFreedCount = Math.max(0, expectedRescued - this.rescuedCount);
    if (newlyFreedCount > 0) {
      this.audio.playRescue();
      const events = [];
      for (let i = 0; i < newlyFreedCount; i++) {
        const animal = this.bossArenaAnimals[this.rescuedCount + i] ?? 'panda';
        this.rescuedThisLevel.push(animal);
        events.push({
          animal,
          x: this.bossX + (i - (newlyFreedCount - 1) / 2) * 28,
          y: this.bossY + 18,
          color: this.bossWeakColor,
        });
      }
      this.rescuedCount += newlyFreedCount;
      this.rescuedAnims.push(...createRescueAnimations(events, LAUNCHER_X, 24));
    }

    // Event-driven Boss Animation reaction strictly tied to this actual collision!
    if (this.bossHealth === 0) {
      this.triggerBossBlastFinale(boss.name, boss.accentHex, this.bossX, this.bossY);
    } else {
      if (isCriticalHit) {
        this.bossAnim.onCriticalHit(impactDirX, impactDirY);
      } else if (isHeavyHit) {
        this.bossAnim.onHeavyBubbleHit(impactDirX, impactDirY);
      } else {
        this.bossAnim.onBubbleHit(impactDirX, impactDirY);
      }

      this.bossAnim.onBossHealthChanged(this.bossHealth, boss.health);
      const nextStage = this.bossAnim.snapshot.healthStage;
      if (nextStage !== prevStage) {
        this.spawnHealthStagePopup(nextStage);
      }

      // Shift the boss's weak-color aura after a critical/heavy hit so players actively swap bubbles!
      if (hit.isCritical) {
        const alt = this.level.colors.filter((c) => c !== this.bossWeakColor);
        this.bossWeakColor = pickRandomColor(alt.length > 0 ? alt : this.level.colors);
      }

      // Schedule boss counterattack right after the hit reaction visibly plays so hits are never overwritten!
      const phase = getBossPhase(this.bossHealth, boss.health);
      const attack = getBossAttackProfile(phase, boss.attackEveryShots);
      this.bossShotsSinceAttack++;
      if (isBossAttackDue(this.bossShotsSinceAttack, attack.shotsRequired)) {
        this.bossShotsSinceAttack = 0;
        this.bossAttacks++;
        this.pendingBossAttackSpecial = phase >= 2;
        this.pendingBossAttackDuration = isCriticalHit ? 0.72 : phase >= 2 ? 0.68 : 0.56;
        this.pendingBossAttackTimer = this.pendingBossAttackDuration;
        this.audio.playBossWarning();
      }
    }

    this.advanceTurnAfterResolution(true);
  }

  private shiftEndlessBoardDown(): void {
    const nextGrid = new Map<string, BubbleCell>();
    for (const cell of this.grid.values()) {
      const nextRow = cell.row + 1;
      const maxCols = nextRow % 2 === 0 ? 10 : 9;
      let nextCol = Math.min(cell.col, maxCols - 1);
      while (nextGrid.has(cellKey(nextRow, nextCol)) && nextCol > 0) {
        nextCol--;
      }
      if (!nextGrid.has(cellKey(nextRow, nextCol))) {
        nextGrid.set(cellKey(nextRow, nextCol), {
          ...cell,
          row: nextRow,
          col: nextCol,
          wobble: 0.65,
        });
      }
    }
    const palette: BubbleColor[] = ['red', 'blue', 'yellow', 'green', 'purple'];
    const animals: AnimalId[] = ['panda', 'rabbit', 'kitten', 'fox', 'puppy', 'penguin'];
    for (let c = 0; c < 10; c++) {
      const color = palette[Math.floor(Math.random() * palette.length)];
      const hasAnimal = Math.random() < 0.14;
      nextGrid.set(cellKey(0, c), {
        id: this.nextId++,
        row: 0,
        col: c,
        color,
        animal: hasAnimal ? animals[Math.floor(Math.random() * animals.length)] : undefined,
        wobble: 0.9,
      });
    }
    this.grid = nextGrid;
    this.spawnPopup('New Row!', LAUNCHER_X, BOARD_TOP + 54, '#FDE047', 1.15);
    this.trauma = Math.min(1, this.trauma + 0.18);
    triggerHaptic([16, 20, 16], this.soundEnabled);
  }

  private advanceTurnAfterResolution(didClear: boolean): void {
    if (this.endlessMode) {
      if (this.grid.size === 0) {
        this.shiftEndlessBoardDown();
        this.shiftEndlessBoardDown();
      }
      if (!didClear || this.shotsUntilDrop <= 1) {
        this.shotsUntilDrop--;
        if (this.shotsUntilDrop <= 0) {
          this.shiftEndlessBoardDown();
          const dropInterval = this.score >= 8000 ? 3 : this.score >= 3000 ? 4 : 5;
          this.shotsUntilDrop = dropInterval;
        }
      } else {
        this.shotsUntilDrop--;
      }

      if (hasBubbleCrossedDangerLine(this.grid)) {
        this.pendingOutcome = 'gameover';
        this.pendingOutcomeTimer = 0.45;
        this.emitHud();
        return;
      }

      const avail = getAvailableBoardColors(this.grid, this.level.colors);
      this.currentColor = avail.includes(this.nextColor) ? this.nextColor : pickRandomColor(avail);
      this.nextColor = pickRandomColor(avail);
      this.emitHud();
      return;
    }

    const remaining = this.level.boss ? [] : getRemainingAnimals(this.grid);
    const outcome = evaluateBoardOutcome({
      remainingRescueCount: this.level.boss ? this.bossHealth : remaining.length,
      movesLeft: this.movesLeft,
      dangerLineCrossed: this.level.boss ? false : hasBubbleCrossedDangerLine(this.grid),
      totalRemainingBubbles: this.level.boss ? this.bossHealth : this.grid.size,
    });

    if (outcome === 'victory') {
      // Bonus points for leftover moves + joyous dual confetti cannon celebration!
      const moveBonus = this.movesLeft * 120;
      if (moveBonus > 0) {
        this.score += moveBonus;
        this.spawnPopup(`Moves Bonus +${moveBonus}!`, LAUNCHER_X, LAUNCHER_Y - 120, '#8AFFB8', 1.18);
      }
      const confettiColors = ['#FF5A79', '#FFE45E', '#48E58B', '#4FB8FF', '#C47BFF', '#FFA340'];
      for (const cx of [BOARD_LEFT + 34, BOARD_RIGHT - 34]) {
        for (const col of confettiColors) {
          this.spawnParticles(cx, LAUNCHER_Y - 20, col, 6, 360, 'star');
        }
      }
      this.starsEarned = calculateStars(this.score, this.level.starThresholds);
      this.rewardCoinsEarned = this.level.rewardCoins + (this.starsEarned - 1) * 5;
      this.isNewBest = this.bestScore > 0 ? Math.round(this.score) > Math.round(this.bestScore) : true;
      this.pendingOutcome = 'victory';
      // Give the full boss blast + sparkling bubble spray fountain time to play before Victory modal
      this.pendingOutcomeTimer = this.level.boss ? 2.08 : 0.72;
      this.emitHud();
      return;
    }

    if (outcome === 'gameover') {
      this.pendingOutcome = 'gameover';
      this.pendingOutcomeTimer = 0.48;
      this.emitHud();
      return;
    }

    if (this.movesLeft === 5 && !this.lastFiveAlerted) {
      this.lastFiveAlerted = true;
      this.spawnPopup('Last 5 shots!', LAUNCHER_X, LAUNCHER_Y - 90, '#FF6B81', 1.28);
      triggerHaptic([20, 25, 20], this.soundEnabled);
    }

    // Queue next playable colors from remaining board colors so shots are always useful
    const avail = getAvailableBoardColors(this.grid, this.level.colors);
    this.currentColor = avail.includes(this.nextColor) ? this.nextColor : pickRandomColor(avail);
    this.nextColor = pickRandomColor(avail);
    this.emitHud();
  }

  private finalizeOutcome(outcome: 'victory' | 'gameover'): void {
    if (outcome === 'victory') {
      this.phase = 'victory';
      triggerHaptic([25, 30, 35, 30, 50], this.soundEnabled);
      if (this.level.boss) {
        this.audio.playBossDefeated();
      } else {
        this.audio.playWin();
      }
      this.syncBodyState();
      this.callbacks.onVictory({
        levelNumber: this.level.levelNumber,
        score: Math.round(this.score),
        stars: this.starsEarned,
        rewardCoins: this.rewardCoinsEarned,
        rescuedAnimals: [...this.rescuedThisLevel],
        maxCombo: this.maxCombo,
      });
    } else {
      this.phase = 'gameover';
      triggerHaptic([45, 30, 60], this.soundEnabled);
      this.audio.playLose();
      this.syncBodyState();
      this.callbacks.onGameOver({
        levelNumber: this.level.levelNumber,
        score: Math.round(this.score),
        rescuedCount: this.rescuedCount,
        rescueTarget: this.level.rescueTarget,
      });
    }
    this.emitHud();
  }

  private spawnParticles(
    x: number,
    y: number,
    color: string,
    count: number,
    speed: number,
    shape: PooledParticle['shape']
  ): void {
    const effectiveCount = prefersReducedMotion() ? Math.max(1, Math.round(count * 0.25)) : count;
    for (let i = 0; i < effectiveCount; i++) {
      const pt = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;
      const angle = Math.random() * Math.PI * 2;
      const mag = speed * (0.4 + Math.random() * 0.75);
      pt.active = true;
      pt.x = x;
      pt.y = y;
      pt.vx = Math.cos(angle) * mag;
      pt.vy = Math.sin(angle) * mag - 45;
      pt.life = 0.42 + Math.random() * 0.3;
      pt.maxLife = pt.life;
      pt.radius = 4 + Math.random() * 4.5;
      pt.color = color;
      pt.shape = shape;
      pt.gravity = shape === 'spark' ? 140 : 380;
    }
  }

  private spawnShockwave(x: number, y: number, maxRadius: number, color: string): void {
    const ring = this.shockwaves[this.shockwaveCursor];
    this.shockwaveCursor = (this.shockwaveCursor + 1) % SHOCKWAVE_POOL_SIZE;
    ring.active = true;
    ring.x = x;
    ring.y = y;
    ring.radius = 12;
    ring.maxRadius = maxRadius;
    ring.color = color;
    ring.life = 0.34;
    ring.maxLife = 0.34;
  }

  private spawnPopup(
    text: string,
    x: number,
    y: number,
    color: string,
    scale = 1
  ): void {
    this.popups.push({
      text,
      x: Math.max(84, Math.min(BOARD_RIGHT - 84, x)),
      y,
      vy: -56,
      color,
      life: 0.95,
      maxLife: 0.95,
      scale,
    });
  }

  /**
   * Dramatic two-phase finale whenever ANY boss reaches 0 HP:
   * 1) Immediate massive screen blast + flash + triple shockwave + shake + BOOM
   * 2) Radial fountain of sparkling glossy bubbles bursting outward across the screen
   */
  private triggerBossBlastFinale(bossName: string, accentHex: string, originX: number, originY: number): void {
    this.pendingBossAttackTimer = 0;
    this.pendingBossAttackDuration = 0;
    this.bossAbilityVfx = [];
    this.bossDefenseVfx = [];
    this.bossDefenseCooldown = 0;
    this.bossDefenseEvaluatedShot = null;
    // Pop any leftover protective shield bubbles into instant fireworks during the blast
    const shieldTime = this.getShieldTime();
    for (const sb of this.bossShield) {
      const p = getBossShieldBubblePos(
        this.bossX,
        this.bossY,
        sb,
        this.bossShieldAngle,
        this.bossShieldProfile ?? undefined,
        shieldTime
      );
      this.popAnimations.push({ x: p.x, y: p.y, color: sb.color, age: 0 });
      this.spawnParticles(p.x, p.y, BUBBLE_PALETTE[sb.color].light, 10, 240, 'star');
    }
    this.bossShield = [];
    this.bossAnim.onBossDefeated();

    this.bossDeathOriginX = originX;
    this.bossDeathOriginY = originY;
    this.bossDeathSeqActive = true;
    this.bossDeathSeqTime = 0;
    this.bossDeathSeqStage = 1;
    this.bossBlastColor = accentHex || '#FFE66D';
    this.bossBlastFlash = 1.0;
    this.trauma = 1.0;

    this.audio.playExplosion();
    this.spawnShockwave(originX, originY, 260, '#FFFFFF');
    this.spawnShockwave(originX, originY, 210, '#FFE66D');
    this.spawnShockwave(originX, originY, 155, this.bossBlastColor);
    this.spawnParticles(originX, originY, '#FFFFFF', 26, 390, 'spark');
    this.spawnParticles(originX, originY, '#FFE66D', 24, 340, 'star');
    this.spawnParticles(originX, originY, this.bossBlastColor, 20, 310, 'ring');
    this.spawnPopup('BOOM!', originX, Math.max(108, originY - 22), '#FFF59D', 1.75);
    this.spawnPopup(`${bossName.toUpperCase()} DEFEATED!`, originX, Math.max(146, originY + 26), '#8AFFB8', 1.32);
  }

  private spawnSparklingBubbleSpray(count: number, minSpeed: number, maxSpeed: number): void {
    const colors: BubbleColor[] =
      this.level.colors.length > 0 ? this.level.colors : ['red', 'blue', 'yellow', 'green', 'purple'];
    const ox = this.bossDeathOriginX;
    const oy = this.bossDeathOriginY;

    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.24;
      const spd = minSpeed + Math.random() * (maxSpeed - minSpeed);
      const color = colors[i % colors.length];
      this.fallingBubbles.push({
        x: ox + Math.cos(ang) * (14 + Math.random() * 20),
        y: oy + Math.sin(ang) * (14 + Math.random() * 20),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 140 - Math.random() * 110,
        color,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 9,
        scale: 0.72 + Math.random() * 0.44,
      });
      // Bursting bubble sparkles radiating from the explosion core
      const px = ox + Math.cos(ang) * (36 + Math.random() * 68);
      const py = oy + Math.sin(ang) * (36 + Math.random() * 68);
      this.popAnimations.push({ x: px, y: py, color, age: Math.random() * 0.04 });
      this.spawnParticles(px, py, BUBBLE_PALETTE[color].light, 4, 190, 'star');
    }
  }

  private updateBossBlastFinale(dt: number): void {
    if (this.bossBlastFlash > 0) {
      this.bossBlastFlash = Math.max(0, this.bossBlastFlash - dt * 2.1);
    }
    if (!this.bossDeathSeqActive) return;

    this.bossDeathSeqTime += dt;
    const ox = this.bossDeathOriginX;
    const oy = this.bossDeathOriginY;

    // Stage 2 (0.28s): Secondary core blast right before the bubbles burst out!
    if (this.bossDeathSeqStage === 1 && this.bossDeathSeqTime >= 0.28) {
      this.bossDeathSeqStage = 2;
      this.bossBlastFlash = 0.72;
      this.trauma = Math.min(1, this.trauma + 0.75);
      this.audio.playExplosion();
      this.spawnShockwave(ox, oy, 240, '#FFE66D');
      this.spawnParticles(ox, oy, '#FFAB70', 24, 380, 'spark');
      this.spawnParticles(ox, oy, '#FFFFFF', 20, 320, 'circle');
    }

    // Stage 3 (0.46s): First big wave of sparkling glossy bubbles exploding outward!
    if (this.bossDeathSeqStage === 2 && this.bossDeathSeqTime >= 0.46) {
      this.bossDeathSeqStage = 3;
      this.spawnSparklingBubbleSpray(18, 170, 340);
      this.spawnShockwave(ox, oy, 280, '#8AFFB8');
      this.audio.playPop(5);
    }

    // Stage 4 (0.76s): Second shimmering bubble fountain wave + victory chime!
    if (this.bossDeathSeqStage === 3 && this.bossDeathSeqTime >= 0.76) {
      this.bossDeathSeqStage = 4;
      this.spawnSparklingBubbleSpray(16, 130, 290);
      this.spawnParticles(ox, oy, '#8AFFB8', 26, 360, 'star');
      this.spawnParticles(ox, oy, '#FFE66D', 20, 330, 'star');
      this.audio.playReward();
    }

    // Stage 5 (1.14s): Final joyful sparkling bubble pop ring across the arena!
    if (this.bossDeathSeqStage === 4 && this.bossDeathSeqTime >= 1.14) {
      this.bossDeathSeqStage = 5;
      const sparkleColors: BubbleColor[] = ['red', 'yellow', 'green', 'blue', 'purple'];
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2;
        const rx = ox + Math.cos(ang) * 125;
        const ry = oy + Math.sin(ang) * 95;
        const c = sparkleColors[i % sparkleColors.length];
        this.popAnimations.push({ x: rx, y: ry, color: c, age: 0 });
        this.spawnParticles(rx, ry, '#FFFFFF', 5, 160, 'star');
      }
      this.bossDeathSeqActive = false;
    }
  }

  private updateParticles(dt: number): void {
    for (let i = 0; i < this.particles.length; i++) {
      const pt = this.particles[i];
      if (!pt.active) continue;
      pt.life -= dt;
      if (pt.life <= 0) {
        pt.active = false;
        continue;
      }
      pt.vy += pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    }
  }

  private updatePopAnimations(dt: number): void {
    for (let i = this.popAnimations.length - 1; i >= 0; i--) {
      const animation = this.popAnimations[i];
      animation.age += dt;
      if (animation.age >= POP_ANIMATION_DURATION) {
        this.popAnimations.splice(i, 1);
      }
    }
  }

  private updateShockwaves(dt: number): void {
    for (const r of this.shockwaves) {
      if (!r.active) continue;
      r.life -= dt;
      if (r.life <= 0) {
        r.active = false;
        continue;
      }
      const p = 1 - r.life / r.maxLife;
      r.radius = 12 + (r.maxRadius - 12) * p;
    }
  }

  private updateFallingBubbles(dt: number): void {
    for (let i = this.fallingBubbles.length - 1; i >= 0; i--) {
      const fb = this.fallingBubbles[i];
      fb.vy += 880 * dt;
      fb.x += fb.vx * dt;
      fb.y += fb.vy * dt;
      fb.rotation += fb.vRot * dt;
      if (fb.y > 700) {
        this.spawnParticles(fb.x, 620, BUBBLE_PALETTE[fb.color].light, 5, 120, 'circle');
        this.fallingBubbles.splice(i, 1);
      }
    }
  }

  private updateRescuedAnims(dt: number): void {
    for (let i = this.rescuedAnims.length - 1; i >= 0; i--) {
      const ra = this.rescuedAnims[i];
      ra.t += dt;
      if (ra.t < 0) continue;
      const p = Math.min(1, ra.t / ra.duration);
      const ease = 1 - Math.pow(1 - p, 3);
      ra.x = ra.startX + (ra.targetX - ra.startX) * ease;
      ra.y = ra.startY + (ra.targetY - ra.startY) * ease - Math.sin(p * Math.PI) * 58;
      ra.scale = 1 + Math.sin(p * Math.PI) * 0.25;
      if (p >= 1) this.rescuedAnims.splice(i, 1);
    }
  }

  private updatePopups(dt: number): void {
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.life -= dt;
      pop.y += pop.vy * dt;
      pop.vy *= 0.96;
      if (pop.life <= 0) this.popups.splice(i, 1);
    }
  }

  private render(): void {
    const parent = this.canvas.parentElement;
    const viewW = parent ? parent.clientWidth : window.innerWidth;
    const viewH = parent ? parent.clientHeight : window.innerHeight;
    const world = getMapForLevel(this.level.levelNumber);

    const boosted = this.aimBoosterShots > 0;
    let trajectoryPoints: Array<{ x: number; y: number }>;
    let snapPreview: { x: number; y: number } | null;
    const shieldTime = this.elapsed + this.bossVoidPhaseOffset;
    if (this.level.boss) {
      const shieldCircles = this.bossShield
        .filter((b) => !isBossShieldBubblePhased(b, this.bossShieldProfile ?? undefined, shieldTime))
        .map((b) => {
          const pos = getBossShieldBubblePos(
            this.bossX,
            this.bossY,
            b,
            this.bossShieldAngle,
            this.bossShieldProfile ?? undefined,
            shieldTime
          );
          return { x: pos.x, y: pos.y, radius: b.radius };
        });
      const bossTraj = computeBossArenaTrajectory(
        this.aimAngle,
        this.bossX,
        this.bossY,
        BOSS_HIT_RADIUS,
        boosted ? AIM_BOOSTER_MAX_BOUNCES : DEFAULT_AIM_MAX_BOUNCES,
        boosted ? AIM_BOOSTER_MAX_STEPS : DEFAULT_AIM_MAX_STEPS,
        shieldCircles
      );
      trajectoryPoints = bossTraj.points;
      snapPreview = bossTraj.hitPoint;
    } else {
      const trajectory = computeAimTrajectory(
        this.aimAngle,
        this.grid,
        boosted ? AIM_BOOSTER_MAX_BOUNCES : DEFAULT_AIM_MAX_BOUNCES,
        boosted ? AIM_BOOSTER_MAX_STEPS : DEFAULT_AIM_MAX_STEPS
      );
      trajectoryPoints = trajectory.points;
      snapPreview = null;
    }

    const shakeMag = prefersReducedMotion() ? 0 : this.trauma * this.trauma * 9;
    const shakeX = shakeMag > 0 ? (Math.random() - 0.5) * 2 * shakeMag : 0;
    const shakeY = shakeMag > 0 ? (Math.random() - 0.5) * 2 * shakeMag : 0;

    const bossChargeProgress =
      this.level.boss && this.bossHealth > 0 && this.pendingBossAttackDuration > 0 && this.pendingBossAttackTimer > 0
        ? Math.max(0, Math.min(1, 1 - this.pendingBossAttackTimer / this.pendingBossAttackDuration))
        : 0;
    const bossAbilityTelegraph: BossAbilityTelegraph | null =
      this.level.boss && bossChargeProgress > 0
        ? {
            effect: getBossAbilityProfile(this.level.boss.personality ?? '')?.effect ?? 'burst',
            bossX: this.bossX,
            bossY: this.bossY,
            accentHex: this.level.boss.accentHex,
            progress: bossChargeProgress,
            isSpecial: this.pendingBossAttackSpecial,
            time: this.elapsed,
          }
        : null;

    const isNarrow = viewW < 640;
    this.lastTransform = this.renderer.render(
      this.ctx,
      viewW,
      viewH,
      {
        world,
        skin: this.skin,
        showSymbols: this.showSymbols,
        time: this.elapsed,
        grid: this.grid,
        projectile: this.projectile,
        fallingBubbles: this.fallingBubbles,
        popAnimations: this.popAnimations,
        rescuedAnims: this.rescuedAnims,
        popups: this.popups,
        particles: this.particles,
        shockwaves: this.shockwaves,
        lightningBeam: this.lightningBeam,
        aimAngle: this.aimAngle,
        trajectory: trajectoryPoints,
        snapPreview,
        swapAnim: this.swapAnim,
        currentColor: this.currentColor,
        nextColor: this.nextColor,
        activeSpecial: this.activeSpecial,
        aimBoosterActive: boosted,
        canShoot: this.phase === 'playing' && !this.pendingOutcome,
        launcherRecoil: this.launcherRecoil,
        shakeX,
        shakeY,
        dangerActive: (!this.level.boss && hasBubbleCrossedDangerLine(this.grid)) || this.movesLeft <= 3,
        feverCharge: this.feverCharge,
        feverSpecialReady: this.feverBoostTimer > 0 ? 'bomb' : null,
        hintTarget: this.computeFirstShotHint(),
        levelElapsed: this.levelElapsed,
        blastFlash: this.bossBlastFlash,
        blastColor: this.bossBlastColor,
        bossAbilityTelegraph,
        bossAbilityVfx: this.bossAbilityVfx,
        bossDefenseVfx: this.bossDefenseVfx,
        bossDefenseReady: Boolean(
          this.level.boss && this.bossHealth > 0 && this.bossDefenseCooldown <= 0
        ),
        boss: this.level.boss ? {
          worldId: this.level.boss.worldId,
          name: this.level.boss.name,
          icon: this.level.boss.icon,
          portraitUrl: this.level.boss.portraitUrl,
          portraitFilter: this.level.boss.portraitFilter,
          ornament: this.level.boss.ornament,
          accentHex: this.level.boss.accentHex,
          weakColor: this.bossWeakColor,
          x: this.bossX,
          y: this.bossY,
          drawSize: BOSS_DRAW_SIZE,
          hitRadius: BOSS_HIT_RADIUS,
          phase: getBossPhase(this.bossHealth, this.level.boss.health),
          healthRatio: this.bossHealth / this.level.boss.health,
          defeated: this.bossHealth <= 0,
          animState: this.bossAnim.snapshot.spriteSheet,
          animTime: this.bossAnim.snapshot.stateTime,
          animSnapshot: this.bossAnim.snapshot,
          gaze: this.projectile ? {
            x: (this.projectile.x - this.bossX) / Math.max(1, Math.hypot(this.projectile.x - this.bossX, this.projectile.y - this.bossY)),
            y: (this.projectile.y - this.bossY) / Math.max(1, Math.hypot(this.projectile.x - this.bossX, this.projectile.y - this.bossY)),
          } : {
            x: Math.cos(this.aimAngle) * 0.85,
            y: Math.max(0.2, -Math.sin(this.aimAngle) * 0.5),
          },
          shieldBubbles: this.bossShield,
          shieldRotation: this.bossShieldAngle,
          shieldProfile: this.bossShieldProfile ?? undefined,
          shieldTime,
          combatPose: {
            threat: this.bossThreatLevel,
            guardPulse: this.bossGuardPulse,
            dodgeDir: this.bossDodgeDir,
            chargeProgress: bossChargeProgress,
            aimX: this.projectile
              ? (this.projectile.x - this.bossX) / Math.max(1, Math.hypot(this.projectile.x - this.bossX, this.projectile.y - this.bossY))
              : Math.cos(this.aimAngle) * 0.72,
            aimY: this.projectile
              ? (this.projectile.y - this.bossY) / Math.max(1, Math.hypot(this.projectile.x - this.bossX, this.projectile.y - this.bossY))
              : 0.65,
          },
        } : null,
      },
      {
        top: (this.level.boss ? (isNarrow ? 140 : 152) : (isNarrow ? 64 : 72)) + this.safeTopExtra,
        bottom: (isNarrow ? 76 : 84) + this.safeBottomExtra,
      }
    );
  }

  public dispose(): void {
    this.audio.setMusicMode('normal');
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.canvas.style.touchAction = this.previousTouchAction;
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    this.canvas.removeEventListener('contextmenu', this.handleContextMenu);
    this.canvas.removeEventListener('touchstart', this.handleTouchBlock);
    this.canvas.removeEventListener('touchmove', this.handleTouchBlock);
    window.removeEventListener('pointercancel', this.handlePointerCancel);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    const w = window as unknown as { __gublooOnSafeInsetsChanged?: () => void };
    if (w.__gublooOnSafeInsetsChanged === this.syncCanvasSize) {
      delete w.__gublooOnSafeInsetsChanged;
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    } else {
      window.removeEventListener('resize', this.syncCanvasSize);
    }
  }
}
