import { useState } from 'react';
import { ArrowLeft, Award, Calendar, Check, Coins, ShieldCheck, Trophy } from 'lucide-react';
import { ACHIEVEMENTS, DAILY_LOGIN_REWARDS, WORLDS } from '../game/constants';
import { canClaimDailyLogin, getAchievementMetric } from '../game/save-manager';
import { SaveData } from '../game/types';

interface RewardsScreenProps {
  save: SaveData;
  onClaimDailyLogin: () => void;
  onClaimDailyMission: () => void;
  onClaimAchievement: (id: string) => void;
  onPurchaseRemoveAds: () => void;
  onPurchaseCosmeticPack: () => void;
  onBack: () => void;
}

export function RewardsScreen({
  save,
  onClaimDailyLogin,
  onClaimDailyMission,
  onClaimAchievement,
  onPurchaseRemoveAds,
  onPurchaseCosmeticPack,
  onBack,
}: RewardsScreenProps) {
  const [tab, setTab] = useState<'daily' | 'badges' | 'scores'>('daily');
  const loginReady = canClaimDailyLogin(save);
  const missionReady =
    !save.dailyMission.claimed &&
    save.dailyMission.progressRescues >= save.dailyMission.targetRescues;
  const missionPct = Math.min(
    100,
    Math.round((save.dailyMission.progressRescues / save.dailyMission.targetRescues) * 100)
  );
  const galaxyBg = WORLDS[4].backgroundUrl;

  return (
    <div
      className="fixed inset-0 flex flex-col overflow-hidden"
      style={{
        backgroundImage: `url(${galaxyBg})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <div className="absolute inset-0 bg-indigo-950/32 pointer-events-none" />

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
          Rewards &amp; Ranks
        </h1>

        <div className="game-hud-plate rounded-xl px-3 py-1.5 flex items-center gap-1.5 text-sm font-display font-bold tabular-nums text-amber-950 shrink-0">
          <Coins className="w-4 h-4 text-amber-600" />
          {save.coins}
        </div>
      </div>

      <div className="relative z-10 flex justify-center px-4 pb-3 gap-2">
        <button
          type="button"
          onClick={() => setTab('daily')}
          className={`btn-toy px-4 py-2 text-sm whitespace-nowrap ${
            tab === 'daily' ? 'btn-primary-gold' : 'btn-cream'
          }`}
        >
          <Calendar className="w-4 h-4" />
          Daily
        </button>
        <button
          type="button"
          onClick={() => setTab('badges')}
          className={`btn-toy px-4 py-2 text-sm whitespace-nowrap ${
            tab === 'badges' ? 'btn-primary-sky' : 'btn-cream'
          }`}
        >
          <Award className="w-4 h-4" />
          Badges
        </button>
        <button
          type="button"
          onClick={() => setTab('scores')}
          className={`btn-toy px-4 py-2 text-sm whitespace-nowrap ${
            tab === 'scores' ? 'btn-primary-green' : 'btn-cream'
          }`}
        >
          <Trophy className="w-4 h-4" />
          Scores
        </button>
      </div>

      <main className="relative z-10 flex-1 overflow-y-auto scroll-clean px-4 sm:px-6 pb-6">
        <div className="max-w-3xl mx-auto game-panel p-4 sm:p-6 space-y-6">
          {tab === 'daily' && (
            <>
              {/* Daily Login 7-Day Track */}
              <section>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div>
                    <h2 className="font-display text-xl font-bold text-amber-950">Daily Login Gift</h2>
                    <p className="text-xs sm:text-sm text-amber-900/75">
                      Current streak: <span className="font-bold tabular-nums">{save.dailyLogin.streak}</span> day{save.dailyLogin.streak === 1 ? '' : 's'}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={!loginReady}
                    onClick={onClaimDailyLogin}
                    className={`btn-toy px-5 py-2 text-sm whitespace-nowrap ${
                      loginReady ? 'btn-primary-green' : 'btn-cream'
                    }`}
                  >
                    {loginReady ? 'Claim Gift' : 'Claimed Today'}
                  </button>
                </div>

                <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                  {DAILY_LOGIN_REWARDS.map((amt, i) => {
                    const dayNum = i + 1;
                    const claimed = dayNum <= save.dailyLogin.streak;
                    const isNext = loginReady && dayNum === (save.dailyLogin.streak >= 7 ? 1 : save.dailyLogin.streak + 1);
                    return (
                      <div
                        key={dayNum}
                        className={`rounded-xl p-2 text-center border-2 ${
                          claimed
                            ? 'bg-emerald-50 border-emerald-500 text-emerald-950'
                            : isNext
                            ? 'bg-amber-100 border-amber-500 text-amber-950'
                            : 'bg-white/75 border-amber-200 text-amber-900/70'
                        }`}
                      >
                        <div className="text-[11px] font-bold">Day {dayNum}</div>
                        <div className="font-display font-bold text-sm tabular-nums mt-0.5 flex items-center justify-center gap-0.5">
                          {claimed ? <Check className="w-4 h-4 text-emerald-600" /> : amt}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Daily Rescue Mission */}
              <section className="pt-4 border-t border-amber-900/15">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex-1 min-w-[200px]">
                    <h2 className="font-display text-xl font-bold text-amber-950">Daily Rescue Mission</h2>
                    <p className="text-sm text-amber-900/80 mb-2">
                      Rescue {save.dailyMission.targetRescues} baby animals today to earn{' '}
                      <span className="font-bold tabular-nums">{save.dailyMission.rewardCoins}</span> coins.
                    </p>
                    <div className="w-full h-3 rounded-full bg-amber-950/15 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                        style={{ width: `${missionPct}%` }}
                      />
                    </div>
                    <div className="text-xs font-bold text-amber-900/70 mt-1 tabular-nums">
                      {save.dailyMission.progressRescues}/{save.dailyMission.targetRescues} rescued today
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!missionReady}
                    onClick={onClaimDailyMission}
                    className={`btn-toy px-5 py-2.5 text-sm whitespace-nowrap ${
                      save.dailyMission.claimed
                        ? 'btn-cream'
                        : missionReady
                        ? 'btn-primary-gold'
                        : 'btn-cream'
                    }`}
                  >
                    {save.dailyMission.claimed ? 'Claimed' : missionReady ? 'Claim Reward' : 'In Progress'}
                  </button>
                </div>
              </section>

              {/* Store preview stubs clearly labeled */}
              <section className="pt-4 border-t border-amber-900/15">
                <h2 className="font-display text-lg font-bold text-amber-950 mb-1">
                  Optional Upgrades (Browser Demo Mode)
                </h2>
                <p className="text-xs text-amber-900/70 mb-3">
                  Real Google Play Billing and AdMob purchases must be connected in an Android wrapper. These buttons test the unlock states locally with no real money.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={save.monetization.adsRemoved}
                    onClick={onPurchaseRemoveAds}
                    className={`btn-toy py-3 px-4 text-sm ${
                      save.monetization.adsRemoved ? 'btn-primary-green' : 'btn-cream'
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4" />
                    {save.monetization.adsRemoved ? 'Remove Ads Active (Demo)' : 'Test Remove Ads Unlock'}
                  </button>
                  <button
                    type="button"
                    disabled={save.monetization.premiumPackOwned}
                    onClick={onPurchaseCosmeticPack}
                    className={`btn-toy py-3 px-4 text-sm ${
                      save.monetization.premiumPackOwned ? 'btn-primary-green' : 'btn-primary-sky'
                    }`}
                  >
                    <Coins className="w-4 h-4" />
                    {save.monetization.premiumPackOwned ? 'Skin Bundle Unlocked (Demo)' : 'Test Cosmetic Skin Bundle'}
                  </button>
                </div>
              </section>
            </>
          )}

          {tab === 'badges' && (
            <div className="space-y-3">
              {ACHIEVEMENTS.map((ach) => {
                const value = getAchievementMetric(save, ach.metric);
                const complete = value >= ach.target;
                const claimed = save.claimedAchievements.includes(ach.id);
                const pct = Math.min(100, Math.round((value / ach.target) * 100));

                return (
                  <div
                    key={ach.id}
                    className="rounded-2xl p-4 bg-white/88 border-2 border-amber-200 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex-1 min-w-[200px]">
                      <div className="flex items-center gap-2">
                        <Award
                          className={`w-5 h-5 shrink-0 ${
                            complete ? 'text-amber-500' : 'text-stone-400'
                          }`}
                        />
                        <h3 className="font-display font-bold text-amber-950">{ach.title}</h3>
                      </div>
                      <p className="text-xs text-amber-900/75 mt-0.5">{ach.description}</p>
                      <div className="w-full max-w-xs h-2 rounded-full bg-amber-950/12 overflow-hidden mt-2">
                        <div
                          className="h-full rounded-full bg-amber-400"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="text-[11px] font-bold text-amber-900/60 mt-1 tabular-nums">
                        {Math.min(value, ach.target)}/{ach.target} · Reward {ach.rewardCoins} coins
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!complete || claimed}
                      onClick={() => onClaimAchievement(ach.id)}
                      className={`btn-toy px-4 py-2 text-xs whitespace-nowrap ${
                        claimed
                          ? 'btn-cream'
                          : complete
                          ? 'btn-primary-gold'
                          : 'btn-cream'
                      }`}
                    >
                      {claimed ? 'Claimed' : complete ? `Claim +${ach.rewardCoins}` : 'Locked'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'scores' && (
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-amber-900/15 mb-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-amber-950">Local Leaderboard</h2>
                  <p className="text-xs text-amber-900/70">Top 10 personal level scores saved on this device</p>
                </div>
                <div className="text-right">
                  <div className="text-xs font-bold text-amber-900/60">High Score</div>
                  <div className="font-display text-2xl font-bold text-amber-950 tabular-nums">
                    {save.highScore}
                  </div>
                </div>
              </div>

              {save.leaderboard.length === 0 ? (
                <div className="text-center py-8 text-amber-900/70 font-semibold">
                  Complete your first level to appear on the local leaderboard.
                </div>
              ) : (
                <div className="divide-y divide-amber-900/10">
                  {save.leaderboard.map((entry, idx) => (
                    <div
                      key={`${entry.level}-${entry.score}-${idx}`}
                      className="flex items-center justify-between py-2.5 px-2 text-sm"
                    >
                      <div className="flex items-center gap-3">
                        <span className="font-display font-bold w-6 text-amber-700 tabular-nums">
                          #{idx + 1}
                        </span>
                        <div>
                          <div className="font-bold text-amber-950">Level {entry.level}</div>
                          <div className="text-xs text-amber-900/60">{entry.date} · {entry.stars}★</div>
                        </div>
                      </div>
                      <span className="font-display font-bold text-lg text-amber-950 tabular-nums">
                        {entry.score}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
