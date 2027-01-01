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
import android.view.ViewParent;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.widget.FrameLayout;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;

import com.unity3d.ads.BannerAd;
import com.unity3d.ads.BannerConfiguration;
import com.unity3d.ads.BannerShowListener;
import com.unity3d.ads.BannerSize;
import com.unity3d.ads.InitializationConfiguration;
import com.unity3d.ads.InterstitialAd;
import com.unity3d.ads.InterstitialShowListener;
import com.unity3d.ads.LoadConfiguration;
import com.unity3d.ads.LogLevel;
import com.unity3d.ads.RewardedAd;
import com.unity3d.ads.RewardedShowListener;
import com.unity3d.ads.ShowConfiguration;
import com.unity3d.ads.ShowFinishState;
import com.unity3d.ads.UnityAds;
import com.unity3d.ads.UnityAdsError;

import org.json.JSONObject;

import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Native Unity Ads SDK (4.22.0) bridge exposed to the trusted local WebView origin.
 *
 * Security & policy hardening:
 * - Always uses BuildConfig Game ID and Placement IDs (ignores IDs passed from JS).
 * - Automatically enables Unity Ads test mode in debug builds.
 * - Verifies WebView origin matches the bundled WebViewAssetLoader host.
 * - Places BannerAd view in a dedicated bottom container below the WebView (never overlapping
 *   gameplay controls) and hides it during active gameplay.
 * - Handles ad expiration (setOnAdExpired), on-demand rewarded loading, and retry backoff.
 * - Enforces single-flight fullscreen presentation and grants rewards only after onRewarded
 *   followed by onCompleted.
 */
public class AndroidAdBridge {
    private static final String TAG = "GublooAdBridge";
    private static final long RETRY_DELAY_MS = 15_000L;

    private final Activity activity;
    private final WebView webView;
    private final FrameLayout bannerContainer;
    private final String trustedHost;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private final AtomicBoolean isInitialized = new AtomicBoolean(false);
    private final AtomicBoolean isDestroyed = new AtomicBoolean(false);
    private final AtomicBoolean isLoadingBanner = new AtomicBoolean(false);
    private final AtomicBoolean isLoadingInterstitial = new AtomicBoolean(false);
    private final AtomicBoolean isLoadingRewarded = new AtomicBoolean(false);
    private final AtomicBoolean isShowingFullscreenAd = new AtomicBoolean(false);
    private boolean desiredBannerVisible = false;
    private boolean bannerLoaded = false;

    public interface BannerHeightListener {
        void onBannerHeightChanged(int heightDp);
    }

    @Nullable
    private BannerHeightListener bannerHeightListener;
    private int loadedBannerHeightDp = 0;

    @Nullable
    private String pendingRewardedRequestId;
    @Nullable
    private BannerAd bannerAd;
    @Nullable
    private InterstitialAd interstitialAd;
    @Nullable
    private RewardedAd rewardedAd;

    public void setBannerHeightListener(@Nullable BannerHeightListener listener) {
        this.bannerHeightListener = listener;
    }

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
        mainHandler.post(() -> {
            if (isDestroyed.get()) return;
            String gameId = BuildConfig.UNITY_ADS_GAME_ID;
            if (gameId == null || gameId.isEmpty()) {
                return;
            }
            InitializationConfiguration config = new InitializationConfiguration.Builder(gameId)
                    .withContext(activity.getApplicationContext())
                    .withTestMode(BuildConfig.DEBUG)
                    .withLogLevel(BuildConfig.DEBUG ? LogLevel.DEBUG : LogLevel.ERROR)
                    .build();

            UnityAds.initialize(config, error -> {
                if (isDestroyed.get()) return;
                if (error == null) {
                    isInitialized.set(true);
                    mainHandler.post(() -> {
                        preloadBanner();
                        preloadInterstitial();
                        preloadRewarded();
                    });
                } else if (BuildConfig.DEBUG) {
                    Log.w(TAG, "Unity Ads init failed (" + error.getCode() + "): " + error.getMessage());
                }
            });
        });
    }

    @JavascriptInterface
    public void showRewardedAd(@Nullable String requestId, @Nullable String ignoredPlacementId, @Nullable String placement) {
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
                RewardedAd adToShow = rewardedAd;
                rewardedAd = null;
                presentRewardedAd(adToShow, safeRequestId);
                return;
            }
            if (!isInitialized.get()) {
                deliverRewardedResult(safeRequestId, false);
                return;
            }
            // Ad not preloaded yet: load on demand and present immediately when ready.
            pendingRewardedRequestId = safeRequestId;
            preloadRewarded();
        });
    }

    private void presentRewardedAd(@NonNull RewardedAd adToShow, @NonNull String requestId) {
        if (!isShowingFullscreenAd.compareAndSet(false, true)) {
            deliverRewardedResult(requestId, false);
            return;
        }
        final AtomicBoolean rewardEarned = new AtomicBoolean(false);
        final AtomicBoolean resultDelivered = new AtomicBoolean(false);

        adToShow.show(activity, new ShowConfiguration.Builder().build(), new RewardedShowListener() {
            @Override
            public void onStarted(@NonNull RewardedAd ad) {
                // Ad started displaying
            }

            @Override
            public void onClicked(@NonNull RewardedAd ad) {
                // User clicked ad
            }

            @Override
            public void onRewarded(@NonNull RewardedAd ad) {
                rewardEarned.set(true);
            }

            @Override
            public void onCompleted(@NonNull RewardedAd ad, @NonNull ShowFinishState state) {
                mainHandler.post(() -> {
                    isShowingFullscreenAd.set(false);
                    if (resultDelivered.compareAndSet(false, true)) {
                        boolean earned = rewardEarned.get() && state == ShowFinishState.COMPLETED;
                        deliverRewardedResult(requestId, earned);
                    }
                    preloadRewarded();
                });
            }

            @Override
            public void onFailed(@NonNull RewardedAd ad, @NonNull UnityAdsError error) {
                if (BuildConfig.DEBUG) {
                    Log.w(TAG, "Rewarded ad failed to show (" + error.getCode() + "): " + error.getMessage());
                }
                mainHandler.post(() -> {
                    isShowingFullscreenAd.set(false);
                    if (resultDelivered.compareAndSet(false, true)) {
                        deliverRewardedResult(requestId, false);
                    }
                    preloadRewarded();
                });
            }
        });
    }

    @JavascriptInterface
    public void showInterstitialAd(@Nullable String ignoredPlacementId) {
        mainHandler.post(() -> {
            if (isDestroyed.get() || !isTrustedOrigin()) return;
            String placementId = BuildConfig.UNITY_ADS_INTERSTITIAL_PLACEMENT_ID;
            if (placementId == null || placementId.isEmpty()) return;
            if (interstitialAd == null || !isShowingFullscreenAd.compareAndSet(false, true)) {
                preloadInterstitial();
                return;
            }

            final InterstitialAd adToShow = interstitialAd;
            interstitialAd = null;

            adToShow.show(activity, new ShowConfiguration.Builder().build(), new InterstitialShowListener() {
                @Override
                public void onStarted(@NonNull InterstitialAd ad) {
                    // Ad started displaying
                }

                @Override
                public void onClicked(@NonNull InterstitialAd ad) {
                    // User clicked ad
                }

                @Override
                public void onCompleted(@NonNull InterstitialAd ad, @NonNull ShowFinishState state) {
                    mainHandler.post(() -> {
                        isShowingFullscreenAd.set(false);
                        preloadInterstitial();
                    });
                }

                @Override
                public void onFailed(@NonNull InterstitialAd ad, @NonNull UnityAdsError error) {
                    if (BuildConfig.DEBUG) {
                        Log.w(TAG, "Interstitial failed to show (" + error.getCode() + "): " + error.getMessage());
                    }
                    mainHandler.post(() -> {
                        isShowingFullscreenAd.set(false);
                        preloadInterstitial();
                    });
                }
            });
        });
    }

    @JavascriptInterface
    public void setBannerVisible(@Nullable String ignoredPlacementId, boolean visible) {
        mainHandler.post(() -> {
            if (isDestroyed.get() || !isTrustedOrigin()) return;
            String placementId = BuildConfig.UNITY_ADS_BANNER_PLACEMENT_ID;
            if (placementId == null || placementId.isEmpty()) {
                bannerContainer.setVisibility(View.GONE);
                return;
            }
            desiredBannerVisible = visible;
            if (visible && isInitialized.get() && bannerAd == null) {
                preloadBanner();
            }
            updateBannerVisibility();
        });
    }

    private void preloadBanner() {
        if (isDestroyed.get() || !isInitialized.get()) return;
        String placementId = BuildConfig.UNITY_ADS_BANNER_PLACEMENT_ID;
        if (placementId == null || placementId.isEmpty() || bannerAd != null) return;
        if (!isLoadingBanner.compareAndSet(false, true)) return;

        BannerShowListener showListener = new BannerShowListener() {
            @Override
            public void onImpression(@NonNull BannerAd ad) {
                // Banner impression recorded
            }

            @Override
            public void onClicked(@NonNull BannerAd ad) {
                // Banner clicked
            }

            @Override
            public void onFailedToShow(@NonNull BannerAd ad, @NonNull UnityAdsError error) {
                if (BuildConfig.DEBUG) {
                    Log.w(TAG, "Banner failed to show (" + error.getCode() + "): " + error.getMessage());
                }
                mainHandler.post(() -> {
                    if (isDestroyed.get()) return;
                    if (bannerAd == ad) {
                        clearBannerView();
                        scheduleBannerRetry();
                    }
                });
            }
        };

        BannerSize resolvedSize = resolveBannerSize();
        final int bannerHeightDp = resolvedSize.getHeight();
        BannerConfiguration config = new BannerConfiguration.Builder(
                placementId,
                resolvedSize,
                showListener
        ).build();

        BannerAd.load(config, (ad, error) -> mainHandler.post(() -> {
            isLoadingBanner.set(false);
            if (isDestroyed.get()) return;

            if (ad == null || error != null) {
                bannerLoaded = false;
                loadedBannerHeightDp = 0;
                bannerContainer.setVisibility(View.GONE);
                notifyBannerHeight(0);
                if (BuildConfig.DEBUG && error != null) {
                    Log.w(TAG, "Banner failed to load (" + error.getCode() + "): " + error.getMessage());
                }
                scheduleBannerRetry();
                return;
            }

            View adView = ad.getView();
            if (adView == null) {
                bannerLoaded = false;
                loadedBannerHeightDp = 0;
                bannerContainer.setVisibility(View.GONE);
                notifyBannerHeight(0);
                scheduleBannerRetry();
                return;
            }

            ad.setOnAdExpired(expiredAd -> mainHandler.post(() -> {
                if (isDestroyed.get()) return;
                if (bannerAd == expiredAd) {
                    clearBannerView();
                    if (desiredBannerVisible) {
                        preloadBanner();
                    }
                }
            }));

            ViewParent parent = adView.getParent();
            if (parent instanceof ViewGroup) {
                ((ViewGroup) parent).removeView(adView);
            }

            FrameLayout.LayoutParams params = new FrameLayout.LayoutParams(
                    ViewGroup.LayoutParams.WRAP_CONTENT,
                    ViewGroup.LayoutParams.WRAP_CONTENT,
                    Gravity.CENTER_HORIZONTAL | Gravity.BOTTOM
            );
            bannerContainer.removeAllViews();
            bannerContainer.addView(adView, params);
            bannerAd = ad;
            bannerLoaded = true;
            loadedBannerHeightDp = bannerHeightDp;
            updateBannerVisibility();
        }));
    }

    private void clearBannerView() {
        bannerAd = null;
        bannerLoaded = false;
        loadedBannerHeightDp = 0;
        bannerContainer.removeAllViews();
        bannerContainer.setVisibility(View.GONE);
        notifyBannerHeight(0);
    }

    private void notifyBannerHeight(int heightDp) {
        if (bannerHeightListener != null) {
            bannerHeightListener.onBannerHeightChanged(heightDp);
        }
    }

    private void scheduleBannerRetry() {
        mainHandler.postDelayed(() -> {
            if (isDestroyed.get() || bannerLoaded || bannerAd != null) return;
            if (desiredBannerVisible) {
                preloadBanner();
            }
        }, RETRY_DELAY_MS);
    }

    private BannerSize resolveBannerSize() {
        DisplayMetrics metrics = activity.getResources().getDisplayMetrics();
        int widthDp = metrics.density > 0 ? (int) (metrics.widthPixels / metrics.density) : 320;
        if (widthDp >= 728) {
            return new BannerSize(728, 90);
        }
        return new BannerSize(320, 50);
    }

    private void updateBannerVisibility() {
        boolean visible = desiredBannerVisible && bannerLoaded;
        bannerContainer.setVisibility(visible ? View.VISIBLE : View.GONE);
        notifyBannerHeight(visible ? loadedBannerHeightDp : 0);
    }

    private void preloadInterstitial() {
        if (isDestroyed.get() || !isInitialized.get()) return;
        String placementId = BuildConfig.UNITY_ADS_INTERSTITIAL_PLACEMENT_ID;
        if (placementId == null || placementId.isEmpty() || interstitialAd != null) return;
        if (!isLoadingInterstitial.compareAndSet(false, true)) return;

        LoadConfiguration config = new LoadConfiguration.Builder(placementId).build();
        InterstitialAd.load(config, (ad, error) -> mainHandler.post(() -> {
            isLoadingInterstitial.set(false);
            if (isDestroyed.get()) return;

            if (ad == null || error != null) {
                interstitialAd = null;
                if (BuildConfig.DEBUG && error != null) {
                    Log.w(TAG, "Interstitial failed to load (" + error.getCode() + "): " + error.getMessage());
                }
                mainHandler.postDelayed(this::preloadInterstitial, RETRY_DELAY_MS);
                return;
            }

            ad.setOnAdExpired(expiredAd -> mainHandler.post(() -> {
                if (isDestroyed.get()) return;
                if (interstitialAd == expiredAd) {
                    interstitialAd = null;
                    preloadInterstitial();
                }
            }));
            interstitialAd = ad;
        }));
    }

    private void preloadRewarded() {
        if (isDestroyed.get() || !isInitialized.get()) return;
        String placementId = BuildConfig.UNITY_ADS_REWARDED_PLACEMENT_ID;
        if (placementId == null || placementId.isEmpty() || rewardedAd != null) return;
        if (!isLoadingRewarded.compareAndSet(false, true)) return;

        LoadConfiguration config = new LoadConfiguration.Builder(placementId).build();
        RewardedAd.load(config, (ad, error) -> mainHandler.post(() -> {
            isLoadingRewarded.set(false);
            if (isDestroyed.get()) return;

            if (ad == null || error != null) {
                rewardedAd = null;
                String pendingId = pendingRewardedRequestId;
                pendingRewardedRequestId = null;
                if (pendingId != null) {
                    deliverRewardedResult(pendingId, false);
                }
                if (BuildConfig.DEBUG && error != null) {
                    Log.w(TAG, "Rewarded ad failed to load (" + error.getCode() + "): " + error.getMessage());
                }
                mainHandler.postDelayed(this::preloadRewarded, RETRY_DELAY_MS);
                return;
            }

            ad.setOnAdExpired(expiredAd -> mainHandler.post(() -> {
                if (isDestroyed.get()) return;
                if (rewardedAd == expiredAd) {
                    rewardedAd = null;
                    preloadRewarded();
                }
            }));

            String pendingId = pendingRewardedRequestId;
            pendingRewardedRequestId = null;
            if (pendingId != null && !isShowingFullscreenAd.get()) {
                presentRewardedAd(ad, pendingId);
            } else {
                rewardedAd = ad;
            }
        }));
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
        // Unity Ads 4.22.0 manages view lifecycle automatically.
    }

    public void onPause() {
        // Unity Ads 4.22.0 manages view lifecycle automatically.
    }

    public void destroy() {
        isDestroyed.set(true);
        pendingRewardedRequestId = null;
        mainHandler.removeCallbacksAndMessages(null);
        clearBannerView();
        interstitialAd = null;
        rewardedAd = null;
    }
}
