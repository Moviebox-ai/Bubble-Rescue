import { useState } from 'react';
import { Eye, Music, RotateCcw, ShieldCheck, Volume2, X } from 'lucide-react';
import { SaveData } from '../game/types';

interface SettingsModalProps {
  save: SaveData;
  onToggleSound: () => void;
  onToggleMusic: () => void;
  onToggleSymbols: () => void;
  onPurchaseRemoveAds: () => void;
  onResetProgress: () => void;
  onClose: () => void;
}

export function SettingsModal({
  save,
  onToggleSound,
  onToggleMusic,
  onToggleSymbols,
  onPurchaseRemoveAds,
  onResetProgress,
  onClose,
}: SettingsModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
    >
      <div className="game-panel w-full max-w-md p-5 sm:p-6 animate-pop-in">
        <div className="flex items-center justify-between pb-3 border-b border-amber-900/15 mb-4">
          <h2 id="settings-title" className="font-display text-2xl font-bold text-amber-950">
            Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="btn-toy btn-cream w-9 h-9 p-0 rounded-xl"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3 py-1">
            <div className="flex items-center gap-2.5 font-bold text-amber-950">
              <Volume2 className="w-5 h-5 text-emerald-700" />
              Sound Effects
            </div>
            <button
              type="button"
              onClick={onToggleSound}
              className={`btn-toy px-4 py-1.5 text-sm min-w-[78px] ${
                save.settings.soundEnabled ? 'btn-primary-green' : 'btn-cream'
              }`}
            >
              {save.settings.soundEnabled ? 'On' : 'Off'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 py-1">
            <div className="flex items-center gap-2.5 font-bold text-amber-950">
              <Music className="w-5 h-5 text-sky-700" />
              Background Music
            </div>
            <button
              type="button"
              onClick={onToggleMusic}
              className={`btn-toy px-4 py-1.5 text-sm min-w-[78px] ${
                save.settings.musicEnabled ? 'btn-primary-sky' : 'btn-cream'
              }`}
            >
              {save.settings.musicEnabled ? 'On' : 'Off'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 py-1">
            <div className="flex items-center gap-2.5 font-bold text-amber-950">
              <Eye className="w-5 h-5 text-purple-700" />
              Bubble Symbols
            </div>
            <button
              type="button"
              onClick={onToggleSymbols}
              className={`btn-toy px-4 py-1.5 text-sm min-w-[78px] ${
                save.settings.colorblindSymbols ? 'btn-primary-gold' : 'btn-cream'
              }`}
            >
              {save.settings.colorblindSymbols ? 'On' : 'Off'}
            </button>
          </div>

          <div className="pt-3 border-t border-amber-900/15 space-y-2">
            <button
              type="button"
              disabled={save.monetization.adsRemoved}
              onClick={onPurchaseRemoveAds}
              className={`btn-toy w-full py-2.5 text-sm ${
                save.monetization.adsRemoved ? 'btn-primary-green' : 'btn-cream'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              {save.monetization.adsRemoved
                ? 'Ads Removed (Demo Active)'
                : 'Remove Ads (Browser Demo Stub)'}
            </button>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="btn-toy btn-primary-coral w-full py-2.5 text-sm"
              >
                <RotateCcw className="w-4 h-4" />
                Reset Saved Progress
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="btn-toy btn-cream flex-1 py-2 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                  }}
                  className="btn-toy btn-primary-coral flex-1 py-2 text-sm"
                >
                  Confirm Reset
                </button>
              </div>
            )}
          </div>

          <p className="text-[11px] text-amber-900/65 leading-snug pt-2">
            Progress saves automatically in your browser. Real AdMob ads are disabled in browser preview and wired only inside an Android wrapper.
          </p>
        </div>
      </div>
    </div>
  );
}
