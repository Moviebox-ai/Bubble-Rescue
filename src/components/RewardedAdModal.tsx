import { useEffect, useState } from 'react';
import { CheckCircle2, Film, Lock, ShieldCheck, X } from 'lucide-react';
import { POWER_UPS } from '../game/constants';
import { UNITY_ADS_CONFIG, RewardedPlacement } from '../game/monetization';
import { PowerUpType } from '../game/types';
import { useDialogFocus } from './GameHudOverlays';
import { PowerUpIcon } from './PowerUpIcons';

interface RewardedAdModalProps {
  placement: RewardedPlacement;
  powerUpType?: PowerUpType;
  durationSec?: number;
  onComplete: () => void;
  onCancel: () => void;
}

export function RewardedAdModal({
  placement,
  powerUpType,
  durationSec = UNITY_ADS_CONFIG.rewardedPreviewDurationSec,
  onComplete,
  onCancel,
}: RewardedAdModalProps) {
  const safeDuration = Number.isFinite(durationSec) && durationSec > 0 ? durationSec : 5;
  const [remaining, setRemaining] = useState(safeDuration);
  const completed = remaining <= 0;
  const panelRef = useDialogFocus();

  useEffect(() => {
    setRemaining(safeDuration);
    const timer = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [safeDuration, placement, powerUpType]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      if (completed) {
        onComplete();
      } else {
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [completed, onCancel, onComplete]);

  const powerUpDef = powerUpType ? POWER_UPS.find((p) => p.id === powerUpType) : null;
  const progressPct = Math.min(100, Math.round(((safeDuration - remaining) / safeDuration) * 100));

  const title =
    placement === 'double_coins'
      ? 'Watch Ad to Double Your Coins'
      : placement === 'extra_moves'
      ? 'Watch Ad for +5 Extra Moves'
      : placement === 'unlock_powerup' && powerUpDef
      ? `Unlock ${powerUpDef.name} Power-Up`
      : powerUpDef
      ? `Refill +1 ${powerUpDef.name}`
      : 'Rewarded Video';

  const rewardLabel =
    placement === 'double_coins'
      ? '2× Bonus Coins'
      : placement === 'extra_moves'
      ? '+5 Extra Moves'
      : powerUpDef
      ? placement === 'unlock_powerup'
        ? `${powerUpDef.name} Unlocked + 1 Charge`
        : `+1 ${powerUpDef.name} Charge`
      : 'Reward';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rewarded-ad-title"
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className="w-full max-w-sm rounded-3xl overflow-hidden bg-slate-900 border-2 border-amber-300/80 shadow-2xl text-white animate-pop-in focus:outline-none"
      >
        {/* Top Unity Ads Header */}
        <div className="flex items-center justify-between px-4 py-2.5 bg-slate-950/90 border-b border-slate-700/80">
          <div className="flex items-center gap-2 min-w-0">
            <Film className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
            <span className="text-xs font-extrabold tracking-wide text-amber-100 truncate">
              Unity Ads · Rewarded
            </span>
          </div>
          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-300/35 shrink-0">
            Browser Preview
          </span>
        </div>

        {/* Video Ad Content Frame */}
        <div className="p-5 flex flex-col items-center text-center gap-4">
          <div className="w-full rounded-2xl bg-slate-800 border border-slate-700 px-4 py-5 flex flex-col items-center gap-3 relative overflow-hidden">
            <div className="w-16 h-16 rounded-2xl bg-amber-400/15 border-2 border-amber-300/50 flex items-center justify-center shadow-inner">
              {powerUpType ? (
                <PowerUpIcon type={powerUpType} className="w-11 h-11" />
              ) : (
                <Film className="w-9 h-9 text-amber-300" aria-hidden="true" />
              )}
            </div>

            <div>
              <h2 id="rewarded-ad-title" className="font-display text-xl font-bold text-white">
                {title}
              </h2>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                {completed
                  ? `Ad finished! Tap below to claim: ${rewardLabel}.`
                  : powerUpDef
                  ? powerUpDef.shortDesc
                  : 'Complete the short video to receive your bonus moves.'}
              </p>
            </div>

            {/* Countdown ring / status readout */}
            <div
              className={`mt-1 px-3 py-1 rounded-full text-xs font-extrabold tabular-nums flex items-center gap-1.5 border ${
                completed
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50'
                  : 'bg-amber-400/15 text-amber-200 border-amber-300/40'
              }`}
            >
              {completed ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  Reward Ready!
                </>
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5" />
                  Reward unlocks in {remaining}s
                </>
              )}
            </div>

            {/* Progress Bar */}
            <div className="w-full h-2 rounded-full bg-slate-700 overflow-hidden mt-1">
              <div
                className={`h-full rounded-full transition-all duration-700 ${
                  completed ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Honest platform note */}
          <div className="flex items-start gap-2 text-left text-[11px] leading-snug text-slate-400 bg-slate-950/60 rounded-xl px-3 py-2 border border-slate-800">
            <ShieldCheck className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Browser preview: Unity Ads cannot run on a normal website or GitHub Pages. Closing
              early skips the reward. Real ads run inside the Android app (Unity Ads) or on
              Playgama.com (Playgama Bridge).
            </span>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2.5 w-full">
            {!completed && (
              <button
                type="button"
                onClick={onCancel}
                className="btn-toy btn-cream flex-1 py-2.5 text-sm text-amber-950"
              >
                <X className="w-4 h-4" />
                Skip (No Reward)
              </button>
            )}
            <button
              type="button"
              disabled={!completed}
              onClick={onComplete}
              className={`btn-toy flex-1 py-2.5 text-sm ${
                completed ? 'btn-primary-green' : 'bg-slate-700 text-slate-400 border-slate-600 cursor-not-allowed shadow-none'
              }`}
            >
              {completed ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  Claim {rewardLabel}
                </>
              ) : (
                `Waiting ${remaining}s...`
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
