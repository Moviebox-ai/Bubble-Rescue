package com.movieboxai.gubloobubblerescue;

import android.app.Activity;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;

import com.google.android.gms.ads.AdError;
import com.google.android.gms.ads.AdRequest;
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
 * - Enforces single-flight fullscreen ad presentation and grants rewards only via
 *   OnUserEarnedRewardListener.
 */
public class AndroidAdBridge {
    private static final String TAG = "GublooAdBridge";

    private final Activity activity;
    private final WebView webView;
    private final String trustedHost;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private final ExecutorService initExecutor = Executors.newSingleThreadExecutor();
    private final AtomicBoolean isInitialized = new AtomicBoolean(false);
    private final AtomicBoolean isDestroyed = new AtomicBoolean(false);
    private final AtomicBoolean isLoadingInterstitial = new AtomicBoolean(false);
    private final AtomicBoolean isLoadingRewarded = new AtomicBoolean(false);
    private final AtomicBoolean isShowingFullscreenAd = new AtomicBoolean(false);

    @Nullable
    private InterstitialAd interstitialAd;
    @Nullable
    private RewardedAd rewardedAd;

    public AndroidAdBridge(
            @NonNull Activity activity,
            @NonNull WebView webView,
            @NonNull String trustedHost
    ) {
        this.activity = activity;
        this.webView = webView;
        this.trustedHost = trustedHost;
    }

    public void initialize() {
        initExecutor.execute(() -> {
            if (isDestroyed.get()) return;
            MobileAds.initialize(activity, initializationStatus -> {
                if (isDestroyed.get()) return;
                isInitialized.set(true);
                mainHandler.post(() -> {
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
            if (rewardedAd == null || !isShowingFullscreenAd.compareAndSet(false, true)) {
                deliverRewardedResult(safeRequestId, false);
                preloadRewarded();
                return;
            }

            final RewardedAd adToShow = rewardedAd;
            rewardedAd = null;
            final AtomicBoolean rewardEarned = new AtomicBoolean(false);

            adToShow.setFullScreenContentCallback(new FullScreenContentCallback() {
                @Override
                public void onAdDismissedFullScreenContent() {
                    isShowingFullscreenAd.set(false);
                    deliverRewardedResult(safeRequestId, rewardEarned.get());
                    preloadRewarded();
                }

                @Override
                public void onAdFailedToShowFullScreenContent(@NonNull AdError adError) {
                    if (BuildConfig.DEBUG) {
                        Log.w(TAG, "Rewarded ad failed to show: " + adError.getMessage());
                    }
                    isShowingFullscreenAd.set(false);
                    deliverRewardedResult(safeRequestId, false);
                    preloadRewarded();
                }
            });

            adToShow.show(activity, rewardItem -> rewardEarned.set(true));
        });
    }

    @JavascriptInterface
    public void showInterstitialAd(@Nullable String ignoredUnitId) {
        mainHandler.post(() -> {
            if (isDestroyed.get() || !isTrustedOrigin()) return;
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
        // Banner ad unit ID is intentionally empty until a dedicated Banner unit is configured.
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
                rewardedAd = ad;
            }

            @Override
            public void onAdFailedToLoad(@NonNull LoadAdError loadAdError) {
                isLoadingRewarded.set(false);
                rewardedAd = null;
                if (BuildConfig.DEBUG) {
                    Log.w(TAG, "Rewarded ad failed to load: " + loadAdError.getMessage());
                }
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

    public void destroy() {
        isDestroyed.set(true);
        mainHandler.removeCallbacksAndMessages(null);
        interstitialAd = null;
        rewardedAd = null;
        initExecutor.shutdownNow();
    }
}
