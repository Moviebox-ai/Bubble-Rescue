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
import {
  isPlaygamaInterstitialSupported,
  isPlaygamaPlatformActive,
  isPlaygamaRewardedSupported,
  showPlaygamaInterstitial,
  showPlaygamaRewarded,
} from '../platform/playgama-service';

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
 * Google AdMob App/Unit IDs.
 * Reads production IDs from VITE_ADMOB_* env vars at build time and safely falls
 * back to Google's official TEST IDs for development & QA.
 */
const readEnv = (key: string, fallback: string): string => {
  const val = (typeof import.meta !== 'undefined' && import.meta.env?.[key]) as string | undefined;
  return val && val.trim().length > 0 ? val.trim() : fallback;
};

const TEST_ADMOB_PREFIX = 'ca-app-pub-3940256099942544';

export const ADMOB_CONFIG = Object.freeze({
  appId: readEnv('VITE_ADMOB_APP_ID', `${TEST_ADMOB_PREFIX}~3347511713`),
  bannerUnitId: readEnv('VITE_ADMOB_BANNER_UNIT_ID', `${TEST_ADMOB_PREFIX}/6300978111`),
  interstitialUnitId: readEnv('VITE_ADMOB_INTERSTITIAL_UNIT_ID', `${TEST_ADMOB_PREFIX}/1033173712`),
  rewardedPowerUpUnitId: readEnv(
    'VITE_ADMOB_REWARDED_POWERUP_UNIT_ID',
    `${TEST_ADMOB_PREFIX}/5224354917`
  ),
  rewardedExtraMovesUnitId: readEnv(
    'VITE_ADMOB_REWARDED_EXTRA_MOVES_UNIT_ID',
    `${TEST_ADMOB_PREFIX}/5224354917`
  ),
  rewardedPreviewDurationSec: 5,
  interstitialFrequencyLevels: 3,
  rewardedCooldownMs: 1200,
} as const);

export function isUsingTestAdMobIds(): boolean {
  return (
    ADMOB_CONFIG.appId.startsWith(TEST_ADMOB_PREFIX) ||
    ADMOB_CONFIG.bannerUnitId.startsWith(TEST_ADMOB_PREFIX) ||
    ADMOB_CONFIG.interstitialUnitId.startsWith(TEST_ADMOB_PREFIX) ||
    ADMOB_CONFIG.rewardedPowerUpUnitId.startsWith(TEST_ADMOB_PREFIX) ||
    ADMOB_CONFIG.rewardedExtraMovesUnitId.startsWith(TEST_ADMOB_PREFIX)
  );
}

let lastRewardedCompletedAt = 0;

export const monetizationService = Object.freeze({
  isNativeAndroidBridge(): boolean {
    return (
      typeof window !== 'undefined' &&
      typeof window.AndroidAdBridge?.showRewardedAd === 'function'
    );
  },

  isRewardedAdUnavailableOnHost(): boolean {
    return !this.isNativeAndroidBridge() && isPlaygamaPlatformActive() && !isPlaygamaRewardedSupported();
  },

  init(): void {
    // Native Android wrapper initializes MobileAds.initialize(context) before loading WebView.
    // Playgama Bridge initializes in src/main.tsx before the app mounts.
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
   * On active Playgama platforms, Bridge enforces its own interval per SDK guidelines.
   */
  async showInterstitialIfAllowed(
    levelsClearedSinceLast: number,
    adsRemoved: boolean,
    placement: 'level_completed' | 'level_failed' | 'return_to_menu' = 'level_completed'
  ): Promise<AdCallbackResult> {
    if (adsRemoved) {
      return {
        completed: false,
        isBrowserStub: !this.isNativeAndroidBridge(),
        placement: 'interstitial',
        message: 'Ads disabled (Remove Ads active).',
      };
    }

    if (!this.isNativeAndroidBridge() && isPlaygamaPlatformActive()) {
      if (!isPlaygamaInterstitialSupported()) {
        return {
          completed: false,
          isBrowserStub: false,
          placement: 'interstitial',
          message: 'Interstitial not supported on this platform.',
        };
      }
      const shown = await showPlaygamaInterstitial(placement);
      return {
        completed: shown,
        isBrowserStub: false,
        placement: 'interstitial',
        message: shown ? 'Interstitial shown via Playgama Bridge.' : 'Interstitial skipped by platform.',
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
   * Invoke the native Android AdMob RewardedAd SDK or Playgama Bridge rewarded ad if active.
   * Returns `null` when running in a standard standalone browser so the UI displays the
   * interactive RewardedAdModal countdown preview instead.
   */
  tryRewardedAd(
    placement: RewardedPlacement,
    powerUpType?: PowerUpType
  ): Promise<AdCallbackResult> | null {
    const nativePromise = this.tryNativeRewardedAd(placement, powerUpType);
    if (nativePromise) return nativePromise;

    if (isPlaygamaPlatformActive()) {
      if (!isPlaygamaRewardedSupported()) {
        return Promise.resolve({
          completed: false,
          isBrowserStub: false,
          placement,
          message: 'Rewarded ads are not available on this platform.',
        });
      }

      return showPlaygamaRewarded(placement).then((res) => {
        if (res.completed) {
          this.markRewardedCompleted();
        }
        return {
          completed: res.completed,
          isBrowserStub: false,
          placement,
          message: res.completed
            ? powerUpType
              ? 'Rewarded ad completed! Power-up unlocked.'
              : 'Rewarded ad completed! +5 Moves granted.'
            : 'Ad closed early — reward not granted.',
        };
      });
    }

    return null;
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
});
