# GUBLOO — Bubble Rescue (Play Store Release AAB — Unsigned)

- **File:** `gubloo-playstore-unsigned.aab` (`14M` / `14397952` bytes)
- **SHA-256:** `a11228c0d2238f45815ae841195a2732aa1c57c743a31da74db5012d6477c73e`
- **Source Commit:** `911adee` (`main`)
- **Unity Ads SDK:** `4.22.0` (`Game ID: 800573544`, `BP_Banner_Android`, `BP_Interstitial_Android`, `BP_Rewarded_Android`, **live `testMode = false`**)
- **What’s New:** First-minute straight-to-Level-1 flow, skippable hand-pointer tutorial, Endless mode with descending rows & high score, slow-motion avalanches + haptics + reduced-motion support, `"Last 5 shots!"` warning, 90s interstitial cooldown (L1–2 / first 2 min off), lazy-loaded screens, 8 analytics events, and Personalized Ads toggle removed.
- **Security:** R8 minified, AES-256-GCM encrypted `payload.bin`, full-bleed background behind notch & floating transparent banner, direct **GUBLOO + Developer YOGESH** splash screen.
- **SDK Levels:** `minSdk 24` / `targetSdk 36` / `compileSdk 36`

## Sign Before Uploading to Google Play Console
This bundle is **unsigned**. Sign it locally with your own upload keystore (never commit your keystore to Git):

```bash
jarsigner -verbose -sigalg SHA256withRSA -digestalg SHA-256 \
  -keystore your-upload-key.jks \
  gubloo-playstore-unsigned.aab your-key-alias
```
