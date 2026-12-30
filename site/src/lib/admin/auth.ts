/* Admin sign-in: GitHub OAuth + a signed, HttpOnly session cookie. Only the GitHub usernames in
   ADMIN_GITHUB_USERS can ever get a session. No passwords and no database sessions. */
export type AuthEnv = {
  GITHUB_CLIENT_ID?: string; GITHUB_CLIENT_SECRET?: string; SESSION_SECRET?: string; ADMIN_GITHUB_USERS?: string;
};
const enc = new TextEncoder();
const b64u = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

async function hmac(secret: string, data: string) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
  return key;
}
export async function signSession(secret: string, user: string, ttlSec = 60 * 60 * 24 * 7): Promise<string> {
  const payload = b64u(enc.encode(JSON.stringify({ u: user, exp: Math.floor(Date.now() / 1000) + ttlSec })));
  const sig = await crypto.subtle.sign('HMAC', await hmac(secret, payload), enc.encode(payload));
  return `${payload}.${b64u(sig)}`;
}
export async function verifySession(secret: string | undefined, token: string | undefined): Promise<string | null> {
  if (!secret || secret.length < 16 || !token) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  try {
    const ok = await crypto.subtle.verify('HMAC', await hmac(secret, payload), unb64u(sig), enc.encode(payload));
    if (!ok) return null;
    const data = JSON.parse(new TextDecoder().decode(unb64u(payload)));
    return data.exp > Date.now() / 1000 && typeof data.u === 'string' ? data.u : null;
  } catch { return null; }
}
export const COOKIE = 'admin_session';
export function parseCookies(header: string | null): Record<string, string> {
  return Object.fromEntries((header ?? '').split(/;\s*/).filter(Boolean).map((p) => { const i = p.indexOf('='); return [p.slice(0, i), decodeURIComponent(p.slice(i + 1))]; }));
}
export function cookieHeader(name: string, value: string, secure: boolean, maxAge: number) {
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure ? '; Secure' : ''}`;
}
export const allowedUsers = (env: AuthEnv) => (env.ADMIN_GITHUB_USERS ?? '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);

/** Returns the signed-in admin's username, or null. */
export const DEV_SECRET = 'dev-only-secret-not-used-in-production';
export async function getAdmin(request: Request, env: AuthEnv): Promise<string | null> {
  const user = await verifySession(env.SESSION_SECRET ?? (import.meta.env.DEV ? DEV_SECRET : undefined), parseCookies(request.headers.get('cookie'))[COOKIE]);
  if (!user) return null;
  if (user === 'dev-admin') return import.meta.env.DEV ? user : null;
  return allowedUsers(env).includes(user.toLowerCase()) ? user : null;
}

export const randomState = () => b64u(crypto.getRandomValues(new Uint8Array(24)));
export function githubAuthorizeUrl(env: AuthEnv, origin: string, state: string) {
  const p = new URLSearchParams({ client_id: env.GITHUB_CLIENT_ID ?? '', redirect_uri: `${origin}/api/auth/callback`, scope: 'read:user', state, allow_signup: 'false' });
  return `https://github.com/login/oauth/authorize?${p}`;
}
export async function githubUser(env: AuthEnv, code: string, origin: string): Promise<string | null> {
  const t = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET, code, redirect_uri: `${origin}/api/auth/callback` }),
  }).then((r) => r.json() as Promise<{ access_token?: string }>);
  if (!t.access_token) return null;
  const u = await fetch('https://api.github.com/user', { headers: { Authorization: `Bearer ${t.access_token}`, 'User-Agent': 'jobaeralam-admin', Accept: 'application/vnd.github+json' } }).then((r) => r.json() as Promise<{ login?: string }>);
  return u.login ?? null;
}
