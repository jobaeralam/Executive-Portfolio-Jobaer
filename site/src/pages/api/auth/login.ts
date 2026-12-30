import type { APIRoute } from 'astro';
import { siteEnv } from '../../../lib/env';
import { githubAuthorizeUrl, randomState, cookieHeader } from '../../../lib/admin/auth';

export const prerender = false;
export const GET: APIRoute = ({ url }) => {
  const env = siteEnv() as any;
  if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET || !env.SESSION_SECRET) return new Response('Admin sign-in is not configured yet.', { status: 503 });
  const state = randomState();
  const secure = url.protocol === 'https:';
  return new Response(null, { status: 302, headers: { Location: githubAuthorizeUrl(env, url.origin, state), 'Set-Cookie': cookieHeader('oauth_state', state, secure, 600) } });
};
