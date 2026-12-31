# GUBLOO — Bubble Rescue (Android Test APK)

- **File:** `gubloo-unity-debug.apk` (`23 MB`)
- **SHA-256:** `61daed4ca835e51e52815f806f9765a192515334e4f862f31409db1697a8f6e0`
- **Unity Ads SDK:** `4.22.0` (`Game ID: 800573544`, `BP_Banner_Android`, `BP_Interstitial_Android`, `BP_Rewarded_Android`)
- **Latest Fix:** Removed forced top cutout drop (`displayCutout`/`shortEdges`/double `safe-area-inset-top`) and forced `32dp` bottom band. Game HUD sits snugly at top/bottom with visible-only `navigationBars()` inset, crisp board frame edges, `2x` mobile DPR, and bottom banner below Power-Ups dock.
- **Build Type:** `debug` (debug-signed for direct phone install, **Unity Ads Test Mode ON**)

> Do **not** upload a debug APK to Google Play Store. Use the signed release `.aab` for Play Store submission.
