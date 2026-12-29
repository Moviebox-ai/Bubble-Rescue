/**
 * Lightweight, synchronous, tamper-evident save envelope using dual salted
 * 32-bit FNV-1a / Murmur-mix digests.
 *
 * Security note: client-side checksums deter casual DevTools/localStorage edits
 * by players; they are not cryptographic proof against a determined reverse
 * engineer. True anti-cheat and purchase verification require a backend or
 * Google Play Billing / Playgama server validation.
 */

const ENVELOPE_VERSION = 1;
// Split salt fragments avoid a single obvious plain-text marker in bundles.
const SALT_A = String.fromCharCode(71, 85, 66, 76, 79, 79, 58, 86, 49, 58);
const SALT_B = String.fromCharCode(58, 82, 69, 83, 67, 85, 69, 35, 50, 48, 50, 54);

export interface SignedSaveEnvelope {
  v: number;
  p: string;
  s: string;
}

function mixHash(input: string, seed: number): string {
  let h = seed >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
    h = ((h << 13) | (h >>> 19)) >>> 0;
  }
  // Final avalanche mix
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  h ^= h >>> 16;
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function computeSaveDigest(payload: string): string {
  const material = `${SALT_A}${payload}${SALT_B}`;
  const part1 = mixHash(material, 0x811c9dc5);
  const part2 = mixHash(`${payload.length}:${material}`, 0x9e3779b1);
  return `${part1}${part2}`;
}

export function wrapSignedSave(payload: string): string {
  const envelope: SignedSaveEnvelope = {
    v: ENVELOPE_VERSION,
    p: payload,
    s: computeSaveDigest(payload),
  };
  return JSON.stringify(envelope);
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export interface UnwrapResult {
  status: 'valid' | 'legacy' | 'tampered' | 'invalid';
  data: unknown | null;
}

/**
 * Verifies a stored save string.
 * - `valid`: signed envelope matched its digest.
 * - `tampered`: signed envelope had a mismatched/corrupted digest or payload.
 * - `legacy`: plain JSON object from before signing was introduced.
 * - `invalid`: unparseable or non-object value.
 */
export function unwrapSignedSave(raw: unknown): UnwrapResult {
  if (raw === null || raw === undefined || raw === '') {
    return { status: 'invalid', data: null };
  }

  let parsed: unknown;
  try {
    parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch {
    return { status: 'invalid', data: null };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { status: 'invalid', data: null };
  }

  const candidate = parsed as Record<string, unknown>;
  const looksLikeEnvelope =
    'v' in candidate && ('p' in candidate || 's' in candidate);

  if (looksLikeEnvelope) {
    if (
      candidate.v !== ENVELOPE_VERSION ||
      typeof candidate.p !== 'string' ||
      typeof candidate.s !== 'string'
    ) {
      return { status: 'tampered', data: null };
    }
    const expected = computeSaveDigest(candidate.p);
    if (!constantTimeEqual(candidate.s, expected)) {
      return { status: 'tampered', data: null };
    }
    try {
      const inner: unknown = JSON.parse(candidate.p);
      if (!inner || typeof inner !== 'object' || Array.isArray(inner)) {
        return { status: 'tampered', data: null };
      }
      return { status: 'valid', data: inner };
    } catch {
      return { status: 'tampered', data: null };
    }
  }

  return { status: 'legacy', data: candidate };
}
