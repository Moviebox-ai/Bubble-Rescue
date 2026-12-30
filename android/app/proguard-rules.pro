# Keep WebViewAssetLoader and AppCompat entry points
-keepclassmembers class com.movieboxai.gubloobubblerescue.MainActivity {
    public *;
}
-keepclassmembers class com.movieboxai.gubloobubblerescue.AndroidAdBridge {
    @android.webkit.JavascriptInterface <methods>;
}
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keepattributes JavascriptInterface
-keep class androidx.webkit.** { *; }
