/**
 * Monetization-ready adapter layer for Google AdMob & Billing integration.
 *
 * IMPORTANT: In a normal web browser, real Google AdMob SDK ads and Google Play
 * Billing purchases CANNOT execute. All functions below operate strictly as
 * clearly labeled browser-development stubs so gameplay flows can be tested
 * locally. Never show ads during active gameplay or after "Remove Ads" is active.
 */

export interface AdCallbackResult {
  completed: boolean;
  isBrowserStub: boolean;
  message: string;
}

const INTERSTITIAL_FREQUENCY_LEVELS = 3;

export const monetizationService = {
  isNativeAndroidBridge(): boolean {
    return typeof window !== 'undefined' && Boolean((window as unknown as { AndroidAdBridge?: unknown }).AndroidAdBridge);
  },

  init(): void {
    // Wire Capacitor / Cordova / Android WebView AdMob initialization here when packaged.
  },

  shouldShowInterstitial(levelsClearedSinceLast: number, adsRemoved: boolean): boolean {
    if (adsRemoved) return false;
    return levelsClearedSinceLast >= INTERSTITIAL_FREQUENCY_LEVELS;
  },

  /**
   * Interstitial hook called ONLY between gameplay sessions (never during active play).
   */
  async showInterstitialIfAllowed(
    levelsClearedSinceLast: number,
    adsRemoved: boolean
  ): Promise<AdCallbackResult> {
    if (adsRemoved) {
      return { completed: false, isBrowserStub: true, message: 'Ads disabled (Remove Ads active).' };
    }
    if (!this.shouldShowInterstitial(levelsClearedSinceLast, adsRemoved)) {
      return { completed: false, isBrowserStub: true, message: 'Frequency cap active.' };
    }
    return {
      completed: true,
      isBrowserStub: !this.isNativeAndroidBridge(),
      message: 'Browser development stub: replace with native AdMob InterstitialAd.show().',
    };
  },

  /**
   * Rewarded Ad hook for optional +5 extra moves on Game Over.
   * Server-side verification should be wired in production Android builds.
   */
  async showRewardedExtraMoves(): Promise<AdCallbackResult> {
    await new Promise((resolve) => setTimeout(resolve, 650));
    return {
      completed: true,
      isBrowserStub: !this.isNativeAndroidBridge(),
      message: 'Demo rewarded boost granted (+5 Moves). Connect AdMob RewardedAd in Android build.',
    };
  },

  async purchaseRemoveAds(): Promise<AdCallbackResult> {
    await new Promise((resolve) => setTimeout(resolve, 450));
    return {
      completed: true,
      isBrowserStub: !this.isNativeAndroidBridge(),
      message: 'Demo unlock enabled locally. Wire Google Play Billing SKU "remove_ads" for production.',
    };
  },

  async purchaseCosmeticPack(): Promise<AdCallbackResult> {
    await new Promise((resolve) => setTimeout(resolve, 450));
    return {
      completed: true,
      isBrowserStub: !this.isNativeAndroidBridge(),
      message: 'Demo cosmetic pack unlocked locally. Wire Google Play Billing SKU "cosmetic_bundle" for production.',
    };
  },
};
