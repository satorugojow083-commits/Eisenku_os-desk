/* EISENKU Store · catálogo, fichas, idiomas, tema, QR, verificación y modo dentro de EISEN */
(() => {
  'use strict';
  const D = JSON.parse(document.getElementById('data').textContent);
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LS = { get: (k, d) => { try { const v = localStorage.getItem('eks_' + k); return v == null ? d : v; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('eks_' + k, v); } catch { /* privado */ } } };
  const qs = new URLSearchParams(location.search);
  const EMBED = qs.get('embed') === '1', FROM_EISEN = qs.get('from') === 'eisen';
  let lang = LS.get('lang', (navigator.language || 'es').toLowerCase().startsWith('es') ? 'es' : 'en');
  let cat = 'all', q = '', eisen = null;

  const UI = {
    es: { search: 'Buscar apps, juegos y fondos', all: 'Todo', open: 'Abrir', get: 'Descargar', details: 'Ver detalles', install: 'Instalar en EISEN', installed: 'Instalado en EISEN', launch: 'Abrir en EISEN', web: 'Abrir en el navegador', features: 'Lo que puedes hacer', news: 'Novedades de esta versión', req: 'Requisitos', info: 'Información', version: 'Versión', size: 'Tamaño', updated: 'Actualizado', dev: 'Desarrollador', license: 'Precio', free: 'Gratis · sin compras', copy: 'Copiar', copied: 'Huella copiada', qr: 'Escanea con tu teléfono', sha: 'Huella SHA-256', none: 'No encontramos nada con esa búsqueda.', platforms: 'Plataformas', starting: 'Descarga iniciada', installing: 'Agregando a EISEN…', added: 'Listo: ya está en EISEN', close: 'Cerrar', back: 'Volver' },
    en: { search: 'Search apps, games and wallpapers', all: 'All', open: 'Open', get: 'Download', details: 'Details', install: 'Install in EISEN', installed: 'Installed in EISEN', launch: 'Open in EISEN', web: 'Open in browser', features: 'What you can do', news: "What's new", req: 'Requirements', info: 'Information', version: 'Version', size: 'Size', updated: 'Updated', dev: 'Developer', license: 'Price', free: 'Free · no purchases', copy: 'Copy', copied: 'Fingerprint copied', qr: 'Scan with your phone', sha: 'SHA-256 fingerprint', none: 'Nothing matches that search.', platforms: 'Platforms', starting: 'Download started', installing: 'Adding to EISEN…', added: 'Done: it is in EISEN now', close: 'Close', back: 'Back' }
  };
  const t = k => (UI[lang] || UI.es)[k] || k;
  const L = (o, k) => (o[lang] && o[lang][k] != null ? o[lang][k] : o.es[k]);
  const fmtSize = b => b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
  const abs = u => new URL(u, location.href).href;

  let tt = 0;
  function toast(m) { const el = $('#toast'); el.textContent = m; el.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('on'), 2400); }

  /* ---------- idioma y tema ---------- */
  function applyLang() {
    document.documentElement.lang = lang;
    $$('[data-es]').forEach(el => { el.innerHTML = lang === 'en' && el.dataset.en ? el.dataset.en : el.dataset.es; });
    $('#q').placeholder = t('search');
    $('#lang').textContent = lang === 'es' ? 'EN' : 'ES';
    renderGrid();
  }
  function applyTheme(th) { document.documentElement.dataset.theme = th; LS.set('theme', th); $('#theme').setAttribute('aria-label', th === 'light' ? 'Tema oscuro' : 'Tema claro'); }

  /* ---------- catálogo ---------- */
  function plats(a) { return a.plat.map(p => `<span>${esc(p)}</span>`).join(''); }
  function renderGrid() {
    const g = $('#grid'), qq = q.trim().toLowerCase();
    const list = D.items.filter(a => !a.hidden && (cat === 'all' || a.cat === cat) && (!qq || (L(a, 'name') + ' ' + L(a, 'tag') + ' ' + L(a, 'desc') + ' ' + a.plat.join(' ')).toLowerCase().includes(qq)));
    g.innerHTML = list.length ? list.map(a => `<button class="card" data-id="${a.id}" type="button"><img src="${esc(a.icon)}" alt="" loading="lazy" width="62" height="62"><div><b>${esc(L(a, 'name'))}</b><span class="dv">${esc(a.dev)}${eisen && eisen.installed.includes(a.id) ? ' · ✓ EISEN' : ''}</span><p>${esc(L(a, 'tag'))}</p><div class="plat">${plats(a)}</div></div></button>`).join('')
      : `<div class="empty">${esc(t('none'))}</div>`;
    $$('#chips .chip').forEach(c => { c.classList.toggle('on', c.dataset.cat === cat); c.textContent = c.dataset.cat === 'all' ? t('all') : (D.cats[c.dataset.cat] || {})[lang] || c.textContent; });
  }

  /* ---------- ficha ---------- */
  function qrImg(url) {
    try { const qr = window.qrcode(0, 'M'); qr.addData(url); qr.make(); return qr.createDataURL(5, 8); } catch { return ''; }
  }
  function openApp(id, push = true) {
    const a = D.items.find(x => x.id === id); if (!a) return;
    const shots = (a.shots || []).map(s => `<img src="${esc(s)}" alt="${esc(L(a, 'name'))}" loading="lazy" data-zoom>`).join('');
    const isInst = eisen && eisen.installed.includes(a.id);
    const dls = (a.downloads || []).map(d => `<div class="dlb"><a class="btn pri" href="${esc(d.file)}" download data-dl="${esc(d.file)}" data-name="${esc(d.file.split('/').pop())}">⬇ ${esc(L(d, 'label'))}</a>
      <div class="meta"><span>${esc(d.size ? fmtSize(d.size) : '')}</span><span>${esc(d.note ? L(d, 'note') : '')}</span></div>
      ${d.sha ? `<div class="hash"><code title="${esc(t('sha'))}">${esc(d.sha)}</code><button type="button" data-copy="${esc(d.sha)}">${esc(t('copy'))}</button></div>` : ''}
      <details><summary class="mono" style="cursor:pointer">📱 ${esc(t('qr'))}</summary><div class="qr"><img alt="QR" src="${qrImg(abs(d.file))}"></div></details></div>`).join('');
    const web = a.web ? `<div class="dlb">${eisen && a.web.startsWith('/') ? (isInst ? `<button class="btn pri" data-launch="${a.id}" type="button">▶ ${esc(t('launch'))}</button>` : `<button class="btn pri" data-install="${a.id}" type="button">＋ ${esc(t('install'))}</button>`) : ''}<a class="btn" href="${esc(a.web)}" target="_blank" rel="noopener" data-web="${esc(abs(a.web))}">↗ ${esc(t('web'))}</a></div>` : '';
    $('#panel').innerHTML = `<div class="ph"><img src="${esc(a.icon)}" alt=""><div><h2 id="ttl">${esc(L(a, 'name'))}</h2><div class="dv">${esc(a.dev)} · ${esc((D.cats[a.cat] || {})[lang] || '')}</div><div class="plat" style="margin-top:8px">${plats(a)}</div></div><button class="ib x" type="button" data-close aria-label="${esc(t('close'))}">✕</button></div>
      ${shots ? `<div class="gal">${shots}</div>` : ''}
      <div class="pb"><div><p style="margin:0;color:var(--mut);font-size:15px">${L(a, 'desc')}</p>
        ${L(a, 'feat') ? `<h4>${esc(t('features'))}</h4><ul>${L(a, 'feat').map(f => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}
        ${L(a, 'news') ? `<h4>${esc(t('news'))} · ${esc(a.version)}</h4><ul>${L(a, 'news').map(f => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}
        ${L(a, 'req') ? `<h4>${esc(t('req'))}</h4><p style="margin:0;color:var(--mut)">${esc(L(a, 'req'))}</p>` : ''}</div>
        <div><div class="dl">${dls}${web}</div><div class="box" style="margin-top:12px"><div class="kv"><span>${esc(t('version'))}</span><b>${esc(a.version)}</b><span>${esc(t('updated'))}</span><b>${esc(a.date)}</b><span>${esc(t('dev'))}</span><b>${esc(a.dev)}</b><span>${esc(t('license'))}</span><b>${esc(t('free'))}</b></div></div></div></div>`;
    $('#sheet').classList.add('open'); $('#sheet').setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    setTimeout(() => { const x = $('[data-close]'); x && x.focus(); }, 60);
    if (push && location.hash !== '#/app/' + id) history.pushState({ id }, '', '#/app/' + id);
    document.title = L(a, 'name') + ' · EISENKU Store';
  }
  function closeApp(back = true) {
    if (!$('#sheet').classList.contains('open')) return;
    $('#sheet').classList.remove('open'); $('#sheet').setAttribute('aria-hidden', 'true'); document.body.style.overflow = '';
    document.title = D.title;
    if (back && location.hash.startsWith('#/app/')) history.pushState(null, '', location.pathname + location.search);
  }
  function route() { const m = location.hash.match(/^#\/app\/([\w-]+)/); if (m) openApp(m[1], false); else closeApp(false); }

  /* ---------- EISEN (cuando la tienda vive dentro de EISEN OS) ---------- */
  const toEisen = m => { try { parent.postMessage(Object.assign({ eisenkuStore: 1 }, m), '*'); } catch { /* sin EISEN */ } };
  if (EMBED) document.body.classList.add('embed');
  if (FROM_EISEN && parent !== window) {
    window.addEventListener('message', e => {
      if (e.source !== parent || !e.data || e.data.eisen !== 1 && !e.data.type) return;
      const m = e.data;
      if (m.type === 'hello') { eisen = { version: m.version, edition: m.edition, apk: !!m.apk, installed: Array.isArray(m.installed) ? m.installed : [] }; document.body.classList.add('in-eisen'); renderGrid(); }
      if (m.type === 'installed' && eisen) { eisen.installed.push(m.ref); toast(t('added')); renderGrid(); const open = location.hash.match(/^#\/app\/([\w-]+)/); if (open) openApp(open[1], false); }
    });
    toEisen({ type: 'hello' });
    setTimeout(() => { if (!eisen) toEisen({ type: 'hello' }); }, 1500);
  }

  /* ---------- eventos ---------- */
  document.addEventListener('click', e => {
    const c = e.target.closest('[data-id]');
    if (c) { openApp(c.dataset.id); return; }
    if (e.target.closest('[data-close]') || e.target.id === 'sheet') { closeApp(); return; }
    const cp = e.target.closest('[data-copy]');
    if (cp) { navigator.clipboard && navigator.clipboard.writeText(cp.dataset.copy).then(() => toast(t('copied')), () => { /* sin permiso */ }); return; }
    const z = e.target.closest('[data-zoom]');
    if (z) { const v = document.createElement('div'); v.className = 'zoom'; v.innerHTML = `<img src="${esc(z.src)}" alt="">`; v.onclick = () => v.remove(); document.body.append(v); return; }
    const ins = e.target.closest('[data-install]');
    if (ins) { const a = D.items.find(x => x.id === ins.dataset.install); toEisen({ type: 'install-web', app: { id: a.id, name: L(a, 'name'), url: abs(a.web), icon: abs(a.icon), desc: L(a, 'tag'), cat: (D.cats[a.cat] || {}).es || '' } }); toast(t('installing')); return; }
    const la = e.target.closest('[data-launch]');
    if (la) { toEisen({ type: 'launch', id: la.dataset.launch }); return; }
    const w = e.target.closest('[data-web]');
    if (w && eisen) { e.preventDefault(); toEisen({ type: 'open', url: w.dataset.web }); return; }
    const dl = e.target.closest('[data-dl]');
    if (dl) { if (eisen) { e.preventDefault(); toEisen({ type: 'download', url: abs(dl.dataset.dl), name: dl.dataset.name }); } toast(t('starting')); return; }
    const ch = e.target.closest('#chips .chip');
    if (ch) { cat = ch.dataset.cat; renderGrid(); return; }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { if ($('.zoom')) $('.zoom').remove(); else closeApp(); } if (e.key === '/' && document.activeElement !== $('#q')) { e.preventDefault(); $('#q').focus(); } });
  $('#q').addEventListener('input', e => { q = e.target.value; renderGrid(); if (q) document.getElementById('catalogo').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  $('#lang').addEventListener('click', () => { lang = lang === 'es' ? 'en' : 'es'; LS.set('lang', lang); applyLang(); });
  $('#theme').addEventListener('click', () => applyTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'));
  window.addEventListener('popstate', route);
  // barra de navegación: resalta la sección visible
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) $$('.nav a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + en.target.id)); }), { rootMargin: '-40% 0px -55% 0px' }) : null;
  if (io) $$('section[id]').forEach(s => io.observe(s));

  applyTheme(LS.get('theme', matchMedia && matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'));
  applyLang();
  route();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('/sw.js').catch(() => { /* sin SW */ });
})();
