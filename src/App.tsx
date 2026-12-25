import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CollectionScreen } from './components/CollectionScreen';
import {
  GameOverModal,
  GameplayHud,
  PauseModal,
  VictoryModal,
} from './components/GameHudOverlays';
import { RewardsScreen } from './components/RewardsScreen';
import { SettingsModal } from './components/SettingsModal';
import { HomeScreen, SplashScreen } from './components/SplashAndHome';
import { WorldMapScreen } from './components/WorldMapScreen';
import { AudioManager } from './game/audio-manager';
import { BUBBLE_SKINS, POWER_UPS } from './game/constants';
import { GameController } from './game/game';
import { monetizationService } from './game/monetization';
import {
  adjustPowerUpStock,
  canClaimDailyLogin,
  claimAchievement,
  claimDailyLoginReward,
  claimDailyMissionReward,
  getTotalStars,
  loadSave,
  persistSave,
  recordLevelVictory,
  resetSave,
} from './game/save-manager';
import {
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
    canShoot: true,
    isResolving: false,
    extraMovesAdUsed: false,
    rescuedThisLevel: [],
    mutedSfx: !save.settings.soundEnabled,
    mutedMusic: !save.settings.musicEnabled,
  };
}

export default function App() {
  const [save, setSave] = useState<SaveData>(() => loadSave());
  const saveRef = useRef(save);
  saveRef.current = save;

  const isAutoStart = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  }, []);

  const [screen, setScreen] = useState<ScreenName>(isAutoStart ? 'playing' : 'splash');
  const [splashProgress, setSplashProgress] = useState(isAutoStart ? 100 : 12);
  const [activeLevel, setActiveLevel] = useState<number>(() => loadSave().highestUnlockedLevel);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [isWatchingAd, setIsWatchingAd] = useState(false);
  const [hud, setHud] = useState<HudSnapshot>(() => createInitialHud(save));

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<GameController | null>(null);
  const audioRef = useRef<AudioManager | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  // Initialize audio manager once
  useEffect(() => {
    const audio = new AudioManager();
    audio.setPreferences(saveRef.current.settings.soundEnabled, saveRef.current.settings.musicEnabled);
    audioRef.current = audio;
    monetizationService.init();
    return () => {
      audio.dispose();
      audioRef.current = null;
    };
  }, []);

  // Splash loading bar -> Home screen transition
  useEffect(() => {
    if (screen !== 'splash') return;
    const step = window.setInterval(() => {
      setSplashProgress((p) => {
        if (p >= 100) {
          window.clearInterval(step);
          setScreen('home');
          return 100;
        }
        return p + 22;
      });
    }, 110);
    return () => window.clearInterval(step);
  }, [screen]);

  // Keep body data-state accurate across screens
  useEffect(() => {
    if (screen === 'playing') {
      document.body.dataset.state =
        hud.phase === 'victory' || hud.phase === 'gameover' ? 'gameover' : hud.phase;
    } else {
      document.body.dataset.state = 'title';
    }
  }, [screen, hud.phase]);

  // Mount & manage the decoupled GameController whenever the gameplay canvas is visible
  useEffect(() => {
    if (screen !== 'playing' || !canvasRef.current || !audioRef.current) return;

    const controller = new GameController(canvasRef.current, audioRef.current, {
      onHudUpdate: (snap) => setHud(snap),
      onVictory: (result) => {
        setSave((prev) => {
          const next = recordLevelVictory(prev, result);
          return next;
        });
      },
      onGameOver: () => {},
      onPowerUpConsumed: (type) => {
        setSave((prev) => adjustPowerUpStock(prev, type, -1, 0));
      },
    });
    controllerRef.current = controller;

    controller.loadLevel(activeLevel, {
      bestScore: saveRef.current.levelBestScores[activeLevel] ?? 0,
      skin: saveRef.current.equippedSkin,
      showSymbols: saveRef.current.settings.colorblindSymbols,
      powerUpInventory: saveRef.current.powerUps,
    });

    if (saveRef.current.settings.musicEnabled) {
      audioRef.current.startMusic();
    }

    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
  }, [screen, activeLevel]);

  // Global keyboard shortcuts (Enter/Space on Home, Escape/P during play, M mute)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (settingsOpen && k === 'escape') {
        setSettingsOpen(false);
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
        setSave((prev) => {
          const next: SaveData = {
            ...prev,
            settings: {
              ...prev.settings,
              soundEnabled: !prev.settings.soundEnabled,
            },
          };
          persistSave(next);
          audioRef.current?.setPreferences(next.settings.soundEnabled, next.settings.musicEnabled);
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, settingsOpen]);

  const startLevel = useCallback((lvlNum: number) => {
    audioRef.current?.unlock();
    audioRef.current?.playClick();
    setActiveLevel(lvlNum);
    setScreen('playing');
  }, []);

  const handleRestartLevel = useCallback(() => {
    audioRef.current?.playClick();
    controllerRef.current?.loadLevel(activeLevel, {
      bestScore: saveRef.current.levelBestScores[activeLevel] ?? 0,
      skin: saveRef.current.equippedSkin,
      showSymbols: saveRef.current.settings.colorblindSymbols,
      powerUpInventory: saveRef.current.powerUps,
    });
  }, [activeLevel]);

  const handleNextLevel = useCallback(async () => {
    audioRef.current?.playClick();
    const interstitial = await monetizationService.showInterstitialIfAllowed(
      saveRef.current.levelsClearedSinceInterstitial,
      saveRef.current.monetization.adsRemoved
    );
    if (interstitial.completed) {
      setSave((prev) => {
        const next = { ...prev, levelsClearedSinceInterstitial: 0 };
        persistSave(next);
        return next;
      });
    }
    const nextLvl = Math.min(100, activeLevel + 1);
    setActiveLevel(nextLvl);
  }, [activeLevel]);

  const handleUsePowerUp = useCallback(
    (type: PowerUpType) => {
      const ctrl = controllerRef.current;
      if (!ctrl) return;
      const currentSave = saveRef.current;
      const stock = currentSave.powerUps[type] ?? 0;
      const def = POWER_UPS.find((p) => p.id === type);
      if (!def) return;

      if (stock > 0) {
        ctrl.activatePowerUp(type);
        return;
      }

      // Buy one with coins if out of stock and player can afford it
      if (currentSave.coins >= def.coinCost) {
        const updated = adjustPowerUpStock(currentSave, type, 1, def.coinCost);
        setSave(updated);
        ctrl.syncExternalState({
          skin: updated.equippedSkin,
          showSymbols: updated.settings.colorblindSymbols,
          powerUpInventory: updated.powerUps,
          bestScore: updated.levelBestScores[activeLevel] ?? 0,
        });
        ctrl.activatePowerUp(type);
        showToast(`Bought 1 ${def.name} (-${def.coinCost} coins)`);
      } else {
        showToast('Not enough coins for this power-up.');
      }
    },
    [activeLevel, showToast]
  );

  const handleWatchAdExtraMoves = useCallback(async () => {
    setIsWatchingAd(true);
    const res = await monetizationService.showRewardedExtraMoves();
    setIsWatchingAd(false);
    if (res.completed) {
      controllerRef.current?.grantExtraMovesFromReward(5);
      showToast(res.message);
    }
  }, [showToast]);

  const handleToggleSound = useCallback(() => {
    setSave((prev) => {
      const next: SaveData = {
        ...prev,
        settings: { ...prev.settings, soundEnabled: !prev.settings.soundEnabled },
      };
      persistSave(next);
      audioRef.current?.setPreferences(next.settings.soundEnabled, next.settings.musicEnabled);
      if (next.settings.soundEnabled) audioRef.current?.playClick();
      return next;
    });
  }, []);

  const handleToggleMusic = useCallback(() => {
    setSave((prev) => {
      const next: SaveData = {
        ...prev,
        settings: { ...prev.settings, musicEnabled: !prev.settings.musicEnabled },
      };
      persistSave(next);
      audioRef.current?.unlock();
      audioRef.current?.setPreferences(next.settings.soundEnabled, next.settings.musicEnabled);
      if (next.settings.musicEnabled) audioRef.current?.startMusic();
      return next;
    });
  }, []);

  const handleToggleSymbols = useCallback(() => {
    setSave((prev) => {
      const next: SaveData = {
        ...prev,
        settings: {
          ...prev.settings,
          colorblindSymbols: !prev.settings.colorblindSymbols,
        },
      };
      persistSave(next);
      controllerRef.current?.syncExternalState({
        skin: next.equippedSkin,
        showSymbols: next.settings.colorblindSymbols,
        powerUpInventory: next.powerUps,
        bestScore: next.levelBestScores[activeLevel] ?? 0,
      });
      return next;
    });
  }, [activeLevel]);

  const handleBuyOrEquipSkin = useCallback(
    (skinId: BubbleSkinId) => {
      const def = BUBBLE_SKINS.find((s) => s.id === skinId);
      if (!def) return;
      setSave((prev) => {
        if (prev.unlockedSkins.includes(skinId)) {
          const next = { ...prev, equippedSkin: skinId };
          persistSave(next);
          audioRef.current?.playClick();
          showToast(`Equipped ${def.name}`);
          return next;
        }
        if (prev.coins < def.costCoins) {
          showToast('Collect more coins to unlock this skin.');
          return prev;
        }
        const next: SaveData = {
          ...prev,
          coins: prev.coins - def.costCoins,
          unlockedSkins: [...prev.unlockedSkins, skinId],
          equippedSkin: skinId,
        };
        persistSave(next);
        audioRef.current?.playReward();
        showToast(`Unlocked & equipped ${def.name}!`);
        return next;
      });
    },
    [showToast]
  );

  const handleClaimDailyLogin = useCallback(() => {
    const res = claimDailyLoginReward(saveRef.current);
    if (res.rewardCoins > 0) {
      setSave(res.updated);
      audioRef.current?.playReward();
      showToast(`Day ${res.streak} bonus: +${res.rewardCoins} coins!`);
    }
  }, [showToast]);

  const handleClaimDailyMission = useCallback(() => {
    const res = claimDailyMissionReward(saveRef.current);
    if (res.rewardCoins > 0) {
      setSave(res.updated);
      audioRef.current?.playReward();
      showToast(`Mission reward: +${res.rewardCoins} coins!`);
    }
  }, [showToast]);

  const handleClaimAchievement = useCallback(
    (id: string) => {
      const res = claimAchievement(saveRef.current, id);
      if (res.rewardCoins > 0) {
        setSave(res.updated);
        audioRef.current?.playReward();
        showToast(`Achievement reward: +${res.rewardCoins} coins!`);
      }
    },
    [showToast]
  );

  const handlePurchaseRemoveAds = useCallback(async () => {
    const res = await monetizationService.purchaseRemoveAds();
    if (res.completed) {
      setSave((prev) => {
        const next: SaveData = {
          ...prev,
          monetization: { ...prev.monetization, adsRemoved: true },
        };
        persistSave(next);
        return next;
      });
      audioRef.current?.playReward();
      showToast(res.message);
    }
  }, [showToast]);

  const handlePurchaseCosmeticPack = useCallback(async () => {
    const res = await monetizationService.purchaseCosmeticPack();
    if (res.completed) {
      setSave((prev) => {
        const next: SaveData = {
          ...prev,
          unlockedSkins: BUBBLE_SKINS.map((s) => s.id),
          monetization: { ...prev.monetization, premiumPackOwned: true },
        };
        persistSave(next);
        return next;
      });
      audioRef.current?.playReward();
      showToast(res.message);
    }
  }, [showToast]);

  const handleResetProgress = useCallback(() => {
    const fresh = resetSave();
    setSave(fresh);
    setActiveLevel(1);
    audioRef.current?.setPreferences(fresh.settings.soundEnabled, fresh.settings.musicEnabled);
    showToast('Saved progress reset.');
  }, [showToast]);

  const totalStars = getTotalStars(save);
  const dailyClaimable =
    canClaimDailyLogin(save) ||
    (!save.dailyMission.claimed &&
      save.dailyMission.progressRescues >= save.dailyMission.targetRescues);

  return (
    <div className="relative w-full h-full overflow-hidden">
      {screen === 'splash' && <SplashScreen progress={splashProgress} />}

      {screen === 'home' && (
        <HomeScreen
          save={save}
          totalStars={totalStars}
          dailyClaimable={dailyClaimable}
          onPlay={() => startLevel(save.highestUnlockedLevel)}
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
          onToggleSound={handleToggleSound}
          onToggleMusic={handleToggleMusic}
        />
      )}

      {screen === 'worlds' && (
        <WorldMapScreen
          save={save}
          onSelectLevel={startLevel}
          onBack={() => {
            audioRef.current?.playClick();
            setScreen('home');
          }}
        />
      )}

      {screen === 'collection' && (
        <CollectionScreen
          save={save}
          onBuyOrEquipSkin={handleBuyOrEquipSkin}
          onBack={() => {
            audioRef.current?.playClick();
            setScreen('home');
          }}
        />
      )}

      {screen === 'rewards' && (
        <RewardsScreen
          save={save}
          onClaimDailyLogin={handleClaimDailyLogin}
          onClaimDailyMission={handleClaimDailyMission}
          onClaimAchievement={handleClaimAchievement}
          onPurchaseRemoveAds={handlePurchaseRemoveAds}
          onPurchaseCosmeticPack={handlePurchaseCosmeticPack}
          onBack={() => {
            audioRef.current?.playClick();
            setScreen('home');
          }}
        />
      )}

      {screen === 'playing' && (
        <div className="fixed inset-0 flex flex-col overflow-hidden">
          <div className="relative flex-1 w-full h-full">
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
            onPause={() => controllerRef.current?.setPhase('paused')}
            onRestart={handleRestartLevel}
            onToggleSound={handleToggleSound}
            onSwap={() => controllerRef.current?.swapBubbles()}
            onUsePowerUp={handleUsePowerUp}
          />

          {hud.phase === 'paused' && (
            <PauseModal
              levelNumber={hud.levelNumber}
              score={hud.score}
              onResume={() => controllerRef.current?.setPhase('playing')}
              onRestart={handleRestartLevel}
              onOpenWorlds={() => {
                audioRef.current?.playClick();
                setScreen('worlds');
              }}
              onHome={() => {
                audioRef.current?.playClick();
                setScreen('home');
              }}
            />
          )}

          {hud.phase === 'victory' && (
            <VictoryModal
              hud={hud}
              onNextLevel={handleNextLevel}
              onReplay={handleRestartLevel}
              onOpenWorlds={() => {
                audioRef.current?.playClick();
                setScreen('worlds');
              }}
            />
          )}

          {hud.phase === 'gameover' && (
            <GameOverModal
              hud={hud}
              isWatchingAd={isWatchingAd}
              onWatchAdExtraMoves={handleWatchAdExtraMoves}
              onRetry={handleRestartLevel}
              onOpenWorlds={() => {
                audioRef.current?.playClick();
                setScreen('worlds');
              }}
            />
          )}
        </div>
      )}

      {settingsOpen && (
        <SettingsModal
          save={save}
          onToggleSound={handleToggleSound}
          onToggleMusic={handleToggleMusic}
          onToggleSymbols={handleToggleSymbols}
          onPurchaseRemoveAds={handlePurchaseRemoveAds}
          onResetProgress={handleResetProgress}
          onClose={() => {
            audioRef.current?.playClick();
            setSettingsOpen(false);
          }}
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
