// Shared-secret helpers for src/proxy.ts. Pure functions: no Next, React or DB imports.

const encoder = new TextEncoder();

/** Constant-time string comparison, so response timing does not leak how much of the secret matched. */
export function safeEqual(a: string, b: string): boolean {
  const left = encoder.encode(a);
  const right = encoder.encode(b);
  let diff = left.length ^ right.length;
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    diff |= (left[i] ?? 0) ^ (right[i] ?? 0);
  }
  return diff === 0;
}

/**
 * Accepts `Authorization: Basic base64(user:password)`. The username is only checked when
 * `username` is configured; otherwise it is ignored and only the password counts.
 */
export function isAuthorized(authorization: string | null, password: string, username?: string): boolean {
  if (!authorization || !password) return false;
  const [scheme, encoded] = authorization.split(' ');
  if (scheme?.toLowerCase() !== 'basic' || !encoded) return false;
  let decoded: string;
  try {
    decoded = new TextDecoder().decode(Uint8Array.from(atob(encoded), (char) => char.charCodeAt(0)));
  } catch {
    return false;
  }
  const separator = decoded.indexOf(':');
  if (separator === -1) return false;
  // Evaluate both comparisons so timing does not reveal which one failed.
  const passwordOk = safeEqual(decoded.slice(separator + 1), password);
  const usernameOk = !username || safeEqual(decoded.slice(0, separator), username);
  return passwordOk && usernameOk;
}

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Browsers attach saved Basic credentials to cross-site requests, so state-changing calls
 * must come from this site. Requests without an Origin header (curl, server-side) are not
 * browser-forged and still need valid credentials.
 */
export function isSameOriginRequest(method: string, origin: string | null, host: string | null): boolean {
  if (SAFE_METHODS.has(method.toUpperCase())) return true;
  if (!origin) return true;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
