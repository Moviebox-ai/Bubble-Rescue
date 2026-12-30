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
  setPlaygamaBannerVisible,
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

export interface NativeAndroidJavascriptBridge {
  showRewardedAd: (requestId: string, adUnitId: string, placement: string) => void;
  showInterstitialAd?: (adUnitId: string) => void;
  setBannerVisible?: (adUnitId: string, visible: boolean) => void;
}

declare global {
  interface Window {
    AndroidAdBridge?: NativeAndroidAdBridge;
    AndroidAdBridgeNative?: NativeAndroidJavascriptBridge;
    __gublooOnRewardedResult?: (requestId: string, earnedReward: boolean) => void;
  }
}

/**
 * Google AdMob App/Unit IDs.
 * Reads overrides from VITE_ADMOB_* env vars at build time and defaults to the
 * configured production IDs for Gubloo Bubble Rescue.
 * Banner Unit ID remains empty until a dedicated banner ad unit is provided.
 */
const readEnv = (key: string, fallback: string): string => {
  const val = (typeof import.meta !== 'undefined' && import.meta.env?.[key]) as string | undefined;
  return val && val.trim().length > 0 ? val.trim() : fallback;
};

const TEST_ADMOB_PREFIX = 'ca-app-pub-3940256099942544';
const DEFAULT_ADMOB_APP_ID = 'ca-app-pub-5703232582358249~8838465731';
const DEFAULT_ADMOB_BANNER_UNIT_ID = 'ca-app-pub-5703232582358249/4864250061';
const DEFAULT_ADMOB_REWARDED_UNIT_ID = 'ca-app-pub-5703232582358249/6861314289';

export const ADMOB_CONFIG = Object.freeze({
  appId: readEnv('VITE_ADMOB_APP_ID', DEFAULT_ADMOB_APP_ID),
  bannerUnitId: readEnv('VITE_ADMOB_BANNER_UNIT_ID', DEFAULT_ADMOB_BANNER_UNIT_ID),
  interstitialUnitId: readEnv('VITE_ADMOB_INTERSTITIAL_UNIT_ID', ''),
  rewardedPowerUpUnitId: readEnv(
    'VITE_ADMOB_REWARDED_POWERUP_UNIT_ID',
    DEFAULT_ADMOB_REWARDED_UNIT_ID
  ),
  rewardedExtraMovesUnitId: readEnv(
    'VITE_ADMOB_REWARDED_EXTRA_MOVES_UNIT_ID',
    DEFAULT_ADMOB_REWARDED_UNIT_ID
  ),
  rewardedPreviewDurationSec: 5,
  interstitialFrequencyLevels: 3,
  rewardedCooldownMs: 1200,
} as const);

export function isUsingTestAdMobIds(): boolean {
  return (
    ADMOB_CONFIG.appId.startsWith(TEST_ADMOB_PREFIX) ||
    (ADMOB_CONFIG.bannerUnitId.length > 0 &&
      ADMOB_CONFIG.bannerUnitId.startsWith(TEST_ADMOB_PREFIX)) ||
    (ADMOB_CONFIG.interstitialUnitId.length > 0 &&
      ADMOB_CONFIG.interstitialUnitId.startsWith(TEST_ADMOB_PREFIX)) ||
    ADMOB_CONFIG.rewardedPowerUpUnitId.startsWith(TEST_ADMOB_PREFIX) ||
    ADMOB_CONFIG.rewardedExtraMovesUnitId.startsWith(TEST_ADMOB_PREFIX)
  );
}

let lastRewardedCompletedAt = 0;
let rewardedRequestSeq = 0;
const pendingRewardedCallbacks = new Map<string, (earnedReward: boolean) => void>();

function ensureNativeRewardedCallbackReceiver(): void {
  if (typeof window === 'undefined') return;
  if (typeof window.__gublooOnRewardedResult === 'function') return;
  window.__gublooOnRewardedResult = (requestId: string, earnedReward: boolean) => {
    const callback = pendingRewardedCallbacks.get(requestId);
    if (!callback) return;
    pendingRewardedCallbacks.delete(requestId);
    callback(Boolean(earnedReward));
  };
}

export const monetizationService = Object.freeze({
  isNativeAndroidBridge(): boolean {
    if (typeof window === 'undefined') return false;
    return (
      typeof window.AndroidAdBridge?.showRewardedAd === 'function' ||
      typeof window.AndroidAdBridgeNative?.showRewardedAd === 'function'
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
    const allow = visible && !adsRemoved;
    if (this.isNativeAndroidBridge()) {
      if (!ADMOB_CONFIG.bannerUnitId) return;
      if (typeof window.AndroidAdBridgeNative?.setBannerVisible === 'function') {
        window.AndroidAdBridgeNative.setBannerVisible(ADMOB_CONFIG.bannerUnitId, allow);
        return;
      }
      window.AndroidAdBridge?.setBannerVisible?.(ADMOB_CONFIG.bannerUnitId, allow);
      return;
    }
    if (isPlaygamaPlatformActive()) {
      setPlaygamaBannerVisible(allow, 'menu_banner');
    }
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
      if (!ADMOB_CONFIG.interstitialUnitId) {
        return {
          completed: false,
          isBrowserStub: false,
          placement: 'interstitial',
          message: 'Interstitial unit ID not configured.',
        };
      }
      if (typeof window.AndroidAdBridgeNative?.showInterstitialAd === 'function') {
        window.AndroidAdBridgeNative.showInterstitialAd(ADMOB_CONFIG.interstitialUnitId);
      } else {
        window.AndroidAdBridge?.showInterstitialAd?.(ADMOB_CONFIG.interstitialUnitId);
      }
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

    const formatResult = (earnedReward: boolean): AdCallbackResult => {
      if (earnedReward) {
        this.markRewardedCompleted();
      }
      return {
        completed: earnedReward,
        isBrowserStub: false,
        placement,
        message: earnedReward
          ? powerUpType
            ? 'Rewarded ad completed! Power-up unlocked.'
            : 'Rewarded ad completed! +5 Moves granted.'
          : 'Ad closed early — reward not granted.',
      };
    };

    if (typeof window.AndroidAdBridgeNative?.showRewardedAd === 'function') {
      ensureNativeRewardedCallbackReceiver();
      const requestId = `rew_${++rewardedRequestSeq}_${Date.now()}`;
      return new Promise((resolve) => {
        pendingRewardedCallbacks.set(requestId, (earnedReward) => {
          resolve(formatResult(earnedReward));
        });
        try {
          window.AndroidAdBridgeNative!.showRewardedAd(requestId, unitId, placement);
        } catch {
          pendingRewardedCallbacks.delete(requestId);
          resolve(formatResult(false));
        }
      });
    }

    return new Promise((resolve) => {
      window.AndroidAdBridge!.showRewardedAd(unitId, placement, (earnedReward) => {
        resolve(formatResult(earnedReward));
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
