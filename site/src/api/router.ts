import { getAdmin } from '../lib/admin/auth';
import { json } from '../lib/admin/http';
import { contact } from './contact';
import { listContent } from './content-list';
import { getItem, putDraft, postAction } from './content-item';
import { listMessages, updateMessage } from './messages';
import { listMedia, uploadMedia, deleteMedia, serveMedia } from './media-admin';

/** Single entry point for everything under /api. Web-standard Request in, Response out. */
export async function handle(req: Request, env: Record<string, string | undefined>): Promise<Response> {
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, '');
  const method = req.method;

  try {
    if (path === '/api/contact' && method === 'POST') return await contact(req, env);
    if (path.startsWith('/api/media/') && method === 'GET') return await serveMedia(decodeURIComponent(path.slice('/api/media/'.length)), env);

    if (path.startsWith('/api/admin/')) {
      const admin = getAdmin(req.headers, env);
      if (!admin) return json(req.headers.get('x-ms-client-principal') ? 403 : 401, { ok: false, error: 'unauthorized' });
      if (method !== 'GET' && method !== 'HEAD' && !sameOrigin(req, url)) return json(403, { ok: false, error: 'bad_request_origin' });

      const rest = path.slice('/api/admin/'.length);
      if (rest === 'content' && method === 'GET') return await listContent(env);
      if (rest.startsWith('content/')) {
        const key = rest.slice('content/'.length);
        if (method === 'GET') return await getItem(key, env);
        if (method === 'PUT') return await putDraft(key, req, env, admin);
        if (method === 'POST') return await postAction(key, url.searchParams.get('action'), req, env, admin);
      }
      if (rest === 'messages') return method === 'GET' ? await listMessages(env) : method === 'POST' ? await updateMessage(req, env) : json(405, { ok: false });
      if (rest === 'media') {
        if (method === 'GET') return await listMedia(env);
        if (method === 'POST') return await uploadMedia(req, env);
        if (method === 'DELETE') return await deleteMedia(url, env);
      }
    }
    return json(404, { ok: false, error: 'not_found' });
  } catch (err) {
    console.error('api error', path, err);
    return json(500, { ok: false, error: 'server_error' });
  }
}

/** Writes must come from this site: the browser's Origin header host has to match the host the request was sent to. */
function sameOrigin(req: Request, url: URL): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return false;
  let oh: string; try { oh = new URL(origin).host; } catch { return false; }
  const hosts = [req.headers.get('x-forwarded-host'), req.headers.get('x-original-host'), req.headers.get('host'), url.host].filter(Boolean).map((h) => String(h).split(',')[0].trim());
  return hosts.includes(oh);
}
