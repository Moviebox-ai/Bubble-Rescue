package com.movieboxai.gubloobubblerescue;

import android.app.Activity;
import android.content.Context;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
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
 * Security & reliability hardening:
 * - Always uses BuildConfig Game ID and Placement IDs (ignores IDs passed from JS).
 * - Automatically enables Unity Ads test mode in debug builds.
 * - Defaults to non-behavioral ads until explicit user consent is provided.
 * - Guards Activity lifecycle (isFinishing/isDestroyed) and wraps show() in try/catch.
 * - Enforces load/show timeouts so fullscreen/rewarded requests never wedge permanently.
 * - Uses exponential retry backoff, cancels retries while paused, and checks connectivity.
 */
public class AndroidAdBridge {
    private static final String TAG = "GublooAdBridge";
    private static final long BASE_RETRY_DELAY_MS = 15_000L;
    private static final long MAX_RETRY_DELAY_MS = 120_000L;
    private static final int MAX_RETRIES = 4;
    private static final long REWARDED_LOAD_TIMEOUT_MS = 30_000L;
    private static final long REWARDED_SHOW_TIMEOUT_MS = 90_000L;

    public interface BannerHeightListener {
        void onBannerHeightChanged(int heightDp);
    }

    private final Activity activity;
    private final WebView webView;
    private final FrameLayout bannerContainer;
    private final String trustedHost;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private final AtomicBoolean isInitialized = new AtomicBoolean(false);
    private final AtomicBoolean isDestroyed = new AtomicBoolean(false);
    private final AtomicBoolean isPaused = new AtomicBoolean(false);
    private final AtomicBoolean isLoadingBanner = new AtomicBoolean(false);
    private final AtomicBoolean isLoadingInterstitial = new AtomicBoolean(false);
    private final AtomicBoolean isLoadingRewarded = new AtomicBoolean(false);
    private final AtomicBoolean isShowingFullscreenAd = new AtomicBoolean(false);

    private boolean desiredBannerVisible = false;
    private boolean bannerLoaded = false;
    private int loadedBannerHeightDp = 0;

    private int bannerRetries = 0;
    private int interstitialRetries = 0;
    private int rewardedRetries = 0;

    private final Runnable bannerRetryRunnable = this::preloadBanner;
    private final Runnable interstitialRetryRunnable = this::preloadInterstitial;
    private final Runnable rewardedRetryRunnable = this::preloadRewarded;

    @Nullable
    private Runnable activeRewardedTimeoutRunnable;
    @Nullable
    private BannerHeightListener bannerHeightListener;
    @Nullable
    private String pendingRewardedRequestId;
    @Nullable
    private BannerAd bannerAd;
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

    public void setBannerHeightListener(@Nullable BannerHeightListener listener) {
        this.bannerHeightListener = listener;
    }

    public void initialize() {
        mainHandler.post(() -> {
            if (isDestroyed.get()) return;
            String gameId = BuildConfig.UNITY_ADS_GAME_ID;
            if (gameId == null || gameId.isEmpty()) {
                return;
            }
            // Safe privacy posture by default for general/family audiences.
            UnityAds.setNonBehavioral(true);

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
                        if (isPaused.get() || isDestroyed.get()) return;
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

    /**
     * Entry point for origin- & main-frame-scoped WebViewCompat.addWebMessageListener messages.
     */
    public void handleWebMessage(@Nullable String rawJson) {
        if (rawJson == null || rawJson.isEmpty() || isDestroyed.get()) return;
        try {
            JSONObject obj = new JSONObject(rawJson);
            String action = obj.optString("action", "");
            switch (action) {
                case "showRewardedAd":
                    showRewardedAdInternal(
                            obj.optString("requestId", ""),
                            obj.optString("placement", "")
                    );
                    break;
                case "showInterstitialAd":
                    showInterstitialAdInternal();
                    break;
                case "setBannerVisible":
                    setBannerVisibleInternal(obj.optBoolean("visible", false));
                    break;
                case "setPrivacyConsent":
                    boolean granted = obj.optBoolean("granted", false);
                    mainHandler.post(() -> {
                        if (isDestroyed.get()) return;
                        UnityAds.setUserConsent(granted);
                        UnityAds.setNonBehavioral(!granted);
                    });
                    break;
                default:
                    break;
            }
        } catch (Exception ignored) {
            // Malformed message ignored safely
        }
    }

    @JavascriptInterface
    public void showRewardedAd(@Nullable String requestId, @Nullable String ignoredPlacementId, @Nullable String placement) {
        if (!isTrustedOrigin()) {
            deliverRewardedResult(requestId == null ? "" : requestId, false);
            return;
        }
        showRewardedAdInternal(requestId == null ? "" : requestId, placement == null ? "" : placement);
    }

    private void showRewardedAdInternal(@NonNull String safeRequestId, @NonNull String ignoredPlacement) {
        mainHandler.post(() -> {
            if (!canPresentOnActivity()) {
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
            pendingRewardedRequestId = safeRequestId;
            scheduleRewardedTimeout(safeRequestId, REWARDED_LOAD_TIMEOUT_MS);
            preloadRewarded();
        });
    }

    private void scheduleRewardedTimeout(@NonNull String requestId, long delayMs) {
        cancelRewardedTimeout();
        activeRewardedTimeoutRunnable = () -> {
            if (isDestroyed.get()) return;
            if (requestId.equals(pendingRewardedRequestId)) {
                pendingRewardedRequestId = null;
                deliverRewardedResult(requestId, false);
            } else if (isShowingFullscreenAd.get()) {
                isShowingFullscreenAd.set(false);
                deliverRewardedResult(requestId, false);
            }
        };
        mainHandler.postDelayed(activeRewardedTimeoutRunnable, delayMs);
    }

    private void cancelRewardedTimeout() {
        if (activeRewardedTimeoutRunnable != null) {
            mainHandler.removeCallbacks(activeRewardedTimeoutRunnable);
            activeRewardedTimeoutRunnable = null;
        }
    }

    private void presentRewardedAd(@NonNull RewardedAd adToShow, @NonNull String requestId) {
        if (!canPresentOnActivity() || !isShowingFullscreenAd.compareAndSet(false, true)) {
            cancelRewardedTimeout();
            deliverRewardedResult(requestId, false);
            return;
        }
        scheduleRewardedTimeout(requestId, REWARDED_SHOW_TIMEOUT_MS);
        final AtomicBoolean rewardEarned = new AtomicBoolean(false);
        final AtomicBoolean resultDelivered = new AtomicBoolean(false);

        try {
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
                        cancelRewardedTimeout();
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
                        cancelRewardedTimeout();
                        isShowingFullscreenAd.set(false);
                        if (resultDelivered.compareAndSet(false, true)) {
                            deliverRewardedResult(requestId, false);
                        }
                        preloadRewarded();
                    });
                }
            });
        } catch (Throwable t) {
            if (BuildConfig.DEBUG) {
                Log.w(TAG, "Rewarded show() threw: " + t.getMessage());
            }
            cancelRewardedTimeout();
            isShowingFullscreenAd.set(false);
            if (resultDelivered.compareAndSet(false, true)) {
                deliverRewardedResult(requestId, false);
            }
            preloadRewarded();
        }
    }

    @JavascriptInterface
    public void showInterstitialAd(@Nullable String ignoredPlacementId) {
        if (!isTrustedOrigin()) return;
        showInterstitialAdInternal();
    }

    private void showInterstitialAdInternal() {
        mainHandler.post(() -> {
            if (!canPresentOnActivity()) return;
            String placementId = BuildConfig.UNITY_ADS_INTERSTITIAL_PLACEMENT_ID;
            if (placementId == null || placementId.isEmpty()) return;
            if (interstitialAd == null || !isShowingFullscreenAd.compareAndSet(false, true)) {
                preloadInterstitial();
                return;
            }

            final InterstitialAd adToShow = interstitialAd;
            interstitialAd = null;

            try {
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
            } catch (Throwable t) {
                if (BuildConfig.DEBUG) {
                    Log.w(TAG, "Interstitial show() threw: " + t.getMessage());
                }
                isShowingFullscreenAd.set(false);
                preloadInterstitial();
            }
        });
    }

    @JavascriptInterface
    public void setBannerVisible(@Nullable String ignoredPlacementId, boolean visible) {
        if (!isTrustedOrigin()) return;
        setBannerVisibleInternal(visible);
    }

    private void setBannerVisibleInternal(boolean visible) {
        mainHandler.post(() -> {
            if (isDestroyed.get()) return;
            String placementId = BuildConfig.UNITY_ADS_BANNER_PLACEMENT_ID;
            if (placementId == null || placementId.isEmpty()) {
                bannerContainer.setVisibility(View.GONE);
                notifyBannerHeight(0);
                return;
            }
            desiredBannerVisible = visible;
            if (visible && isInitialized.get() && bannerAd == null) {
                bannerRetries = 0;
                preloadBanner();
            }
            updateBannerVisibility();
        });
    }

    private void preloadBanner() {
        mainHandler.removeCallbacks(bannerRetryRunnable);
        if (isDestroyed.get() || isPaused.get() || !isInitialized.get() || !isNetworkConnected()) return;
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

            bannerRetries = 0;
            ad.setOnAdExpired(expiredAd -> mainHandler.post(() -> {
                if (isDestroyed.get()) return;
                if (bannerAd == expiredAd) {
                    clearBannerView();
                    if (desiredBannerVisible && !isPaused.get()) {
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
        if (bannerAd != null) {
            bannerAd.setOnAdExpired(null);
            bannerAd = null;
        }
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

    private long computeBackoffMs(int attempt) {
        long delay = BASE_RETRY_DELAY_MS << Math.min(attempt, 3);
        return Math.min(delay, MAX_RETRY_DELAY_MS);
    }

    private void scheduleBannerRetry() {
        if (isDestroyed.get() || isPaused.get() || !desiredBannerVisible) return;
        if (bannerRetries >= MAX_RETRIES) return;
        mainHandler.removeCallbacks(bannerRetryRunnable);
        long delay = computeBackoffMs(bannerRetries++);
        mainHandler.postDelayed(bannerRetryRunnable, delay);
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
        mainHandler.removeCallbacks(interstitialRetryRunnable);
        if (isDestroyed.get() || isPaused.get() || !isInitialized.get() || !isNetworkConnected()) return;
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
                if (!isPaused.get() && interstitialRetries < MAX_RETRIES) {
                    mainHandler.postDelayed(interstitialRetryRunnable, computeBackoffMs(interstitialRetries++));
                }
                return;
            }

            interstitialRetries = 0;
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
        mainHandler.removeCallbacks(rewardedRetryRunnable);
        if (isDestroyed.get() || isPaused.get() || !isInitialized.get() || !isNetworkConnected()) {
            String pendingId = pendingRewardedRequestId;
            if (pendingId != null && !isLoadingRewarded.get()) {
                cancelRewardedTimeout();
                pendingRewardedRequestId = null;
                deliverRewardedResult(pendingId, false);
            }
            return;
        }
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
                    cancelRewardedTimeout();
                    deliverRewardedResult(pendingId, false);
                }
                if (BuildConfig.DEBUG && error != null) {
                    Log.w(TAG, "Rewarded ad failed to load (" + error.getCode() + "): " + error.getMessage());
                }
                if (!isPaused.get() && rewardedRetries < MAX_RETRIES) {
                    mainHandler.postDelayed(rewardedRetryRunnable, computeBackoffMs(rewardedRetries++));
                }
                return;
            }

            rewardedRetries = 0;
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

    private boolean canPresentOnActivity() {
        return !isDestroyed.get() && !activity.isFinishing() && !activity.isDestroyed();
    }

    private boolean isNetworkConnected() {
        try {
            ConnectivityManager cm =
                    (ConnectivityManager) activity.getSystemService(Context.CONNECTIVITY_SERVICE);
            if (cm == null) return true;
            Network network = cm.getActiveNetwork();
            if (network == null) return false;
            NetworkCapabilities caps = cm.getNetworkCapabilities(network);
            return caps != null && caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
        } catch (Exception ignored) {
            return true;
        }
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
        isPaused.set(false);
        if (isInitialized.get() && !isDestroyed.get()) {
            bannerRetries = 0;
            interstitialRetries = 0;
            rewardedRetries = 0;
            if (desiredBannerVisible && bannerAd == null) preloadBanner();
            if (interstitialAd == null) preloadInterstitial();
            if (rewardedAd == null) preloadRewarded();
        }
    }

    public void onPause() {
        isPaused.set(true);
        mainHandler.removeCallbacks(bannerRetryRunnable);
        mainHandler.removeCallbacks(interstitialRetryRunnable);
        mainHandler.removeCallbacks(rewardedRetryRunnable);
    }

    public void destroy() {
        isDestroyed.set(true);
        isPaused.set(true);
        cancelRewardedTimeout();
        pendingRewardedRequestId = null;
        bannerHeightListener = null;
        mainHandler.removeCallbacksAndMessages(null);
        clearBannerView();
        if (interstitialAd != null) {
            interstitialAd.setOnAdExpired(null);
            interstitialAd = null;
        }
        if (rewardedAd != null) {
            rewardedAd.setOnAdExpired(null);
            rewardedAd = null;
        }
    }
}
