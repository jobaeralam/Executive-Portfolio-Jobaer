import type { APIRoute } from 'astro';
import { cookieHeader, COOKIE } from '../../../lib/admin/auth';

export const prerender = false;
export const POST: APIRoute = ({ url }) =>
  new Response(null, { status: 302, headers: { Location: '/admin/login', 'Set-Cookie': cookieHeader(COOKIE, '', url.protocol === 'https:', 0) } });
