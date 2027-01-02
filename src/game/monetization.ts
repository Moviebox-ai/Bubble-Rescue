/**
 * Unity Ads adapter layer & Android WebView native bridge.
 *
 * IMPORTANT: In a normal web browser, native Unity Ads SDK ads cannot render.
 * - Inside the Android wrapper, prefers origin- & main-frame-scoped `window.GublooAdBridge`
 *   (WebViewCompat.addWebMessageListener), with fallback to `AndroidAdBridgeNative` / `AndroidAdBridge`.
 * - On Playgama hosts, routes directly through Playgama Bridge v2.5.4 (never preview modal).
 * - In a normal standalone web browser, flags `isBrowserStub: true` and uses RewardedAdModal.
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

export type RewardedPlacement =
  | 'unlock_powerup'
  | 'refill_powerup'
  | 'extra_moves'
  | 'double_coins';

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

export interface NativeWebMessageBridge {
  postMessage: (message: string) => void;
}

declare global {
  interface Window {
    GublooAdBridge?: NativeWebMessageBridge;
    AndroidAdBridge?: NativeAndroidAdBridge;
    AndroidAdBridgeNative?: NativeAndroidJavascriptBridge;
    __gublooOnRewardedResult?: (requestId: string, earnedReward: boolean) => void;
  }
}

const readEnv = (key: string, fallback: string): string => {
  const val = (typeof import.meta !== 'undefined' && import.meta.env?.[key]) as string | undefined;
  return val && val.trim().length > 0 ? val.trim() : fallback;
};

const DEFAULT_UNITY_ADS_GAME_ID = '800573544';
const DEFAULT_UNITY_ADS_BANNER_PLACEMENT_ID = 'BP_Banner_Android';
const DEFAULT_UNITY_ADS_INTERSTITIAL_PLACEMENT_ID = 'BP_Interstitial_Android';
const DEFAULT_UNITY_ADS_REWARDED_PLACEMENT_ID = 'BP_Rewarded_Android';
const NATIVE_REWARDED_TIMEOUT_MS = 65_000;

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
  interstitialFrequencyLevels: 2,
  firstInterstitialGraceMs: 120_000,
  interstitialCooldownMs: 90_000,
  rewardedCooldownMs: 1200,
} as const);

let sessionStartedAt = Date.now();
let lastInterstitialShownAt = 0;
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

function formatRewardedMessage(
  earnedReward: boolean,
  placement: RewardedPlacement,
  powerUpType?: PowerUpType
): string {
  if (!earnedReward) return 'Ad closed early — reward not granted.';
  if (placement === 'double_coins') {
    return 'Rewarded ad completed! Coins doubled!';
  }
  if (placement === 'extra_moves' || !powerUpType) {
    return 'Rewarded ad completed! +5 Moves granted.';
  }
  return placement === 'refill_powerup'
    ? 'Rewarded ad completed! Power-up refilled (+1 charge).'
    : 'Rewarded ad completed! Power-up unlocked.';
}

function postNativeWebMessage(payload: Record<string, string | boolean>): boolean {
  if (typeof window === 'undefined' || typeof window.GublooAdBridge?.postMessage !== 'function') {
    return false;
  }
  try {
    window.GublooAdBridge.postMessage(JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export const monetizationService = Object.freeze({
  isNativeAndroidBridge(): boolean {
    if (typeof window === 'undefined') return false;
    return (
      typeof window.GublooAdBridge?.postMessage === 'function' ||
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
    // Playgama Bridge initializes in src/main.tsx on web/Playgama hosts.
  },

  setPrivacyConsent(granted: boolean): void {
    postNativeWebMessage({ action: 'setPrivacyConsent', granted: Boolean(granted) });
  },

  shouldShowInterstitial(
    levelsClearedSinceLast: number,
    adsRemoved: boolean,
    currentLevelNumber?: number,
    now: number = Date.now()
  ): boolean {
    if (adsRemoved) return false;
    if (currentLevelNumber !== undefined && currentLevelNumber <= 2) return false;
    if (now - sessionStartedAt < UNITY_ADS_CONFIG.firstInterstitialGraceMs) return false;
    if (
      lastInterstitialShownAt > 0 &&
      now - lastInterstitialShownAt < UNITY_ADS_CONFIG.interstitialCooldownMs
    ) {
      return false;
    }
    return levelsClearedSinceLast >= UNITY_ADS_CONFIG.interstitialFrequencyLevels;
  },

  markInterstitialShown(now: number = Date.now()): void {
    lastInterstitialShownAt = now;
  },

  resetInterstitialTimers(now: number = Date.now()): void {
    sessionStartedAt = now;
    lastInterstitialShownAt = 0;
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
      if (postNativeWebMessage({ action: 'setBannerVisible', visible: allow })) {
        return;
      }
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

  async showInterstitialIfAllowed(
    levelsClearedSinceLast: number,
    adsRemoved: boolean,
    placement: 'level_completed' | 'level_failed' | 'return_to_menu' = 'level_completed',
    currentLevelNumber?: number
  ): Promise<AdCallbackResult> {
    if (adsRemoved) {
      return {
        completed: false,
        isBrowserStub: !this.isNativeAndroidBridge(),
        placement: 'interstitial',
        message: 'Ads disabled (Remove Ads active).',
      };
    }

    // Spec: Interstitials ONLY between levels (never on return_to_menu or level_failed).
    if (placement !== 'level_completed') {
      return {
        completed: false,
        isBrowserStub: !this.isNativeAndroidBridge(),
        placement: 'interstitial',
        message: 'Interstitials only run between levels.',
      };
    }

    const now = Date.now();
    if (!this.shouldShowInterstitial(levelsClearedSinceLast, adsRemoved, currentLevelNumber, now)) {
      return {
        completed: false,
        isBrowserStub: !this.isNativeAndroidBridge(),
        placement: 'interstitial',
        message: 'Interstitial grace/cooldown active.',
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
      if (shown) this.markInterstitialShown();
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

    if (!this.shouldShowInterstitial(levelsClearedSinceLast, adsRemoved, currentLevelNumber)) {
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
      if (!postNativeWebMessage({ action: 'showInterstitialAd', placement })) {
        try {
          if (typeof window.AndroidAdBridgeNative?.showInterstitialAd === 'function') {
            window.AndroidAdBridgeNative.showInterstitialAd(UNITY_ADS_CONFIG.interstitialPlacementId);
          } else {
            window.AndroidAdBridge?.showInterstitialAd?.(UNITY_ADS_CONFIG.interstitialPlacementId);
          }
        } catch {
          return {
            completed: false,
            isBrowserStub: false,
            placement: 'interstitial',
            message: 'Native interstitial unavailable.',
          };
        }
      }
      this.markInterstitialShown();
      return {
        completed: true,
        isBrowserStub: false,
        placement: 'interstitial',
        message: 'Interstitial requested via native Unity Ads bridge.',
      };
    }
    return {
      completed: true,
      isBrowserStub: true,
      placement: 'interstitial',
      message: 'Browser preview: native Unity Ads Interstitial runs in the Android build.',
    };
  },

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
          message: formatRewardedMessage(res.completed, placement, powerUpType),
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
        message: formatRewardedMessage(earnedReward, placement, powerUpType),
      };
    };

    if (
      typeof window.GublooAdBridge?.postMessage === 'function' ||
      typeof window.AndroidAdBridgeNative?.showRewardedAd === 'function'
    ) {
      ensureNativeRewardedCallbackReceiver();
      const requestId = `rew_${++rewardedRequestSeq}_${Date.now()}`;
      return new Promise((resolve) => {
        let settled = false;
        let timerId: ReturnType<typeof setTimeout> | null = null;
        const finish = (earnedReward: boolean) => {
          if (settled) return;
          settled = true;
          if (timerId !== null) {
            clearTimeout(timerId);
            timerId = null;
          }
          pendingRewardedCallbacks.delete(requestId);
          resolve(formatResult(earnedReward));
        };

        pendingRewardedCallbacks.set(requestId, finish);
        timerId = setTimeout(() => finish(false), NATIVE_REWARDED_TIMEOUT_MS);

        if (postNativeWebMessage({ action: 'showRewardedAd', requestId, placement })) {
          return;
        }
        try {
          window.AndroidAdBridgeNative!.showRewardedAd(requestId, placementId, placement);
        } catch {
          finish(false);
        }
      });
    }

    return new Promise((resolve) => {
      let settled = false;
      let timerId: ReturnType<typeof setTimeout> | null = null;
      const finish = (earnedReward: boolean) => {
        if (settled) return;
        settled = true;
        if (timerId !== null) {
          clearTimeout(timerId);
          timerId = null;
        }
        resolve(formatResult(Boolean(earnedReward)));
      };
      timerId = setTimeout(() => finish(false), NATIVE_REWARDED_TIMEOUT_MS);
      try {
        window.AndroidAdBridge!.showRewardedAd(placementId, placement, finish);
      } catch {
        finish(false);
      }
    });
  },
});
