# GUBLOO — Bubble Rescue (Play Store Release AAB — Unsigned)

- **File:** `gubloo-playstore-unsigned.aab` (`14 MB` / `14,376,731` bytes)
- **SHA-256:** `7b52afbab13ab17b9412c34ba3e7a45caa988e38bfe4fce51e4973b3e2f557f0`
- **Source Commit:** `69bedf2` (`main`)
- **Unity Ads SDK:** `4.22.0` (`Game ID: 800573544`, `BP_Banner_Android`, `BP_Interstitial_Android`, `BP_Rewarded_Android`, **live `testMode = false`**)
- **Security:** R8 minified, AES-256-GCM encrypted `payload.bin`, full-bleed background behind notch & floating transparent banner, direct **GUBLOO + Developer YOGESH** splash screen.
- **SDK Levels:** `minSdk 24` / `targetSdk 35` / `compileSdk 35`

## Sign Before Uploading to Google Play Console
This bundle is **unsigned**. Sign it locally with your own upload keystore (never commit your keystore to Git):

```bash
jarsigner -verbose -sigalg SHA256withRSA -digestalg SHA-256 \
  -keystore your-upload-key.jks \
  gubloo-playstore-unsigned.aab your-key-alias
```
