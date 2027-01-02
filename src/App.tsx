import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  GameOverModal,
  GameplayHud,
  PauseModal,
  VictoryModal,
} from './components/GameHudOverlays';
import { RewardedAdModal } from './components/RewardedAdModal';
import { HomeScreen, SplashScreen } from './components/SplashAndHome';
const CollectionScreen = lazy(() =>
  import('./components/CollectionScreen').then((m) => ({ default: m.CollectionScreen }))
);
const RewardsScreen = lazy(() =>
  import('./components/RewardsScreen').then((m) => ({ default: m.RewardsScreen }))
);
const SettingsModal = lazy(() =>
  import('./components/SettingsModal').then((m) => ({ default: m.SettingsModal }))
);
const WorldMapScreen = lazy(() =>
  import('./components/WorldMapScreen').then((m) => ({ default: m.WorldMapScreen }))
);
import { AudioManager, shouldPlayBackgroundMusic } from './game/audio-manager';
import { ANIMALS, BUBBLE_SKINS, POWER_UPS, TOTAL_LEVELS } from './game/constants';
import { GameController } from './game/game';
import { monetizationService, RewardedPlacement } from './game/monetization';
import { logAnalyticsEvent } from './firebase';
import {
  getPlaygamaLanguage,
  isPlaygamaAudioEnabled,
  isPlaygamaBannerSupported,
  isPlaygamaPaused,
  isPlaygamaPlatformActive,
  PLATFORM_MESSAGE,
  reportPlaygamaLoadingProgress,
  sendPlaygamaGameReady,
  sendPlaygamaMessage,
  sharePlaygamaScore,
  invitePlaygamaFriends,
  submitPlaygamaScore,
  subscribePlaygamaPlatformEvents,
} from './platform/playgama-service';
import {
  nextLanguagePreference,
  resolveAppLanguage,
  TRANSLATIONS,
} from './i18n/translations';
import {
  addBonusCoins,
  adjustPowerUpStock,
  canClaimDailyLogin,
  claimAchievement,
  claimDailyLoginReward,
  claimDailyMissionReward,
  getTodayKey,
  getTotalStars,
  getWinStreakBonus,
  loadSave,
  markTutorialDone,
  persistSave,
  recordLevelDefeat,
  recordLevelVictory,
  resetSave,
  unlockPowerUpWithRewardedAd,
  updateEndlessHighScore,
} from './game/save-manager';
import {
  AnimalId,
  BubbleSkinId,
  HudSnapshot,
  PowerUpType,
  SaveData,
  ScreenName,
} from './game/types';

function createInitialHud(save: SaveData): HudSnapshot {
  return {
    phase: 'playing',
    levelNumber: save.highestUnlockedLevel,
    levelName: '',
    worldId: 'forest',
    score: 0,
    bestScore: save.levelBestScores[save.highestUnlockedLevel] ?? 0,
    movesLeft: 22,
    maxMoves: 22,
    rescuedCount: 0,
    rescueTarget: 2,
    remainingAnimals: ['panda'],
    combo: 0,
    starsEarned: 0,
    starThresholds: [900, 1400, 2000],
    rewardCoinsEarned: 0,
    currentColor: 'red',
    nextColor: 'blue',
    activeSpecial: null,
    aimBoosterShots: 0,
    powerUpInventory: { ...save.powerUps },
    unlockedPowerUps: [...save.unlockedPowerUps],
    canShoot: true,
    isResolving: false,
    extraMovesAdUsed: false,
    rescuedThisLevel: [],
    mutedSfx: !save.settings.soundEnabled,
    mutedMusic: !save.settings.musicEnabled,
    bossName: null,
    bossIcon: null,
    bossWorldId: null,
    bossPortraitUrl: null,
    bossAccentHex: null,
    bossBarGradient: null,
    bossBarBackground: null,
    bossHealth: 0,
    bossMaxHealth: 0,
    bossAttacks: 0,
    bossPhase: 1,
    bossWeakColor: null,
    bossZone: null,
    bossSpecialAttack: null,
    bossIntroActive: false,
  };
}

export default function App() {
  const [save, setSave] = useState<SaveData>(() => loadSave());
  const saveRef = useRef(save);
  saveRef.current = save;

  const { isAutoStart, requestedLevel } = useMemo(() => {
    if (typeof window === 'undefined') return { isAutoStart: false, requestedLevel: null as number | null };
    const params = new URLSearchParams(window.location.search);
    const parsedLevel = Number(params.get('level'));
    const validLevel =
      Number.isInteger(parsedLevel) && parsedLevel >= 1 && parsedLevel <= TOTAL_LEVELS
        ? parsedLevel
        : null;
    return { isAutoStart: params.get('autostart') === '1', requestedLevel: validLevel };
  }, []);

  const [screen, setScreen] = useState<ScreenName>(isAutoStart ? 'playing' : 'splash');
  const [splashProgress, setSplashProgress] = useState(isAutoStart ? 100 : 12);
  const [activeLevel, setActiveLevel] = useState<number>(
    () => requestedLevel ?? save.highestUnlockedLevel
  );
  const activeLevelRef = useRef(activeLevel);
  activeLevelRef.current = activeLevel;
  const [endlessMode, setEndlessMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('endless') === '1';
  });
  const endlessModeRef = useRef(endlessMode);
  endlessModeRef.current = endlessMode;
  const gameReadyLoggedRef = useRef(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [isWatchingAd, setIsWatchingAd] = useState(false);
  const [pendingAd, setPendingAd] = useState<{
    placement: RewardedPlacement;
    powerUpType?: PowerUpType;
    resumePlaying: boolean;
  } | null>(null);
  const [newlyUnlockedAnimals, setNewlyUnlockedAnimals] = useState<AnimalId[]>([]);
  const [hud, setHud] = useState<HudSnapshot>(() => createInitialHud(save));

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<GameController | null>(null);
  const audioRef = useRef<AudioManager | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const interstitialInFlightRef = useRef(false);

  const commitSave = useCallback((next: SaveData) => {
    saveRef.current = next;
    persistSave(next);
    setSave(next);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      toastTimerRef.current = null;
      setToast(null);
    }, 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = null;
      }
    };
  }, []);

  // Initialize audio manager once and wire Playgama platform audio/pause state
  useEffect(() => {
    const audio = new AudioManager();
    audio.setPreferences(saveRef.current.settings.soundEnabled, saveRef.current.settings.musicEnabled);
    audio.setPlatformAudioEnabled(isPlaygamaAudioEnabled() && !isPlaygamaPaused());
    audioRef.current = audio;
    monetizationService.init();
    monetizationService.setPrivacyConsent(Boolean(saveRef.current.settings.personalizedAdsConsent));

    const unsubscribePlatform = subscribePlaygamaPlatformEvents({
      onAudioStateChanged: (isEnabled) => {
        audio.setPlatformAudioEnabled(isEnabled);
      },
      onPauseStateChanged: (isPaused) => {
        const audioAllowed = !isPaused && isPlaygamaAudioEnabled();
        audio.setPlatformAudioEnabled(audioAllowed);
        if (isPaused) {
          audio.stopMusic();
          if (controllerRef.current?.getHudSnapshot().phase === 'playing') {
            controllerRef.current.setPhase('paused');
          }
        } else if (
          audioAllowed &&
          saveRef.current.settings.musicEnabled &&
          controllerRef.current
        ) {
          audio.startMusic();
        }
      },
    });

    return () => {
      unsubscribePlatform();
      audio.dispose();
      audioRef.current = null;
    };
  }, []);

  // Keep AudioManager strictly in sync with saved SFX/Music toggles
  useEffect(() => {
    audioRef.current?.setPreferences(save.settings.soundEnabled, save.settings.musicEnabled);
    if (!save.settings.musicEnabled) {
      audioRef.current?.stopMusic();
    }
  }, [save.settings.soundEnabled, save.settings.musicEnabled]);

  // Keep background music aligned with both app visibility and game phase.
  // In particular, returning from the background must not restart music over
  // the pause, victory, or game-over dialog.
  useEffect(() => {
    const syncBackgroundMusic = () => {
      const shouldPlay = shouldPlayBackgroundMusic({
        screen,
        phase: hud.phase,
        musicEnabled: save.settings.musicEnabled,
        visibilityState: document.visibilityState,
      });

      if (shouldPlay) {
        audioRef.current?.unlock();
        audioRef.current?.startMusic();
      } else {
        audioRef.current?.stopMusic();
      }
    };

    const handleVisibilityChange = () => syncBackgroundMusic();
    const handlePageHide = () => audioRef.current?.stopMusic();
    const handlePageShow = () => syncBackgroundMusic();

    syncBackgroundMusic();
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('pageshow', handlePageShow);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, [screen, hud.phase, save.settings.musicEnabled]);

  // Keep latest navigation state in a ref so edge-swipe / back-button interception never closes the app
  const navStateRef = useRef({
    screen,
    phase: hud.phase,
    isBlockingAd: Boolean(pendingAd) || isWatchingAd,
  });
  useEffect(() => {
    navStateRef.current = {
      screen,
      phase: hud.phase,
      isBlockingAd: Boolean(pendingAd) || isWatchingAd,
    };
  }, [screen, hud.phase, pendingAd, isWatchingAd]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const guardState = { gublooGuard: true };
    if (!window.history.state?.gublooGuard) {
      window.history.pushState(guardState, '');
    }

    const handlePopState = () => {
      const current = navStateRef.current;
      // Re-push the guard immediately so accidental edge swipes never exit the game
      window.history.pushState(guardState, '');

      if (current.isBlockingAd) return;

      if (current.screen === 'playing') {
        if (current.phase === 'playing') {
          controllerRef.current?.setPhase('paused');
        } else if (current.phase === 'paused') {
          controllerRef.current?.setPhase('playing');
        }
      } else if (
        current.screen === 'worlds' ||
        current.screen === 'collection' ||
        current.screen === 'rewards'
      ) {
        setScreen('home');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Splash loading bar -> Home screen transition
  useEffect(() => {
    if (screen !== 'splash') return;
    const step = window.setInterval(() => {
      setSplashProgress((p) => {
        if (p >= 100) {
          window.clearInterval(step);
          return 100;
        }
        const next = Math.min(100, p + 10);
        reportPlaygamaLoadingProgress(next);
        return next;
      });
    }, 105);
    return () => window.clearInterval(step);
  }, [screen]);

  useEffect(() => {
    if (screen === 'splash' && splashProgress >= 100) {
      const s = saveRef.current;
      const isFreshPlayer =
        !s.tutorialDone &&
        s.highestUnlockedLevel === 1 &&
        Object.keys(s.levelStars).length === 0;
      if (isFreshPlayer) {
        setEndlessMode(false);
        setActiveLevel(1);
        setScreen('playing');
      } else {
        setScreen('home');
      }
    }
  }, [screen, splashProgress]);

  // Send Playgama `game_ready` + analytics once the first playable/interactive frame is visible
  useEffect(() => {
    if (screen !== 'splash') {
      reportPlaygamaLoadingProgress(100);
      sendPlaygamaGameReady();
      if (!gameReadyLoggedRef.current) {
        gameReadyLoggedRef.current = true;
        logAnalyticsEvent('game_ready');
      }
    }
  }, [screen]);

  // Keep body data-state accurate and show the non-overlapping bottom banner on home, worlds, and below the power-ups dock in gameplay
  const lastPhaseRef = useRef<HudSnapshot['phase']>(hud.phase);
  useEffect(() => {
    const prevPhase = lastPhaseRef.current;
    lastPhaseRef.current = hud.phase;

    if (screen === 'playing') {
      document.body.dataset.state =
        hud.phase === 'victory' || hud.phase === 'gameover' ? 'gameover' : hud.phase;
      monetizationService.setBannerVisible(true, save.monetization.adsRemoved);

      if (prevPhase !== hud.phase) {
        if (hud.phase === 'paused') {
          sendPlaygamaMessage(PLATFORM_MESSAGE.LEVEL_PAUSED, { level: activeLevel });
          sendPlaygamaMessage(PLATFORM_MESSAGE.GAMEPLAY_STOPPED);
        } else if (hud.phase === 'playing' && prevPhase === 'paused') {
          sendPlaygamaMessage(PLATFORM_MESSAGE.LEVEL_RESUMED, { level: activeLevel });
          sendPlaygamaMessage(PLATFORM_MESSAGE.GAMEPLAY_STARTED);
        }
      }
    } else {
      document.body.dataset.state = 'title';
      const showBanner = screen === 'home' || screen === 'worlds';
      monetizationService.setBannerVisible(showBanner, save.monetization.adsRemoved);
    }
  }, [screen, hud.phase, activeLevel, save.monetization.adsRemoved]);

  useEffect(() => {
    logAnalyticsEvent('screen_view', { screen_name: screen });
  }, [screen]);

  const requestRewardedAd = useCallback(
    async (placement: RewardedPlacement, powerUpType?: PowerUpType) => {
      if (isWatchingAd || pendingAd) return;
      if (monetizationService.isRewardedAdUnavailableOnHost()) {
        showToast(TRANSLATIONS[resolveAppLanguage(saveRef.current.settings.language)].rewardedUnavailable);
        return;
      }
      if (!monetizationService.canShowRewardedNow()) {
        showToast(TRANSLATIONS[resolveAppLanguage(saveRef.current.settings.language)].waitBeforeAd);
        return;
      }

      const ctrl = controllerRef.current;
      const shouldResume = Boolean(ctrl && ctrl.getHudSnapshot().phase === 'playing');
      if (shouldResume && ctrl) {
        ctrl.setPhase('paused');
      }

      const adPromise = monetizationService.tryRewardedAd(placement, powerUpType);
      if (adPromise) {
        setIsWatchingAd(true);
        logAnalyticsEvent('ad_shown', { type: 'rewarded', placement });
        try {
          const res = await adPromise;
          logAnalyticsEvent('ad_closed', { type: 'rewarded', placement, completed: res.completed });
          if (res.completed) {
            if (placement === 'double_coins') {
              const snap = controllerRef.current?.getHudSnapshot();
              if (snap && !snap.doubleCoinsAdUsed && snap.rewardCoinsEarned > 0) {
                const updated = addBonusCoins(saveRef.current, snap.rewardCoinsEarned);
                commitSave(updated);
                controllerRef.current?.markDoubleCoinsClaimed();
              }
            } else if (placement === 'extra_moves') {
              controllerRef.current?.grantExtraMovesFromReward(5);
            } else if (powerUpType) {
              const updated = unlockPowerUpWithRewardedAd(saveRef.current, powerUpType, 1);
              commitSave(updated);
              controllerRef.current?.syncExternalState({
                skin: updated.equippedSkin,
                showSymbols: updated.settings.colorblindSymbols,
                soundEnabled: updated.settings.soundEnabled,
                powerUpInventory: updated.powerUps,
                unlockedPowerUps: updated.unlockedPowerUps,
                bestScore: updated.levelBestScores[activeLevelRef.current] ?? 0,
              });
              audioRef.current?.playReward();
            }
          }
          showToast(res.message);
        } finally {
          setIsWatchingAd(false);
          if (shouldResume && controllerRef.current?.getHudSnapshot().phase === 'paused') {
            controllerRef.current.setPhase('playing');
          }
        }
        return;
      }

      // Standard browser preview: open honest countdown RewardedAdModal
      logAnalyticsEvent('ad_shown', { type: 'rewarded_preview', placement });
      setIsWatchingAd(true);
      setPendingAd({ placement, powerUpType, resumePlaying: shouldResume });
    },
    [commitSave, isWatchingAd, pendingAd, showToast]
  );

  const requestRewardedAdRef = useRef(requestRewardedAd);
  requestRewardedAdRef.current = requestRewardedAd;

  // Mount & manage the decoupled GameController whenever the gameplay canvas is visible
  useEffect(() => {
    if (screen !== 'playing' || !canvasRef.current || !audioRef.current) return;

    const controller = new GameController(canvasRef.current, audioRef.current, {
      onHudUpdate: (snap) => setHud(snap),
      onFirstShot: () => {
        logAnalyticsEvent('first_shot', { level: activeLevelRef.current });
      },
      onTutorialDone: () => {
        const next = markTutorialDone(saveRef.current);
        if (next !== saveRef.current) commitSave(next);
        logAnalyticsEvent('tutorial_done', { level: activeLevelRef.current });
      },
      onVictory: (result) => {
        const prevUnlocked = new Set(saveRef.current.unlockedAnimals);
        const streakBonus = getWinStreakBonus(saveRef.current.winStreak ?? 0);
        const adjustedResult =
          streakBonus.bonusCoinsPct > 0
            ? {
                ...result,
                rewardCoins: Math.round(result.rewardCoins * (1 + streakBonus.bonusCoinsPct / 100)),
              }
            : result;
        const next = recordLevelVictory(saveRef.current, adjustedResult);
        const unlockedNow = next.unlockedAnimals.filter((id) => !prevUnlocked.has(id));
        commitSave(next);
        setNewlyUnlockedAnimals(unlockedNow);
        void submitPlaygamaScore(next.highScore);
        sendPlaygamaMessage(PLATFORM_MESSAGE.LEVEL_COMPLETED, { level: result.levelNumber });
        sendPlaygamaMessage(PLATFORM_MESSAGE.GAMEPLAY_STOPPED);
        logAnalyticsEvent('level_win', {
          level: result.levelNumber,
          score: result.score,
          stars: result.stars,
          rescued: result.rescuedAnimals.length,
        });
        if (unlockedNow.length > 0) {
          const names = unlockedNow
            .map((id) => ANIMALS.find((a) => a.id === id)?.name ?? id)
            .join(', ');
          showToast(`New friend unlocked: ${names}!`);
        }
      },
      onGameOver: (res) => {
        if (endlessModeRef.current) {
          const next = updateEndlessHighScore(saveRef.current, res.score);
          if (next !== saveRef.current) {
            commitSave(next);
            void submitPlaygamaScore(next.highScore);
          }
        }
        sendPlaygamaMessage(PLATFORM_MESSAGE.LEVEL_FAILED, { level: activeLevel });
        sendPlaygamaMessage(PLATFORM_MESSAGE.GAMEPLAY_STOPPED);
        logAnalyticsEvent('level_fail', { level: activeLevel, endless: endlessModeRef.current });
      },
      onPowerUpConsumed: (type) => {
        const next = adjustPowerUpStock(saveRef.current, type, -1, 0);
        commitSave(next);
      },
      onPowerUpLocked: (type) => {
        const isUnlocked = saveRef.current.unlockedPowerUps.includes(type);
        void requestRewardedAdRef.current(isUnlocked ? 'refill_powerup' : 'unlock_powerup', type);
      },
    });
    controllerRef.current = controller;

    const currentStreak = saveRef.current.winStreak ?? 0;
    const streakBonus = getWinStreakBonus(currentStreak);
    const isEndless = endlessModeRef.current;
    controller.loadLevel(isEndless ? 1 : activeLevel, {
      bestScore: isEndless
        ? saveRef.current.endlessHighScore ?? 0
        : saveRef.current.levelBestScores[activeLevel] ?? 0,
      skin: saveRef.current.equippedSkin,
      showSymbols: saveRef.current.settings.colorblindSymbols,
      soundEnabled: saveRef.current.settings.soundEnabled,
      powerUpInventory: saveRef.current.powerUps,
      unlockedPowerUps: saveRef.current.unlockedPowerUps,
      winStreak: currentStreak,
      bonusMoves: streakBonus.bonusMoves,
      starterSpecial: streakBonus.starterSpecial,
      tutorialDone: Boolean(saveRef.current.tutorialDone),
      endlessMode: isEndless,
    });
    sendPlaygamaMessage(PLATFORM_MESSAGE.LEVEL_STARTED, { level: activeLevel });
    sendPlaygamaMessage(PLATFORM_MESSAGE.GAMEPLAY_STARTED);
    logAnalyticsEvent('level_start', { level: isEndless ? 0 : activeLevel, endless: isEndless });

    if (saveRef.current.settings.musicEnabled) {
      audioRef.current.startMusic();
    }

    return () => {
      sendPlaygamaMessage(PLATFORM_MESSAGE.GAMEPLAY_STOPPED);
      audioRef.current?.stopMusic();
      controller.dispose();
      controllerRef.current = null;
    };
  }, [screen, activeLevel, endlessMode, commitSave, showToast]);

  // Global keyboard shortcuts (Enter/Space on Home, Escape/P during play, M mute)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (settingsOpen && k === 'escape') {
        setSettingsOpen(false);
        return;
      }
      if ((pendingAd || isWatchingAd) && (k === 'escape' || k === 'p')) {
        return;
      }
      if (screen === 'home' && !settingsOpen && (k === 'enter' || k === ' ')) {
        e.preventDefault();
        audioRef.current?.playClick();
        setActiveLevel(saveRef.current.highestUnlockedLevel);
        setScreen('playing');
        return;
      }
      if (screen === 'playing' && (k === 'escape' || k === 'p')) {
        const ctrl = controllerRef.current;
        if (!ctrl) return;
        const curr = ctrl.getHudSnapshot().phase;
        if (curr === 'playing') ctrl.setPhase('paused');
        else if (curr === 'paused') ctrl.setPhase('playing');
        return;
      }
      if (k === 'm') {
        const prev = saveRef.current;
        const nextMuted = prev.settings.soundEnabled || prev.settings.musicEnabled;
        const next: SaveData = {
          ...prev,
          settings: {
            ...prev.settings,
            soundEnabled: !nextMuted,
            musicEnabled: !nextMuted,
          },
        };
        commitSave(next);
        audioRef.current?.setPreferences(next.settings.soundEnabled, next.settings.musicEnabled);
        if (!next.settings.musicEnabled) {
          audioRef.current?.stopMusic();
        } else if (screen === 'playing') {
          audioRef.current?.unlock();
          audioRef.current?.startMusic();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, settingsOpen, pendingAd, isWatchingAd, commitSave]);

  const startLevel = useCallback((lvlNum: number) => {
    audioRef.current?.unlock();
    audioRef.current?.playClick();
    setNewlyUnlockedAnimals([]);
    setEndlessMode(false);
    setActiveLevel(lvlNum);
    setScreen('playing');
  }, []);

  const startEndless = useCallback(() => {
    audioRef.current?.unlock();
    audioRef.current?.playClick();
    setNewlyUnlockedAnimals([]);
    setEndlessMode(true);
    setActiveLevel(1);
    setScreen('playing');
  }, []);

  const runInterstitialIfAllowed = useCallback(
    async (placement: 'level_completed') => {
      if (interstitialInFlightRef.current) return;
      interstitialInFlightRef.current = true;
      try {
        const willTry = monetizationService.shouldShowInterstitial(
          saveRef.current.levelsClearedSinceInterstitial,
          saveRef.current.monetization.adsRemoved,
          activeLevelRef.current
        );
        if (willTry) {
          logAnalyticsEvent('ad_shown', { type: 'interstitial', placement });
        }
        const interstitial = await monetizationService.showInterstitialIfAllowed(
          saveRef.current.levelsClearedSinceInterstitial,
          saveRef.current.monetization.adsRemoved,
          placement,
          activeLevelRef.current
        );
        if (willTry) {
          logAnalyticsEvent('ad_closed', {
            type: 'interstitial',
            placement,
            completed: interstitial.completed,
          });
        }
        if (interstitial.completed) {
          commitSave({ ...saveRef.current, levelsClearedSinceInterstitial: 0 });
        }
      } finally {
        interstitialInFlightRef.current = false;
      }
    },
    [commitSave]
  );

  const handleRestartLevel = useCallback(() => {
    audioRef.current?.playClick();
    setNewlyUnlockedAnimals([]);
    const isEndless = endlessModeRef.current;
    const currentStreak = saveRef.current.winStreak ?? 0;
    const streakBonus = getWinStreakBonus(currentStreak);
    controllerRef.current?.loadLevel(isEndless ? 1 : activeLevel, {
      bestScore: isEndless
        ? saveRef.current.endlessHighScore ?? 0
        : saveRef.current.levelBestScores[activeLevel] ?? 0,
      skin: saveRef.current.equippedSkin,
      showSymbols: saveRef.current.settings.colorblindSymbols,
      soundEnabled: saveRef.current.settings.soundEnabled,
      powerUpInventory: saveRef.current.powerUps,
      unlockedPowerUps: saveRef.current.unlockedPowerUps,
      winStreak: currentStreak,
      bonusMoves: streakBonus.bonusMoves,
      starterSpecial: streakBonus.starterSpecial,
      tutorialDone: Boolean(saveRef.current.tutorialDone),
      endlessMode: isEndless,
    });
    sendPlaygamaMessage(PLATFORM_MESSAGE.LEVEL_STARTED, { level: activeLevel });
    sendPlaygamaMessage(PLATFORM_MESSAGE.GAMEPLAY_STARTED);
    logAnalyticsEvent('level_start', { level: isEndless ? 0 : activeLevel, endless: isEndless });
  }, [activeLevel]);

  const handleNextLevel = useCallback(async () => {
    audioRef.current?.playClick();
    await runInterstitialIfAllowed('level_completed');
    setEndlessMode(false);
    const nextLvl = Math.min(TOTAL_LEVELS, activeLevelRef.current + 1);
    setActiveLevel(nextLvl);
  }, [runInterstitialIfAllowed]);

  const handleRetryFromGameOver = useCallback(() => {
    audioRef.current?.playClick();
    if (!endlessModeRef.current) {
      const afterDefeat = recordLevelDefeat(saveRef.current);
      if (afterDefeat !== saveRef.current) commitSave(afterDefeat);
    }
    handleRestartLevel();
  }, [handleRestartLevel, commitSave]);

  const handleExitToMenu = useCallback(
    (dest: 'home' | 'worlds') => {
      audioRef.current?.playClick();
      if (
        !endlessModeRef.current &&
        controllerRef.current?.getHudSnapshot().phase === 'gameover'
      ) {
        const afterDefeat = recordLevelDefeat(saveRef.current);
        if (afterDefeat !== saveRef.current) commitSave(afterDefeat);
      }
      setEndlessMode(false);
      setScreen(dest);
    },
    [commitSave]
  );

  const handleUsePowerUp = useCallback(
    (type: PowerUpType) => {
      const ctrl = controllerRef.current;
      if (!ctrl) return;
      const currentSave = saveRef.current;
      const def = POWER_UPS.find((p) => p.id === type);
      if (!def) return;

      const stock = currentSave.powerUps[type] ?? 0;
      const isUnlocked = currentSave.unlockedPowerUps.includes(type);
      const adsUnavailable = monetizationService.isRewardedAdUnavailableOnHost();

      if (stock > 0 && (isUnlocked || adsUnavailable)) {
        ctrl.activatePowerUp(type);
        return;
      }

      if (!isUnlocked) {
        void requestRewardedAd('unlock_powerup', type);
        return;
      }

      // Unlocked but out of stock -> watch a Rewarded Ad for +1 free charge
      void requestRewardedAd('refill_powerup', type);
    },
    [requestRewardedAd]
  );

  const handleRewardedAdComplete = useCallback(() => {
    if (!pendingAd) return;
    monetizationService.markRewardedCompleted();
    const { placement, powerUpType, resumePlaying } = pendingAd;
    logAnalyticsEvent('ad_closed', { type: 'rewarded_preview', placement, completed: true });
    setPendingAd(null);
    setIsWatchingAd(false);

    if (placement === 'double_coins') {
      const snap = controllerRef.current?.getHudSnapshot();
      if (snap && !snap.doubleCoinsAdUsed && snap.rewardCoinsEarned > 0) {
        const updated = addBonusCoins(saveRef.current, snap.rewardCoinsEarned);
        commitSave(updated);
        controllerRef.current?.markDoubleCoinsClaimed();
        showToast(`Rewarded ad complete! +${snap.rewardCoinsEarned} bonus coins added!`);
      }
      return;
    }

    if (placement === 'extra_moves') {
      controllerRef.current?.grantExtraMovesFromReward(5);
      showToast('Rewarded ad complete! +5 Extra Moves added.');
      return;
    }

    if (powerUpType) {
      const def = POWER_UPS.find((p) => p.id === powerUpType);
      const updated = unlockPowerUpWithRewardedAd(saveRef.current, powerUpType, 1);
      commitSave(updated);
      controllerRef.current?.syncExternalState({
        skin: updated.equippedSkin,
        showSymbols: updated.settings.colorblindSymbols,
        soundEnabled: updated.settings.soundEnabled,
        powerUpInventory: updated.powerUps,
        unlockedPowerUps: updated.unlockedPowerUps,
        bestScore: updated.levelBestScores[activeLevelRef.current] ?? 0,
      });
      if (resumePlaying && controllerRef.current?.getHudSnapshot().phase === 'paused') {
        controllerRef.current.setPhase('playing');
      }
      audioRef.current?.playReward();
      showToast(
        placement === 'unlock_powerup'
          ? `${def?.name ?? 'Power-up'} unlocked! Ready to use.`
          : `+1 ${def?.name ?? 'Power-up'} added!`
      );
    }
  }, [commitSave, pendingAd, showToast]);

  const handleRewardedAdCancel = useCallback(() => {
    const resumePlaying = pendingAd?.resumePlaying;
    if (pendingAd) {
      logAnalyticsEvent('ad_closed', {
        type: 'rewarded_preview',
        placement: pendingAd.placement,
        completed: false,
      });
    }
    setPendingAd(null);
    setIsWatchingAd(false);
    if (resumePlaying && controllerRef.current?.getHudSnapshot().phase === 'paused') {
      controllerRef.current.setPhase('playing');
    }
    showToast('Ad skipped — reward not granted.');
  }, [pendingAd, showToast]);

  const handleWatchAdExtraMoves = useCallback(() => {
    void requestRewardedAd('extra_moves');
  }, [requestRewardedAd]);

  const handleDoubleCoinsAd = useCallback(() => {
    void requestRewardedAd('double_coins');
  }, [requestRewardedAd]);

  const handleShareScore = useCallback(async () => {
    const snap = controllerRef.current?.getHudSnapshot();
    const isBoss = Boolean(snap && snap.bossMaxHealth > 0);
    const msg = snap
      ? isBoss
        ? `I crushed ${snap.bossName ?? 'a Boss'} on Level ${snap.levelNumber} with ${snap.score} pts in Gubloo Bubble Rescue! Can you beat me?`
        : `I cleared Level ${snap.levelNumber} (${snap.starsEarned}★) with ${snap.score} pts in Gubloo Bubble Rescue! Beat my score!`
      : `My high score is ${saveRef.current.highScore} in Gubloo Bubble Rescue! Can you beat me?`;
    const result = await sharePlaygamaScore(msg);
    if (result === 'copied') {
      showToast(TRANSLATIONS[resolveAppLanguage(saveRef.current.settings.language)].shareCopied);
    }
  }, [showToast]);

  const handleInviteFriends = useCallback(async () => {
    const msg =
      saveRef.current.highScore > 0
        ? `Come beat my ${saveRef.current.highScore} high score in Gubloo Bubble Rescue! 1000 levels + 10 Epic Bosses!`
        : 'Play Gubloo Bubble Rescue — pop bubbles, rescue cute animals & defeat 10 Epic Bosses!';
    const result = await invitePlaygamaFriends(msg);
    if (result === 'copied') {
      showToast(TRANSLATIONS[resolveAppLanguage(saveRef.current.settings.language)].shareCopied);
    }
  }, [showToast]);

  const handleToggleSound = useCallback(() => {
    const prev = saveRef.current;
    const next: SaveData = {
      ...prev,
      settings: { ...prev.settings, soundEnabled: !prev.settings.soundEnabled },
    };
    commitSave(next);
    audioRef.current?.setPreferences(next.settings.soundEnabled, next.settings.musicEnabled);
    controllerRef.current?.syncExternalState({
      skin: next.equippedSkin,
      showSymbols: next.settings.colorblindSymbols,
      soundEnabled: next.settings.soundEnabled,
      powerUpInventory: next.powerUps,
      unlockedPowerUps: next.unlockedPowerUps,
      bestScore: endlessModeRef.current
        ? next.endlessHighScore ?? 0
        : next.levelBestScores[activeLevelRef.current] ?? 0,
    });
    if (next.settings.soundEnabled) audioRef.current?.playClick();
  }, [commitSave]);

  const handleToggleMusic = useCallback(() => {
    const prev = saveRef.current;
    const nextMusic = !prev.settings.musicEnabled;
    const next: SaveData = {
      ...prev,
      settings: { ...prev.settings, musicEnabled: nextMusic },
    };
    commitSave(next);
    audioRef.current?.setPreferences(next.settings.soundEnabled, nextMusic);
    if (!nextMusic) {
      audioRef.current?.stopMusic();
      return;
    }
    audioRef.current?.unlock();
    if (screen === 'playing') {
      audioRef.current?.startMusic();
    }
  }, [screen, commitSave]);

  const handleToggleSymbols = useCallback(() => {
    const prev = saveRef.current;
    const next: SaveData = {
      ...prev,
      settings: {
        ...prev.settings,
        colorblindSymbols: !prev.settings.colorblindSymbols,
      },
    };
    commitSave(next);
    controllerRef.current?.syncExternalState({
      skin: next.equippedSkin,
      showSymbols: next.settings.colorblindSymbols,
      powerUpInventory: next.powerUps,
      unlockedPowerUps: next.unlockedPowerUps,
      bestScore: next.levelBestScores[activeLevelRef.current] ?? 0,
    });
  }, [commitSave]);

  const handleBuyOrEquipSkin = useCallback(
    (skinId: BubbleSkinId) => {
      const def = BUBBLE_SKINS.find((s) => s.id === skinId);
      if (!def) return;
      const prev = saveRef.current;
      if (prev.unlockedSkins.includes(skinId)) {
        const next = { ...prev, equippedSkin: skinId };
        commitSave(next);
        audioRef.current?.playClick();
        showToast(`Equipped ${def.name}`);
        return;
      }
      if (prev.coins < def.costCoins) {
        showToast('Collect more coins to unlock this skin.');
        return;
      }
      const next: SaveData = {
        ...prev,
        coins: prev.coins - def.costCoins,
        unlockedSkins: [...prev.unlockedSkins, skinId],
        equippedSkin: skinId,
      };
      commitSave(next);
      audioRef.current?.playReward();
      showToast(`Unlocked & equipped ${def.name}!`);
    },
    [commitSave, showToast]
  );

  const handleClaimDailyLogin = useCallback(() => {
    const res = claimDailyLoginReward(saveRef.current);
    if (res.rewardCoins > 0) {
      commitSave(res.updated);
      audioRef.current?.playReward();
      showToast(`Day ${res.streak} bonus: +${res.rewardCoins} coins!`);
    }
  }, [commitSave, showToast]);

  const handleClaimDailyMission = useCallback(() => {
    const res = claimDailyMissionReward(saveRef.current);
    if (res.rewardCoins > 0) {
      commitSave(res.updated);
      audioRef.current?.playReward();
      showToast(`Mission reward: +${res.rewardCoins} coins!`);
    }
  }, [commitSave, showToast]);

  const handleClaimAchievement = useCallback(
    (id: string) => {
      const res = claimAchievement(saveRef.current, id);
      if (res.rewardCoins > 0) {
        commitSave(res.updated);
        audioRef.current?.playReward();
        showToast(`Achievement reward: +${res.rewardCoins} coins!`);
      }
    },
    [commitSave, showToast]
  );

  const handleResetProgress = useCallback(() => {
    const fresh = resetSave();
    commitSave(fresh);
    monetizationService.setPrivacyConsent(Boolean(fresh.settings.personalizedAdsConsent));
    setActiveLevel(1);
    audioRef.current?.setPreferences(fresh.settings.soundEnabled, fresh.settings.musicEnabled);
    showToast('Saved progress reset.');
  }, [commitSave, showToast]);

  const handleCycleLanguage = useCallback(() => {
    const prev = saveRef.current;
    const next: SaveData = {
      ...prev,
      settings: {
        ...prev.settings,
        language: nextLanguagePreference(prev.settings.language),
      },
    };
    commitSave(next);
    audioRef.current?.playClick();
  }, [commitSave]);

  const appLanguage = useMemo(
    () =>
      resolveAppLanguage(
        save.settings.language,
        isPlaygamaPlatformActive() ? getPlaygamaLanguage() : undefined,
        typeof navigator !== 'undefined' ? navigator.language : undefined
      ),
    [save.settings.language]
  );
  const t = TRANSLATIONS[appLanguage];
  const isPlaygamaHost = isPlaygamaPlatformActive();
  const rewardedAdsAvailable = !monetizationService.isRewardedAdUnavailableOnHost();
  const reserveBottomBannerSpace =
    !monetizationService.isNativeAndroidBridge() &&
    isPlaygamaHost &&
    isPlaygamaBannerSupported() &&
    !save.monetization.adsRemoved;

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = appLanguage;
    }
  }, [appLanguage]);

  const totalStars = getTotalStars(save);
  const todayKey = getTodayKey();
  const dailyClaimable =
    canClaimDailyLogin(save, todayKey) ||
    (save.dailyMission.dateKey === todayKey &&
      !save.dailyMission.claimed &&
      save.dailyMission.progressRescues >= save.dailyMission.targetRescues);

  return (
    <div className="relative w-full h-full overflow-hidden">
      {screen === 'splash' && <SplashScreen progress={splashProgress} />}

      {screen === 'home' && (
        <HomeScreen
          save={save}
          t={t}
          totalStars={totalStars}
          dailyClaimable={dailyClaimable}
          reserveBottomBannerSpace={reserveBottomBannerSpace}
          onPlay={() => startLevel(save.highestUnlockedLevel)}
          onPlayBossRush={(bossLevel, requiresAd) => {
            if (!requiresAd) {
              startLevel(bossLevel);
              return;
            }
            if (monetizationService.isRewardedAdUnavailableOnHost()) {
              showToast(`Reach Level ${bossLevel} to unlock this boss!`);
              return;
            }
            if (!monetizationService.canShowRewardedNow()) {
              showToast(t.waitBeforeAd);
              return;
            }
            const adPromise = monetizationService.tryRewardedAd('unlock_powerup');
            if (!adPromise) {
              showToast(`Reach Level ${bossLevel} (or watch an ad in Playgama/Android) to fight this boss!`);
              return;
            }
            setIsWatchingAd(true);
            logAnalyticsEvent('ad_shown', { type: 'rewarded', placement: 'boss_rush' });
            void adPromise
              .then((res) => {
                logAnalyticsEvent('ad_closed', {
                  type: 'rewarded',
                  placement: 'boss_rush',
                  completed: res.completed,
                });
                if (res.completed) {
                  startLevel(bossLevel);
                } else {
                  showToast(res.message);
                }
              })
              .finally(() => setIsWatchingAd(false));
          }}
          onPlayEndless={startEndless}
          onOpenWorlds={() => {
            audioRef.current?.playClick();
            setScreen('worlds');
          }}
          onOpenCollection={() => {
            audioRef.current?.playClick();
            setScreen('collection');
          }}
          onOpenRewards={() => {
            audioRef.current?.playClick();
            setScreen('rewards');
          }}
          onOpenSettings={() => {
            audioRef.current?.playClick();
            setSettingsOpen(true);
          }}
          onShare={() => void handleInviteFriends()}
          onToggleSound={handleToggleSound}
          onToggleMusic={handleToggleMusic}
        />
      )}

      {screen === 'worlds' && (
        <Suspense fallback={null}>
          <WorldMapScreen
            save={save}
            reserveBottomBannerSpace={reserveBottomBannerSpace}
            onSelectLevel={startLevel}
            onBack={() => {
              audioRef.current?.playClick();
              setScreen('home');
            }}
          />
        </Suspense>
      )}

      {screen === 'collection' && (
        <Suspense fallback={null}>
          <CollectionScreen
            save={save}
            onBuyOrEquipSkin={handleBuyOrEquipSkin}
            onBack={() => {
              audioRef.current?.playClick();
              setScreen('home');
            }}
          />
        </Suspense>
      )}

      {screen === 'rewards' && (
        <Suspense fallback={null}>
          <RewardsScreen
            save={save}
            onClaimDailyLogin={handleClaimDailyLogin}
            onClaimDailyMission={handleClaimDailyMission}
            onClaimAchievement={handleClaimAchievement}
            onBack={() => {
              audioRef.current?.playClick();
              setScreen('home');
            }}
          />
        </Suspense>
      )}

      {screen === 'playing' && (
        <div
          className={`fixed inset-0 flex flex-col overflow-hidden overscroll-none touch-none select-none ${
            reserveBottomBannerSpace ? 'pb-[60px]' : ''
          }`}
        >
          <div className="relative flex-1 w-full h-full overflow-hidden overscroll-none touch-none">
            <canvas
              ref={canvasRef}
              data-testid="game-canvas"
              className="block w-full h-full cursor-crosshair touch-none"
            />
          </div>

          <GameplayHud
            hud={hud}
            coins={save.coins}
            soundEnabled={save.settings.soundEnabled}
            t={t}
            rewardedAdsAvailable={rewardedAdsAvailable}
            reserveBottomBannerSpace={reserveBottomBannerSpace}
            onPause={() => controllerRef.current?.setPhase('paused')}
            onRestart={handleRestartLevel}
            onToggleSound={handleToggleSound}
            onSwap={() => controllerRef.current?.swapBubbles()}
            onUsePowerUp={handleUsePowerUp}
            onSkipTutorial={() => controllerRef.current?.skipTutorial()}
          />

          {hud.phase === 'paused' && !pendingAd && (
            <PauseModal
              levelNumber={hud.levelNumber}
              score={hud.score}
              soundEnabled={save.settings.soundEnabled}
              musicEnabled={save.settings.musicEnabled}
              t={t}
              onToggleSound={handleToggleSound}
              onToggleMusic={handleToggleMusic}
              onResume={() => controllerRef.current?.setPhase('playing')}
              onRestart={handleRestartLevel}
              onOpenWorlds={() => void handleExitToMenu('worlds')}
              onHome={() => void handleExitToMenu('home')}
            />
          )}

          {hud.phase === 'victory' && (
            <VictoryModal
              hud={hud}
              newlyUnlockedAnimals={newlyUnlockedAnimals}
              t={t}
              rewardedAdsAvailable={rewardedAdsAvailable}
              isWatchingAd={isWatchingAd}
              onDoubleCoinsAd={handleDoubleCoinsAd}
              onShareScore={() => void handleShareScore()}
              onNextLevel={handleNextLevel}
              onReplay={handleRestartLevel}
              onOpenWorlds={() => void handleExitToMenu('worlds')}
            />
          )}

          {hud.phase === 'gameover' && (
            <GameOverModal
              hud={hud}
              isWatchingAd={isWatchingAd}
              t={t}
              rewardedAdsAvailable={rewardedAdsAvailable}
              isPlaygamaHost={isPlaygamaHost || monetizationService.isNativeAndroidBridge()}
              onWatchAdExtraMoves={handleWatchAdExtraMoves}
              onRetry={() => void handleRetryFromGameOver()}
              onOpenWorlds={() => void handleExitToMenu(hud.endlessMode ? 'home' : 'worlds')}
            />
          )}
        </div>
      )}

      {settingsOpen && (
        <Suspense fallback={null}>
          <SettingsModal
            save={save}
            t={t}
            onToggleSound={handleToggleSound}
            onToggleMusic={handleToggleMusic}
            onToggleSymbols={handleToggleSymbols}
            onCycleLanguage={handleCycleLanguage}
            onResetProgress={handleResetProgress}
            onClose={() => {
              audioRef.current?.playClick();
              setSettingsOpen(false);
            }}
          />
        </Suspense>
      )}

      {pendingAd && (
        <RewardedAdModal
          placement={pendingAd.placement}
          powerUpType={pendingAd.powerUpType}
          onComplete={handleRewardedAdComplete}
          onCancel={handleRewardedAdCancel}
        />
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 game-hud-plate rounded-2xl px-4 py-2 text-sm font-bold text-amber-950 whitespace-nowrap max-w-[92vw] truncate animate-pop-in"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
