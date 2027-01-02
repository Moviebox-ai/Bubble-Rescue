/**
 * Lightweight reduced-motion and haptic feedback helpers.
 * Safe in Node unit tests and browsers lacking Vibration API.
 */

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

export function triggerHaptic(pattern: number | number[], soundEnabled: boolean): void {
  if (!soundEnabled || prefersReducedMotion()) return;
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return;
  }
  try {
    navigator.vibrate(pattern);
  } catch {
    // Ignore blocked/unsupported vibration calls
  }
}
