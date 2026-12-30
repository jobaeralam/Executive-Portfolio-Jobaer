import type { APIRoute } from 'astro';
import { siteEnv } from '../../../lib/env';
import { githubUser, allowedUsers, signSession, cookieHeader, parseCookies, COOKIE } from '../../../lib/admin/auth';

export const prerender = false;
export const GET: APIRoute = async ({ url, request }) => {
  const env = siteEnv() as any;
  const secure = url.protocol === 'https:';
  const fail = (msg: string, status = 403) => new Response(msg, { status, headers: { 'Set-Cookie': cookieHeader('oauth_state', '', secure, 0) } });
  const code = url.searchParams.get('code'), state = url.searchParams.get('state');
  const saved = parseCookies(request.headers.get('cookie')).oauth_state;
  if (!code || !state || !saved || state !== saved) return fail('Sign-in failed (invalid state). Please try again.', 400);
  const user = await githubUser(env, code, url.origin).catch(() => null);
  if (!user || !allowedUsers(env).includes(user.toLowerCase())) return fail('This GitHub account is not allowed to use the dashboard.');
  const token = await signSession(env.SESSION_SECRET, user);
  const headers = new Headers({ Location: '/admin' });
  headers.append('Set-Cookie', cookieHeader(COOKIE, token, secure, 60 * 60 * 24 * 7));
  headers.append('Set-Cookie', cookieHeader('oauth_state', '', secure, 0));
  return new Response(null, { status: 302, headers });
};
