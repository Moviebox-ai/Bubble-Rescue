# GUBLOO — Bubble Rescue (Android Test APK)

- **File:** `gubloo-unity-debug.apk` (`23 MB`)
- **SHA-256:** `a39e707284b079f8b40d3becdbbd9a9e925d0ec353b033c886f6074df18f8660`
- **Unity Ads SDK:** `4.22.0` (`Game ID: 800573544`, `BP_Banner_Android`, `BP_Interstitial_Android`, `BP_Rewarded_Android`)
- **Latest Fixes:**
  - Bottom banner ad directly below Power-Ups dock during gameplay (non-overlapping strip).
  - Android display cutout, rounded corner, and gesture bar safe-area insets (`WindowInsetsCompat` + `shortEdges`).
  - Board frame border shifted strictly outside leftmost/rightmost bubbles, symmetrical 4 corner rivets, and `2x` DPR sharpness on mobile.
- **Build Type:** `debug` (debug-signed for direct phone install, **Unity Ads Test Mode ON**)

> Do **not** upload a debug APK to Google Play Store. Use the signed release `.aab` for Play Store submission.
