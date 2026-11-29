// =====================================================================
// ARCHIVO GENERADO por tools/build-edge.mjs — NO editar a mano (edita lib/*.mjs y vuelve a generarlo).
// EISEN OS 12 NOVA · Netlify Functions. Ruta: /search (Buscador EISEN: solo consulta motores de búsqueda fijos; no es un proxy)
// =====================================================================
// =====================================================================
// EISEN OS 12 · Buscador EISEN (servidor)
// Consulta SOLO motores de búsqueda fijos (DuckDuckGo, Bing) y devuelve resultados en JSON.
// No es un proxy abierto: no acepta direcciones, solo texto de búsqueda.
// Lo usan server.mjs (PC), la función de Netlify y _worker.js (Cloudflare).
// =====================================================================
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '…', mdash: '—', ndash: '–', laquo: '«', raquo: '»', iexcl: '¡', iquest: '¿', aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', ntilde: 'ñ', Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú', Ntilde: 'Ñ', uuml: 'ü', middot: '·' };
const decodeEntities = s => String(s || '').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
  if (e[0] === '#') { const n = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : ''; }
  return ENT[e] ?? ENT[e.toLowerCase()] ?? m;
});
const stripTags = s => decodeEntities(String(s || '').replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const attr = (tag, name) => { const m = new RegExp('\\s' + name + '\\s*=\\s*("([^"]*)"|\'([^\']*)\'|([^\\s>]+))', 'i').exec(tag); return m ? decodeEntities(m[2] ?? m[3] ?? m[4] ?? '') : ''; };

// Las direcciones de los resultados vienen envueltas por el motor: se extrae el destino real.
function unwrapUrl(href) {
  let u = String(href || '').trim();
  if (u.startsWith('//')) u = 'https:' + u;
  try {
    const x = new URL(u, 'https://duckduckgo.com/');
    if (/duckduckgo\.com$/.test(x.hostname) && x.pathname === '/l/' && x.searchParams.get('uddg')) return x.searchParams.get('uddg');
    if (/bing\.com$/.test(x.hostname) && x.pathname.startsWith('/ck/a')) {
      const p = x.searchParams.get('u') || '';
      if (p.startsWith('a1')) { const b = p.slice(2).replace(/-/g, '+').replace(/_/g, '/'); const pad = b + '==='.slice((b.length + 3) % 4); try { const bin = atob(pad), u8 = Uint8Array.from(bin, c => c.charCodeAt(0)); return new TextDecoder().decode(u8); } catch { return ''; } }
    }
    return x.href;
  } catch { return ''; }
}
const okUrl = u => { if (!/^https?:\/\//i.test(u)) return false; let h = ''; try { h = new URL(u).hostname; } catch { return false; } return !/(^|\.)(bing\.com|duckduckgo\.com)$/i.test(h); };

function parseDuckDuckGo(html) {
  const out = [];
  const blocks = String(html).split(/<div[^>]+class="[^"]*\bresult\b[^"]*results_links/i).slice(1);
  for (const b of blocks) {
    if (/result--ad|badge--ad/i.test(b.slice(0, 400))) continue;
    const a = /<a[^>]+class="[^"]*result__a[^"]*"[^>]*>([\s\S]*?)<\/a>/i.exec(b); if (!a) continue;
    const href = unwrapUrl(attr(a[0], 'href')); if (!okUrl(href)) continue;
    const sn = /<(?:a|div|td)[^>]+class="[^"]*result__snippet[^"]*"[^>]*>([\s\S]*?)<\/(?:a|div|td)>/i.exec(b);
    out.push({ u: href, t: stripTags(a[1]), s: sn ? stripTags(sn[1]) : '' });
  }
  return out;
}
function parseDuckDuckGoLite(html) {
  const out = [], re = /<a[^>]+class=['"]result-link['"][^>]*>([\s\S]*?)<\/a>|<td[^>]+class=['"]result-snippet['"][^>]*>([\s\S]*?)<\/td>/gi;
  let m, cur = null;
  while ((m = re.exec(String(html)))) {
    if (m[1] != null) { const href = unwrapUrl(attr(m[0], 'href')); cur = okUrl(href) ? { u: href, t: stripTags(m[1]), s: '' } : null; if (cur) out.push(cur); }
    else if (cur && !cur.s) cur.s = stripTags(m[2]);
  }
  return out;
}
function parseBing(html) {
  const out = [];
  const blocks = String(html).split(/<li[^>]+class="b_algo\b/i).slice(1);
  for (const b0 of blocks) {
    const b = b0.split(/<li[^>]+class="b_(?:ans|pag|msg|ad)/i)[0];
    const a = /<h2[^>]*>\s*<a[^>]*>([\s\S]*?)<\/a>/i.exec(b); if (!a) continue;
    const tag = /<a[^>]*>/i.exec(a[0])[0];
    const href = unwrapUrl(attr(tag, 'href')); if (!okUrl(href)) continue;
    const sn = /<p[^>]*>([\s\S]*?)<\/p>/i.exec(b) || /<div[^>]+class="[^"]*b_(?:caption|lineclamp\d?|algoSlug)[^"]*"[^>]*>([\s\S]*?)<\/div>/i.exec(b);
    out.push({ u: href, t: stripTags(a[1]), s: sn ? stripTags(sn[1]).replace(/^[\d\s·,.\-–—de]+(ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic)[a-z.]*\s+\d{4}\s*[·—–-]\s*/i, '') : '' });
  }
  return out;
}

// Videos de YouTube (búsqueda pública): se leen de ytInitialData
const ytText = t => !t ? '' : t.simpleText || (t.runs || []).map(r => r.text).join('');
function parseYouTube(html) {
  const m = /ytInitialData\s*=\s*(\{[\s\S]*?\});\s*<\/script>/.exec(String(html));
  if (!m) return [];
  let d; try { d = JSON.parse(m[1]); } catch { return []; }
  const out = [], seen = new Set();
  (function walk(o, depth) {
    if (!o || typeof o !== 'object' || depth > 45 || out.length >= 30) return;
    const v = o.videoRenderer;
    if (v && v.videoId) { if (!seen.has(v.videoId)) { seen.add(v.videoId); out.push({ id: v.videoId, title: ytText(v.title).slice(0, 200), channel: ytText(v.ownerText || v.longBylineText).slice(0, 80), len: ytText(v.lengthText), views: ytText(v.viewCountText || v.shortViewCountText) }); } return; }
    for (const k in o) walk(o[k], depth + 1);
  })(d, 0);
  return out;
}

const ENGINES = {
  ddg: { name: 'DuckDuckGo', url: (q, L) => 'https://html.duckduckgo.com/html/?kl=' + (L === 'es' ? 'mx-es' : 'wt-wt') + '&q=' + encodeURIComponent(q), parse: parseDuckDuckGo },
  bing: { name: 'Bing', url: (q, L) => 'https://www.bing.com/search?q=' + encodeURIComponent(q) + '&setlang=' + L, parse: parseBing },
  ddglite: { name: 'DuckDuckGo Lite', url: (q, L) => 'https://lite.duckduckgo.com/lite/?kl=' + (L === 'es' ? 'mx-es' : 'wt-wt') + '&q=' + encodeURIComponent(q), parse: parseDuckDuckGoLite }
};

// Resultados limpios: sin duplicados, recortados y con dominio
function tidy(items) {
  const seen = new Set(), out = [];
  for (const it of items) {
    let key; try { const x = new URL(it.u); key = x.hostname.replace(/^www\./, '') + x.pathname.replace(/\/$/, ''); } catch { continue; }
    if (seen.has(key) || !it.t) continue; seen.add(key);
    out.push({ u: it.u.slice(0, 2000), t: it.t.slice(0, 200), s: it.s.slice(0, 420), h: key.split('/')[0] });
    if (out.length >= 20) break;
  }
  return out;
}

function createSearch(opts = {}) {
  const fetchImpl = opts.fetch || globalThis.fetch;
  const cache = new Map(), hits = new Map();
  const TTL = 10 * 60 * 1000, PER_MIN = opts.perMin || 40;
  const limited = ip => { const now = Date.now(), w = (hits.get(ip) || []).filter(t => now - t < 60000); w.push(now); hits.set(ip, w); if (hits.size > 5000) hits.clear(); return w.length > PER_MIN; };
  async function run(engine, q, L) {
    const e = ENGINES[engine];
    const r = await fetchImpl(e.url(q, L), { headers: { 'user-agent': UA, accept: 'text/html,application/xhtml+xml', 'accept-language': L === 'es' ? 'es-MX,es;q=0.9,en;q=0.7' : 'en-US,en;q=0.9' }, redirect: 'follow', signal: AbortSignal.timeout(opts.timeoutMs || 9000) });
    if (!r.ok) throw new Error(engine + ' ' + r.status);
    const items = tidy(e.parse(await r.text()));
    if (!items.length) throw new Error(engine + ' sin resultados');
    return { engine: e.name, items };
  }
  async function search(q, L, prefer) {
    const key = L + '|' + q.toLowerCase();
    const c = cache.get(key); if (c && Date.now() - c.d < TTL) return Object.assign({ cached: true }, c.v);
    const order = prefer === 'bing' ? ['bing', 'ddg', 'ddglite'] : ['ddg', 'bing', 'ddglite'];
    const errors = [];
    for (const k of order) {
      try { const v = await run(k, q, L); cache.set(key, { d: Date.now(), v }); if (cache.size > 300) cache.delete(cache.keys().next().value); return v; }
      catch (e) { errors.push(String(e.message || e).slice(0, 80)); }
    }
    return { engine: '', items: [], errors };
  }
  async function suggest(q, L) {
    try {
      const r = await fetchImpl('https://duckduckgo.com/ac/?type=list&kl=' + (L === 'es' ? 'mx-es' : 'wt-wt') + '&q=' + encodeURIComponent(q), { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(4000) });
      const j = await r.json();
      return (Array.isArray(j) && Array.isArray(j[1]) ? j[1] : []).slice(0, 8).map(String);
    } catch { return []; }
  }
  const json = (o, status = 200, extra = {}) => new Response(JSON.stringify(o), { status, headers: Object.assign({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'access-control-allow-origin': '*' }, extra) });
  // Manejador estándar (Request -> Response) para Node, Netlify y Cloudflare
  return async function handle(request, ip = '') {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET', 'access-control-max-age': '86400' } });
    if (request.method !== 'GET') return json({ ok: false, error: 'Método no permitido' }, 405);
    const q = String(url.searchParams.get('q') || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 300);
    const L = /^(es|en|pt|fr|de|it|ja|ko)$/.test(url.searchParams.get('lang') || '') ? url.searchParams.get('lang') : 'es';
    if (url.searchParams.get('ping')) return json({ ok: true, service: 'eisen-search', version: 12 });
    if (!q) return json({ ok: false, error: 'Escribe algo para buscar' }, 400);
    if (limited(ip || request.headers.get('x-nf-client-connection-ip') || request.headers.get('cf-connecting-ip') || 'local')) return json({ ok: false, error: 'Demasiadas búsquedas seguidas. Espera un minuto.' }, 429, { 'retry-after': '60' });
    const t0 = Date.now();
    if (url.searchParams.get('type') === 'suggest') return json({ ok: true, q, suggestions: await suggest(q, L) });
    if (url.searchParams.get('type') === 'video') {
      const key = 'v|' + L + '|' + q.toLowerCase(), c = cache.get(key);
      if (c && Date.now() - c.d < TTL) return json({ ok: true, q, items: c.v, cached: true });
      try {
        const r = await fetchImpl('https://www.youtube.com/results?hl=' + L + (L === 'es' ? '&gl=MX' : '') + '&search_query=' + encodeURIComponent(q), { headers: { 'user-agent': UA, 'accept-language': L === 'es' ? 'es-MX,es;q=0.9' : 'en-US,en;q=0.9' }, signal: AbortSignal.timeout(opts.timeoutMs || 9000) });
        const items = r.ok ? parseYouTube(await r.text()) : [];
        if (items.length) cache.set(key, { d: Date.now(), v: items });
        return json({ ok: items.length > 0, q, items, took: Date.now() - t0 });
      } catch (e) { return json({ ok: false, q, items: [], errors: [String(e.message || e).slice(0, 80)] }); }
    }
    const r = await search(q, L, url.searchParams.get('engine'));
    return json({ ok: r.items.length > 0, q, engine: r.engine, items: r.items, cached: !!r.cached, took: Date.now() - t0, errors: r.errors });
  };
}

const search = createSearch();
export default async (req, context) => search(req, context && context.ip);
export const config = { path: '/search' };
