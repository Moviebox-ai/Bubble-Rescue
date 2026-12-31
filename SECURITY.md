# Security Policy

## Reporting a vulnerability

Please report suspected security vulnerabilities through GitHub's **Private vulnerability reporting** feature for this repository. Do not publish exploit details, credentials, personal data, or proof-of-concept payloads in public issues.

Include the affected component, impact, reproduction steps, and relevant version or commit information. Do not test against systems or accounts you do not own.

## Security boundaries

- Browser saves are stored locally and can be edited by the device owner. Client-side validation reduces malformed-state and accidental-corruption risks; it is not authoritative anti-cheat.
- Local monetization flags are not proof of a purchase. Production purchases must be verified by Google Play Billing in the native app or a trusted backend.
- Rewarded-ad rewards must be granted only from a trusted native Unity Ads completion callback. The web client alone cannot authenticate the native bridge.
- This repository contains the web game source. The Android wrapper/native bridge must be reviewed separately for WebView origin restrictions, JavaScript-interface exposure, cleartext traffic, exported components, and permission scope.
