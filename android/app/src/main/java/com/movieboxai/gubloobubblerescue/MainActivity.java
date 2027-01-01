package com.movieboxai.gubloobubblerescue;

import android.annotation.SuppressLint;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import androidx.activity.OnBackPressedCallback;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.webkit.WebViewAssetLoader;

public class MainActivity extends AppCompatActivity {
    private static final String ASSET_HOST = "appassets.androidplatform.net";
    private static final String START_URL = "https://" + ASSET_HOST + "/assets/www/index.html";

    private WebView webView;
    private FrameLayout bannerContainer;
    private WebViewAssetLoader assetLoader;
    private AndroidAdBridge adBridge;

    private int lastSafeTopDp = 18;
    private int lastSafeBottomDp = 6;
    private int lastBannerHeightDp = 0;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);

        // Full-bleed FrameLayout so the painted game background fills behind the notch,
        // rounded corners, and around the centered Unity Ads banner with zero green strips.
        FrameLayout rootLayout = new FrameLayout(this);
        rootLayout.setBackgroundColor(Color.parseColor("#1E513F"));

        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#1E513F"));
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        webView.setVerticalScrollBarEnabled(false);
        webView.setHorizontalScrollBarEnabled(false);

        bannerContainer = new FrameLayout(this);
        bannerContainer.setBackgroundColor(Color.TRANSPARENT);
        bannerContainer.setVisibility(View.GONE);

        rootLayout.addView(
                webView,
                new FrameLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT,
                        ViewGroup.LayoutParams.MATCH_PARENT
                )
        );
        FrameLayout.LayoutParams bannerParams = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT,
                Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL
        );
        rootLayout.addView(bannerContainer, bannerParams);

        assetLoader = new WebViewAssetLoader.Builder()
                .setDomain(ASSET_HOST)
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setSupportMultipleWindows(false);

        adBridge = new AndroidAdBridge(this, webView, bannerContainer, ASSET_HOST);
        adBridge.setBannerHeightListener(heightDp -> {
            lastBannerHeightDp = heightDp;
            pushSafeInsetsToWebView();
        });
        webView.addJavascriptInterface(adBridge, "AndroidAdBridgeNative");
        adBridge.initialize();

        webView.setWebChromeClient(new WebChromeClient());
        webView.setWebViewClient(new WebViewClient() {
            @Nullable
            @Override
            public WebResourceResponse shouldInterceptRequest(
                    @NonNull WebView view,
                    @NonNull WebResourceRequest request
            ) {
                return assetLoader.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public void onPageFinished(@NonNull WebView view, @NonNull String url) {
                super.onPageFinished(view, url);
                pushSafeInsetsToWebView();
            }

            @Override
            public boolean shouldOverrideUrlLoading(
                    @NonNull WebView view,
                    @NonNull WebResourceRequest request
            ) {
                Uri uri = request.getUrl();
                String host = uri.getHost();
                if (ASSET_HOST.equalsIgnoreCase(host)) {
                    return false;
                }
                // Block untrusted navigation inside WebView; allow safe external HTTPS links in system browser.
                if ("https".equalsIgnoreCase(uri.getScheme())) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, uri));
                    } catch (Exception ignored) {
                        // No handler available
                    }
                }
                return true;
            }
        });

        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        getWindow().setStatusBarColor(Color.TRANSPARENT);
        getWindow().setNavigationBarColor(Color.TRANSPARENT);
        setContentView(rootLayout);

        ViewCompat.setOnApplyWindowInsetsListener(rootLayout, (view, windowInsets) -> {
            Insets navInsets = windowInsets.getInsets(WindowInsetsCompat.Type.navigationBars());
            float density = getResources().getDisplayMetrics().density;
            int navBottomDp = density > 0 ? Math.round(navInsets.bottom / density) : 0;

            // Keep rootLayout completely unpadded so the painted game background fills edge-to-edge.
            view.setPadding(0, 0, 0, 0);

            lastSafeTopDp = 18;
            lastSafeBottomDp = Math.max(navBottomDp, 6);

            // Lift the transparent banner container above visible nav keys / bottom rounded corners.
            ViewGroup.LayoutParams lp = bannerContainer.getLayoutParams();
            if (lp instanceof FrameLayout.LayoutParams flp) {
                int targetBottomMarginPx = Math.round(lastSafeBottomDp * density);
                if (flp.bottomMargin != targetBottomMarginPx || flp.leftMargin != navInsets.left || flp.rightMargin != navInsets.right) {
                    flp.bottomMargin = targetBottomMarginPx;
                    flp.leftMargin = navInsets.left;
                    flp.rightMargin = navInsets.right;
                    bannerContainer.setLayoutParams(flp);
                }
            }

            pushSafeInsetsToWebView();
            return windowInsets;
        });
        ViewCompat.requestApplyInsets(rootLayout);
        hideSystemBars();

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (webView != null && webView.canGoBack()) {
                    webView.goBack();
                } else {
                    finish();
                }
            }
        });

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState);
        } else {
            webView.loadUrl(START_URL);
        }
    }

    private void pushSafeInsetsToWebView() {
        if (webView == null) return;
        final int top = lastSafeTopDp;
        final int bottom = lastSafeBottomDp;
        final int bannerH = lastBannerHeightDp;
        final String js = "try{var r=document.documentElement.style;"
                + "r.setProperty('--native-safe-top','" + top + "px');"
                + "r.setProperty('--native-safe-bottom','" + bottom + "px');"
                + "r.setProperty('--native-banner-height','" + bannerH + "px');"
                + "if(window.__gublooOnSafeInsetsChanged)window.__gublooOnSafeInsetsChanged();"
                + "}catch(e){}";
        webView.post(() -> {
            if (webView != null) {
                webView.evaluateJavascript(js, null);
            }
        });
    }

    private void hideSystemBars() {
        if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.R) {
            WindowInsetsController controller = getWindow().getInsetsController();
            if (controller != null) {
                controller.hide(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
                controller.setSystemBarsBehavior(
                        WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
                );
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                            | View.SYSTEM_UI_FLAG_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            );
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        hideSystemBars();
        if (adBridge != null) {
            adBridge.onResume();
        }
        if (webView != null) {
            webView.onResume();
            webView.resumeTimers();
        }
    }

    @Override
    protected void onPause() {
        if (adBridge != null) {
            adBridge.onPause();
        }
        if (webView != null) {
            webView.onPause();
            webView.pauseTimers();
        }
        super.onPause();
    }

    @Override
    protected void onSaveInstanceState(@NonNull Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) {
            webView.saveState(outState);
        }
    }

    @Override
    protected void onDestroy() {
        if (adBridge != null) {
            adBridge.destroy();
            adBridge = null;
        }
        if (webView != null) {
            webView.removeJavascriptInterface("AndroidAdBridgeNative");
            webView.loadUrl("about:blank");
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
