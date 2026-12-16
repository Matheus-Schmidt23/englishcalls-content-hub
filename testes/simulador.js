/* Plataforma simulada em memória, só para testes. Controles: __D (dados), __calls (pedidos à IA), __mag.modo (falha do Magnific), __falhar (código de erro na próxima escrita), __fora(caminho, campos) (mudança feita por outra pessoa). */
{ // in-memory stand-in for the platform, for tests only
const D = {}, L = {}; window.__patches = []; window.__escritas = []; const snap = c => ({ docs: Object.entries(D[c] || {}).map(([id, v]) => ({ id, exists: true, data: () => v })), metadata: { fromCache: false } });
const fire = c => (L[c] || []).forEach(f => f(snap(c)));
const db = { collection: c => ({ onSnapshot: f => { (L[c] ||= []).push(f); setTimeout(() => f(snap(c)), 30); } }), doc: p => { const [c, id] = p.split('/'); const pausa = async () => { await new Promise(r => setTimeout(r, window.__lentoDb || 50)); const c = window.__falhar; if (c) { window.__falhar = null; throw { code: c }; } }; __escritas.push(p);
  return { update: async v => { await pausa(); if (!D[c]?.[id]) throw { code: 'invalid_argument' }; __patches.push([p, Object.keys(v)]); D[c][id] = Object.freeze({ ...D[c][id], ...v }); fire(c); }, set: async v => { await pausa(); (D[c] ||= {})[id] = Object.freeze(v); fire(c); }, delete: async () => { delete D[c]?.[id]; fire(c); } }; } };
window.__D = D; window.__fora = (p, v) => { const [c, id] = p.split('/'); (D[c] ||= {})[id] = Object.freeze({ ...D[c][id], ...v }); fire(c); }; window.__calls = []; window.__saved = [];
const sample = async () => ({ text: 'Descrição de teste', truncated: false });
sample.limits = async () => ({ images: { maxCount: 4 }, webSearch: true });
sample.json = async (p, o) => { __calls.push({ p, imgs: o.images?.length, web: o.webSearch }); await new Promise((r, n) => { setTimeout(r, window.__lento || 300); o.signal?.addEventListener('abort', () => n({ code: 'cancelled' })); });
  if (p.startsWith('Você edita')) return p.includes('Altere só') ? { legenda: 'Legenda reescrita' } : { titulo: 'Ajustado', legenda: 'Nova', slides: [{ layout: 'capa', t: 'Travel', s: 'Vocabulary', foto: 'm-neon', tema: 'roxo' }] };
  const ds = p.match(/^DATAS: (.*)$/m)[1].match(/\d{4}-\d\d-\d\d/g);
  return { posts: ds.map((data, i) => p.includes('EDITORIA: Quotes') ? { data, titulo: 'Quote ' + data + ' <b>x</b>', legenda: 'Never Too Late!\n\nAre you ready? 🌟', busca: 'old portrait', slides: [{ layout: 'frase', t: '"It is never too late to be what you might have been."', s: 'George Eliot', tema: i % 2 ? 'lilas' : 'roxo', foto: i % 2 ? 'm-fones' : 'invalida' }] }
    : { data, titulo: (p.match(/^EDITORIA: (.*)/m) || [])[1] + ' ' + data, legenda: 'Legenda de teste.', slides: exemplos(/carrossel/i.test((p.match(/^FORMATO: (.*)/m) || [])[1]) ? ['capa', 'lista', 'fim'] : ['texto'], i) }) }; };
/* lâminas com os textos e temas de exemplo da própria marca */
const exemplos = (ls, i) => ls.map(l => { const e = MARCA.exemplos.find(x => x.layout === l); return { ...e, foto: MARCA.fotos[i % (MARCA.fotos.length || 1)]?.id || null, cena: l === 'capa' || l === 'texto' ? 'A person in a bright room' : null }; });
const all = { db, sample, assets: { upload: async () => ({ id: 'x' }), delete: async () => {} }, downloads: { save: async r => { __saved.push(r); return { status: 'saved' }; } } };
window.claude = { use: async n => all[n] ?? null };
}

{ const u0 = claude.use, mk = window.__mag = { calls: [], modo: 'ok' }, blobs = {}; let k = 0;
const mcp = { callTool: async (s, t, i) => { mk.calls.push([s, t, i]); await new Promise(r => setTimeout(r, 150));
  if (mk.modo !== 'ok') throw { code: mk.modo, message: 'x' };
  if (t === 'images_generate') return { payload: { creations: [{ identifier: 'c' + ++k, status: 'queued' }] } };
  if (t === 'creations_upload_image') { if (mk.semArq) throw { code: 'tool_error', message: '404' }; return { payload: { identifier: 'u' + ++k, status: 'completed' } }; }
  if (t === 'creations_wait') { const a = mk['w' + i.creationIdentifiers[0]] = (mk['w' + i.creationIdentifiers[0]] || 0) + 1; return { payload: { results: [{ status: a > 1 ? 'completed' : 'processing' }] } }; }
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'); x.fillStyle = '#c63'; x.fillRect(0, 0, 1024, 1024); x.fillStyle = '#fff'; x.font = '200px sans-serif'; x.fillText(i.creationIdentifier, 300, 400);
  return { content: [{ type: 'image', mimeType: 'image/jpeg', data: c.toDataURL('image/jpeg').split(',')[1] }, { type: 'text', text: '{}' }] }; } };
const assets = { upload: async b => { const id = 'b' + ++k; blobs['/_blob/' + id] = URL.createObjectURL(b); return { id }; }, delete: async () => {} };
const f0 = fetch; window.fetch = (u, o) => f0(blobs[u] || u, o);
window.claude = { use: async n => n === 'mcp' ? mcp : n === 'assets' ? assets : u0(n) }; }
