/* Uploaded images and files live in Cloudflare R2 (binding MEDIA). In local development the dev runtime has
   no bucket, so a small in-memory stand-in is used. */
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

export function mediaStore(env: any) {
  const bucket: R2Bucket | undefined = env?.MEDIA;
  if (bucket) {
    return {
      async put(name: string, data: ArrayBuffer, type: string) {
        const key = `${rand()}-${safeName(name)}`;
        await bucket.put(key, data, { httpMetadata: { contentType: type } });
        return key;
      },
      async get(key: string) {
        const o = await bucket.get(key); if (!o) return null;
        return { body: o.body as ReadableStream | ArrayBuffer, type: o.httpMetadata?.contentType ?? 'application/octet-stream', etag: o.httpEtag };
      },
      async list(): Promise<MediaItem[]> {
        const r = await bucket.list({ limit: 500 });
        return r.objects.map((o) => ({ key: o.key, size: o.size, type: o.httpMetadata?.contentType ?? '', uploaded: o.uploaded.toISOString() }))
          .sort((a, b) => b.uploaded.localeCompare(a.uploaded));
      },
      async remove(key: string) { await bucket.delete(key); },
    };
  }
  if (!import.meta.env.DEV) return null;
  const mem: Map<string, Obj> = ((globalThis as any).__devmedia ??= new Map());
  return {
    async put(name: string, data: ArrayBuffer, type: string) { const key = `${rand()}-${safeName(name)}`; mem.set(key, { body: data, type, size: data.byteLength, uploaded: new Date().toISOString() }); return key; },
    async get(key: string) { const o = mem.get(key); return o ? { body: o.body, type: o.type, etag: undefined as string | undefined } : null; },
    async list(): Promise<MediaItem[]> { return [...mem].map(([key, o]) => ({ key, size: o.size, type: o.type, uploaded: o.uploaded })).reverse(); },
    async remove(key: string) { mem.delete(key); },
  };
}
