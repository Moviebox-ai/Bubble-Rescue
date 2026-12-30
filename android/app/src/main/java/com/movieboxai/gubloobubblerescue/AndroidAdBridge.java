package com.movieboxai.gubloobubblerescue;

import android.app.Activity;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.util.DisplayMetrics;
import android.util.Log;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.widget.FrameLayout;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;

import com.google.android.gms.ads.AdError;
import com.google.android.gms.ads.AdListener;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.AdSize;
import com.google.android.gms.ads.AdView;
import com.google.android.gms.ads.FullScreenContentCallback;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.interstitial.InterstitialAd;
import com.google.android.gms.ads.interstitial.InterstitialAdLoadCallback;
import com.google.android.gms.ads.rewarded.RewardedAd;
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback;

import org.json.JSONObject;

import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Native Google AdMob bridge exposed to the trusted local WebView origin.
 *
 * Security & policy hardening:
 * - Always uses BuildConfig ad unit IDs (ignores adUnitId strings passed from JS).
 * - Uses Google's official test ad unit IDs automatically in debug builds.
 * - Verifies WebView origin matches the bundled WebViewAssetLoader host.
 * - Places banner AdView in a dedicated bottom container below the WebView (never overlapping
 *   gameplay controls) and hides it during active gameplay.
 * - Loads rewarded ads on demand when not yet preloaded and retries failed ad loads cleanly.
 * - Enforces single-flight fullscreen ad presentation and grants rewards only via
 *   OnUserEarnedRewardListener.
 */
public class AndroidAdBridge {
    private static final String TAG = "GublooAdBridge";
    private static final long RETRY_DELAY_MS = 15_000L;

    private final Activity activity;
    private final WebView webView;
    private final FrameLayout bannerContainer;
    private final String trustedHost;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private final ExecutorService initExecutor = Executors.newSingleThreadExecutor();
    private final AtomicBoolean isInitialized = new AtomicBoolean(false);
    private final AtomicBoolean isDestroyed = new AtomicBoolean(false);
    private final AtomicBoolean isLoadingInterstitial = new AtomicBoolean(false);
    private final AtomicBoolean isLoadingRewarded = new AtomicBoolean(false);
    private final AtomicBoolean isShowingFullscreenAd = new AtomicBoolean(false);
    private boolean desiredBannerVisible = false;
    private boolean bannerLoaded = false;

    @Nullable
    private String pendingRewardedRequestId;
    @Nullable
    private AdView bannerView;
    @Nullable
    private InterstitialAd interstitialAd;
    @Nullable
    private RewardedAd rewardedAd;

    public AndroidAdBridge(
            @NonNull Activity activity,
            @NonNull WebView webView,
            @NonNull FrameLayout bannerContainer,
            @NonNull String trustedHost
    ) {
        this.activity = activity;
        this.webView = webView;
        this.bannerContainer = bannerContainer;
        this.trustedHost = trustedHost;
    }

    public void initialize() {
        initExecutor.execute(() -> {
            if (isDestroyed.get()) return;
            MobileAds.initialize(activity, initializationStatus -> {
                if (isDestroyed.get()) return;
                isInitialized.set(true);
                mainHandler.post(() -> {
                    preloadBanner();
                    preloadInterstitial();
                    preloadRewarded();
                });
            });
        });
    }

    @JavascriptInterface
    public void showRewardedAd(@Nullable String requestId, @Nullable String ignoredUnitId, @Nullable String placement) {
        final String safeRequestId = requestId == null ? "" : requestId;
        mainHandler.post(() -> {
            if (isDestroyed.get() || !isTrustedOrigin()) {
                deliverRewardedResult(safeRequestId, false);
                return;
            }
            if (isShowingFullscreenAd.get() || pendingRewardedRequestId != null) {
                deliverRewardedResult(safeRequestId, false);
                return;
            }
            if (rewardedAd != null) {
                presentRewardedAd(rewardedAd, safeRequestId);
                rewardedAd = null;
                return;
            }
            // Ad not preloaded yet: load on demand and display immediately when ready.
            pendingRewardedRequestId = safeRequestId;
            if (!isInitialized.get()) {
                pendingRewardedRequestId = null;
                deliverRewardedResult(safeRequestId, false);
                return;
            }
            preloadRewarded();
        });
    }

    private void presentRewardedAd(@NonNull RewardedAd adToShow, @NonNull String requestId) {
        if (!isShowingFullscreenAd.compareAndSet(false, true)) {
            deliverRewardedResult(requestId, false);
            return;
        }
        final AtomicBoolean rewardEarned = new AtomicBoolean(false);

        adToShow.setFullScreenContentCallback(new FullScreenContentCallback() {
            @Override
            public void onAdDismissedFullScreenContent() {
                isShowingFullscreenAd.set(false);
                deliverRewardedResult(requestId, rewardEarned.get());
                preloadRewarded();
            }

            @Override
            public void onAdFailedToShowFullScreenContent(@NonNull AdError adError) {
                if (BuildConfig.DEBUG) {
                    Log.w(TAG, "Rewarded ad failed to show: " + adError.getMessage());
                }
                isShowingFullscreenAd.set(false);
                deliverRewardedResult(requestId, false);
                preloadRewarded();
            }
        });

        adToShow.show(activity, rewardItem -> rewardEarned.set(true));
    }

    @JavascriptInterface
    public void showInterstitialAd(@Nullable String ignoredUnitId) {
        mainHandler.post(() -> {
            if (isDestroyed.get() || !isTrustedOrigin()) return;
            String unitId = BuildConfig.ADMOB_INTERSTITIAL_UNIT_ID;
            if (unitId == null || unitId.isEmpty()) return;
            if (interstitialAd == null || !isShowingFullscreenAd.compareAndSet(false, true)) {
                preloadInterstitial();
                return;
            }

            final InterstitialAd adToShow = interstitialAd;
            interstitialAd = null;

            adToShow.setFullScreenContentCallback(new FullScreenContentCallback() {
                @Override
                public void onAdDismissedFullScreenContent() {
                    isShowingFullscreenAd.set(false);
                    preloadInterstitial();
                }

                @Override
                public void onAdFailedToShowFullScreenContent(@NonNull AdError adError) {
                    if (BuildConfig.DEBUG) {
                        Log.w(TAG, "Interstitial ad failed to show: " + adError.getMessage());
                    }
                    isShowingFullscreenAd.set(false);
                    preloadInterstitial();
                }
            });

            adToShow.show(activity);
        });
    }

    @JavascriptInterface
    public void setBannerVisible(@Nullable String ignoredUnitId, boolean visible) {
        mainHandler.post(() -> {
            if (isDestroyed.get() || !isTrustedOrigin()) return;
            String unitId = BuildConfig.ADMOB_BANNER_UNIT_ID;
            if (unitId == null || unitId.isEmpty()) {
                bannerContainer.setVisibility(View.GONE);
                return;
            }
            desiredBannerVisible = visible;
            if (visible && isInitialized.get()) {
                if (bannerView == null) {
                    preloadBanner();
                } else if (!bannerLoaded) {
                    bannerView.loadAd(new AdRequest.Builder().build());
                }
            }
            updateBannerVisibility();
        });
    }

    private void preloadBanner() {
        if (isDestroyed.get() || !isInitialized.get()) return;
        String unitId = BuildConfig.ADMOB_BANNER_UNIT_ID;
        if (unitId == null || unitId.isEmpty() || bannerView != null) return;

        AdView adView = new AdView(activity);
        adView.setAdUnitId(unitId);
        adView.setAdSize(resolveAdaptiveBannerSize());
        adView.setAdListener(new AdListener() {
            @Override
            public void onAdLoaded() {
                if (isDestroyed.get()) return;
                bannerLoaded = true;
                updateBannerVisibility();
            }

            @Override
            public void onAdFailedToLoad(@NonNull LoadAdError loadAdError) {
                if (isDestroyed.get()) return;
                bannerLoaded = false;
                bannerContainer.setVisibility(View.GONE);
                if (BuildConfig.DEBUG) {
                    Log.w(TAG, "Banner failed to load: " + loadAdError.getMessage());
                }
                scheduleBannerRetry();
            }
        });

        FrameLayout.LayoutParams params = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT,
                Gravity.CENTER_HORIZONTAL | Gravity.BOTTOM
        );
        bannerContainer.removeAllViews();
        bannerContainer.addView(adView, params);
        bannerContainer.setVisibility(View.GONE);
        bannerView = adView;

        adView.loadAd(new AdRequest.Builder().build());
    }

    private void scheduleBannerRetry() {
        mainHandler.postDelayed(() -> {
            if (isDestroyed.get() || bannerLoaded || bannerView == null) return;
            if (desiredBannerVisible) {
                bannerView.loadAd(new AdRequest.Builder().build());
            }
        }, RETRY_DELAY_MS);
    }

    private AdSize resolveAdaptiveBannerSize() {
        DisplayMetrics metrics = activity.getResources().getDisplayMetrics();
        int widthPx = bannerContainer.getWidth();
        if (widthPx <= 0) {
            widthPx = metrics.widthPixels;
        }
        int adWidthDp = metrics.density > 0 ? Math.max(320, (int) (widthPx / metrics.density)) : 320;
        return AdSize.getCurrentOrientationAnchoredAdaptiveBannerAdSize(activity, adWidthDp);
    }

    private void updateBannerVisibility() {
        bannerContainer.setVisibility(desiredBannerVisible && bannerLoaded ? View.VISIBLE : View.GONE);
    }

    private void preloadInterstitial() {
        if (isDestroyed.get() || !isInitialized.get()) return;
        String unitId = BuildConfig.ADMOB_INTERSTITIAL_UNIT_ID;
        if (unitId == null || unitId.isEmpty() || interstitialAd != null) return;
        if (!isLoadingInterstitial.compareAndSet(false, true)) return;

        AdRequest request = new AdRequest.Builder().build();
        InterstitialAd.load(activity, unitId, request, new InterstitialAdLoadCallback() {
            @Override
            public void onAdLoaded(@NonNull InterstitialAd ad) {
                isLoadingInterstitial.set(false);
                if (isDestroyed.get()) return;
                interstitialAd = ad;
            }

            @Override
            public void onAdFailedToLoad(@NonNull LoadAdError loadAdError) {
                isLoadingInterstitial.set(false);
                interstitialAd = null;
                if (BuildConfig.DEBUG) {
                    Log.w(TAG, "Interstitial failed to load: " + loadAdError.getMessage());
                }
                mainHandler.postDelayed(() -> preloadInterstitial(), RETRY_DELAY_MS);
            }
        });
    }

    private void preloadRewarded() {
        if (isDestroyed.get() || !isInitialized.get()) return;
        String unitId = BuildConfig.ADMOB_REWARDED_UNIT_ID;
        if (unitId == null || unitId.isEmpty() || rewardedAd != null) return;
        if (!isLoadingRewarded.compareAndSet(false, true)) return;

        AdRequest request = new AdRequest.Builder().build();
        RewardedAd.load(activity, unitId, request, new RewardedAdLoadCallback() {
            @Override
            public void onAdLoaded(@NonNull RewardedAd ad) {
                isLoadingRewarded.set(false);
                if (isDestroyed.get()) return;
                String pendingId = pendingRewardedRequestId;
                pendingRewardedRequestId = null;
                if (pendingId != null && !isShowingFullscreenAd.get()) {
                    presentRewardedAd(ad, pendingId);
                } else {
                    rewardedAd = ad;
                }
            }

            @Override
            public void onAdFailedToLoad(@NonNull LoadAdError loadAdError) {
                isLoadingRewarded.set(false);
                rewardedAd = null;
                String pendingId = pendingRewardedRequestId;
                pendingRewardedRequestId = null;
                if (pendingId != null) {
                    deliverRewardedResult(pendingId, false);
                }
                if (BuildConfig.DEBUG) {
                    Log.w(TAG, "Rewarded ad failed to load: " + loadAdError.getMessage());
                }
                mainHandler.postDelayed(() -> preloadRewarded(), RETRY_DELAY_MS);
            }
        });
    }

    private boolean isTrustedOrigin() {
        String url = webView.getUrl();
        if (url == null) return false;
        Uri uri = Uri.parse(url);
        return "https".equalsIgnoreCase(uri.getScheme()) && trustedHost.equalsIgnoreCase(uri.getHost());
    }

    private void deliverRewardedResult(@NonNull String requestId, boolean earnedReward) {
        if (isDestroyed.get() || requestId.isEmpty()) return;
        final String js = "window.__gublooOnRewardedResult && window.__gublooOnRewardedResult("
                + JSONObject.quote(requestId) + "," + earnedReward + ");";
        webView.post(() -> {
            if (!isDestroyed.get()) {
                webView.evaluateJavascript(js, null);
            }
        });
    }

    public void onResume() {
        if (bannerView != null) {
            bannerView.resume();
        }
    }

    public void onPause() {
        if (bannerView != null) {
            bannerView.pause();
        }
    }

    public void destroy() {
        isDestroyed.set(true);
        pendingRewardedRequestId = null;
        mainHandler.removeCallbacksAndMessages(null);
        if (bannerView != null) {
            bannerContainer.removeAllViews();
            bannerView.destroy();
            bannerView = null;
        }
        interstitialAd = null;
        rewardedAd = null;
        initExecutor.shutdownNow();
    }
}
