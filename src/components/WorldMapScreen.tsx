import { useMemo, useState } from 'react';
import { ArrowLeft, Crown, Lock, Shield, Star, Swords } from 'lucide-react';
import { TOTAL_LEVELS } from '../game/constants';
import { getBossDefenseProfile } from '../game/boss-defense';
import { getAllLevels } from '../game/level-manager';
import { LEVEL_MAPS } from '../game/level-maps';
import { SaveData, WorldDef } from '../game/types';

const MAPS_PER_VOLUME = 10; // 10 maps × 20 levels = 200 levels per tab

interface WorldMapScreenProps {
  save: SaveData;
  reserveBottomBannerSpace?: boolean;
  onSelectLevel: (levelNumber: number) => void;
  onBack: () => void;
}

export function WorldMapScreen({
  save,
  reserveBottomBannerSpace = false,
  onSelectLevel,
  onBack,
}: WorldMapScreenProps) {
  const allLevels = useMemo(() => getAllLevels(), []);

  const initialMapIndex = Math.max(
    0,
    Math.min(LEVEL_MAPS.length - 1, Math.floor((save.highestUnlockedLevel - 1) / 20))
  );
  const [selectedMapIndex, setSelectedMapIndex] = useState<number>(initialMapIndex);
  const [selectedVolume, setSelectedVolume] = useState<number>(() =>
    Math.floor(initialMapIndex / MAPS_PER_VOLUME)
  );

  const volumes = useMemo(() => {
    const groups: Array<{ index: number; startLevel: number; endLevel: number; maps: WorldDef[] }> = [];
    for (let i = 0; i < LEVEL_MAPS.length; i += MAPS_PER_VOLUME) {
      const slice = LEVEL_MAPS.slice(i, i + MAPS_PER_VOLUME);
      if (slice.length === 0) continue;
      groups.push({
        index: groups.length,
        startLevel: slice[0].startLevel,
        endLevel: slice[slice.length - 1].endLevel,
        maps: slice,
      });
    }
    return groups;
  }, []);

  const activeVolume = volumes[selectedVolume] ?? volumes[0];
  const activeMap = LEVEL_MAPS[selectedMapIndex] ?? LEVEL_MAPS[0];
  const levels = useMemo(
    () => allLevels.slice(activeMap.startLevel - 1, activeMap.endLevel),
    [allLevels, activeMap.startLevel, activeMap.endLevel]
  );

  const handleSelectVolume = (volumeIndex: number) => {
    setSelectedVolume(volumeIndex);
    const vol = volumes[volumeIndex];
    if (!vol) return;
    if (
      activeMap.startLevel < vol.startLevel ||
      activeMap.endLevel > vol.endLevel
    ) {
      const currentInVol = vol.maps.find(
        (m) =>
          save.highestUnlockedLevel >= m.startLevel &&
          save.highestUnlockedLevel <= m.endLevel
      );
      const target = currentInVol ?? vol.maps[0];
      const nextIdx = LEVEL_MAPS.indexOf(target);
      if (nextIdx >= 0) setSelectedMapIndex(nextIdx);
    }
  };

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-slate-950">
      {/* Filtered backdrop layer so buttons & typography remain crisp and color-accurate */}
      <div
        className="absolute inset-0 bg-cover bg-center pointer-events-none transition-all duration-300"
        style={{
          backgroundImage: `url(${activeMap.backgroundUrl})`,
          filter: activeMap.bgFilter,
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ backgroundColor: activeMap.tintOverlay }}
      />
      <div className="absolute inset-0 bg-slate-950/28 pointer-events-none" />

      {/* Top header */}
      <div
        className="relative z-10 flex items-center justify-between px-4 sm:px-6 pb-2 gap-3"
        style={{ paddingTop: 'max(0.75rem, var(--native-safe-top, 0px))' }}
      >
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
          World Maps
        </h1>

        <div className="game-hud-plate rounded-xl px-3 py-1.5 text-sm font-display font-bold tabular-nums text-amber-950 whitespace-nowrap shrink-0">
          {Object.keys(save.levelStars).length}/{TOTAL_LEVELS}
        </div>
      </div>

      {/* Volume switcher (5 groups × 10 separate 20-level maps = 50 maps) */}
      <div className="relative z-10 px-4 sm:px-6 pb-2 flex sm:justify-center gap-1.5 sm:gap-2 overflow-x-auto touch-pan-x scroll-clean">
        {volumes.map((vol) => {
          const isVolActive = vol.index === activeVolume.index;
          const unlockedVol = save.highestUnlockedLevel >= vol.startLevel;
          return (
            <button
              key={vol.startLevel}
              type="button"
              onClick={() => handleSelectVolume(vol.index)}
              className={`btn-toy px-3 py-1.5 text-xs sm:text-sm tabular-nums whitespace-nowrap shrink-0 ${
                isVolActive
                  ? 'btn-primary-sky'
                  : unlockedVol
                  ? 'btn-cream'
                  : 'bg-[#e8e0d3] text-stone-600 border-stone-400/70'
              }`}
            >
              {!unlockedVol && <Lock className="w-3 h-3 opacity-75" aria-hidden="true" />}
              {vol.startLevel}–{vol.endLevel}
            </button>
          );
        })}
      </div>

      {/* 10 separate 20-level map cards for the selected volume */}
      <div className="relative z-10 px-4 sm:px-6 pb-3 flex gap-2.5 overflow-x-auto touch-pan-x scroll-clean">
        {activeVolume.maps.map((m) => {
          const globalIdx = (m.mapNumber ?? 1) - 1;
          const isSelected = globalIdx === selectedMapIndex;
          const mapLevels = allLevels.slice(m.startLevel - 1, m.endLevel);
          const earnedStars = mapLevels.reduce(
            (sum, l) => sum + (save.levelStars[l.levelNumber] ?? 0),
            0
          );
          const isUnlocked = save.highestUnlockedLevel >= m.startLevel;
          return (
            <button
              key={m.mapKey ?? m.startLevel}
              type="button"
              onClick={() => setSelectedMapIndex(globalIdx)}
              className={`relative overflow-hidden rounded-2xl border-2 text-left transition-transform active:scale-95 shrink-0 w-36 sm:w-40 h-16 sm:h-[68px] ${
                isSelected
                  ? 'border-amber-300 shadow-[0_0_0_2px_rgba(251,191,36,0.7),0_6px_14px_rgba(0,0,0,0.45)] scale-[1.03]'
                  : 'border-amber-950/55 opacity-88 hover:opacity-100 shadow-md'
              }`}
            >
              <div
                className="absolute inset-0 bg-cover bg-center"
                style={{
                  backgroundImage: `url(${m.backgroundUrl})`,
                  filter: m.bgFilter,
                }}
              />
              <div
                className={`absolute inset-0 ${
                  isSelected
                    ? 'bg-gradient-to-t from-black/78 via-black/32 to-black/14'
                    : 'bg-gradient-to-t from-black/82 via-black/48 to-black/30'
                }`}
              />
              <div className="relative z-10 h-full px-2.5 py-1.5 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-display text-xs font-bold text-amber-50 leading-none truncate drop-shadow">
                    {m.name}
                  </span>
                  {!isUnlocked && <Lock className="w-3 h-3 text-amber-200/85 shrink-0" aria-hidden="true" />}
                </div>
                <div className="flex items-center justify-between text-[10px] font-extrabold text-amber-100/95 tabular-nums">
                  <span>L{m.startLevel}–{m.endLevel}</span>
                  <span className="inline-flex items-center gap-0.5 text-amber-300">
                    <Star className="w-2.5 h-2.5 fill-amber-300" aria-hidden="true" />
                    {earnedStars}/60
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main 20-level map grid (exact same clean layout as Levels 1–20!) */}
      <main
        className="relative z-10 flex-1 overflow-y-auto scroll-clean px-4 sm:px-6"
        style={{
          paddingBottom: reserveBottomBannerSpace
            ? '72px'
            : 'calc(1.5rem + var(--native-banner-height, 0px) + var(--native-safe-bottom, 0px))',
        }}
      >
        <div className="max-w-4xl mx-auto game-panel overflow-hidden">
          <div className="relative h-28 sm:h-32 flex items-end justify-between p-4 sm:p-6 overflow-hidden border-b-2 border-amber-900/20">
            <div
              className="absolute inset-0 bg-cover bg-center"
              style={{
                backgroundImage: `url(${activeMap.backgroundUrl})`,
                filter: activeMap.bgFilter,
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/72 via-black/30 to-transparent pointer-events-none" />
            <div className="relative z-10">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-200 drop-shadow">
                Map {activeMap.mapNumber} of {LEVEL_MAPS.length}
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-amber-50 text-stroke-dark leading-none">
                {activeMap.name}
              </h2>
              <p className="text-xs sm:text-sm font-semibold text-amber-50/92 mt-1 drop-shadow">
                {activeMap.description}
              </p>
            </div>
            <div className="relative z-10 hidden sm:block text-xs font-extrabold text-amber-100 bg-black/50 px-3 py-1 rounded-xl whitespace-nowrap">
              Levels {activeMap.startLevel}–{activeMap.endLevel}
            </div>
          </div>

          <div className="p-4 sm:p-6 space-y-4">
            {(() => {
              const mapBosses = levels.filter((lvl) => Boolean(lvl.boss));
              if (mapBosses.length === 0) return null;
              return (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                  {mapBosses.map((lvl) => {
                    const boss = lvl.boss!;
                    const unlocked = lvl.levelNumber <= save.highestUnlockedLevel;
                    const defeated = (save.levelStars[lvl.levelNumber] ?? 0) > 0;
                    const defenseLabel =
                      boss.defenseName ?? getBossDefenseProfile(boss.personality)?.name;
                    return (
                      <button
                        key={`boss-card-${lvl.levelNumber}`}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => onSelectLevel(lvl.levelNumber)}
                        className={`flex items-center gap-3 rounded-2xl p-2.5 border-2 text-left transition-transform ${
                          unlocked
                            ? 'bg-gradient-to-r from-slate-900/95 to-indigo-950/95 border-amber-400/80 hover:scale-[1.01] active:scale-[0.99] cursor-pointer shadow-md'
                            : 'bg-slate-900/88 border-slate-500/70 cursor-not-allowed shadow-sm'
                        }`}
                      >
                        <div
                          className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl flex items-center justify-center shrink-0 overflow-hidden border border-white/25"
                          style={{ background: boss.barBackground }}
                        >
                          <img
                            src={boss.portraitUrl}
                            alt={boss.name}
                            className="w-full h-full object-contain p-0.5"
                            style={{
                              filter: boss.portraitFilter ?? undefined,
                            }}
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <Crown className="w-3.5 h-3.5 text-amber-300 fill-amber-400 shrink-0" />
                            <span className="font-display font-bold text-sm sm:text-base text-amber-50 truncate leading-tight">
                              {boss.name}
                            </span>
                            <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-full bg-white/15 text-amber-200 tabular-nums">
                              L{lvl.levelNumber}
                            </span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px] sm:text-[11px] font-bold">
                            {defenseLabel && (
                              <span className="inline-flex items-center gap-1 text-cyan-200">
                                <Shield className="w-3 h-3 shrink-0" />
                                {defenseLabel}
                              </span>
                            )}
                            {boss.specialAttack && (
                              <span className="inline-flex items-center gap-1 text-rose-200 truncate max-w-[160px]">
                                <Swords className="w-3 h-3 shrink-0" />
                                {boss.specialAttack}
                              </span>
                            )}
                          </div>
                        </div>
                        <span
                          className={`shrink-0 text-[10px] font-extrabold uppercase px-2 py-1 rounded-lg ${
                            defeated
                              ? 'bg-emerald-500/90 text-white'
                              : unlocked
                              ? 'bg-amber-400 text-amber-950'
                              : 'bg-slate-700 text-slate-200'
                          }`}
                        >
                          {defeated ? 'Cleared' : unlocked ? 'Fight' : 'Locked'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              );
            })()}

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
