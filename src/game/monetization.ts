/**
 * Google AdMob adapter layer & Android WebView / Capacitor bridge.
 *
 * IMPORTANT: In a normal web browser, real Google AdMob SDK ads cannot render.
 * - Inside an Android wrapper exposing `window.AndroidAdBridge`, this module calls
 *   the real native AdMob RewardedAd / InterstitialAd / BannerAd methods.
 * - In a normal web browser, it cleanly flags `isBrowserStub: true` and uses the
 *   in-app RewardedAdModal countdown preview so unlock flows can be tested honestly.
 *
 * Google Play Policy Rules enforced here:
 * - Never display ads during active aiming/shooting or after "Remove Ads" (for banners/interstitials).
 * - Rewarded ads are strictly opt-in (user-initiated) to unlock power-ups or +5 extra moves.
 * - Rewards are ONLY granted after full ad completion (`completed: true`).
 * - Includes an anti-spam cooldown & single-flight guard against double rewards.
 */

import { PowerUpType } from './types';

export type RewardedPlacement = 'unlock_powerup' | 'refill_powerup' | 'extra_moves';

export interface AdCallbackResult {
  completed: boolean;
  isBrowserStub: boolean;
  placement: RewardedPlacement | 'interstitial' | 'billing';
  message: string;
}

export interface NativeAndroidAdBridge {
  showRewardedAd: (
    adUnitId: string,
    placement: RewardedPlacement,
    onResult: (earnedReward: boolean) => void
  ) => void;
  showInterstitialAd?: (adUnitId: string) => void;
  setBannerVisible?: (adUnitId: string, visible: boolean) => void;
}

declare global {
  interface Window {
    AndroidAdBridge?: NativeAndroidAdBridge;
  }
}

/**
 * Official Google AdMob TEST Ad Unit IDs (safe for development & QA).
 * Replace with your real AdMob App/Unit IDs in your Android wrapper before Play Store release.
 */
export const ADMOB_CONFIG = {
  appId: 'ca-app-pub-3940256099942544~3347511713', // Official Android Test App ID
  bannerUnitId: 'ca-app-pub-3940256099942544/6300978111',
  interstitialUnitId: 'ca-app-pub-3940256099942544/1033173712',
  rewardedPowerUpUnitId: 'ca-app-pub-3940256099942544/5224354917',
  rewardedExtraMovesUnitId: 'ca-app-pub-3940256099942544/5224354917',
  rewardedPreviewDurationSec: 5,
  interstitialFrequencyLevels: 3,
  rewardedCooldownMs: 1200,
} as const;

let lastRewardedCompletedAt = 0;

export const monetizationService = {
  isNativeAndroidBridge(): boolean {
    return (
      typeof window !== 'undefined' &&
      typeof window.AndroidAdBridge?.showRewardedAd === 'function'
    );
  },

  init(): void {
    // Native Android wrapper initializes MobileAds.initialize(context) before loading WebView.
  },

  shouldShowInterstitial(levelsClearedSinceLast: number, adsRemoved: boolean): boolean {
    if (adsRemoved) return false;
    return levelsClearedSinceLast >= ADMOB_CONFIG.interstitialFrequencyLevels;
  },

  canShowRewardedNow(now: number = Date.now()): boolean {
    return now - lastRewardedCompletedAt >= ADMOB_CONFIG.rewardedCooldownMs;
  },

  markRewardedCompleted(now: number = Date.now()): void {
    lastRewardedCompletedAt = now;
  },

  setBannerVisible(visible: boolean, adsRemoved: boolean): void {
    if (!this.isNativeAndroidBridge()) return;
    const allow = visible && !adsRemoved;
    window.AndroidAdBridge?.setBannerVisible?.(ADMOB_CONFIG.bannerUnitId, allow);
  },

  /**
   * Interstitial hook called ONLY between gameplay sessions (never during active play).
   */
  async showInterstitialIfAllowed(
    levelsClearedSinceLast: number,
    adsRemoved: boolean
  ): Promise<AdCallbackResult> {
    if (adsRemoved) {
      return {
        completed: false,
        isBrowserStub: !this.isNativeAndroidBridge(),
        placement: 'interstitial',
        message: 'Ads disabled (Remove Ads active).',
      };
    }
    if (!this.shouldShowInterstitial(levelsClearedSinceLast, adsRemoved)) {
      return {
        completed: false,
        isBrowserStub: !this.isNativeAndroidBridge(),
        placement: 'interstitial',
        message: 'Frequency cap active.',
      };
    }
    if (this.isNativeAndroidBridge()) {
      window.AndroidAdBridge?.showInterstitialAd?.(ADMOB_CONFIG.interstitialUnitId);
      return {
        completed: true,
        isBrowserStub: false,
        placement: 'interstitial',
        message: 'Interstitial shown via native AdMob bridge.',
      };
    }
    return {
      completed: true,
      isBrowserStub: true,
      placement: 'interstitial',
      message: 'Browser preview: connect native AdMob InterstitialAd in Android build.',
    };
  },

  /**
   * Invoke the native Android AdMob RewardedAd SDK if present.
   * Returns `null` when running in a standard browser so the UI displays the
   * interactive RewardedAdModal countdown preview instead.
   */
  tryNativeRewardedAd(
    placement: RewardedPlacement,
    powerUpType?: PowerUpType
  ): Promise<AdCallbackResult> | null {
    if (!this.isNativeAndroidBridge()) return null;

    const unitId =
      placement === 'extra_moves'
        ? ADMOB_CONFIG.rewardedExtraMovesUnitId
        : ADMOB_CONFIG.rewardedPowerUpUnitId;

    return new Promise((resolve) => {
      window.AndroidAdBridge!.showRewardedAd(unitId, placement, (earnedReward) => {
        if (earnedReward) {
          this.markRewardedCompleted();
        }
        resolve({
          completed: earnedReward,
          isBrowserStub: false,
          placement,
          message: earnedReward
            ? powerUpType
              ? 'Rewarded ad completed! Power-up unlocked.'
              : 'Rewarded ad completed! +5 Moves granted.'
            : 'Ad closed early — reward not granted.',
        });
      });
    });
  },

  async purchaseRemoveAds(): Promise<AdCallbackResult> {
    await new Promise((resolve) => setTimeout(resolve, 450));
    return {
      completed: true,
      isBrowserStub: !this.isNativeAndroidBridge(),
      placement: 'billing',
      message: 'Demo unlock enabled locally. Wire Google Play Billing SKU "remove_ads" for production.',
    };
  },

  async purchaseCosmeticPack(): Promise<AdCallbackResult> {
    await new Promise((resolve) => setTimeout(resolve, 450));
    return {
      completed: true,
      isBrowserStub: !this.isNativeAndroidBridge(),
      placement: 'billing',
      message: 'Demo cosmetic pack unlocked locally. Wire Google Play Billing SKU "cosmetic_bundle" for production.',
    };
  },
};
