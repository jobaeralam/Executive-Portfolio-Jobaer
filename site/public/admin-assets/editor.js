(() => {
  const KEY = document.currentScript.dataset.key;
  const $ = (id) => document.getElementById(id);
  const status = (m, c) => { const s = $('status'); s.textContent = m; s.className = c || ''; };
  const api = (path, method, body) => fetch(path, { method, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }).then((r) => r.json().catch(() => ({ ok: false })).then((j) => ({ status: r.status, ...j })));
  const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props || {}); e.append(...kids); return e; };
  const label = (name) => String(name).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase());
  const pick = (s) => { // unwrap optional/nullable/union-with-null
    if (s && s.anyOf) { const f = s.anyOf.filter((x) => x.type !== 'null'); return f.length === 1 ? { ...pick(f[0]), nullable: true } : f[0]; }
    return s || {};
  };
  const isRecord = (s) => s.type === 'object' && !s.properties && s.additionalProperties && typeof s.additionalProperties === 'object';

  /* Every builder returns {node, get()} so the form can be read back into JSON. */
  function build(schema, value, name, optional) {
    const s = pick(schema);
    if (s.enum) {
      const sel = el('select'); for (const o of s.enum) sel.append(el('option', { value: o, textContent: o, selected: o === value }));
      return field(name, sel, () => sel.value);
    }
    if (s.type === 'boolean') { const c = el('input', { type: 'checkbox', checked: !!value }); return field(name, c, () => c.checked, true); }
    if (s.type === 'number' || s.type === 'integer') {
      const i = el('input', { type: 'number', value: value ?? '', step: s.type === 'integer' ? '1' : 'any' });
      return field(name, i, () => (i.value === '' ? (optional ? undefined : 0) : Number(i.value)));
    }
    if (s.type === 'string' || s.type === undefined && typeof value === 'string') {
      const long = s.ui === 'long' || s.ui === 'html' || (typeof value === 'string' && value.length > 90);
      const i = long ? el('textarea', { value: value ?? '', className: s.ui === 'html' || s.ui === 'long' ? 'long' : '' }) : el('input', { type: s.ui === 'color' ? 'text' : 'text', value: value ?? '' });
      const f = field(name, i, () => (optional && i.value === '' ? undefined : i.value));
      if (s.ui === 'url' || /(^|[a-z])(image|photo|src|url|href|file|pdf|download|logo|avatar)$/i.test(name || '')) {
        const fi = el('input', { type: 'file', hidden: true, accept: 'image/*,.pdf,.zip', onchange: async () => {
          const file = fi.files[0]; if (!file) return; const fd = new FormData(); fd.append('file', file);
          status('Uploading…'); const r = await fetch('/api/admin/media', { method: 'POST', body: fd }).then((x) => x.json()).catch(() => ({ ok: false }));
          if (r.ok) { i.value = r.url; status('Uploaded. Save draft to keep it.', 'ok'); } else status('Upload failed: ' + (r.error || 'error'), 'bad'); fi.value = '';
        } });
        f.node.append(fi, el('button', { type: 'button', className: 'small', textContent: 'Upload file…', onclick: () => fi.click() }));
      }
      if (s.ui === 'html') f.node.append(el('div', { className: 'small', textContent: 'Allowed formatting: <strong>, <em>, <code>, <br>, <a href="…">. Anything else is escaped.' }));
      return f;
    }
    if (s.type === 'array') {
      const wrap = el('fieldset', {}, el('legend', { textContent: label(name || 'List') }));
      const box = el('div'); const items = [];
      const tuple = s.prefixItems;
      const add = (v, idx) => {
        const sub = tuple ? tuple[idx] : s.items;
        const b = build(sub, v, tuple ? `#${idx + 1}` : '', false);
        const row = el('div', { className: 'item' }, b.node);
        const rec = { b, row };
        if (!tuple) {
          const ctl = el('div', { className: 'row' },
            el('button', { type: 'button', textContent: '↑', onclick: () => { const i = items.indexOf(rec); if (i > 0) { items.splice(i - 1, 0, items.splice(i, 1)[0]); redraw(); } } }),
            el('button', { type: 'button', textContent: '↓', onclick: () => { const i = items.indexOf(rec); if (i < items.length - 1) { items.splice(i + 1, 0, items.splice(i, 1)[0]); redraw(); } } }),
            el('button', { type: 'button', className: 'danger', textContent: 'Remove', onclick: () => { items.splice(items.indexOf(rec), 1); redraw(); } }));
          row.append(ctl);
        }
        items.push(rec);
      };
      const redraw = () => { box.textContent = ''; for (const r of items) box.append(r.row); };
      (Array.isArray(value) ? value : []).forEach((v, i) => add(v, i));
      redraw();
      wrap.append(box);
      if (!tuple) wrap.append(el('button', { type: 'button', textContent: '+ Add', onclick: () => { add(blank(s.items), items.length); redraw(); } }));
      return { node: wrap, get: () => items.map((r) => r.b.get()) };
    }
    if (isRecord(s)) {
      const wrap = el('fieldset', {}, el('legend', { textContent: label(name || 'Entries') }));
      const box = el('div'); const items = [];
      const add = (k, v) => {
        const kin = el('input', { type: 'text', value: k, placeholder: 'key' });
        const b = build(s.additionalProperties, v, '', false);
        const rec = { kin, b, row: null };
        rec.row = el('div', { className: 'item' }, kin, b.node, el('button', { type: 'button', className: 'danger', textContent: 'Remove', onclick: () => { items.splice(items.indexOf(rec), 1); redraw(); } }));
        items.push(rec);
      };
      const redraw = () => { box.textContent = ''; for (const r of items) box.append(r.row); };
      Object.entries(value || {}).forEach(([k, v]) => add(k, v)); redraw();
      wrap.append(box, el('button', { type: 'button', textContent: '+ Add entry', onclick: () => { add('', blank(s.additionalProperties)); redraw(); } }));
      return { node: wrap, get: () => Object.fromEntries(items.filter((r) => r.kin.value.trim()).map((r) => [r.kin.value.trim(), r.b.get()])) };
    }
    if (s.type === 'object' || s.properties) {
      const wrap = name ? el('fieldset', {}, el('legend', { textContent: label(name) })) : el('div');
      const req = new Set(s.required || []); const parts = [];
      for (const [k, sub] of Object.entries(s.properties || {})) {
        const b = build(sub, value ? value[k] : undefined, k, !req.has(k));
        wrap.append(b.node); parts.push([k, b]);
      }
      return { node: wrap, get: () => { const o = {}; for (const [k, b] of parts) { const v = b.get(); if (v !== undefined) o[k] = v; } return o; } };
    }
    // unknown shape: raw JSON editor
    const t = el('textarea', { value: JSON.stringify(value ?? null, null, 2) });
    return field(name, t, () => { try { return JSON.parse(t.value); } catch { return value; } });
  }
  function field(name, input, get, inline) {
    const node = el('div', {});
    if (name) node.append(el('label', { className: 'f', textContent: label(name) }));
    node.append(input);
    return { node, get };
  }
  function blank(schema) {
    const s = pick(schema);
    if (s.type === 'object' || s.properties) { const o = {}; for (const [k, v] of Object.entries(s.properties || {})) if ((s.required || []).includes(k)) o[k] = blank(v); return o; }
    if (s.type === 'array') return (s.prefixItems || []).map(blank);
    if (s.type === 'boolean') return false; if (s.type === 'number' || s.type === 'integer') return 0;
    if (s.enum) return s.enum[0]; return '';
  }

  let form, state;
  async function load() {
    const r = await api('/api/admin/content/' + KEY, 'GET');
    if (!r.ok) { $('form').textContent = 'Could not load: ' + (r.error || r.status); return; }
    state = r; $('draftpill').hidden = !r.hasDraft;
    form = build(r.schema, r.working, '', false);
    $('form').textContent = ''; $('form').append(form.node);
    const v = $('versions'); v.textContent = '';
    if (!r.versions.length) v.textContent = 'No earlier versions yet — one is saved each time you publish.';
    for (const x of r.versions) {
      v.append(el('div', { className: 'row' }, el('span', { className: 'grow', textContent: new Date(x.createdAt).toLocaleString() + (x.createdBy ? ' · ' + x.createdBy : '') }),
        el('button', { textContent: 'Restore as live', onclick: async () => { if (!confirm('Make this version live now?')) return; const q = await api('/api/admin/content/' + KEY + '?action=rollback', 'POST', { version: x.id }); status(q.ok ? (q.rebuild ? 'Restored. The site is rebuilding (about 2 minutes).' : 'Restored in the database; the site rebuild is not configured.') : 'Restore failed.', q.ok ? 'ok' : 'bad'); if (q.ok) load(); } })));
    }
  }
  async function save() {
    status('Saving…'); const r = await api('/api/admin/content/' + KEY, 'PUT', { value: form.get() });
    if (r.ok) { status('Draft saved.', 'ok'); $('draftpill').hidden = false; return true; }
    status('Not saved: ' + (r.issues ? r.issues.slice(0, 3).map((i) => i.path + ' ' + i.message).join('; ') : r.error || r.status), 'bad'); return false;
  }
  $('save').onclick = save;
  $('publish').onclick = async () => { if (!(await save())) return; const r = await api('/api/admin/content/' + KEY + '?action=publish', 'POST'); status(r.ok ? (r.rebuild ? 'Published. The site is rebuilding and will show it in about 2 minutes.' : 'Published to the database, but the automatic site rebuild is not configured, so it will not appear until the next deploy.') : 'Publish failed: ' + (r.error || r.status), r.ok ? 'ok' : 'bad'); if (r.ok) load(); };
  $('discard').onclick = async () => { if (!confirm('Throw away the unpublished draft?')) return; const r = await api('/api/admin/content/' + KEY + '?action=discard', 'POST'); status(r.ok ? 'Draft discarded.' : 'Failed.', r.ok ? 'ok' : 'bad'); load(); };
  load();
})();
