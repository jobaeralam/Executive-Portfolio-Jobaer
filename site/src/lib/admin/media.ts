/* Uploaded images and files live in Azure Blob Storage (container "media", private; served through /media/...).
   In local development without credentials a small in-memory stand-in is used. */
export const MAX_BYTES = 25 * 1024 * 1024;
export const TYPES: Record<string, string> = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', avif: 'image/avif',
  pdf: 'application/pdf', zip: 'application/zip',
};
export type MediaItem = { key: string; size: number; type: string; uploaded: string };
type Obj = { body: ArrayBuffer; type: string; size: number; uploaded: string };

export const extOf = (name: string) => (name.split('.').pop() ?? '').toLowerCase();
export function safeName(name: string) {
  const base = name.replace(/\.[^.]*$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'file';
  return `${base}.${extOf(name)}`;
}
const rand = () => Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => b.toString(16).padStart(2, '0')).join('');

/* ---- Azure Blob Storage (REST + Shared Key signing; no SDK needed on the edge) ---- */
const VERSION = '2021-08-06';
const CONTAINER = 'media';
const enc = new TextEncoder();
const b64 = (b: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(b)));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

function azure(account: string, accountKey: string) {
  const base = `https://${account}.blob.core.windows.net`;
  async function call(method: string, path: string, query: Record<string, string> = {}, body?: ArrayBuffer, type = '') {
    const headers: Record<string, string> = { 'x-ms-date': new Date().toUTCString(), 'x-ms-version': VERSION };
    if (method === 'PUT' && body) headers['x-ms-blob-type'] = 'BlockBlob';
    const canonHeaders = Object.keys(headers).sort().map((k) => `${k}:${headers[k]}\n`).join('');
    const canonQuery = Object.keys(query).sort().map((k) => `\n${k.toLowerCase()}:${query[k]}`).join('');
    const len = body && body.byteLength ? String(body.byteLength) : '';
    const sts = [method, '', '', len, '', type, '', '', '', '', '', ''].join('\n') + '\n' + canonHeaders + `/${account}${path}` + canonQuery;
    const key = await crypto.subtle.importKey('raw', unb64(accountKey), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const sig = b64(await crypto.subtle.sign('HMAC', key, enc.encode(sts)));
    const qs = new URLSearchParams(query).toString();
    const h = new Headers(headers); h.set('Authorization', `SharedKey ${account}:${sig}`);
    if (type) h.set('Content-Type', type);
    return fetch(base + path + (qs ? '?' + qs : ''), { method, headers: h, body });
  }
  return { call };
}

export function mediaStore(env: any) {
  const account: string | undefined = env?.AZURE_STORAGE_ACCOUNT, accountKey: string | undefined = env?.AZURE_STORAGE_KEY;
  if (account && accountKey) {
    const { call } = azure(account, accountKey);
    return {
      async put(name: string, data: ArrayBuffer, type: string) {
        const key = `${rand()}-${safeName(name)}`;
        const r = await call('PUT', `/${CONTAINER}/${key}`, {}, data, type);
        if (!r.ok) throw new Error('azure put ' + r.status);
        return key;
      },
      async get(key: string) {
        const r = await call('GET', `/${CONTAINER}/${key}`);
        if (!r.ok) return null;
        return { body: r.body as ReadableStream, type: r.headers.get('content-type') ?? 'application/octet-stream', etag: r.headers.get('etag') ?? undefined };
      },
      async list(): Promise<MediaItem[]> {
        const r = await call('GET', `/${CONTAINER}`, { comp: 'list', restype: 'container', maxresults: '500' });
        if (!r.ok) throw new Error('azure list ' + r.status);
        const xml = await r.text(); const out: MediaItem[] = [];
        for (const m of xml.matchAll(/<Blob>([^]*?)<\/Blob>/g)) {
          const g = (t: string) => m[1].match(new RegExp(`<${t}>([^<]*)</${t}>`))?.[1] ?? '';
          out.push({ key: g('Name'), size: Number(g('Content-Length')), type: g('Content-Type'), uploaded: new Date(g('Last-Modified')).toISOString() });
        }
        return out.sort((a, b) => b.uploaded.localeCompare(a.uploaded));
      },
      async remove(key: string) { await call('DELETE', `/${CONTAINER}/${key}`); },
    };
  }
  if (process.env.PORTAL_DEV !== '1') return null;
  const mem: Map<string, Obj> = ((globalThis as any).__devmedia ??= new Map());
  return {
    async put(name: string, data: ArrayBuffer, type: string) { const key = `${rand()}-${safeName(name)}`; mem.set(key, { body: data, type, size: data.byteLength, uploaded: new Date().toISOString() }); return key; },
    async get(key: string) { const o = mem.get(key); return o ? { body: o.body, type: o.type, etag: undefined as string | undefined } : null; },
    async list(): Promise<MediaItem[]> { return [...mem].map(([key, o]) => ({ key, size: o.size, type: o.type, uploaded: o.uploaded })).reverse(); },
    async remove(key: string) { mem.delete(key); },
  };
}
