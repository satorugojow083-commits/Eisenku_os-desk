/* =====================================================================
   EISEN OS 12 NOVA · EISENKU Store dentro de EISEN
   La tienda oficial (eisenku.netlify.app) se abre en una ventana de EISEN y habla con EISEN por un canal
   de mensajes con origen verificado:
     tienda → EISEN: hello · install-web · launch · open · download
     EISEN → tienda: hello (versión, APK, apps instaladas) · installed
   Sin conexión muestra el App Center integrado, que funciona sin internet.
   ===================================================================== */
(() => {
  'use strict';
  const E = window.EISEN, K = window.EISENKU, S = E.storage, esc = E.esc, tr = K.tr || (x => x);
  const STORE = (K.n12 && K.n12.store) || 'https://eisenku.netlify.app';
  const ORIGIN = new URL(STORE).origin;
  const URL0 = STORE + '/?embed=1&from=eisen&v=' + encodeURIComponent(K.version || '12');

  const userApps = () => S.get('user_apps', []) || [];
  function syncUser() { const list = E.apps(); for (let i = list.length - 1; i >= 0; i--) if (list[i].user) list.splice(i, 1); userApps().forEach(u => list.push(Object.assign({ user: true, web: true }, u))); }
  const clean = (v, n) => String(v == null ? '' : v).replace(/[<>"'`]/g, '').trim().slice(0, n);
  function installWeb(a) {
    let url; try { url = new URL(String(a.url || '')); } catch { return { ok: false, error: 'Dirección no válida' }; }
    if (url.protocol !== 'https:') return { ok: false, error: 'Solo se instalan apps con https' };
    const id = 'store-' + clean(a.id, 40).replace(/[^\w-]/g, '').toLowerCase();
    if (id === 'store-') return { ok: false, error: 'App sin identificador' };
    const icon = /^https:\/\//.test(a.icon || '') ? clean(a.icon, 400) : '🌐';
    const entry = { id, name: clean(a.name, 40) || 'App', ext: url.href, cat: clean(a.cat, 20) || 'Internet', desc: clean(a.desc, 140) || tr('App de la EISENKU Store'), icon: /^https/.test(icon) ? '🌐' : icon, img: /^https/.test(icon) ? icon : '', from: 'eisenku-store' };
    const users = userApps().filter(x => x.id !== id); users.push(entry); S.set('user_apps', users);
    syncUser(); E.setInstalled(id, true); if (E.addDesktopShortcut) E.addDesktopShortcut(id);
    K.seclog && K.seclog('apps', 'App web instalada desde la EISENKU Store: ' + entry.name + ' (' + url.host + ')');
    E.toast('✅ ' + entry.name + ' ' + tr('ya está en tu escritorio'));
    return { ok: true, id };
  }

  K.define('eisenku-store', {
    init(body, win, arg) {
      body.innerHTML = `<div class="st12"><div class="st12-bar"><span class="st12-brand"><i>✦</i>EISENKU Store</span><span class="st12-state" data-st></span>
        <button data-a="back" title="${esc(tr('Atrás'))}" aria-label="${esc(tr('Atrás'))}">‹</button><button data-a="home" title="${esc(tr('Inicio de la tienda'))}" aria-label="${esc(tr('Inicio de la tienda'))}">⌂</button><button data-a="reload" title="${esc(tr('Recargar'))}" aria-label="${esc(tr('Recargar'))}">↻</button><button data-a="appcenter" title="${esc(tr('App Center (sin conexión)'))}">${esc(tr('App Center'))}</button></div>
        <div class="st12-frame"><div class="st12-load" data-load></div><iframe title="EISENKU Store" referrerpolicy="strict-origin" allow="clipboard-write; fullscreen" sandbox="allow-scripts allow-same-origin allow-popups allow-forms allow-downloads allow-popups-to-escape-sandbox"></iframe>
        <div class="st12-off" data-off hidden><div><div style="font-size:46px">📡</div><h3>${esc(tr('La tienda necesita internet'))}</h3><p>${esc(tr('Cuando vuelvas a tener conexión, la EISENKU Store se abre aquí mismo. Mientras tanto, el App Center de EISEN funciona sin internet.'))}</p><div class="k9-row"><button class="btn-primary" data-a="reload">${esc(tr('Reintentar'))}</button><button class="btn-secondary" data-a="appcenter">${esc(tr('Abrir App Center'))}</button></div></div></div></div></div>`;
      const f = body.querySelector('iframe'), off = body.querySelector('[data-off]'), load = body.querySelector('[data-load]'), st = body.querySelector('[data-st]');
      let timer = 0, alive = false;
      const go = (u) => {
        alive = false; off.hidden = true; load.hidden = false; st.textContent = tr('Cargando…');
        clearTimeout(timer);
        if (navigator.onLine === false) { load.hidden = true; off.hidden = false; st.textContent = tr('Sin conexión'); return; }
        f.src = u || URL0;
        timer = setTimeout(() => { if (!alive) { load.hidden = true; off.hidden = false; st.textContent = tr('No responde'); } }, 15000);
      };
      f.addEventListener('load', () => { load.hidden = true; });
      body.__go = go; body.__frame = f;
      body.addEventListener('click', e => {
        const b = e.target.closest('[data-a]'); if (!b) return;
        const a = b.dataset.a;
        if (a === 'reload') go(f.src && f.src !== 'about:blank' ? f.src : URL0);
        if (a === 'home') go(URL0);
        if (a === 'back') { try { f.contentWindow.postMessage({ eisen: 1, type: 'back' }, ORIGIN); } catch { /* sin tienda */ } }
        if (a === 'appcenter') E.launch('appcenter');
      });
      // canal con la tienda: solo mensajes del origen oficial y de este iframe
      const onMsg = e => {
        if (e.origin !== ORIGIN || e.source !== f.contentWindow) return;
        const m = e.data; if (!m || m.eisenkuStore !== 1) return;
        const reply = o => { try { f.contentWindow.postMessage(Object.assign({ eisen: 1 }, o), ORIGIN); } catch { /* ignorar */ } };
        if (m.type === 'hello') { alive = true; clearTimeout(timer); load.hidden = true; off.hidden = true; st.textContent = tr('Conectado'); reply({ type: 'hello', version: K.version, edition: K.edition, apk: !!window.__eisenAndroid, installed: userApps().filter(u => u.from === 'eisenku-store').map(u => u.id.replace(/^store-/, '')) }); }
        else if (m.type === 'install-web' && m.app) { const r = installWeb(m.app); reply(Object.assign({ type: 'installed', ref: m.app.id }, r)); }
        else if (m.type === 'launch' && m.id) { const id = String(m.id); const ok = E.apps().some(x => x.id === id) ? E.launch(id) : E.launch('store-' + id.replace(/[^\w-]/g, '')); reply({ type: 'launched', id, ok: !!ok }); }
        else if (m.type === 'open' && m.url && /^https:\/\//.test(m.url)) { E.ebOpenUrl(String(m.url), true); }
        else if (m.type === 'download' && m.url) {
          let u; try { u = new URL(String(m.url), STORE); } catch { return; }
          if (u.origin !== ORIGIN) return;                                   // solo descargas oficiales de la tienda
          const a = document.createElement('a'); a.href = u.href; a.download = clean(m.name, 120) || u.pathname.split('/').pop(); a.rel = 'noopener';
          document.body.appendChild(a); a.click(); a.remove();
          E.toast('⬇️ ' + tr('Descargando') + ' ' + a.download);
        }
      };
      window.addEventListener('message', onMsg);
      body.__off = () => window.removeEventListener('message', onMsg);
      window.addEventListener('online', () => { if (!off.hidden) go(); });
      go(arg && typeof arg === 'string' && arg.startsWith(STORE) ? arg : URL0);
    },
    onOpen(body, win, arg) { if (arg && typeof arg === 'string' && arg.startsWith(STORE) && body.__go) body.__go(arg); },
    destroy() { /* el oyente se quita al descargar el módulo */ }
  });
})();
