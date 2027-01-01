import {createRoot} from 'react-dom/client';
import '@fontsource/fredoka/latin-500.css';
import '@fontsource/fredoka/latin-600.css';
import '@fontsource/fredoka/latin-700.css';
import '@fontsource/nunito/latin-600.css';
import '@fontsource/nunito/latin-700.css';
import '@fontsource/nunito/latin-800.css';
import '@fontsource/noto-sans-devanagari/devanagari-600.css';
import '@fontsource/noto-sans-devanagari/devanagari-700.css';
import {hydrateSaveFromStorage, STORAGE_KEY} from './game/save-manager.ts';
import {
  initPlaygamaBridge,
  isPlaygamaPlatformActive,
  loadPlaygamaStorage,
  reportPlaygamaLoadingProgress,
} from './platform/playgama-service.ts';
import {enforceAllowedHost} from './security/domain-guard.ts';
import './index.css';

async function bootstrap(): Promise<void> {
  if (!enforceAllowedHost()) return;

  const isNativeAndroid =
    typeof window !== 'undefined' &&
    (typeof window.GublooAdBridge?.postMessage === 'function' ||
      typeof window.AndroidAdBridgeNative?.showRewardedAd === 'function');

  if (!isNativeAndroid) {
    await initPlaygamaBridge();
    reportPlaygamaLoadingProgress(25);

    if (isPlaygamaPlatformActive()) {
      const saved = await loadPlaygamaStorage(STORAGE_KEY);
      hydrateSaveFromStorage(saved);
    }
    reportPlaygamaLoadingProgress(70);
  }

  const [{default: App}] = await Promise.all([
    import('./App.tsx'),
    import('./firebase.ts'),
  ]);
  reportPlaygamaLoadingProgress(90);

  createRoot(document.getElementById('root')!).render(<App />);
}

void bootstrap();
