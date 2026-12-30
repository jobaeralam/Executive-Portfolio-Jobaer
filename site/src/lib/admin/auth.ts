/* Admin identity comes from Azure Static Web Apps' built-in GitHub login. SWA authenticates the visitor and
   adds an `x-ms-client-principal` header (it strips any copy sent by the client), so the API only has to check
   that the signed-in GitHub username is on the allow-list (ADMIN_GITHUB_USERS, comma-separated). */
export type Principal = { identityProvider: string; userId: string; userDetails: string; userRoles: string[] };
export type AuthEnv = { ADMIN_GITHUB_USERS?: string };

export function readPrincipal(headers: Headers): Principal | null {
  const raw = headers.get('x-ms-client-principal');
  if (!raw) return null;
  try {
    const p = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(raw), (c) => c.charCodeAt(0))));
    return p && typeof p.userDetails === 'string' ? p : null;
  } catch { return null; }
}

export const allowedUsers = (env: AuthEnv) => (env.ADMIN_GITHUB_USERS ?? '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);

/** The signed-in admin's GitHub username, or null when not signed in / not on the allow-list. */
export function getAdmin(headers: Headers, env: AuthEnv): string | null {
  const p = readPrincipal(headers);
  if (!p || p.identityProvider.toLowerCase() !== 'github') return null;
  return allowedUsers(env).includes(p.userDetails.toLowerCase()) ? p.userDetails : null;
}
