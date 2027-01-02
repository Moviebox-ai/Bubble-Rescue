import {
  Flame,
  Gift,
  Map,
  Music,
  Play,
  Settings,
  Share2,
  Swords,
  Volume2,
  VolumeX,
  X,
  Heart,
  Infinity as InfinityIcon,
  Coins,
  Star,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { DEFAULT_DEVELOPER_NAME, subscribeDeveloperCredit } from '../firebase';
import { BOSS_ROSTER_100 } from '../game/boss-roster';
import { WORLDS } from '../game/constants';
import { SaveData } from '../game/types';
import { Translations } from '../i18n/translations';
import { AnimalSvg } from './AnimalSvg';
import {
  BubbleRescueAdventureBanner,
  GUBLOO_ASSETS,
  GublooLogo,
} from './GublooBrand';

function useDeveloperCredit(): string {
  const [name, setName] = useState(DEFAULT_DEVELOPER_NAME);
  useEffect(() => subscribeDeveloperCredit(setName), []);
  return name;
}

function DeveloperSignature({ name, className = '' }: { name: string; className?: string }) {
  return (
    <div
      className={`flex items-center justify-center gap-2.5 select-none ${className}`}
      style={{
        filter: 'drop-shadow(0 2px 3px rgba(32, 16, 4, 0.92)) drop-shadow(0 0 10px rgba(251, 191, 36, 0.42))',
      }}
    >
      <span className="w-6 sm:w-9 h-[1.5px] rounded-full bg-gradient-to-r from-transparent via-amber-300/90 to-amber-100" />
      <p className="font-display text-[11px] sm:text-xs font-bold tracking-[0.26em] uppercase flex items-baseline gap-1.5">
        <span className="text-[#FFF3C4]/95">Developer</span>
        <span
          className="font-extrabold tracking-[0.28em] bg-gradient-to-b from-[#FFFDF2] via-[#FFD54F] to-[#D97706] bg-clip-text text-transparent"
        >
          {name}
        </span>
      </p>
      <span className="w-6 sm:w-9 h-[1.5px] rounded-full bg-gradient-to-l from-transparent via-amber-300/90 to-amber-100" />
    </div>
  );
}

interface SplashScreenProps {
  progress: number;
}

export function SplashScreen({ progress }: SplashScreenProps) {
  const forest = WORLDS[0];
  const developerName = useDeveloperCredit();
  return (
    <div
      className="fixed inset-0 flex flex-col items-center justify-center p-6 overflow-hidden bg-[#1e513f]"
      style={{
        backgroundImage: `url(${forest.backgroundUrl})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 44%, rgba(255,252,238,0.08) 0%, rgba(16,44,30,0.46) 100%)',
        }}
      />

      <div className="relative z-10 flex flex-col items-center text-center max-w-md w-full animate-pop-in">
        {/* Game name alone */}
        <div className="animate-float-slow">
          <GublooLogo
            variant="game"
            showSubtitle={false}
            showTagline={false}
            className="w-[300px] sm:w-[390px] drop-shadow-xl"
          />
        </div>

        {/* Premium metallic gold developer credit directly under GUBLOO */}
        <DeveloperSignature name={developerName} className="-mt-1 mb-1.5" />

        {/* Separately animated Bubble Rescue Adventure banner */}
        <BubbleRescueAdventureBanner className="mt-1" />

        <p
          className="font-display text-sm sm:text-base font-bold tracking-[0.2em] text-[#FFFDF2] mt-3 mb-5 uppercase"
          style={{
            textShadow: '0 2px 0 #3A2111, 1px 0 0 #3A2111, -1px 0 0 #3A2111',
          }}
        >
          Pop. Play. Rescue!
        </p>

        {/* Emerald-Gold-Sky loading progress bar matching game UI */}
        <div className="w-60 sm:w-64 h-4 rounded-full bg-amber-950/60 border-2 border-amber-100/85 overflow-hidden shadow-inner">
          <div
            className="h-full rounded-full transition-all duration-150"
            style={{
              width: `${Math.min(100, Math.round(progress))}%`,
              background: 'linear-gradient(90deg, #26CE67 0%, #FFCA1A 55%, #249EFF 100%)',
            }}
          />
        </div>
        <span className="mt-2 font-display text-xs tracking-[0.2em] text-amber-50/90 uppercase drop-shadow">
          Loading Adventure…
        </span>
      </div>
    </div>
  );
}

interface HomeScreenProps {
  save: SaveData;
  t: Translations;
  totalStars: number;
  dailyClaimable: boolean;
  reserveBottomBannerSpace?: boolean;
  onPlay: () => void;
  onPlayBossRush?: (bossLevel: number, requiresAd?: boolean) => void;
  onPlayEndless?: () => void;
  onOpenWorlds: () => void;
  onOpenCollection: () => void;
  onOpenRewards: () => void;
  onOpenSettings: () => void;
  onShare?: () => void;
  onToggleSound: () => void;
  onToggleMusic: () => void;
}

export function HomeScreen({
  save,
  t,
  totalStars,
  dailyClaimable,
  reserveBottomBannerSpace = false,
  onPlay,
  onPlayBossRush,
  onPlayEndless,
  onOpenWorlds,
  onOpenCollection,
  onOpenRewards,
  onOpenSettings,
  onShare,
  onToggleSound,
  onToggleMusic,
}: HomeScreenProps) {
  const forest = WORLDS[0];
  const developerName = useDeveloperCredit();
  const [bossPickerOpen, setBossPickerOpen] = useState(false);
  const streakCount = save.winStreak ?? 0;
  const featuredBosses = BOSS_ROSTER_100.slice(0, 10);

  return (
    <div
      className="fixed inset-0 flex flex-col overflow-hidden bg-[#1e513f]"
      style={{
        backgroundImage: `url(${forest.backgroundUrl})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {/* Gentle warm vignette matching sunlit forest clearing */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(255,252,240,0.06) 0%, rgba(16,44,30,0.38) 100%)',
        }}
      />

      {/* Ambient floating game-colored bubbles */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        {[
          { left: '7%', top: '18%', size: 58, color: 'rgba(244,67,83,0.52)', delay: '0s' },
          { left: '84%', top: '20%', size: 68, color: 'rgba(36,158,255,0.52)', delay: '0.8s' },
          { left: '14%', top: '66%', size: 46, color: 'rgba(255,202,26,0.52)', delay: '1.5s' },
          { left: '80%', top: '68%', size: 54, color: 'rgba(157,91,255,0.48)', delay: '2.1s' },
        ].map((b, i) => (
          <div
            key={i}
            className="hidden sm:block absolute rounded-full border-2 border-white/60 animate-float-slow"
            style={{
              left: b.left,
              top: b.top,
              width: b.size,
              height: b.size,
              background: `radial-gradient(circle at 30% 28%, rgba(255,255,255,0.85), ${b.color})`,
              animationDelay: b.delay,
              boxShadow: 'inset 0 -6px 12px rgba(0,0,0,0.12)',
            }}
          />
        ))}
      </div>

      {/* Top utility row */}
      <div
        className="relative z-10 flex items-center justify-between px-4 sm:px-6"
        style={{ paddingTop: 'max(1rem, var(--native-safe-top, 0px))' }}
      >
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="game-hud-plate rounded-2xl px-3 py-1.5 flex items-center gap-1.5">
            <Coins className="w-4 h-4 text-amber-600" aria-hidden="true" />
            <span className="font-display font-bold text-sm sm:text-base tabular-nums text-amber-950">
              {save.coins}
            </span>
          </div>
          <div className="game-hud-plate rounded-2xl px-3 py-1.5 flex items-center gap-1.5">
            <Star className="w-4 h-4 text-amber-500 fill-amber-400" aria-hidden="true" />
            <span className="font-display font-bold text-sm sm:text-base tabular-nums text-amber-950">
              {totalStars}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={save.settings.soundEnabled ? 'Mute sound effects' : 'Unmute sound effects'}
            className="btn-toy btn-cream w-10 h-10 sm:w-11 sm:h-11 rounded-xl p-0"
          >
            {save.settings.soundEnabled ? (
              <Volume2 className="w-5 h-5 text-amber-900" />
            ) : (
              <VolumeX className="w-5 h-5 text-rose-600" />
            )}
          </button>
          <button
            type="button"
            onClick={onToggleMusic}
            aria-label={save.settings.musicEnabled ? 'Mute background music' : 'Unmute background music'}
            className={`btn-toy w-10 h-10 sm:w-11 sm:h-11 rounded-xl p-0 ${
              save.settings.musicEnabled ? 'btn-cream' : 'btn-primary-coral'
            }`}
          >
            <Music className="w-5 h-5" />
          </button>
          {onShare && (
            <button
              type="button"
              data-testid="home-share-btn"
              onClick={onShare}
              aria-label={t.inviteFriends}
              className="btn-toy btn-primary-sky w-10 h-10 sm:w-11 sm:h-11 rounded-xl p-0"
            >
              <Share2 className="w-5 h-5" />
            </button>
          )}
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open settings"
            className="btn-toy btn-cream w-10 h-10 sm:w-11 sm:h-11 rounded-xl p-0"
          >
            <Settings className="w-5 h-5 text-amber-900" />
          </button>
        </div>
      </div>

      {/* Main focal centerpiece */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-5 pb-4 gap-4">
        <div className="flex flex-col items-center text-center">
          {/* Pure game name GUBLOO — floating separately */}
          <div className="animate-float-slow">
            <GublooLogo
              variant="game"
              showSubtitle={false}
              showTagline={false}
              className="w-[300px] sm:w-[430px] drop-shadow-xl"
            />
          </div>

          {/* Premium metallic gold developer credit directly under GUBLOO */}
          <DeveloperSignature name={developerName} className="-mt-1 mb-1.5" />

          {/* Separately animated Bubble Rescue Adventure banner */}
          <BubbleRescueAdventureBanner className="mt-1" />

          <p
            className="font-display text-xs sm:text-sm font-bold tracking-[0.22em] text-[#FFFDF2] mt-2 uppercase"
            style={{
              textShadow: '0 2px 0 #3A2111, 1px 0 0 #3A2111, -1px 0 0 #3A2111',
            }}
          >
            Pop. Play. Rescue!
          </p>

          {/* Warm sunlit animal trio with crowned mascot */}
          <div className="flex items-center justify-center gap-3 mt-3" aria-hidden="true">
            <div
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-white/90 border-2 border-white shadow-md flex items-center justify-center animate-animal-bounce"
              style={{ animationDelay: '0s' }}
            >
              <AnimalSvg animal="panda" className="w-10 h-10 sm:w-12 sm:h-12" happy />
            </div>
            <div
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-full overflow-hidden border-[3px] border-amber-300 shadow-lg animate-animal-bounce bg-white/90"
              style={{ animationDelay: '0.22s' }}
            >
              <img
                src={GUBLOO_ASSETS.socialAvatar}
                alt=""
                className="w-full h-full object-cover scale-[1.06]"
              />
            </div>
            <div
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-white/90 border-2 border-white shadow-md flex items-center justify-center animate-animal-bounce"
              style={{ animationDelay: '0.45s' }}
            >
              <AnimalSvg animal="rabbit" className="w-10 h-10 sm:w-12 sm:h-12" happy />
            </div>
          </div>
        </div>

        {/* Primary Play action + Boss Rush + compact 3-button menu */}
        <div className="flex flex-col items-center gap-2.5 w-full max-w-xs">
          {streakCount >= 2 && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-amber-500 to-rose-500 border-2 border-yellow-200 shadow-lg text-white font-display font-bold text-xs tracking-wide animate-pulse-gentle">
              <Flame className="w-3.5 h-3.5 fill-yellow-200 text-yellow-100" />
              {t.streakBadge(streakCount)}
            </div>
          )}

          <button
            type="button"
            data-start="true"
            onClick={onPlay}
            className="btn-toy btn-primary-green w-full py-3.5 px-8 text-2xl rounded-2xl whitespace-nowrap"
          >
            <Play className="w-6 h-6 fill-current" aria-hidden="true" />
            {t.playLevel(save.highestUnlockedLevel)}
          </button>

          {(onPlayBossRush || onPlayEndless) && (
            <div className={`grid gap-2 w-full ${onPlayBossRush && onPlayEndless ? 'grid-cols-2' : 'grid-cols-1'}`}>
              {onPlayBossRush && (
                <button
                  type="button"
                  data-testid="boss-rush-btn"
                  onClick={() => setBossPickerOpen(true)}
                  className="btn-toy w-full py-2.5 px-3 rounded-xl text-xs sm:text-sm font-display font-bold text-white whitespace-nowrap border-2 border-amber-200/80 shadow-lg"
                  style={{
                    background: 'linear-gradient(180deg, #9333ea 0%, #c026d3 55%, #db2777 100%)',
                    boxShadow: '0 4px 0 #581c87, 0 8px 18px rgba(88, 28, 135, 0.45)',
                  }}
                >
                  <Swords className="w-4 h-4" aria-hidden="true" />
                  {t.bossRush}
                </button>
              )}
              {onPlayEndless && (
                <button
                  type="button"
                  data-testid="endless-mode-btn"
                  onClick={onPlayEndless}
                  className="btn-toy w-full py-2.5 px-3 rounded-xl text-xs sm:text-sm font-display font-bold text-white whitespace-nowrap border-2 border-cyan-200/80 shadow-lg"
                  style={{
                    background: 'linear-gradient(180deg, #0284c7 0%, #0ea5e9 55%, #06b6d4 100%)',
                    boxShadow: '0 4px 0 #075985, 0 8px 18px rgba(2, 132, 199, 0.4)',
                  }}
                >
                  <InfinityIcon className="w-4 h-4" aria-hidden="true" />
                  {t.endlessMode}
                </button>
              )}
            </div>
          )}

          <div className="grid grid-cols-3 gap-2.5 w-full">
            <button
              type="button"
              onClick={onOpenWorlds}
              className="btn-toy btn-primary-sky flex-col py-2.5 px-2 text-xs sm:text-sm gap-1 whitespace-nowrap"
            >
              <Map className="w-5 h-5" aria-hidden="true" />
              {t.worlds}
            </button>
            <button
              type="button"
              onClick={onOpenCollection}
              className="btn-toy btn-cream flex-col py-2.5 px-2 text-xs sm:text-sm gap-1 whitespace-nowrap"
            >
              <Heart className="w-5 h-5 text-rose-500 fill-rose-400" aria-hidden="true" />
              {t.friends}
            </button>
            <button
              type="button"
              onClick={onOpenRewards}
              className="btn-toy btn-primary-gold flex-col py-2.5 px-2 text-xs sm:text-sm gap-1 whitespace-nowrap relative"
            >
              <Gift className="w-5 h-5" aria-hidden="true" />
              {t.rewards}
              {dailyClaimable && (
                <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-rose-500 border-2 border-white text-[10px] text-white font-bold flex items-center justify-center">
                  !
                </span>
              )}
            </button>
          </div>
        </div>
      </main>

      {/* Boss Rush Picker Modal */}
      {bossPickerOpen && onPlayBossRush && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={t.chooseBoss}
          onClick={() => setBossPickerOpen(false)}
        >
          <div
            className="w-full max-w-md max-h-[82vh] flex flex-col rounded-3xl border-2 border-amber-300/90 shadow-2xl overflow-hidden"
            style={{
              background: 'linear-gradient(180deg, #2e1065 0%, #1e1b4b 100%)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/15">
              <div className="flex items-center gap-2 text-amber-200 font-display font-bold text-lg">
                <Swords className="w-5 h-5" />
                {t.chooseBoss}
              </div>
              <button
                type="button"
                onClick={() => setBossPickerOpen(false)}
                aria-label="Close boss picker"
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5 p-3 overflow-y-auto">
              {featuredBosses.map((boss) => {
                const locked = boss.level > 10 && save.highestUnlockedLevel < boss.level;
                return (
                  <button
                    key={boss.id}
                    type="button"
                    onClick={() => {
                      setBossPickerOpen(false);
                      onPlayBossRush(boss.level, locked);
                    }}
                    className="relative flex flex-col items-center gap-1 p-2.5 rounded-2xl border transition hover:scale-[1.03] active:scale-95 text-center"
                    style={{
                      background: locked ? 'rgba(15, 23, 42, 0.55)' : 'rgba(255,255,255,0.08)',
                      borderColor: `${boss.accentHex}99`,
                    }}
                  >
                    {locked && (
                      <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-full bg-rose-500 border border-white text-[9px] font-extrabold text-white shadow">
                        AD
                      </span>
                    )}
                    <div
                      className="w-12 h-12 rounded-full overflow-hidden border-2 bg-black/30 shadow-md"
                      style={{ borderColor: boss.accentHex }}
                    >
                      <img
                        src={boss.characterImageUrl}
                        alt={boss.name}
                        className={`w-full h-full object-cover ${locked ? 'brightness-90' : ''}`}
                      />
                    </div>
                    <div className="font-display font-bold text-xs text-white leading-tight">
                      {boss.icon} {boss.name}
                    </div>
                    <div className="text-[10px] font-bold text-amber-200/90 leading-tight">
                      {locked ? `LVL ${boss.level} · Watch Ad` : `LVL ${boss.level} · ${boss.defenseName ?? 'Shield Boss'}`}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Subtle studio footer + controls */}
      <footer
        className="relative z-10 px-3 text-center text-[11px] sm:text-sm font-bold text-white/95 drop-shadow whitespace-nowrap"
        style={{
          paddingBottom: reserveBottomBannerSpace
            ? '72px'
            : 'calc(0.75rem + var(--native-banner-height, 0px) + var(--native-safe-bottom, 0px))',
        }}
      >
        Aim &amp; tap to shoot · Right-click / S swap · 1–6 power-ups · Esc pause
      </footer>
    </div>
  );
}
