import {
  Gift,
  Map,
  Music,
  Palette,
  Play,
  Settings,
  Volume2,
  VolumeX,
  Heart,
  Coins,
  Star,
} from 'lucide-react';
import { WORLDS } from '../game/constants';
import { SaveData } from '../game/types';
import { AnimalSvg } from './AnimalSvg';
import { GUBLOO_ASSETS, GublooLogo } from './GublooBrand';

interface SplashScreenProps {
  progress: number;
}

export function SplashScreen({ progress }: SplashScreenProps) {
  return (
    <div
      className="fixed inset-0 flex flex-col items-center justify-center p-6 overflow-hidden bg-[#17152D]"
      style={{
        backgroundImage: `url(${GUBLOO_ASSETS.heroSplash})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 44%, rgba(23,21,45,0.18) 0%, rgba(23,21,45,0.68) 100%)',
        }}
      />

      <div className="relative z-10 flex flex-col items-center text-center max-w-md w-full animate-pop-in">
        {/* Crowned 3D Bubble Mascot */}
        <div className="relative mb-2 animate-float-slow">
          <div
            className="w-28 h-28 sm:w-32 sm:h-32 rounded-full overflow-hidden shadow-2xl"
            style={{
              border: '3.5px solid #FFD45A',
              boxShadow: '0 0 36px rgba(40, 217, 208, 0.45), 0 12px 28px rgba(23, 21, 45, 0.65)',
            }}
          >
            <img
              src={GUBLOO_ASSETS.socialAvatar}
              alt="GUBLOO GAMES mascot"
              className="w-full h-full object-cover scale-[1.06]"
            />
          </div>
        </div>

        <GublooLogo
          variant="dark"
          showHindi
          className="w-[310px] sm:w-[400px] drop-shadow-2xl"
        />

        {/* Brand gradient loading progress bar */}
        <div className="mt-5 w-60 sm:w-64 h-4 rounded-full bg-[#17152D]/85 border-2 border-white/60 overflow-hidden shadow-inner">
          <div
            className="h-full rounded-full transition-all duration-150"
            style={{
              width: `${Math.min(100, Math.round(progress))}%`,
              background: 'linear-gradient(90deg, #7654E8 0%, #28D9D0 55%, #FFD45A 100%)',
            }}
          />
        </div>
        <span className="mt-2 font-display text-xs tracking-[0.2em] text-white/80 uppercase">
          Loading Adventure…
        </span>
      </div>
    </div>
  );
}

interface HomeScreenProps {
  save: SaveData;
  totalStars: number;
  dailyClaimable: boolean;
  onPlay: () => void;
  onOpenWorlds: () => void;
  onOpenCollection: () => void;
  onOpenRewards: () => void;
  onOpenSettings: () => void;
  onOpenBrandKit: () => void;
  onToggleSound: () => void;
  onToggleMusic: () => void;
}

export function HomeScreen({
  save,
  totalStars,
  dailyClaimable,
  onPlay,
  onOpenWorlds,
  onOpenCollection,
  onOpenRewards,
  onOpenSettings,
  onOpenBrandKit,
  onToggleSound,
  onToggleMusic,
}: HomeScreenProps) {
  const forest = WORLDS[0];

  return (
    <div
      className="fixed inset-0 flex flex-col overflow-hidden bg-[#17152D]"
      style={{
        backgroundImage: `url(${forest.backgroundUrl})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {/* Rich brand-harmonized vignette leaving warm sunlit center */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(23,21,45,0.12) 0%, rgba(23,21,45,0.52) 100%)',
        }}
      />

      {/* Ambient glossy floating bubbles */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        {[
          { left: '7%', top: '18%', size: 58, color: 'rgba(118,84,232,0.55)', delay: '0s' },
          { left: '84%', top: '20%', size: 68, color: 'rgba(40,217,208,0.52)', delay: '0.8s' },
          { left: '14%', top: '66%', size: 46, color: 'rgba(255,212,90,0.52)', delay: '1.5s' },
          { left: '80%', top: '68%', size: 54, color: 'rgba(118,84,232,0.48)', delay: '2.1s' },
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
              boxShadow: 'inset 0 -6px 12px rgba(0,0,0,0.14)',
            }}
          />
        ))}
      </div>

      {/* Top utility row */}
      <div className="relative z-10 flex items-center justify-between px-4 sm:px-6 pt-4">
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
            onClick={onOpenBrandKit}
            aria-label="Open GUBLOO GAMES Brand Kit"
            title="Brand Kit"
            className="btn-toy btn-cream h-10 sm:h-11 px-2.5 sm:px-3 rounded-xl text-xs font-bold gap-1.5"
          >
            <Palette className="w-4 h-4 text-[#7654E8]" />
            <span className="hidden sm:inline text-[#17152D]">Brand Kit</span>
          </button>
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
          <div
            className="font-display text-xs sm:text-sm font-bold tracking-[0.22em] text-[#FFD45A] uppercase mb-0.5"
            style={{
              textShadow:
                '0 2px 0 #17152D, 0 0 10px rgba(23,21,45,0.85), 1px 0 0 #17152D, -1px 0 0 #17152D',
            }}
          >
            GUBLOO GAMES · गुब्लू गेम्स
          </div>
          <div className="animate-float-slow">
            <GublooLogo
              variant="game"
              className="w-[310px] sm:w-[440px] drop-shadow-2xl"
            />
          </div>

          {/* GUBLOO 3D Mascot centerpiece flanked by baby rescue friends */}
          <div className="flex items-center justify-center gap-3 mt-1" aria-hidden="true">
            <div
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-white/85 border-2 border-white shadow-md flex items-center justify-center animate-animal-bounce"
              style={{ animationDelay: '0s' }}
            >
              <AnimalSvg animal="panda" className="w-10 h-10 sm:w-12 sm:h-12" happy />
            </div>
            <div
              className="w-16 h-16 sm:w-[74px] sm:h-[74px] rounded-full overflow-hidden shadow-xl animate-animal-bounce"
              style={{
                border: '3px solid #FFD45A',
                animationDelay: '0.2s',
                boxShadow: '0 0 22px rgba(40,217,208,0.45), 0 8px 18px rgba(23,21,45,0.45)',
              }}
            >
              <img
                src={GUBLOO_ASSETS.socialAvatar}
                alt=""
                className="w-full h-full object-cover scale-[1.06]"
              />
            </div>
            <div
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-white/85 border-2 border-white shadow-md flex items-center justify-center animate-animal-bounce"
              style={{ animationDelay: '0.45s' }}
            >
              <AnimalSvg animal="rabbit" className="w-10 h-10 sm:w-12 sm:h-12" happy />
            </div>
          </div>
        </div>

        {/* Primary Play action + compact 3-button menu */}
        <div className="flex flex-col items-center gap-3 w-full max-w-xs">
          <button
            type="button"
            data-start="true"
            onClick={onPlay}
            className="btn-toy btn-primary-green w-full py-4 px-8 text-2xl rounded-2xl whitespace-nowrap"
          >
            <Play className="w-6 h-6 fill-current" aria-hidden="true" />
            Play Level {save.highestUnlockedLevel}
          </button>

          <div className="grid grid-cols-3 gap-2.5 w-full">
            <button
              type="button"
              onClick={onOpenWorlds}
              className="btn-toy btn-primary-sky flex-col py-2.5 px-2 text-xs sm:text-sm gap-1 whitespace-nowrap"
            >
              <Map className="w-5 h-5" aria-hidden="true" />
              Worlds
            </button>
            <button
              type="button"
              onClick={onOpenCollection}
              className="btn-toy btn-cream flex-col py-2.5 px-2 text-xs sm:text-sm gap-1 whitespace-nowrap"
            >
              <Heart className="w-5 h-5 text-rose-500 fill-rose-400" aria-hidden="true" />
              Friends
            </button>
            <button
              type="button"
              onClick={onOpenRewards}
              className="btn-toy btn-primary-gold flex-col py-2.5 px-2 text-xs sm:text-sm gap-1 whitespace-nowrap relative"
            >
              <Gift className="w-5 h-5" aria-hidden="true" />
              Rewards
              {dailyClaimable && (
                <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-rose-500 border-2 border-white text-[10px] text-white font-bold flex items-center justify-center">
                  !
                </span>
              )}
            </button>
          </div>
        </div>
      </main>

      {/* Subtle studio footer + controls */}
      <footer className="relative z-10 pb-3 px-3 text-center text-[11px] sm:text-sm font-bold text-white/95 drop-shadow whitespace-nowrap">
        Aim &amp; tap to shoot · S swap · 1–6 power-ups · Esc pause
      </footer>
    </div>
  );
}
