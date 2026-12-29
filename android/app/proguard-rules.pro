# Keep WebViewAssetLoader and AppCompat entry points
-keepclassmembers class com.movieboxai.gubloobubblerescue.MainActivity {
    public *;
}
-keep class androidx.webkit.** { *; }
