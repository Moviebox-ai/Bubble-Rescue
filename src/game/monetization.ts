/**
 * Unity Ads adapter layer & Android WebView native bridge.
 *
 * IMPORTANT: In a normal web browser, native Unity Ads SDK ads cannot render.
 * - Inside an Android wrapper exposing `window.AndroidAdBridgeNative`, this module calls
 *   the real native Unity Ads 4.22.0 SDK (Banner / Interstitial / Rewarded).
 * - On Playgama hosts, it routes directly through Playgama Bridge v2.5.4 (never preview modal).
 * - In a normal standalone web browser, it cleanly flags `isBrowserStub: true` and uses the
 *   in-app RewardedAdModal countdown preview so unlock flows can be tested honestly.
 *
 * Store Policy Rules enforced here:
 * - Never overlap active aiming/shooting controls or power-ups with ads; native banners
 *   render in a dedicated bottom strip strictly below the WebView power-ups dock.
 * - Rewarded ads are strictly opt-in (user-initiated) to unlock power-ups or +5 extra moves.
 * - Rewards are ONLY granted after full ad completion (`completed: true`).
 * - Includes an anti-spam cooldown & single-flight guard against double rewards.
 */

import { PowerUpType } from './types';
import {
  isPlaygamaHostEnvironment,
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
    placementId: string,
    placement: RewardedPlacement,
    onResult: (earnedReward: boolean) => void
  ) => void;
  showInterstitialAd?: (placementId: string) => void;
  setBannerVisible?: (placementId: string, visible: boolean) => void;
}

export interface NativeAndroidJavascriptBridge {
  showRewardedAd: (requestId: string, placementId: string, placement: string) => void;
  showInterstitialAd?: (placementId: string) => void;
  setBannerVisible?: (placementId: string, visible: boolean) => void;
}

declare global {
  interface Window {
    AndroidAdBridge?: NativeAndroidAdBridge;
    AndroidAdBridgeNative?: NativeAndroidJavascriptBridge;
    __gublooOnRewardedResult?: (requestId: string, earnedReward: boolean) => void;
  }
}

/**
 * Unity Ads Game ID and Network Placement IDs.
 * Reads optional overrides from VITE_UNITY_ADS_* env vars at build time and defaults
 * to the configured production Unity Ads identifiers for Gubloo Bubble Rescue.
 *
 * SECURITY: Never place server-side reporting credentials (such as Stats API Key)
 * in client code or bundles.
 */
const readEnv = (key: string, fallback: string): string => {
  const val = (typeof import.meta !== 'undefined' && import.meta.env?.[key]) as string | undefined;
  return val && val.trim().length > 0 ? val.trim() : fallback;
};

const DEFAULT_UNITY_ADS_GAME_ID = '800573544';
const DEFAULT_UNITY_ADS_BANNER_PLACEMENT_ID = 'BP_Banner_Android';
const DEFAULT_UNITY_ADS_INTERSTITIAL_PLACEMENT_ID = 'BP_Interstitial_Android';
const DEFAULT_UNITY_ADS_REWARDED_PLACEMENT_ID = 'BP_Rewarded_Android';

export const UNITY_ADS_CONFIG = Object.freeze({
  gameId: readEnv('VITE_UNITY_ADS_GAME_ID', DEFAULT_UNITY_ADS_GAME_ID),
  bannerPlacementId: readEnv(
    'VITE_UNITY_ADS_BANNER_PLACEMENT_ID',
    DEFAULT_UNITY_ADS_BANNER_PLACEMENT_ID
  ),
  interstitialPlacementId: readEnv(
    'VITE_UNITY_ADS_INTERSTITIAL_PLACEMENT_ID',
    DEFAULT_UNITY_ADS_INTERSTITIAL_PLACEMENT_ID
  ),
  rewardedPowerUpPlacementId: readEnv(
    'VITE_UNITY_ADS_REWARDED_POWERUP_PLACEMENT_ID',
    DEFAULT_UNITY_ADS_REWARDED_PLACEMENT_ID
  ),
  rewardedExtraMovesPlacementId: readEnv(
    'VITE_UNITY_ADS_REWARDED_EXTRA_MOVES_PLACEMENT_ID',
    DEFAULT_UNITY_ADS_REWARDED_PLACEMENT_ID
  ),
  rewardedPreviewDurationSec: 5,
  interstitialFrequencyLevels: 3,
  rewardedCooldownMs: 1200,
} as const);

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
    if (this.isNativeAndroidBridge()) return false;
    if (isPlaygamaPlatformActive()) return !isPlaygamaRewardedSupported();
    return isPlaygamaHostEnvironment();
  },

  init(): void {
    // Native Android wrapper initializes UnityAds.initialize(...) before loading WebView.
    // Playgama Bridge initializes in src/main.tsx before the app mounts.
  },

  shouldShowInterstitial(levelsClearedSinceLast: number, adsRemoved: boolean): boolean {
    if (adsRemoved) return false;
    return levelsClearedSinceLast >= UNITY_ADS_CONFIG.interstitialFrequencyLevels;
  },

  canShowRewardedNow(now: number = Date.now()): boolean {
    return now - lastRewardedCompletedAt >= UNITY_ADS_CONFIG.rewardedCooldownMs;
  },

  markRewardedCompleted(now: number = Date.now()): void {
    lastRewardedCompletedAt = now;
  },

  setBannerVisible(visible: boolean, adsRemoved: boolean): void {
    const allow = visible && !adsRemoved;
    if (this.isNativeAndroidBridge()) {
      if (!UNITY_ADS_CONFIG.bannerPlacementId) return;
      if (typeof window.AndroidAdBridgeNative?.setBannerVisible === 'function') {
        window.AndroidAdBridgeNative.setBannerVisible(UNITY_ADS_CONFIG.bannerPlacementId, allow);
        return;
      }
      window.AndroidAdBridge?.setBannerVisible?.(UNITY_ADS_CONFIG.bannerPlacementId, allow);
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

    if (!this.isNativeAndroidBridge() && isPlaygamaHostEnvironment()) {
      return {
        completed: false,
        isBrowserStub: false,
        placement: 'interstitial',
        message: 'Interstitial not available on this platform.',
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
      if (!UNITY_ADS_CONFIG.interstitialPlacementId) {
        return {
          completed: false,
          isBrowserStub: false,
          placement: 'interstitial',
          message: 'Interstitial placement ID not configured.',
        };
      }
      if (typeof window.AndroidAdBridgeNative?.showInterstitialAd === 'function') {
        window.AndroidAdBridgeNative.showInterstitialAd(UNITY_ADS_CONFIG.interstitialPlacementId);
      } else {
        window.AndroidAdBridge?.showInterstitialAd?.(UNITY_ADS_CONFIG.interstitialPlacementId);
      }
      return {
        completed: true,
        isBrowserStub: false,
        placement: 'interstitial',
        message: 'Interstitial shown via native Unity Ads bridge.',
      };
    }
    return {
      completed: true,
      isBrowserStub: true,
      placement: 'interstitial',
      message: 'Browser preview: native Unity Ads Interstitial runs in the Android build.',
    };
  },

  /**
   * Invoke the native Android Unity Ads RewardedAd SDK or Playgama Bridge rewarded ad if active.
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

    if (isPlaygamaHostEnvironment()) {
      return Promise.resolve({
        completed: false,
        isBrowserStub: false,
        placement,
        message: 'Rewarded ads are currently unavailable on this platform.',
      });
    }

    return null;
  },

  /**
   * Invoke the native Android Unity Ads RewardedAd SDK if present.
   * Returns `null` when running in a standard browser so the UI displays the
   * interactive RewardedAdModal countdown preview instead.
   */
  tryNativeRewardedAd(
    placement: RewardedPlacement,
    powerUpType?: PowerUpType
  ): Promise<AdCallbackResult> | null {
    if (!this.isNativeAndroidBridge()) return null;

    const placementId =
      placement === 'extra_moves'
        ? UNITY_ADS_CONFIG.rewardedExtraMovesPlacementId
        : UNITY_ADS_CONFIG.rewardedPowerUpPlacementId;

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
          window.AndroidAdBridgeNative!.showRewardedAd(requestId, placementId, placement);
        } catch {
          pendingRewardedCallbacks.delete(requestId);
          resolve(formatResult(false));
        }
      });
    }

    return new Promise((resolve) => {
      window.AndroidAdBridge!.showRewardedAd(placementId, placement, (earnedReward) => {
        resolve(formatResult(earnedReward));
      });
    });
  },
});
