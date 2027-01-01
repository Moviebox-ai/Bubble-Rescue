import { useState } from 'react';
import { ExternalLink, Eye, Globe, Music, RotateCcw, Shield, Volume2, X } from 'lucide-react';
import { SaveData } from '../game/types';
import { Translations } from '../i18n/translations';
import { useDialogFocus } from './GameHudOverlays';

const PRIVACY_POLICY_URL = 'https://github.com/Moviebox-ai/Gubloo-Bubble-Rescue/blob/main/SECURITY.md';

interface SettingsModalProps {
  save: SaveData;
  t: Translations;
  onToggleSound: () => void;
  onToggleMusic: () => void;
  onToggleSymbols: () => void;
  onTogglePersonalizedAds: () => void;
  onCycleLanguage: () => void;
  onResetProgress: () => void;
  onClose: () => void;
}

export function SettingsModal({
  save,
  t,
  onToggleSound,
  onToggleMusic,
  onToggleSymbols,
  onTogglePersonalizedAds,
  onCycleLanguage,
  onResetProgress,
  onClose,
}: SettingsModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const panelRef = useDialogFocus();
  const langPref = save.settings.language ?? 'auto';
  const langLabel =
    langPref === 'hi' ? t.languageHi : langPref === 'en' ? t.languageEn : t.languageAuto;
  const personalizedAdsOn = Boolean(save.settings.personalizedAdsConsent);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className="game-panel w-full max-w-md p-5 sm:p-6 animate-pop-in focus:outline-none"
      >
        <div className="flex items-center justify-between pb-3 border-b border-amber-900/15 mb-4">
          <h2 id="settings-title" className="font-display text-2xl font-bold text-amber-950">
            {t.settings}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeSettings}
            className="btn-toy btn-cream w-9 h-9 p-0 rounded-xl"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3 py-1">
            <div className="flex items-center gap-2.5 font-bold text-amber-950">
              <Globe className="w-5 h-5 text-amber-700" />
              {t.language}
            </div>
            <button
              type="button"
              onClick={onCycleLanguage}
              className="btn-toy btn-cream px-4 py-1.5 text-sm min-w-[92px]"
            >
              {langLabel}
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 py-1">
            <div className="flex items-center gap-2.5 font-bold text-amber-950">
              <Volume2 className="w-5 h-5 text-emerald-700" />
              {t.soundEffects}
            </div>
            <button
              type="button"
              onClick={onToggleSound}
              className={`btn-toy px-4 py-1.5 text-sm min-w-[78px] ${
                save.settings.soundEnabled ? 'btn-primary-green' : 'btn-cream'
              }`}
            >
              {save.settings.soundEnabled ? t.on : t.off}
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 py-1">
            <div className="flex items-center gap-2.5 font-bold text-amber-950">
              <Music className="w-5 h-5 text-sky-700" />
              {t.backgroundMusic}
            </div>
            <button
              type="button"
              onClick={onToggleMusic}
              className={`btn-toy px-4 py-1.5 text-sm min-w-[78px] ${
                save.settings.musicEnabled ? 'btn-primary-sky' : 'btn-cream'
              }`}
            >
              {save.settings.musicEnabled ? t.on : t.off}
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 py-1">
            <div className="flex items-center gap-2.5 font-bold text-amber-950">
              <Eye className="w-5 h-5 text-purple-700" />
              {t.bubbleSymbols}
            </div>
            <button
              type="button"
              onClick={onToggleSymbols}
              className={`btn-toy px-4 py-1.5 text-sm min-w-[78px] ${
                save.settings.colorblindSymbols ? 'btn-primary-gold' : 'btn-cream'
              }`}
            >
              {save.settings.colorblindSymbols ? t.on : t.off}
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 py-1">
            <div className="flex items-center gap-2.5 font-bold text-amber-950">
              <Shield className="w-5 h-5 text-teal-700" />
              {t.personalizedAds}
            </div>
            <button
              type="button"
              onClick={onTogglePersonalizedAds}
              aria-pressed={personalizedAdsOn}
              className={`btn-toy px-4 py-1.5 text-sm min-w-[78px] ${
                personalizedAdsOn ? 'btn-primary-green' : 'btn-cream'
              }`}
            >
              {personalizedAdsOn ? t.on : t.off}
            </button>
          </div>

          <div className="pt-3 border-t border-amber-900/15 space-y-2">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="btn-toy btn-primary-coral w-full py-2.5 text-sm"
              >
                <RotateCcw className="w-4 h-4" />
                {t.resetProgress}
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="btn-toy btn-cream flex-1 py-2 text-sm"
                >
                  {t.cancel}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                  }}
                  className="btn-toy btn-primary-coral flex-1 py-2 text-sm"
                >
                  {t.confirmReset}
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 pt-2">
            <p className="text-[11px] text-amber-900/65 leading-snug">
              {t.settingsNote}
            </p>
            <a
              href={PRIVACY_POLICY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 inline-flex items-center gap-1 text-[11px] font-bold text-amber-900/80 underline hover:text-amber-950"
            >
              {t.privacyPolicy}
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
