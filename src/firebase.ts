import { initializeApp } from 'firebase/app';
import { getAnalytics, isSupported, logEvent, type Analytics } from 'firebase/analytics';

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

export const app = initializeApp(firebaseConfig);

export const analyticsPromise: Promise<Analytics | null> =
  typeof window === 'undefined'
    ? Promise.resolve(null)
    : isSupported()
        .then((supported) => (supported ? getAnalytics(app) : null))
        .catch(() => null);

export function logAnalyticsEvent(
  eventName: string,
  params?: Record<string, string | number | boolean>
): void {
  void analyticsPromise.then((analytics) => {
    if (!analytics) return;
    try {
      logEvent(analytics, eventName, params);
    } catch {
      // Ignore analytics failures (e.g. blocked scripts or privacy restrictions)
    }
  });
}
