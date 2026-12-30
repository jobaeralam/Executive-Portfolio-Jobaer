import { env } from 'cloudflare:workers';
import type { Env } from './content';

/** Runtime bindings and secrets (DATABASE_URL, RESEND_API_KEY, ...) from Cloudflare. */
export const siteEnv = (): Env & Record<string, string | undefined> => env as unknown as Env & Record<string, string | undefined>;
