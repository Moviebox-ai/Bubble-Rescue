import bridge, {
  BANNER_POSITION,
  EVENT_NAME,
  INTERSTITIAL_STATE,
  PLATFORM_ID,
  PLATFORM_MESSAGE,
  REWARDED_STATE,
  type PlatformMessage,
} from '@playgama/bridge';

export interface PlaygamaPlatformListeners {
  onAudioStateChanged?: (isEnabled: boolean) => void;
  onPauseStateChanged?: (isPaused: boolean) => void;
}

export interface PlaygamaRewardedOutcome {
  completed: boolean;
  rewarded: boolean;
  state: string;
}

/**
 * Pure helper enforcing Playgama's mandatory rewarded-ad rule:
 * rewards may only be granted when the SDK emitted the `rewarded` state
 * for the active placement and the ad did not end in `failed`.
 */
export function resolveRewardedStateResult(
  sawRewarded: boolean,
  finalState: string
): PlaygamaRewardedOutcome {
  const normalized = String(finalState ?? '').trim().toLowerCase();
  const granted = sawRewarded && normalized === REWARDED_STATE.CLOSED;
  return {
    completed: granted,
    rewarded: granted,
    state: normalized,
  };
}

let initPromise: Promise<boolean> | null = null;
let initialized = false;
let gameReadySent = false;

export function isPlaygamaRuntimeAvailable(): boolean {
  return typeof window !== 'undefined' && typeof window.bridge !== 'undefined';
}

export function isPlaygamaInitialized(): boolean {
  return initialized && isPlaygamaRuntimeAvailable();
}

/**
 * True when running on a Playgama host domain or launched with a non-mock `platform_id`
 * query parameter — used even if Bridge initialization fails or is still running so we
 * never fall back to dev preview modals or external Firebase/GA4 requests.
 */
export function isPlaygamaHostEnvironment(
  search?: string,
  hostname?: string
): boolean {
  const rawSearch =
    search !== undefined
      ? search
      : typeof window !== 'undefined'
      ? window.location.search
      : '';
  const rawHost = (
    hostname !== undefined
      ? hostname
      : typeof window !== 'undefined'
      ? window.location.hostname
      : ''
  ).toLowerCase();

  try {
    const params = new URLSearchParams(rawSearch);
    const pid = (params.get('platform_id') ?? '').trim().toLowerCase();
    if (pid && pid !== PLATFORM_ID.MOCK) return true;
  } catch {
    // Ignore malformed query strings
  }

  return (
    rawHost === 'playgama.ai' ||
    rawHost.endsWith('.playgama.ai') ||
    rawHost === 'playgama.com' ||
    rawHost.endsWith('.playgama.com') ||
    rawHost === 'playgama.net' ||
    rawHost.endsWith('.playgama.net')
  );
}

/**
 * True when running inside a real Playgama-distributed host platform
 * (Playgama, Sandbox, QA Tool, CrazyGames, Poki, Yandex, MSN, etc.) rather
 * than plain local browser / native Android WebView mock fallback.
 */
export function isPlaygamaPlatformActive(): boolean {
  if (!isPlaygamaInitialized()) return false;
  try {
    const id = bridge.platform.id;
    return Boolean(id) && id !== PLATFORM_ID.MOCK;
  } catch {
    return false;
  }
}

export async function initPlaygamaBridge(): Promise<boolean> {
  if (!isPlaygamaRuntimeAvailable()) return false;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      await bridge.initialize();
      initialized = true;
      return true;
    } catch {
      initialized = false;
      return false;
    }
  })();

  return initPromise;
}

export function reportPlaygamaLoadingProgress(percent: number): void {
  if (!isPlaygamaInitialized()) return;
  try {
    const clamped = Math.max(0, Math.min(100, Math.round(percent)));
    bridge.setGameLoadingProgress(clamped);
  } catch {
    // Ignore host errors during loading progress updates
  }
}

export function sendPlaygamaGameReady(): void {
  if (gameReadySent || !isPlaygamaInitialized()) return;
  gameReadySent = true;
  try {
    void bridge.platform.sendMessage(PLATFORM_MESSAGE.GAME_READY);
  } catch {
    // Ignore host errors
  }
}

export function sendPlaygamaMessage(
  message: PlatformMessage | string,
  options?: Record<string, unknown>
): void {
  if (!isPlaygamaInitialized()) return;
  try {
    void bridge.platform.sendMessage(message, options);
  } catch {
    // Ignore host errors
  }
}

export function getPlaygamaLanguage(): string {
  if (!isPlaygamaInitialized()) return 'en';
  try {
    return bridge.platform.language || 'en';
  } catch {
    return 'en';
  }
}

export function isPlaygamaAudioEnabled(): boolean {
  if (!isPlaygamaInitialized()) return true;
  try {
    return bridge.platform.isAudioEnabled !== false;
  } catch {
    return true;
  }
}

export function isPlaygamaPaused(): boolean {
  if (!isPlaygamaInitialized()) return false;
  try {
    return bridge.platform.isPaused === true;
  } catch {
    return false;
  }
}

export function resolvePlaygamaBannerAction(
  currentlyVisible: boolean,
  nextVisible: boolean,
  supported: boolean
): 'show' | 'hide' | 'noop' {
  if (!nextVisible) {
    return currentlyVisible ? 'hide' : 'noop';
  }
  if (!supported) {
    return currentlyVisible ? 'hide' : 'noop';
  }
  return currentlyVisible ? 'noop' : 'show';
}

let bannerVisibleRequested = false;

export function isPlaygamaBannerSupported(): boolean {
  if (!isPlaygamaInitialized()) return false;
  try {
    return Boolean(bridge.advertisement.isBannerSupported);
  } catch {
    return false;
  }
}

export function setPlaygamaBannerVisible(
  visible: boolean,
  placement: string = 'menu_banner'
): void {
  if (!isPlaygamaPlatformActive()) return;
  const action = resolvePlaygamaBannerAction(
    bannerVisibleRequested,
    visible,
    isPlaygamaBannerSupported()
  );
  if (action === 'noop') return;

  try {
    if (action === 'show') {
      bridge.advertisement.showBanner(BANNER_POSITION.BOTTOM, placement);
      bannerVisibleRequested = true;
    } else {
      bridge.advertisement.hideBanner();
      bannerVisibleRequested = false;
    }
  } catch {
    // Ignore host errors when toggling banners
  }
}

export function isPlaygamaInterstitialSupported(): boolean {
  if (!isPlaygamaInitialized()) return false;
  try {
    return Boolean(bridge.advertisement.isInterstitialSupported);
  } catch {
    return false;
  }
}

export function isPlaygamaRewardedSupported(): boolean {
  if (!isPlaygamaInitialized()) return false;
  try {
    return Boolean(bridge.advertisement.isRewardedSupported);
  } catch {
    return false;
  }
}

export function isPlaygamaExternalLinksAllowed(): boolean {
  if (!isPlaygamaPlatformActive()) return true;
  try {
    return Boolean(bridge.platform.isExternalLinksAllowed);
  } catch {
    return false;
  }
}

export function subscribePlaygamaPlatformEvents(
  listeners: PlaygamaPlatformListeners
): () => void {
  if (!isPlaygamaInitialized()) return () => {};

  const handleAudio = (isEnabled: unknown) => {
    listeners.onAudioStateChanged?.(Boolean(isEnabled));
  };
  const handlePause = (isPaused: unknown) => {
    listeners.onPauseStateChanged?.(Boolean(isPaused));
  };

  try {
    bridge.platform.on(EVENT_NAME.AUDIO_STATE_CHANGED, handleAudio);
    bridge.platform.on(EVENT_NAME.PAUSE_STATE_CHANGED, handlePause);
  } catch {
    return () => {};
  }

  return () => {
    try {
      bridge.platform.off(EVENT_NAME.AUDIO_STATE_CHANGED, handleAudio);
      bridge.platform.off(EVENT_NAME.PAUSE_STATE_CHANGED, handlePause);
    } catch {
      // Ignore cleanup errors
    }
  };
}

export async function loadPlaygamaStorage(key: string): Promise<unknown> {
  if (!isPlaygamaInitialized()) return null;
  try {
    const result = await bridge.storage.get([key]);
    if (Array.isArray(result)) return result[0] ?? null;
    return result ?? null;
  } catch {
    return null;
  }
}

export async function savePlaygamaStorage(key: string, value: string): Promise<void> {
  if (!isPlaygamaInitialized()) return;
  try {
    await bridge.storage.set([key], [value]);
  } catch {
    // Ignore storage write failures on unsupported/offline hosts
  }
}

export async function deletePlaygamaStorage(key: string): Promise<void> {
  if (!isPlaygamaInitialized()) return;
  try {
    await bridge.storage.delete([key]);
  } catch {
    // Ignore storage delete failures
  }
}

let activeInterstitialInFlight = false;
const INTERSTITIAL_TIMEOUT_MS = 25_000;
const REWARDED_TIMEOUT_MS = 75_000;

/**
 * Triggers a Playgama interstitial at a natural pause.
 * Per Playgama docs, no custom timer/cooldown is added in game code;
 * Bridge enforces the platform's minimum interval automatically.
 */
export function showPlaygamaInterstitial(placement: string = 'level_completed'): Promise<boolean> {
  if (!isPlaygamaPlatformActive() || !isPlaygamaInterstitialSupported() || activeInterstitialInFlight) {
    return Promise.resolve(false);
  }

  activeInterstitialInFlight = true;

  return new Promise((resolve) => {
    let settled = false;
    let timerId: ReturnType<typeof setTimeout> | null = null;
    const finish = (shown: boolean) => {
      if (settled) return;
      settled = true;
      activeInterstitialInFlight = false;
      if (timerId !== null) {
        clearTimeout(timerId);
        timerId = null;
      }
      try {
        bridge.advertisement.off(EVENT_NAME.INTERSTITIAL_STATE_CHANGED, onState);
      } catch {
        // Ignore cleanup errors
      }
      resolve(shown);
    };

    const onState = (state: unknown) => {
      if (state === INTERSTITIAL_STATE.CLOSED) {
        finish(true);
      } else if (state === INTERSTITIAL_STATE.FAILED) {
        finish(false);
      }
    };

    timerId = setTimeout(() => finish(false), INTERSTITIAL_TIMEOUT_MS);

    try {
      bridge.advertisement.on(EVENT_NAME.INTERSTITIAL_STATE_CHANGED, onState);
      bridge.advertisement.showInterstitial(placement);
    } catch {
      finish(false);
    }
  });
}

let activeRewardedInFlight = false;

/**
 * Triggers a Playgama rewarded ad and resolves `completed: true` ONLY when
 * the host emits `REWARDED_STATE.REWARDED` for the active placement and ends in `closed`.
 */
export function showPlaygamaRewarded(placement: string): Promise<PlaygamaRewardedOutcome> {
  if (!isPlaygamaPlatformActive() || !isPlaygamaRewardedSupported() || activeRewardedInFlight) {
    return Promise.resolve(resolveRewardedStateResult(false, REWARDED_STATE.FAILED));
  }

  activeRewardedInFlight = true;

  return new Promise((resolve) => {
    let sawRewarded = false;
    let settled = false;
    let timerId: ReturnType<typeof setTimeout> | null = null;

    const finish = (finalState: string) => {
      if (settled) return;
      settled = true;
      activeRewardedInFlight = false;
      if (timerId !== null) {
        clearTimeout(timerId);
        timerId = null;
      }
      try {
        bridge.advertisement.off(EVENT_NAME.REWARDED_STATE_CHANGED, onState);
      } catch {
        // Ignore cleanup errors
      }
      resolve(resolveRewardedStateResult(sawRewarded, finalState));
    };

    const onState = (state: unknown) => {
      const s = String(state ?? '').trim().toLowerCase();
      if (s === REWARDED_STATE.REWARDED) {
        let activePlacement: string | null | undefined;
        try {
          activePlacement = bridge.advertisement.rewardedPlacement;
        } catch {
          activePlacement = undefined;
        }
        if (!activePlacement || activePlacement === placement) {
          sawRewarded = true;
        }
      } else if (s === REWARDED_STATE.CLOSED || s === REWARDED_STATE.FAILED) {
        finish(s);
      }
    };

    timerId = setTimeout(() => finish(REWARDED_STATE.FAILED), REWARDED_TIMEOUT_MS);

    try {
      bridge.advertisement.on(EVENT_NAME.REWARDED_STATE_CHANGED, onState);
      bridge.advertisement.showRewarded(placement);
    } catch {
      finish(REWARDED_STATE.FAILED);
    }
  });
}

export const PLAYGAMA_MAIN_LEADERBOARD_ID = 'high_score';

export interface PlaygamaLeaderboardEntry {
  rank: number;
  name: string;
  score: number;
  photo?: string;
}

export function getPlaygamaLeaderboardType(): 'in_game' | 'native' | 'native_popup' | 'not_available' {
  if (!isPlaygamaPlatformActive()) return 'not_available';
  try {
    const t = bridge.leaderboards?.type;
    if (t === 'in_game' || t === 'native' || t === 'native_popup') return t;
    return 'not_available';
  } catch {
    return 'not_available';
  }
}

export async function submitPlaygamaScore(
  score: number,
  leaderboardId: string = PLAYGAMA_MAIN_LEADERBOARD_ID
): Promise<boolean> {
  if (!isPlaygamaPlatformActive() || !Number.isFinite(score) || score <= 0) return false;
  const lbType = getPlaygamaLeaderboardType();
  if (lbType === 'not_available') return false;
  try {
    await bridge.leaderboards.setScore(leaderboardId, Math.floor(score));
    return true;
  } catch {
    return false;
  }
}

export async function fetchPlaygamaLeaderboardEntries(
  leaderboardId: string = PLAYGAMA_MAIN_LEADERBOARD_ID
): Promise<PlaygamaLeaderboardEntry[]> {
  if (!isPlaygamaPlatformActive()) return [];
  const lbType = getPlaygamaLeaderboardType();
  if (lbType !== 'in_game') return [];
  try {
    const entries = await bridge.leaderboards.getEntries(leaderboardId);
    if (!Array.isArray(entries)) return [];
    return entries
      .map((rawEntry, idx: number) => {
        const entry = rawEntry as unknown as {
          rank?: unknown;
          name?: unknown;
          score?: unknown;
          photo?: unknown;
        };
        return {
          rank: typeof entry?.rank === 'number' && entry.rank > 0 ? Math.floor(entry.rank) : idx + 1,
          name:
            typeof entry?.name === 'string' && entry.name.trim().length > 0
              ? entry.name.trim()
              : `Player #${idx + 1}`,
          score: typeof entry?.score === 'number' && Number.isFinite(entry.score) ? Math.floor(entry.score) : 0,
          photo: typeof entry?.photo === 'string' ? entry.photo : undefined,
        };
      })
      .slice(0, 15);
  } catch {
    return [];
  }
}

export const PLAYGAMA_PUBLIC_GAME_URL = 'https://playgama.ai/play/th3c67ad2or3b4';

export async function sharePlaygamaScore(
  text: string
): Promise<'playgama' | 'native' | 'copied' | 'failed'> {
  if (isPlaygamaPlatformActive()) {
    try {
      if (bridge.social?.isShareSupported) {
        await bridge.social.share({ text });
        return 'playgama';
      }
    } catch {
      // Fall through to Web Share / clipboard fallback
    }
  }

  const sharePayload = `${text}\n${PLAYGAMA_PUBLIC_GAME_URL}`;
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: 'Gubloo Bubble Rescue',
        text,
        url: PLAYGAMA_PUBLIC_GAME_URL,
      });
      return 'native';
    } catch {
      // User dismissed or share unavailable; fall through
    }
  }

  if (typeof navigator !== 'undefined' && typeof navigator.clipboard?.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(sharePayload);
      return 'copied';
    } catch {
      // Clipboard blocked
    }
  }

  return 'failed';
}

export async function invitePlaygamaFriends(
  text: string
): Promise<'playgama' | 'native' | 'copied' | 'failed'> {
  if (isPlaygamaPlatformActive()) {
    try {
      if (bridge.social?.isInviteFriendsSupported) {
        await bridge.social.inviteFriends({ text });
        return 'playgama';
      }
    } catch {
      // Fall through to generic share
    }
  }
  return sharePlaygamaScore(text);
}

export { PLATFORM_MESSAGE };
