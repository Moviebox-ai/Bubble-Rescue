import { useEffect, useRef } from 'react';
import {
  Coins,
  Crown,
  Home,
  Music,
  Pause,
  Play,
  RefreshCw,
  Repeat,
  Share2,
  Star,
  Volume2,
  VolumeX,
  ArrowRight,
  Video,
} from 'lucide-react';
import { ANIMALS, BUBBLE_PALETTE, POWER_UPS, spriteAssetUrl, TOTAL_LEVELS } from '../game/constants';
import { AnimalId, HudSnapshot, PowerUpType } from '../game/types';
import { Translations } from '../i18n/translations';
import { AnimalSvg } from './AnimalSvg';
import { PowerUpIcon } from './PowerUpIcons';

export function useDialogFocus() {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;

    const previouslyFocused = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    const getFocusable = () =>
      Array.from(
        panel.querySelectorAll<HTMLElement>(
          'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((element) => element.getAttribute('aria-hidden') !== 'true' && element.getClientRects().length > 0);

    const focusables = getFocusable();
    (focusables[0] ?? panel).focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const current = getFocusable();
      if (current.length === 0) {
        event.preventDefault();
        panel.focus();
        return;
      }

      const first = current[0];
      const last = current[current.length - 1];
      if (event.shiftKey && (document.activeElement === first || !panel.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !panel.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (previouslyFocused?.isConnected) previouslyFocused.focus();
    };
  }, []);

  return panelRef;
}

interface GameplayHudProps {
  hud: HudSnapshot;
  coins: number;
  soundEnabled: boolean;
  t: Translations;
  rewardedAdsAvailable?: boolean;
  reserveBottomBannerSpace?: boolean;
  onPause: () => void;
  onRestart: () => void;
  onToggleSound: () => void;
  onSwap: () => void;
  onUsePowerUp: (type: PowerUpType) => void;
  onSkipTutorial?: () => void;
}

export function GameplayHud({
  hud,
  coins,
  soundEnabled,
  t,
  rewardedAdsAvailable = true,
  reserveBottomBannerSpace = false,
  onPause,
  onRestart,
  onToggleSound,
  onSwap,
  onUsePowerUp,
  onSkipTutorial,
}: GameplayHudProps) {
  const lowMoves = !hud.endlessMode && hud.movesLeft <= 5;
  const visiblePowerUps = rewardedAdsAvailable
    ? POWER_UPS
    : POWER_UPS.filter((pu) => (hud.powerUpInventory[pu.id] ?? 0) > 0);
  return (
    <>
      {/* Top perimeter HUD bar */}
      <div
        className="pointer-events-none fixed top-0 inset-x-0 z-20 flex items-center justify-between gap-1.5 sm:gap-2 px-2 sm:px-5 sm:pt-3"
        style={{ paddingTop: 'max(0.5rem, var(--native-safe-top, 0px))' }}
      >
        {/* Left: Level, Score & live 3-Star progress bar */}
        <div className="pointer-events-auto game-hud-plate rounded-xl sm:rounded-2xl px-2 sm:px-3 py-1 sm:py-1.5 flex items-center gap-1.5 sm:gap-3 shrink-0">
          <div>
            <div className="text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-amber-900/65 leading-none">
              {hud.endlessMode ? t.endlessMode : t.lvl}
            </div>
            <div className="font-display font-bold text-sm sm:text-xl text-amber-950 leading-tight tabular-nums">
              {hud.endlessMode ? '∞' : hud.levelNumber}
            </div>
          </div>
          <div className="w-px h-6 sm:h-7 bg-amber-900/15" aria-hidden="true" />
          <div className="min-w-[46px] sm:min-w-[82px]">
            <div className="text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-amber-900/65 leading-none">
              {t.score}
            </div>
            <div
              data-testid="hud-score"
              className="font-display font-bold text-sm sm:text-xl text-amber-950 leading-tight tabular-nums"
            >
              {hud.score}
            </div>
            {!hud.endlessMode && (
              <div
                className="flex items-center gap-0.5 sm:gap-1 mt-0.5 relative"
                aria-hidden="true"
              >
                <div className="flex-1 h-1 sm:h-1.5 rounded-full bg-amber-950/15 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(100, Math.round((hud.score / Math.max(1, hud.starThresholds[2])) * 100))}%`,
                      background: 'linear-gradient(90deg, #f59e0b, #ffd43b)',
                    }}
                  />
                </div>
                <div className="flex items-center gap-0.5">
                  {hud.starThresholds.map((thr, idx) => (
                    <Star
                      key={idx}
                      className={`w-2 h-2 sm:w-2.5 sm:h-2.5 ${
                        hud.score >= thr
                          ? 'text-amber-500 fill-amber-400'
                          : 'text-amber-900/25 fill-amber-900/10'
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Center: Rescue Target + Remaining Moves (or Endless drop counter!) */}
        <div className="pointer-events-auto game-hud-plate rounded-xl sm:rounded-2xl px-2 sm:px-3 py-1 sm:py-1.5 flex items-center gap-1.5 sm:gap-3 shrink-0 relative">
          {hud.endlessMode ? (
            <div className="text-center px-1">
              <div className="text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-purple-700 leading-none">
                {t.rescued} {hud.rescuedCount}
              </div>
              <div className="font-display font-bold text-xs sm:text-base text-amber-950 leading-tight tabular-nums">
                {t.rowsDropIn(hud.rowsUntilDrop ?? 5)}
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-1 sm:gap-1.5">
                <AnimalSvg animal={hud.remainingAnimals[0] ?? 'panda'} className="w-5 h-5 sm:w-7 sm:h-7 shrink-0" happy />
                <div>
                  <div className="text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-amber-900/65 leading-none">
                    {t.save}
                  </div>
                  <div
                    data-testid="hud-rescue"
                    className="font-display font-bold text-sm sm:text-xl text-emerald-700 leading-tight tabular-nums"
                  >
                    {hud.rescuedCount}/{hud.rescueTarget}
                  </div>
                </div>
              </div>
              <div className="w-px h-6 sm:h-7 bg-amber-900/15" aria-hidden="true" />
              <div>
                <div className="text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-amber-900/65 leading-none">
                  {t.moves}
                </div>
                <div
                  data-testid="hud-moves"
                  className={`font-display font-bold text-sm sm:text-xl leading-tight tabular-nums ${
                    lowMoves ? 'text-rose-600 animate-pulse-gentle' : 'text-amber-950'
                  }`}
                >
                  {hud.movesLeft}
                </div>
              </div>
            </>
          )}
          {hud.combo >= 2 && !hud.bossName && (
            <div
              data-testid="hud-combo"
              className="absolute -bottom-3 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-display font-bold whitespace-nowrap shadow-md border border-white text-amber-950 animate-pop-in"
              style={{
                background:
                  hud.combo >= 5
                    ? 'linear-gradient(90deg, #ff70a6 0%, #ffd44d 100%)'
                    : 'linear-gradient(90deg, #ffd44d 0%, #f59e0b 100%)',
              }}
            >
              🔥 {hud.combo}x Combo
            </div>
          )}
          {hud.lastFiveWarning && hud.combo < 2 && !hud.bossName && !hud.endlessMode && (
            <div
              data-testid="hud-last-five"
              className="absolute -bottom-3.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-display font-bold whitespace-nowrap shadow-md border border-white bg-rose-600 text-white animate-pulse-gentle"
            >
              {t.lastFiveShots}
            </div>
          )}
        </div>

        {/* Skippable first-shot tutorial pill on Level 1 */}
        {hud.tutorialActive && (
          <div
            data-testid="tutorial-banner"
            className="pointer-events-auto fixed left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-950/90 border-2 border-amber-300 shadow-xl text-amber-50 text-xs font-display font-bold whitespace-nowrap"
            style={{ top: 'calc(64px + max(0px, var(--native-safe-top, 0px)))' }}
          >
            <span>{t.tutorialPrompt}</span>
            {onSkipTutorial && (
              <button
                type="button"
                data-testid="skip-tutorial-btn"
                onClick={onSkipTutorial}
                className="px-2 py-0.5 rounded-full bg-amber-400 text-amber-950 text-[10px] font-extrabold uppercase tracking-wide hover:bg-amber-300 active:scale-95"
              >
                {t.skipTutorial}
              </button>
            )}
          </div>
        )}

        {/* Right: Quick controls (always visible on 390px mobile!) */}
        <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              onToggleSound();
            }}
            aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
            className="btn-toy btn-cream w-11 h-11 min-w-[44px] min-h-[44px] sm:w-10 sm:h-10 p-0 rounded-lg sm:rounded-xl"
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 sm:w-5 sm:h-5 text-amber-900" />
            ) : (
              <VolumeX className="w-4 h-4 sm:w-5 sm:h-5 text-rose-600" />
            )}
          </button>
          <button
            type="button"
            onClick={(e) => {
              onRestart();
            }}
            aria-label="Restart level"
            className="btn-toy btn-cream w-8 h-8 sm:w-10 sm:h-10 p-0 rounded-lg sm:rounded-xl hidden sm:inline-flex"
          >
            <RefreshCw className="w-4 h-4 sm:w-5 sm:h-5 text-amber-900" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              onPause();
            }}
            aria-label="Pause game"
            className="btn-toy btn-primary-gold w-11 h-11 min-w-[44px] min-h-[44px] sm:w-10 sm:h-10 p-0 rounded-lg sm:rounded-xl"
          >
            <Pause className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>
      </div>

      {hud.bossName && hud.bossMaxHealth > 0 && (
        <div
          data-testid="boss-hp-bar"
          className={`pointer-events-none fixed left-1/2 -translate-x-1/2 z-20 w-[min(90vw,408px)] rounded-2xl px-2.5 sm:px-3 py-1.5 sm:py-2 flex items-center gap-2.5 border-2 shadow-2xl transition-all duration-200 ${
            hud.bossAbilityCharging
              ? 'border-rose-300 ring-2 ring-amber-300/90 scale-[1.025]'
              : hud.bossPhase === 3
              ? 'border-rose-400/90 ring-1 ring-rose-300/60'
              : 'border-amber-300/90'
          }`}
          style={{
            top: 'calc(54px + max(0px, var(--native-safe-top, 0px) - 8px))',
            background:
              hud.bossBarBackground ??
              'linear-gradient(180deg, rgba(46,20,92,0.96) 0%, rgba(20,10,48,0.96) 100%)',
            boxShadow: `0 10px 26px rgba(10, 4, 28, 0.55), 0 0 18px ${
              hud.bossPhase === 3 ? 'rgba(244, 63, 94, 0.42)' : `${hud.bossAccentHex ?? '#A855F7'}38`
            }, inset 0 1px 0 rgba(255,255,255,0.22)`,
          }}
          role="status"
          aria-label={`${hud.bossName}: ${hud.bossHealth} of ${hud.bossMaxHealth} health remaining`}
        >
          {/* Jewel-framed Boss Portrait Medallion */}
          <div
            className="relative w-12 h-12 sm:w-[52px] sm:h-[52px] rounded-2xl flex items-center justify-center shrink-0 overflow-hidden border-2"
            style={{
              borderColor:
                hud.bossPhase === 3
                  ? '#FB7185'
                  : hud.bossAbilityCharging
                  ? '#FDE047'
                  : hud.bossAccentHex ?? '#FBBF24',
              background: `radial-gradient(circle at 50% 30%, ${hud.bossAccentHex ?? '#A855F7'}88 0%, rgba(15, 8, 36, 0.96) 78%)`,
              boxShadow: `0 0 14px ${hud.bossAccentHex ?? '#A855F7'}66, inset 0 1px 0 rgba(255,255,255,0.38)`,
            }}
          >
            <img
              src={hud.bossPortraitUrl ?? spriteAssetUrl('bubble-king-hero.webp')}
              alt={hud.bossName}
              referrerPolicy="no-referrer"
              style={{ filter: hud.bossPortraitFilter ?? undefined }}
              className="w-full h-full object-contain scale-110 drop-shadow-[0_2px_5px_rgba(0,0,0,0.75)]"
            />
            <span
              className={`absolute bottom-0.5 right-0.5 px-1 py-px rounded text-[7px] font-black leading-none border border-white/50 shadow ${
                hud.bossPhase === 3
                  ? 'bg-rose-600 text-white animate-pulse'
                  : hud.bossPhase === 2
                  ? 'bg-amber-500 text-amber-950'
                  : 'bg-indigo-950/90 text-amber-200'
              }`}
            >
              P{hud.bossPhase}
            </span>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs font-display font-bold text-amber-50 leading-none mb-1.5">
              <span className="truncate tracking-wide drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]">
                {hud.bossIcon} {hud.bossName}
              </span>
              <span
                data-testid="boss-hp-value"
                className="tabular-nums shrink-0 text-[10px] sm:text-[11px] font-extrabold text-amber-200 bg-black/35 px-1.5 py-0.5 rounded-full border border-white/15"
              >
                {hud.bossHealth}/{hud.bossMaxHealth} HP
              </span>
            </div>

            {/* Segmented HP Bar with Phase Threshold Ticks & Glossy Sheen */}
            <div className="relative h-3 rounded-full bg-black/55 border border-white/30 overflow-hidden shadow-inner">
              <div
                className="h-full rounded-full transition-[width] duration-300 relative overflow-hidden"
                style={{
                  width: `${Math.max(0, Math.min(100, (hud.bossHealth / hud.bossMaxHealth) * 100))}%`,
                  background:
                    hud.bossPhase === 3
                      ? 'linear-gradient(90deg, #ff2e55 0%, #ff7a00 55%, #ffe66d 100%)'
                      : hud.bossBarGradient ??
                        'linear-gradient(90deg, #a855f7 0%, #ec4899 55%, #ffca1a 100%)',
                  boxShadow: 'inset 0 -2px 3px rgba(0,0,0,0.28)',
                }}
              >
                <div className="absolute inset-x-0 top-0 h-[45%] bg-white/30 rounded-t-full" />
              </div>
              {/* Phase 2 (70%) and Phase 3 (40%) threshold dividers */}
              <span
                aria-hidden="true"
                className="absolute inset-y-0 left-[40%] w-[1.5px] bg-black/55 border-r border-white/25"
              />
              <span
                aria-hidden="true"
                className="absolute inset-y-0 left-[70%] w-[1.5px] bg-black/55 border-r border-white/25"
              />
            </div>

            {/* Clean Badge Row: Weak Orb 2x + Defense Status + Phase State */}
            <div className="flex items-center justify-between gap-1.5 mt-1.5">
              <div className="flex items-center gap-1 min-w-0">
                {hud.bossWeakColor ? (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-black/40 border border-white/20 text-[8.5px] sm:text-[9.5px] font-extrabold text-amber-100 leading-none shrink-0">
                    <span
                      aria-hidden="true"
                      className="inline-block w-2.5 h-2.5 rounded-full border border-white shadow-sm shrink-0"
                      style={{
                        background: `radial-gradient(circle at 32% 30%, ${BUBBLE_PALETTE[hud.bossWeakColor].light}, ${BUBBLE_PALETTE[hud.bossWeakColor].main} 65%, ${BUBBLE_PALETTE[hud.bossWeakColor].dark})`,
                        boxShadow: `0 0 6px ${BUBBLE_PALETTE[hud.bossWeakColor].light}`,
                      }}
                    />
                    <span>2× Weak</span>
                  </span>
                ) : (
                  <span className="text-[8.5px] font-bold text-amber-100/85 truncate">
                    Hit boss to rescue!
                  </span>
                )}

                {hud.bossDefenseName && (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-cyan-950/65 border border-cyan-300/30 text-[8px] sm:text-[9px] font-bold text-cyan-100 leading-none truncate">
                    <span className="truncate">{hud.bossDefenseName}</span>
                    <span
                      data-testid="boss-defense-status"
                      className={`px-1 py-px rounded text-[7px] uppercase tracking-wider shrink-0 font-black ${
                        hud.bossDefenseReady
                          ? 'bg-emerald-500/90 text-white'
                          : 'bg-white/15 text-amber-200'
                      }`}
                    >
                      {hud.bossDefenseReady ? 'Ready' : 'CD'}
                    </span>
                  </span>
                )}
              </div>

              <span
                className={`text-[8px] sm:text-[9px] font-extrabold uppercase tracking-wider shrink-0 leading-none ${
                  hud.bossPhase === 3 ? 'text-rose-300 animate-pulse' : 'text-amber-200/85'
                }`}
              >
                {hud.bossPhase === 3 ? 'Enraged' : `Roars ${hud.bossAttacks}`}
              </span>
            </div>
          </div>

          {hud.bossAbilityCharging && hud.bossAbilityTitle && (
            <div
              data-testid="boss-ability-charge"
              className="absolute -bottom-3.5 left-3 px-2.5 py-0.5 rounded-full text-[9px] sm:text-[10px] font-display font-bold whitespace-nowrap shadow-lg border border-white text-white animate-pulse-gentle"
              style={{
                background: 'linear-gradient(90deg, #e11d48 0%, #f97316 100%)',
              }}
            >
              ⚡ {hud.bossAbilityTitle}!
            </div>
          )}
          {hud.combo >= 2 && (
            <div
              data-testid="hud-combo"
              className="absolute -bottom-3.5 right-3 px-2.5 py-0.5 rounded-full text-[9px] sm:text-[10px] font-display font-bold whitespace-nowrap shadow-lg border border-white text-amber-950 animate-pop-in"
              style={{
                background:
                  hud.combo >= 5
                    ? 'linear-gradient(90deg, #ff70a6 0%, #ffd44d 100%)'
                    : 'linear-gradient(90deg, #ffd44d 0%, #f59e0b 100%)',
              }}
            >
              🔥 {hud.combo}x Combo
            </div>
          )}
        </div>
      )}

      {hud.bossIntroActive && hud.bossName && (
        <div
          data-testid="boss-cinematic-intro"
          className="pointer-events-none fixed inset-x-0 top-[62%] -translate-y-1/2 z-30 flex justify-center px-4"
          role="status"
          aria-live="polite"
        >
          <div
            className="relative w-full max-w-sm rounded-3xl px-5 py-4 text-center border-2 shadow-2xl overflow-hidden animate-pop-in"
            style={{
              borderColor: hud.bossAccentHex ?? '#FDE047',
              background:
                hud.bossBarBackground ??
                'linear-gradient(135deg, rgba(28,16,76,0.97) 0%, rgba(12,8,38,0.97) 100%)',
              boxShadow: `0 18px 48px rgba(0,0,0,0.65), 0 0 32px ${hud.bossAccentHex ?? '#A855F7'}66`,
            }}
          >
            {/* Top accent crest line */}
            <div
              aria-hidden="true"
              className="absolute inset-x-8 top-0 h-1 rounded-b-full"
              style={{
                background: `linear-gradient(90deg, transparent, ${hud.bossAccentHex ?? '#FDE047'}, #FFFFFF, ${hud.bossAccentHex ?? '#FDE047'}, transparent)`,
              }}
            />
            <div className="flex items-center justify-center gap-3">
              <div
                className="w-14 h-14 rounded-2xl border-2 border-amber-300/90 overflow-hidden shrink-0 shadow-lg"
                style={{
                  background: `radial-gradient(circle at 50% 35%, ${hud.bossAccentHex ?? '#A855F7'}88 0%, rgba(10,6,26,0.96) 80%)`,
                }}
              >
                <img
                  src={hud.bossPortraitUrl ?? spriteAssetUrl('bubble-king-hero.webp')}
                  alt={hud.bossName}
                  referrerPolicy="no-referrer"
                  style={{ filter: hud.bossPortraitFilter ?? undefined }}
                  className="w-full h-full object-contain scale-110"
                />
              </div>
              <div className="text-left min-w-0">
                <div className="text-[9.5px] sm:text-[10.5px] font-extrabold uppercase tracking-[0.22em] text-cyan-300 mb-0.5">
                  Boss Encounter{hud.bossZone ? ` · ${hud.bossZone}` : ''}
                </div>
                <div className="font-display text-2xl sm:text-3xl font-bold leading-none text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-white to-cyan-200 truncate">
                  {hud.bossName.toUpperCase()}
                </div>
                {(hud.bossSpecialAttack || hud.bossDefenseName) && (
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    {hud.bossSpecialAttack && (
                      <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-amber-400/20 border border-amber-300/40 text-amber-100">
                        ⚡ {hud.bossSpecialAttack}
                      </span>
                    )}
                    {hud.bossDefenseName && (
                      <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-cyan-400/20 border border-cyan-300/40 text-cyan-100">
                        🛡 {hud.bossDefenseName}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Power-Up dock */}
      <div
        className="pointer-events-none fixed inset-x-0 z-20 flex flex-col items-center px-2 pb-2 sm:pb-3"
        style={{
          bottom: reserveBottomBannerSpace
            ? '60px'
            : 'calc(var(--native-banner-height, 0px) + var(--native-safe-bottom, 0px))',
        }}
      >
        <div className="pointer-events-auto max-w-full overflow-x-auto overscroll-x-contain touch-pan-x scroll-clean py-2 -my-2">
          <div role="group" aria-label="Bubble swap and power-ups" className="game-hud-plate rounded-2xl px-1.5 sm:px-2 py-1.5 flex items-center gap-1 sm:gap-2 w-max min-w-max">
          <button
            type="button"
            onClick={(e) => {
              onSwap();
            }}
            aria-label="Swap bubble"
            className="btn-toy btn-cream px-1.5 sm:px-2 py-1 sm:py-1.5 flex-col gap-0.5 rounded-xl min-w-[44px] min-h-[48px] sm:min-w-[48px] shrink-0"
          >
            <Repeat className="w-4 h-4 text-sky-700" />
            <span className="text-[8px] sm:text-[9px] font-extrabold leading-none">{t.swap}</span>
          </button>

          {visiblePowerUps.length > 0 && (
            <div className="w-px h-7 sm:h-8 bg-amber-900/15 shrink-0" aria-hidden="true" />
          )}

          {visiblePowerUps.map((pu) => {
            const stock = hud.powerUpInventory[pu.id] ?? 0;
            const isUnlocked = hud.unlockedPowerUps.includes(pu.id);
            const needsAd = (!isUnlocked || stock === 0) && rewardedAdsAvailable;
            const isSelected = hud.activeSpecial === pu.id;
            const shortLabel =
              pu.id === 'extra_moves'
                ? '+5'
                : pu.id === 'aim_booster'
                ? 'Aim'
                : pu.id === 'lightning'
                ? 'Bolt'
                : pu.name;
            return (
              <button
                key={pu.id}
                type="button"
                onClick={(e) => {
                  onUsePowerUp(pu.id);
                }}
                title={
                  !isUnlocked
                    ? `${pu.name}: Watch a rewarded ad to unlock [${pu.keyHint}]`
                    : stock > 0
                    ? `${pu.name}: ${pu.shortDesc} [${pu.keyHint}]`
                    : `${pu.name}: Watch a rewarded ad for +1 free [${pu.keyHint}]`
                }
                aria-pressed={
                  pu.id === 'rainbow' || pu.id === 'bomb' || pu.id === 'lightning' || pu.id === 'fire'
                    ? isSelected
                    : undefined
                }
                aria-label={
                  !isUnlocked
                    ? `${pu.name} power-up locked, watch rewarded ad to unlock`
                    : stock > 0
                    ? `${pu.name} power-up, ${stock} owned`
                    : `${pu.name} power-up empty, watch rewarded ad to refill`
                }
                className={`btn-toy px-1 sm:px-2 py-1 flex-col gap-0.5 rounded-xl min-w-[44px] min-h-[48px] sm:min-w-[58px] relative shrink-0 ${
                  isSelected
                    ? 'btn-primary-gold ring-2 ring-amber-300'
                    : !isUnlocked
                    ? 'btn-cream opacity-90'
                    : 'btn-cream'
                }`}
              >
                <div className={!isUnlocked ? 'opacity-65' : ''}>
                  <PowerUpIcon type={pu.id} className="w-5 h-5 sm:w-7 sm:h-7" />
                </div>
                <span className="text-[8px] sm:text-[9px] font-extrabold leading-none whitespace-nowrap">
                  <span className="sm:hidden">{shortLabel}</span>
                  <span className="hidden sm:inline">{pu.name}</span>
                </span>
                <span
                  className={`absolute -top-1.5 -right-1 min-w-[16px] sm:min-w-[20px] h-[16px] sm:h-[18px] px-0.5 sm:px-1 rounded-full text-[8px] sm:text-[9px] font-extrabold flex items-center justify-center border border-white tabular-nums ${
                    !isUnlocked
                      ? 'bg-rose-600 text-white'
                      : stock > 0
                      ? 'bg-emerald-600 text-white'
                      : 'bg-sky-600 text-white'
                  }`}
                >
                  {needsAd ? t.adBadge : stock}
                </span>
              </button>
            );
          })}
          </div>
        </div>
        {hud.aimBoosterShots > 0 && (
          <div className="mt-1 text-xs font-bold text-amber-50 text-stroke-dark">
            {t.extendedAimShots(hud.aimBoosterShots)}
          </div>
        )}
      </div>
    </>
  );
}

interface PauseModalProps {
  levelNumber: number;
  score: number;
  soundEnabled: boolean;
  musicEnabled: boolean;
  t: Translations;
  onToggleSound: () => void;
  onToggleMusic: () => void;
  onResume: () => void;
  onRestart: () => void;
  onOpenWorlds: () => void;
  onHome: () => void;
}

export function PauseModal({
  levelNumber,
  score,
  soundEnabled,
  musicEnabled,
  t,
  onToggleSound,
  onToggleMusic,
  onResume,
  onRestart,
  onOpenWorlds,
  onHome,
}: PauseModalProps) {
  const dialogPanelRef = useDialogFocus();

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
    >
      <div ref={dialogPanelRef} tabIndex={-1} className="game-panel w-full max-w-xs p-6 text-center animate-pop-in space-y-4">
        <h2 id="pause-title" className="font-display text-3xl font-bold text-amber-950">
          {t.paused}
        </h2>
        <div className="text-sm font-bold text-amber-900/75 tabular-nums">
          {t.lvl} {levelNumber} · {t.score} {score}
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Mute sound effects' : 'Unmute sound effects'}
            className={`btn-toy py-2 text-xs ${
              soundEnabled ? 'btn-primary-green' : 'btn-cream'
            }`}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            SFX {soundEnabled ? t.on : t.off}
          </button>
          <button
            type="button"
            onClick={onToggleMusic}
            aria-label={musicEnabled ? 'Mute background music' : 'Unmute background music'}
            className={`btn-toy py-2 text-xs ${
              musicEnabled ? 'btn-primary-sky' : 'btn-primary-coral'
            }`}
          >
            <Music className="w-4 h-4" />
            Music {musicEnabled ? t.on : t.off}
          </button>
        </div>
        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="btn-toy btn-primary-green w-full py-3 text-lg"
          >
            <Play className="w-5 h-5 fill-current" />
            {t.resume}
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="btn-toy btn-primary-gold w-full py-2.5 text-base"
          >
            <RefreshCw className="w-4 h-4" />
            {t.restart}
          </button>
          <button
            type="button"
            onClick={onOpenWorlds}
            className="btn-toy btn-primary-sky w-full py-2.5 text-base"
          >
            {t.worldMap}
          </button>
          <button
            type="button"
            onClick={onHome}
            className="btn-toy btn-cream w-full py-2.5 text-base"
          >
            <Home className="w-4 h-4" />
            {t.home}
          </button>
        </div>
      </div>
    </div>
  );
}

const VICTORY_CONFETTI = [
  { left: '8%', color: '#FACC15', delay: '0s' },
  { left: '16%', color: '#F43F5E', delay: '0.12s' },
  { left: '25%', color: '#38BDF8', delay: '0.06s' },
  { left: '34%', color: '#4ADE80', delay: '0.2s' },
  { left: '44%', color: '#C084FC', delay: '0.04s' },
  { left: '54%', color: '#FB923C', delay: '0.16s' },
  { left: '63%', color: '#FACC15', delay: '0.1s' },
  { left: '72%', color: '#F472B6', delay: '0.22s' },
  { left: '82%', color: '#38BDF8', delay: '0.08s' },
  { left: '91%', color: '#4ADE80', delay: '0.14s' },
  { left: '20%', color: '#FDE047', delay: '0.28s' },
  { left: '77%', color: '#FB7185', delay: '0.3s' },
];

interface VictoryModalProps {
  hud: HudSnapshot;
  newlyUnlockedAnimals?: AnimalId[];
  t: Translations;
  rewardedAdsAvailable?: boolean;
  isWatchingAd?: boolean;
  onDoubleCoinsAd?: () => void;
  onShareScore?: () => void;
  onNextLevel: () => void;
  onReplay: () => void;
  onOpenWorlds: () => void;
}

export function VictoryModal({
  hud,
  newlyUnlockedAnimals = [],
  t,
  rewardedAdsAvailable = true,
  isWatchingAd = false,
  onDoubleCoinsAd,
  onShareScore,
  onNextLevel,
  onReplay,
  onOpenWorlds,
}: VictoryModalProps) {
  const uniqueRescued = Array.from(new Set(hud.rescuedThisLevel)).slice(0, 5);
  const hasNext = hud.levelNumber < TOTAL_LEVELS;

  const dialogPanelRef = useDialogFocus();

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/52 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="victory-title"
    >
      <div
        ref={dialogPanelRef}
        tabIndex={-1}
        className="relative overflow-hidden game-panel w-full max-w-sm p-5 sm:p-6 text-center animate-pop-in space-y-3.5"
      >
        {/* Lightweight CSS Confetti Burst */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-2 overflow-visible" aria-hidden="true">
          {VICTORY_CONFETTI.map((c, idx) => (
            <span
              key={idx}
              className="absolute top-0 w-2.5 h-2.5 rounded-sm animate-confetti-fall"
              style={{
                left: c.left,
                backgroundColor: c.color,
                animationDelay: c.delay,
              }}
            />
          ))}
        </div>

        <div className="relative z-10 space-y-1">
          {hud.isNewBest && (
            <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-400 to-yellow-300 border border-amber-600/30 text-[10px] font-extrabold uppercase tracking-wider text-amber-950 shadow-sm">
              <Crown className="w-3 h-3 fill-amber-700 text-amber-800" />
              {t.newBest}
            </div>
          )}
          <h2 id="victory-title" className="font-display text-3xl font-bold text-emerald-700">
            {hud.bossMaxHealth > 0 ? t.bossDefeated : t.victory}
          </h2>
        </div>

        {/* 3-star rating with staggered pop-in and warm rotating golden sunburst halo */}
        <div className="relative z-10 flex items-center justify-center gap-2 py-1.5" aria-label={`${hud.starsEarned} of 3 stars`}>
          <div
            className="absolute w-36 h-36 rounded-full opacity-35 pointer-events-none animate-sunburst-spin"
            aria-hidden="true"
            style={{
              background:
                'repeating-conic-gradient(from 0deg, #ffd43b 0deg 15deg, transparent 15deg 30deg)',
              maskImage: 'radial-gradient(circle, black 10%, transparent 72%)',
              WebkitMaskImage: 'radial-gradient(circle, black 10%, transparent 72%)',
            }}
          />
          {[1, 2, 3].map((s) => (
            <Star
              key={s}
              style={{ animationDelay: `${(s - 1) * 140}ms` }}
              className={`relative z-10 w-12 h-12 transition-transform ${
                s === 2 ? '-mt-3 w-14 h-14' : ''
              } ${
                s <= hud.starsEarned
                  ? 'text-amber-500 fill-amber-400 drop-shadow-md animate-star-pop'
                  : 'text-amber-900/20 fill-amber-900/10'
              }`}
            />
          ))}
        </div>

        {/* Happy rescued animals celebration */}
        {uniqueRescued.length > 0 && (
          <div className="relative z-10 flex items-center justify-center gap-2 py-0.5" aria-label="Rescued friends">
            {uniqueRescued.map((a, idx) => (
              <div
                key={a}
                className="w-11 h-11 rounded-full bg-amber-50 border-2 border-amber-300 flex items-center justify-center animate-animal-bounce"
                style={{ animationDelay: `${idx * 0.14}s` }}
              >
                <AnimalSvg animal={a} className="w-9 h-9" happy />
              </div>
            ))}
          </div>
        )}

        {/* New cute animal unlocked on level-up celebration */}
        {newlyUnlockedAnimals.length > 0 && (
          <div
            className="relative z-10 rounded-2xl bg-amber-50 border-2 border-amber-400 px-3 py-2 flex items-center justify-center gap-3 shadow-sm"
            aria-label="New friend unlocked"
          >
            <div className="flex -space-x-2">
              {newlyUnlockedAnimals.slice(0, 3).map((id) => (
                <div
                  key={id}
                  className="w-10 h-10 rounded-full bg-white border-2 border-amber-400 flex items-center justify-center animate-animal-bounce"
                >
                  <AnimalSvg animal={id} className="w-8 h-8" happy />
                </div>
              ))}
            </div>
            <div className="text-left">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-700">
                {t.newFriendUnlocked}
              </div>
              <div className="font-display text-sm font-bold text-amber-950">
                {newlyUnlockedAnimals
                  .map((id) => ANIMALS.find((a) => a.id === id)?.name ?? id)
                  .join(', ')}
              </div>
            </div>
          </div>
        )}

        {/* Score & Rewards summary */}
        <div className="relative z-10 grid grid-cols-3 gap-2 text-center bg-white/80 rounded-2xl p-2.5 border border-amber-200">
          <div>
            <div className="text-[10px] font-extrabold uppercase text-amber-900/60">Score</div>
            <div className="font-display text-lg font-bold text-amber-950 tabular-nums">
              {hud.score}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-extrabold uppercase text-amber-900/60">Best</div>
            <div className="font-display text-lg font-bold text-amber-950 tabular-nums">
              {hud.bestScore}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-extrabold uppercase text-amber-900/60">Reward</div>
            <div className="font-display text-lg font-bold text-amber-600 tabular-nums flex items-center justify-center gap-0.5">
              <Coins className="w-4 h-4" />+{hud.doubleCoinsAdUsed ? hud.rewardCoinsEarned * 2 : hud.rewardCoinsEarned}
            </div>
          </div>
        </div>

        <div className="relative z-10 flex flex-col gap-2">
          {/* High-converting ethical Rewarded Ad: 2× Coins */}
          {onDoubleCoinsAd && rewardedAdsAvailable && !hud.doubleCoinsAdUsed && hud.rewardCoinsEarned > 0 && (
            <button
              type="button"
              disabled={isWatchingAd}
              onClick={onDoubleCoinsAd}
              className="btn-toy btn-primary-gold w-full py-2.5 text-sm sm:text-base"
            >
              <Video className="w-4 h-4" />
              {isWatchingAd ? t.grantingMoves : t.doubleCoinsAd(hud.rewardCoinsEarned)}
            </button>
          )}
          {hud.doubleCoinsAdUsed && (
            <div className="text-xs font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl py-1">
              ✓ {t.doubleCoinsClaimed}
            </div>
          )}

          {hasNext ? (
            <button
              type="button"
              data-start="true"
              onClick={onNextLevel}
              className="btn-toy btn-primary-green w-full py-3 text-lg"
            >
              {t.nextLevel} {hud.levelNumber + 1}
              <ArrowRight className="w-5 h-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenWorlds}
              className="btn-toy btn-primary-green w-full py-3 text-lg"
            >
              {t.backToWorlds}
            </button>
          )}

          <div className={`grid gap-2 ${onShareScore ? 'grid-cols-3' : 'grid-cols-2'}`}>
            <button
              type="button"
              onClick={onReplay}
              className="btn-toy btn-cream py-2 text-xs sm:text-sm whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              {t.replay}
            </button>
            {onShareScore && (
              <button
                type="button"
                data-testid="victory-share-btn"
                onClick={onShareScore}
                className="btn-toy py-2 text-xs sm:text-sm text-white whitespace-nowrap border-2 border-fuchsia-200/80"
                style={{
                  background: 'linear-gradient(180deg, #a855f7 0%, #db2777 100%)',
                  boxShadow: '0 3px 0 #701a75',
                }}
              >
                <Share2 className="w-3.5 h-3.5" />
                {t.shareScore}
              </button>
            )}
            <button
              type="button"
              onClick={onOpenWorlds}
              className="btn-toy btn-primary-sky py-2 text-xs sm:text-sm whitespace-nowrap"
            >
              {t.worldMap}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface GameOverModalProps {
  hud: HudSnapshot;
  isWatchingAd: boolean;
  t: Translations;
  rewardedAdsAvailable?: boolean;
  isPlaygamaHost?: boolean;
  onWatchAdExtraMoves: () => void;
  onRetry: () => void;
  onOpenWorlds: () => void;
}

export function GameOverModal({
  hud,
  isWatchingAd,
  t,
  rewardedAdsAvailable = true,
  isPlaygamaHost = false,
  onWatchAdExtraMoves,
  onRetry,
  onOpenWorlds,
}: GameOverModalProps) {
  const dialogPanelRef = useDialogFocus();

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/55"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-title"
    >
      <div ref={dialogPanelRef} tabIndex={-1} className="game-panel w-full max-w-sm p-6 text-center animate-pop-in space-y-4">
        <h2 id="gameover-title" className="font-display text-3xl font-bold text-rose-600">
          {hud.endlessMode ? t.gameOverTitle : t.outOfMoves}
        </h2>
        <p className="text-sm font-semibold text-amber-900/80">
          {hud.endlessMode ? `${t.endlessBest}: ${hud.bestScore}` : t.outOfMovesBody}
        </p>

        <div className="grid grid-cols-2 gap-2 text-center bg-white/80 rounded-2xl p-3 border border-amber-200">
          <div>
            <div className="text-[10px] font-extrabold uppercase text-amber-900/60">{t.rescued}</div>
            <div className="font-display text-xl font-bold text-emerald-700 tabular-nums">
              {hud.endlessMode ? hud.rescuedCount : `${hud.rescuedCount}/${hud.rescueTarget}`}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-extrabold uppercase text-amber-900/60">{t.score}</div>
            <div className="font-display text-xl font-bold text-amber-950 tabular-nums">
              {hud.score}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          {!hud.endlessMode && (hud.winStreak ?? 0) >= 2 && !hud.extraMovesAdUsed && (
            <div className="inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-amber-500 to-rose-500 border border-yellow-200 text-white font-display font-bold text-xs shadow">
              🔥 {t.saveStreak(hud.winStreak ?? 0)}
            </div>
          )}
          {!hud.endlessMode && !hud.extraMovesAdUsed && rewardedAdsAvailable && (
            <button
              type="button"
              disabled={isWatchingAd}
              onClick={onWatchAdExtraMoves}
              className="btn-toy btn-primary-gold w-full py-3 text-base"
            >
              <Video className="w-5 h-5" />
              {isWatchingAd
                ? t.grantingMoves
                : isPlaygamaHost
                ? t.extraMovesAd
                : t.extraMovesAdDemo}
            </button>
          )}
          <button
            type="button"
            data-start="true"
            onClick={onRetry}
            className="btn-toy btn-primary-green w-full py-3 text-lg"
          >
            <RefreshCw className="w-5 h-5" />
            {t.retryLevel}
          </button>
          <button
            type="button"
            onClick={onOpenWorlds}
            className="btn-toy btn-cream w-full py-2.5 text-sm"
          >
            {hud.endlessMode ? t.home : t.worldMap}
          </button>
        </div>

        {!hud.endlessMode && !hud.extraMovesAdUsed && rewardedAdsAvailable && !isPlaygamaHost && (
          <p className="text-[11px] text-amber-900/60">
            {t.adStubNote}
          </p>
        )}
      </div>
    </div>
  );
}
