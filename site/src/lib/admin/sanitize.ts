/* Conservative sanitizer for the few "rich text" fields (hero lead, bios, FAQ answers, bullet points).
   Allows only <strong> <b> <em> <i> <br> <code> and <a href>; everything else is escaped as text.
   Also normalises URL fields so javascript: and data: links can never be saved. */
const ALLOWED = new Set(['strong', 'b', 'em', 'i', 'br', 'code', 'a']);
const esc = (s: string) => s.replace(/&(?!(amp|lt|gt|quot|#39|nbsp|[a-z]+|#\d+);)/gi, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function safeUrl(u: string): string {
  const v = u.trim();
  if (v === '' || v.startsWith('//')) return '';
  if (/^(https?:|mailto:|tel:)/i.test(v)) return v;
  if (/^[a-z][a-z0-9+.-]*:/i.test(v)) return ''; // any other scheme (javascript:, data:, ...)
  return v; // relative path or #anchor
}

export function sanitizeHtml(input: string): string {
  let out = '';
  let i = 0;
  const open: string[] = [];
  while (i < input.length) {
    const lt = input.indexOf('<', i);
    if (lt === -1) { out += esc(input.slice(i)); break; }
    out += esc(input.slice(i, lt));
    const gt = input.indexOf('>', lt);
    if (gt === -1) { out += '&lt;' + esc(input.slice(lt + 1)); break; }
    const tag = input.slice(lt + 1, gt);
    const m = tag.match(/^\s*(\/?)\s*([a-zA-Z][a-zA-Z0-9]*)\b([^]*)$/);
    const name = m?.[2].toLowerCase();
    if (!m || !name || !ALLOWED.has(name)) { out += '&lt;' + esc(tag) + '&gt;'; i = gt + 1; continue; }
    if (m[1]) { // closing tag: only close tags we opened
      const idx = open.lastIndexOf(name);
      if (idx !== -1) { for (let k = open.length - 1; k >= idx; k--) out += `</${open[k]}>`; open.length = idx; }
    } else if (name === 'br') out += '<br>';
    else if (name === 'a') {
      const href = m[3].match(/href\s*=\s*("([^"]*)"|'([^']*)')/i);
      const url = safeUrl((href?.[2] ?? href?.[3] ?? '').replace(/&amp;/g, '&'));
      if (url) { out += `<a href="${url.replace(/"/g, '&quot;').replace(/&/g, '&amp;')}" target="_blank" rel="noopener noreferrer">`; open.push('a'); }
      else out += '';
    } else { out += `<${name}>`; open.push(name); }
    i = gt + 1;
  }
  for (let k = open.length - 1; k >= 0; k--) out += `</${open[k]}>`;
  return out;
}

/** Walks a value shaped by its JSON Schema and cleans `ui: html` and `ui: url` strings. */
export function cleanBySchema(value: any, schema: any): any {
  if (!schema) return value;
  if (schema.type === 'string' && typeof value === 'string') {
    if (schema.ui === 'html') return sanitizeHtml(value);
    if (schema.ui === 'url') return safeUrl(value);
    return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  }
  if (schema.type === 'array' && Array.isArray(value)) {
    if (schema.prefixItems) return value.map((v, i) => cleanBySchema(v, schema.prefixItems[i]));
    return value.map((v) => cleanBySchema(v, schema.items));
  }
  if (schema.type === 'object' && value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) out[k] = cleanBySchema(v, schema.properties?.[k] ?? schema.additionalProperties);
    return out;
  }
  return value;
}
