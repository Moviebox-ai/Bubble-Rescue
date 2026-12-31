import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAnalytics, isSupported, logEvent, type Analytics } from 'firebase/analytics';
import { doc, getFirestore, onSnapshot, type Firestore } from 'firebase/firestore';
import {
  isPlaygamaHostEnvironment,
  isPlaygamaPlatformActive,
  sendPlaygamaMessage,
} from './platform/playgama-service';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyAIvrjAhwLkPreH3ZFYoR0AfXBKrG87lso',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'gubloo-b75be.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'gubloo-b75be',
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'gubloo-b75be.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '721616778804',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:721616778804:web:a27f99606c82df7b66fc61',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-J8MRBFZ4YW',
};

function isExternalFirebaseBlocked(): boolean {
  return isPlaygamaPlatformActive() || isPlaygamaHostEnvironment();
}

export const app: FirebaseApp | null = isExternalFirebaseBlocked()
  ? null
  : initializeApp(firebaseConfig);
export const db: Firestore | null = app ? getFirestore(app) : null;

// Protected fallback matching scripts/verify-owner-attribution.mjs when Firestore is offline or unconfigured
export const DEFAULT_DEVELOPER_NAME = String.fromCharCode(89, 79, 71, 69, 83, 72);

/**
 * Subscribe live to the developer credit stored in Firebase Firestore at `config/appAttribution`.
 * Uses read-only access so any update or lock is managed directly in Firebase Console.
 */
export function subscribeDeveloperCredit(onChange: (developerName: string) => void): () => void {
  if (typeof window === 'undefined' || isExternalFirebaseBlocked() || !db) {
    return () => {};
  }
  try {
    const ref = doc(db, 'config', 'appAttribution');
    return onSnapshot(
      ref,
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data() as { developer?: unknown } | undefined;
        const raw = typeof data?.developer === 'string' ? data.developer.trim() : '';
        if (raw.length > 0 && raw.length <= 40) {
          onChange(raw.toUpperCase());
        }
      },
      () => {
        // Silently keep the protected fallback if Firestore rules/network block reads
      }
    );
  } catch {
    return () => {};
  }
}

let cachedAnalyticsPromise: Promise<Analytics | null> | null = null;

function getAnalyticsInstance(): Promise<Analytics | null> {
  if (typeof window === 'undefined' || isExternalFirebaseBlocked() || !app) {
    return Promise.resolve(null);
  }
  if (!cachedAnalyticsPromise) {
    cachedAnalyticsPromise = isSupported()
      .then((supported) => (supported ? getAnalytics(app) : null))
      .catch(() => null);
  }
  return cachedAnalyticsPromise;
}

export const analyticsPromise: Promise<Analytics | null> = Promise.resolve(null);

export function logAnalyticsEvent(
  eventName: string,
  params?: Record<string, string | number | boolean>
): void {
  if (isExternalFirebaseBlocked()) {
    if (isPlaygamaPlatformActive()) {
      sendPlaygamaMessage(eventName, params);
    }
    return;
  }
  void getAnalyticsInstance().then((analytics) => {
    if (!analytics) return;
    try {
      logEvent(analytics, eventName, params);
    } catch {
      // Ignore analytics failures (e.g. blocked scripts or privacy restrictions)
    }
  });
}
