import { useState } from 'react';
import { ArrowLeft, Crown, Lock, Star } from 'lucide-react';
import { WORLDS } from '../game/constants';
import { getLevelsForWorld } from '../game/level-manager';
import { SaveData, WorldId } from '../game/types';

interface WorldMapScreenProps {
  save: SaveData;
  onSelectLevel: (levelNumber: number) => void;
  onBack: () => void;
}

export function WorldMapScreen({ save, onSelectLevel, onBack }: WorldMapScreenProps) {
  const initialWorld =
    WORLDS.find(
      (w) =>
        save.highestUnlockedLevel >= w.startLevel &&
        save.highestUnlockedLevel <= w.endLevel
    )?.id ?? 'forest';
  const [selectedWorldId, setSelectedWorldId] = useState<WorldId>(initialWorld);
  const world = WORLDS.find((w) => w.id === selectedWorldId) ?? WORLDS[0];
  const levels = getLevelsForWorld(world.id);

  return (
    <div
      className="fixed inset-0 flex flex-col overflow-hidden"
      style={{
        backgroundImage: `url(${world.backgroundUrl})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <div className="absolute inset-0 bg-slate-950/32 pointer-events-none" />

      {/* Top header */}
      <div className="relative z-10 flex items-center justify-between px-4 sm:px-6 py-4 gap-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to home"
          className="btn-toy btn-cream px-3.5 py-2 text-sm whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          Home
        </button>

        <h1 className="font-display text-2xl sm:text-3xl font-bold text-amber-50 text-stroke-dark truncate">
          World Map
        </h1>

        <div className="game-hud-plate rounded-xl px-3 py-1.5 text-sm font-display font-bold tabular-nums text-amber-950 whitespace-nowrap shrink-0">
          {Object.keys(save.levelStars).length}/100
        </div>
      </div>

      {/* World selector tabs */}
      <div className="relative z-10 px-4 sm:px-6 pb-3 flex sm:justify-center gap-2 overflow-x-auto scroll-clean">
        {WORLDS.map((w) => {
          const isSelected = w.id === selectedWorldId;
          const earnedStars = getLevelsForWorld(w.id).reduce(
            (sum, l) => sum + (save.levelStars[l.levelNumber] ?? 0),
            0
          );
          return (
            <button
              key={w.id}
              type="button"
              onClick={() => setSelectedWorldId(w.id)}
              className={`btn-toy px-4 py-2 text-sm whitespace-nowrap shrink-0 ${
                isSelected ? 'btn-primary-gold' : 'btn-cream'
              }`}
            >
              {w.name}
              <span className="text-xs opacity-80 tabular-nums">{earnedStars}/60</span>
            </button>
          );
        })}
      </div>

      {/* Main level grid container */}
      <main className="relative z-10 flex-1 overflow-y-auto scroll-clean px-4 sm:px-6 pb-6">
        <div className="max-w-4xl mx-auto game-panel overflow-hidden">
          <div
            className="relative h-28 sm:h-32 flex items-end justify-between p-4 sm:p-6 bg-cover bg-center border-b-2 border-amber-900/20"
            style={{ backgroundImage: `url(${world.backgroundUrl})` }}
          >
            <div className="absolute inset-0 bg-gradient-to-t from-black/68 via-black/28 to-transparent pointer-events-none" />
            <div className="relative z-10">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-amber-50 text-stroke-dark leading-none">
                {world.name}
              </h2>
              <p className="text-xs sm:text-sm font-semibold text-amber-50/92 mt-1 drop-shadow">
                {world.description}
              </p>
            </div>
            <div className="relative z-10 hidden sm:block text-xs font-extrabold text-amber-100 bg-black/45 px-3 py-1 rounded-xl whitespace-nowrap">
              Levels {world.startLevel}–{world.endLevel} · {selectedWorldId === 'forest' ? 'Handcrafted' : 'Procedural'}
            </div>
          </div>

          <div className="p-4 sm:p-6">

          <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-5 gap-2.5 sm:gap-3.5">
            {levels.map((lvl) => {
              const unlocked = lvl.levelNumber <= save.highestUnlockedLevel;
              const stars = save.levelStars[lvl.levelNumber] ?? 0;
              const isCurrent = lvl.levelNumber === save.highestUnlockedLevel;
              const isBossLevel = Boolean(lvl.boss);
              return (
                <button
                  key={lvl.levelNumber}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => onSelectLevel(lvl.levelNumber)}
                  aria-label={
                    unlocked
                      ? `Play level ${lvl.levelNumber}${lvl.boss ? ` (Boss: ${lvl.boss.name})` : ''}: ${lvl.name}, ${stars} stars`
                      : `Level ${lvl.levelNumber}${lvl.boss ? ` (Boss: ${lvl.boss.name})` : ''} locked`
                  }
                  className={`btn-toy relative flex-col py-2.5 sm:py-3 px-1 gap-1 rounded-2xl ${
                    !unlocked
                      ? 'bg-[#e8e0d3] text-stone-600 border-stone-400/70'
                      : isCurrent
                      ? 'btn-primary-green'
                      : stars === 3
                      ? 'btn-primary-gold'
                      : isBossLevel
                      ? 'text-white'
                      : 'btn-cream'
                  }`}
                  style={
                    unlocked && isBossLevel && !isCurrent && stars !== 3
                      ? {
                          background: 'linear-gradient(180deg, #a855f7 0%, #6b21a8 100%)',
                          borderColor: '#4c1d95',
                        }
                      : undefined
                  }
                >
                  {isBossLevel && (
                    <Crown
                      className="w-3.5 h-3.5 text-amber-300 fill-amber-400 absolute -top-2 right-1.5 drop-shadow"
                      aria-hidden="true"
                    />
                  )}
                  {unlocked ? (
                    <>
                      <span className="font-display text-lg sm:text-xl font-bold leading-none tabular-nums">
                        {lvl.levelNumber}
                      </span>
                      <div className="flex items-center gap-0.5" aria-hidden="true">
                        {[1, 2, 3].map((s) => (
                          <Star
                            key={s}
                            className={`w-3.5 h-3.5 ${
                              s <= stars
                                ? 'text-amber-500 fill-amber-400'
                                : isCurrent
                                ? 'text-emerald-950/35'
                                : 'text-amber-900/20'
                            }`}
                          />
                        ))}
                      </div>
                    </>
                  ) : (
                    <>
                      <span className="font-display text-sm font-bold leading-none tabular-nums opacity-75">
                        {lvl.levelNumber}
                      </span>
                      <Lock className="w-4 h-4 text-stone-600 opacity-75" aria-hidden="true" />
                    </>
                  )}
                </button>
              );
            })}
          </div>
          </div>
        </div>
      </main>
    </div>
  );
}
