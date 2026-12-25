import {
  Gift,
  Map,
  Music,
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
import { AnimalSvg, BubbleRescueLogo } from './AnimalSvg';

interface SplashScreenProps {
  progress: number;
}

export function SplashScreen({ progress }: SplashScreenProps) {
  const forest = WORLDS[0];
  return (
    <div
      className="fixed inset-0 flex flex-col items-center justify-center p-6 overflow-hidden"
      style={{
        backgroundImage: `url(${forest.backgroundUrl})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <div className="absolute inset-0 bg-emerald-950/25 pointer-events-none" />

      <div className="relative z-10 flex flex-col items-center text-center max-w-md w-full animate-pop-in">
        <div className="animate-float-slow w-full flex justify-center">
          <BubbleRescueLogo className="w-[340px] sm:w-[420px]" />
        </div>
        <p className="font-display text-lg sm:text-xl font-semibold text-amber-50 text-stroke-dark -mt-2 mb-6">
          Pop Bubbles. Rescue Friends!
        </p>

        <div className="w-60 h-4 rounded-full bg-amber-950/55 border-2 border-amber-100/80 overflow-hidden shadow-inner">
          <div
            className="h-full rounded-full transition-all duration-150"
            style={{
              width: `${Math.min(100, Math.round(progress))}%`,
              background: 'linear-gradient(90deg, #42dc7e, #ffdf4a, #ff70a6)',
            }}
          />
        </div>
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
  onToggleSound,
  onToggleMusic,
}: HomeScreenProps) {
  const forest = WORLDS[0];

  return (
    <div
      className="fixed inset-0 flex flex-col overflow-hidden"
      style={{
        backgroundImage: `url(${forest.backgroundUrl})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {/* Gentle readability veil leaving bright golden clearing */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(255,252,240,0.08) 0%, rgba(16,42,30,0.34) 100%)',
        }}
      />

      {/* Ambient decorative bubbles (compositor-only float) */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        {[
          { left: '8%', top: '18%', size: 58, color: 'rgba(255,112,135,0.55)', delay: '0s' },
          { left: '84%', top: '20%', size: 68, color: 'rgba(84,185,255,0.52)', delay: '0.8s' },
          { left: '14%', top: '66%', size: 46, color: 'rgba(255,212,77,0.52)', delay: '1.5s' },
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

      {/* Top compact utility row: player coins/stars + audio toggles */}
      <div className="relative z-10 flex items-center justify-between px-4 sm:px-6 pt-4">
        <div className="flex items-center gap-3">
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
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-5 pb-6 gap-5">
        <div className="flex flex-col items-center text-center">
          <div className="animate-float-slow">
            <BubbleRescueLogo className="w-[300px] sm:w-[410px] drop-shadow-xl" />
          </div>
          <p className="font-display text-lg sm:text-xl font-semibold text-amber-50 text-stroke-dark -mt-1">
            Pop Bubbles. Rescue Friends!
          </p>

          {/* Cute peeking trio of baby friends */}
          <div className="flex items-center justify-center gap-3 mt-3" aria-hidden="true">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-white/75 border-2 border-white shadow-md flex items-center justify-center animate-animal-bounce" style={{ animationDelay: '0s' }}>
              <AnimalSvg animal="panda" className="w-10 h-10 sm:w-12 sm:h-12" happy />
            </div>
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-white/80 border-2 border-amber-200 shadow-lg flex items-center justify-center animate-animal-bounce" style={{ animationDelay: '0.25s' }}>
              <AnimalSvg animal="rabbit" className="w-12 h-12 sm:w-14 sm:h-14" happy />
            </div>
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-white/75 border-2 border-white shadow-md flex items-center justify-center animate-animal-bounce" style={{ animationDelay: '0.5s' }}>
              <AnimalSvg animal="fox" className="w-10 h-10 sm:w-12 sm:h-12" happy />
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

      {/* Borderless control hint along bottom safe margin */}
      <footer className="relative z-10 pb-3 text-center text-xs sm:text-sm font-bold text-amber-50/90 drop-shadow">
        Aim &amp; click or touch to shoot · S swap · 1–6 power-ups · Esc pause
      </footer>
    </div>
  );
}
