import type { APIRoute } from 'astro';
import { siteEnv } from '../../../lib/env';
import { signSession, cookieHeader, COOKIE, DEV_SECRET } from '../../../lib/admin/auth';

export const prerender = false;
/** Local development only: lets you open the dashboard without GitHub. Does nothing in production builds. */
export const GET: APIRoute = async () => {
  if (!import.meta.env.DEV) return new Response('Not found', { status: 404 });
  const secret = ((siteEnv() as any).SESSION_SECRET as string | undefined) || DEV_SECRET;
  const token = await signSession(secret, 'dev-admin');
  return new Response(null, { status: 302, headers: { Location: '/admin', 'Set-Cookie': cookieHeader(COOKIE, token, false, 60 * 60 * 8) } });
};
