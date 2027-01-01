import { useState } from 'react';
import { ArrowLeft, Check, Coins, Lock, Sparkles } from 'lucide-react';
import { ANIMALS, BUBBLE_SKINS, WORLDS } from '../game/constants';
import { BubbleSkinId, SaveData } from '../game/types';
import { AnimalSvg } from './AnimalSvg';

interface CollectionScreenProps {
  save: SaveData;
  onBuyOrEquipSkin: (skinId: BubbleSkinId) => void;
  onBack: () => void;
}

export function CollectionScreen({ save, onBuyOrEquipSkin, onBack }: CollectionScreenProps) {
  const [tab, setTab] = useState<'animals' | 'skins'>('animals');
  const candyBg = WORLDS[3].backgroundUrl;

  return (
    <div
      className="fixed inset-0 flex flex-col overflow-hidden"
      style={{
        backgroundImage: `url(${candyBg})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <div className="absolute inset-0 bg-rose-950/24 pointer-events-none" />

      <div
        className="relative z-10 flex items-center justify-between px-4 sm:px-6 pb-4 gap-3"
        style={{ paddingTop: 'max(1rem, var(--native-safe-top, 0px))' }}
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
          Friends &amp; Skins
        </h1>

        <div className="game-hud-plate rounded-xl px-3 py-1.5 flex items-center gap-1.5 text-sm font-display font-bold tabular-nums text-amber-950 shrink-0">
          <Coins className="w-4 h-4 text-amber-600" />
          {save.coins}
        </div>
      </div>

      {/* Segmented switcher */}
      <div role="tablist" aria-label="Collection sections" className="relative z-10 flex justify-center px-4 pb-3 gap-2">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'animals'}
          onClick={() => setTab('animals')}
          className={`btn-toy px-5 py-2 text-sm whitespace-nowrap ${
            tab === 'animals' ? 'btn-primary-gold' : 'btn-cream'
          }`}
        >
          Animal Collection ({save.unlockedAnimals.length}/{ANIMALS.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'skins'}
          onClick={() => setTab('skins')}
          className={`btn-toy px-5 py-2 text-sm whitespace-nowrap ${
            tab === 'skins' ? 'btn-primary-sky' : 'btn-cream'
          }`}
        >
          Bubble Skins
        </button>
      </div>

      <main
        className="relative z-10 flex-1 overflow-y-auto scroll-clean px-4 sm:px-6"
        style={{ paddingBottom: 'calc(1.5rem + var(--native-safe-bottom, 0px))' }}
      >
        <div className="max-w-4xl mx-auto game-panel p-4 sm:p-6">
          {tab === 'animals' ? (
            <>
              {(() => {
                const nextLocked = ANIMALS.find(
                  (a) => !save.unlockedAnimals.includes(a.id)
                );
                return (
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-amber-50/90 border border-amber-300 px-4 py-2.5 text-xs sm:text-sm font-bold text-amber-950">
                    <span>
                      Your Level:{' '}
                      <span className="font-display text-base text-emerald-700 tabular-nums">
                        Lv {save.highestUnlockedLevel}
                      </span>
                    </span>
                    <span className="text-amber-900/80">
                      {nextLocked ? (
                        <>
                          Next friend:{' '}
                          <span className="font-display text-amber-950">{nextLocked.name}</span>{' '}
                          unlocks at{' '}
                          <span className="font-display text-rose-700 tabular-nums">
                            Lv {nextLocked.unlockLevel}
                          </span>
                        </>
                      ) : (
                        <span className="text-emerald-700 font-display">
                          All {ANIMALS.length} cute friends unlocked!
                        </span>
                      )}
                    </span>
                  </div>
                );
              })()}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {ANIMALS.map((animal) => {
                  const unlocked = save.unlockedAnimals.includes(animal.id);
                  const count = save.animalRescueCounts[animal.id] ?? 0;
                  const worldName = WORLDS.find((w) => w.id === animal.worldId)?.name ?? '';
                  const pct = unlocked
                    ? Math.min(100, Math.round((count / animal.unlockGoal) * 100))
                    : Math.min(
                        100,
                        Math.round((save.highestUnlockedLevel / Math.max(1, animal.unlockLevel)) * 100)
                      );

                  return (
                    <div
                      key={animal.id}
                      className={`rounded-2xl p-4 flex flex-col items-center text-center border-2 transition-transform relative ${
                        unlocked
                          ? 'bg-white/90 border-amber-300 shadow-sm'
                          : 'bg-stone-100/90 border-stone-300'
                      }`}
                    >
                      <div
                        className={`absolute top-2.5 right-2.5 rounded-lg px-2 py-0.5 text-[10px] font-extrabold tabular-nums border ${
                          unlocked
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                            : 'bg-amber-100 border-amber-300 text-amber-900'
                        }`}
                      >
                        Lv {animal.unlockLevel}
                      </div>

                      <div
                        className="w-24 h-24 rounded-full flex items-center justify-center mb-3 relative"
                        style={{
                          background: unlocked
                            ? `radial-gradient(circle at 32% 28%, #FFFFFF, ${animal.accent}44)`
                            : '#E5E0DA',
                        }}
                      >
                        <AnimalSvg
                          animal={animal.id}
                          className={`w-20 h-20 ${unlocked ? 'animate-float-slow' : ''}`}
                          happy={unlocked}
                          locked={!unlocked}
                        />
                        {!unlocked && (
                          <div className="absolute -bottom-0.5 -right-0.5 w-7 h-7 rounded-full bg-amber-100 border-2 border-stone-400 flex items-center justify-center shadow-sm">
                            <Lock className="w-3.5 h-3.5 text-stone-700" aria-hidden="true" />
                          </div>
                        )}
                      </div>

                      <h2 className="font-display text-lg font-bold text-amber-950">
                        {animal.name}
                      </h2>
                      <div className="text-xs font-bold text-amber-900/65 mb-2">
                        {unlocked ? (
                          <>
                            {worldName} · Rescued <span className="tabular-nums">{count}</span>
                          </>
                        ) : (
                          <>
                            {worldName} · Unlocks at <span className="tabular-nums text-amber-900">Lv {animal.unlockLevel}</span>
                          </>
                        )}
                      </div>
                      <p className="text-xs text-amber-950/75 leading-relaxed mb-3 min-h-[36px]">
                        {unlocked
                          ? animal.bio
                          : `Reach Level ${animal.unlockLevel} or rescue this friend from a bubble to unlock!`}
                      </p>

                      <div className="w-full h-2.5 rounded-full bg-amber-950/12 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: unlocked ? animal.accent : '#F59E0B',
                          }}
                        />
                      </div>
                      <div className="w-full flex justify-between text-[11px] font-bold text-amber-900/60 mt-1 tabular-nums">
                        <span>{unlocked ? 'Friendship' : 'Level Progress'}</span>
                        <span>
                          {unlocked
                            ? `${Math.min(count, animal.unlockGoal)}/${animal.unlockGoal}`
                            : `Lv ${Math.min(save.highestUnlockedLevel, animal.unlockLevel)}/${animal.unlockLevel}`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {BUBBLE_SKINS.map((skin) => {
                const owned = save.unlockedSkins.includes(skin.id);
                const equipped = save.equippedSkin === skin.id;
                const canAfford = save.coins >= skin.costCoins;

                return (
                  <div
                    key={skin.id}
                    className={`rounded-2xl p-4 flex flex-col items-center text-center border-2 ${
                      equipped
                        ? 'bg-emerald-50 border-emerald-500 shadow-sm'
                        : 'bg-white/90 border-amber-200'
                    }`}
                  >
                    {/* Live glossy CSS bubble swatch preview */}
                    <div className="flex items-center justify-center gap-2 my-3" aria-hidden="true">
                      {['#F44353', '#249EFF', '#26CE67', '#FFCA1A'].map((c, idx) => (
                        <div
                          key={idx}
                          className="w-10 h-10 rounded-full border-2 border-amber-950/25 relative shadow-sm overflow-hidden"
                          style={{
                            background:
                              skin.id === 'pearl'
                                ? `radial-gradient(circle at 30% 25%, #FFFFFF, ${c} 70%, #F7DFFF)`
                                : `radial-gradient(circle at 30% 25%, #FFFFFF, ${c} 68%, rgba(0,0,0,0.4))`,
                          }}
                        >
                          <div className="w-3 h-1.5 rounded-full bg-white/80 absolute top-1.5 left-1.5 -rotate-30" />
                          {skin.id === 'crystal' && (
                            <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/35 to-transparent rotate-45" />
                          )}
                          {skin.id === 'starry' && (
                            <div className="w-1.5 h-1.5 rounded-full bg-white absolute bottom-2 right-2" />
                          )}
                          {skin.id === 'candy' && (
                            <div className="absolute inset-x-0 top-1/2 h-1.5 bg-white/45 -rotate-25" />
                          )}
                        </div>
                      ))}
                    </div>

                    <h2 className="font-display text-lg font-bold text-amber-950">{skin.name}</h2>
                    <p className="text-xs text-amber-900/75 mt-1 mb-4 min-h-[34px]">
                      {skin.description}
                    </p>

                    <button
                      type="button"
                      disabled={!owned && !canAfford}
                      onClick={() => onBuyOrEquipSkin(skin.id)}
                      className={`btn-toy w-full py-2 text-sm whitespace-nowrap ${
                        equipped
                          ? 'btn-primary-green'
                          : owned
                          ? 'btn-primary-sky'
                          : 'btn-primary-gold'
                      }`}
                    >
                      {equipped ? (
                        <>
                          <Check className="w-4 h-4" />
                          Equipped
                        </>
                      ) : owned ? (
                        <>
                          <Sparkles className="w-4 h-4" />
                          Equip Skin
                        </>
                      ) : (
                        <>
                          <Coins className="w-4 h-4" />
                          Unlock · {skin.costCoins}
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
