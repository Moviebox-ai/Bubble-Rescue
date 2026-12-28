export function parseAllowedHosts(rawAllowList?: string): string[] {
  if (!rawAllowList) return [];
  return rawAllowList
    .split(',')
    .map((entry) => entry.trim().toLowerCase().replace(/^\*\./, '').replace(/\.$/, ''))
    .filter((entry) => entry.length > 0);
}

/**
 * Pure host allowlist check used for optional production domain locking.
 * When `rawAllowList` is empty, all hosts are allowed so dev, CI, and portal
 * review builds work without unexpected lockouts.
 */
export function isHostAllowed(
  hostname: string,
  protocol: string = 'https:',
  rawAllowList?: string
): boolean {
  const allowed = parseAllowedHosts(rawAllowList);
  if (allowed.length === 0) return true;

  const normalizedProto = protocol.toLowerCase();
  const normalizedHost = hostname.trim().toLowerCase().replace(/\.$/, '');

  if (
    (normalizedProto === 'file:' ||
      normalizedProto === 'capacitor:' ||
      normalizedProto === 'ionic:') &&
    (allowed.includes('localhost') || allowed.includes('appassets.androidplatform.net'))
  ) {
    return true;
  }

  if (!normalizedHost) return false;

  return allowed.some(
    (domain) => normalizedHost === domain || normalizedHost.endsWith(`.${domain}`)
  );
}

function renderBlockedNotice(): void {
  const root = document.getElementById('root');
  if (!root) return;
  root.replaceChildren();

  const wrapper = document.createElement('div');
  wrapper.setAttribute(
    'style',
    'min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;background:#102520;color:#f3f7f4;font-family:Nunito,system-ui,sans-serif;text-align:center;'
  );

  const card = document.createElement('div');
  card.setAttribute(
    'style',
    'max-width:420px;padding:28px;border-radius:20px;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.16);'
  );

  const title = document.createElement('h1');
  title.textContent = 'Unauthorized Host';
  title.setAttribute('style', 'margin:0 0 10px;font-size:22px;font-weight:800;color:#ffd45a;');

  const body = document.createElement('p');
  body.textContent = 'GUBLOO — Bubble Rescue Adventure is not authorized to run on this domain.';
  body.setAttribute('style', 'margin:0;font-size:15px;line-height:1.5;opacity:0.9;');

  card.appendChild(title);
  card.appendChild(body);
  wrapper.appendChild(card);
  root.appendChild(wrapper);
}

/**
 * Enforces the optional `VITE_ALLOWED_HOSTS` allowlist at boot.
 * Returns `false` when the current host is rejected so the app does not mount.
 */
export function enforceAllowedHost(): boolean {
  if (typeof window === 'undefined') return true;
  const rawAllowList = import.meta.env.VITE_ALLOWED_HOSTS as string | undefined;
  const allowed = isHostAllowed(window.location.hostname, window.location.protocol, rawAllowList);
  if (!allowed) {
    renderBlockedNotice();
  }
  return allowed;
}
