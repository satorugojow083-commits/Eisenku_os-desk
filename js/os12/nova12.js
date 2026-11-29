/* =====================================================================
   EISEN OS 12 NOVA · Núcleo de la versión 12
   - Diseño NOVA (clase n12 en <html>, se puede desactivar) y animación al abrir ventanas.
   - Fondos NOVA (imágenes propias en horizontal y vertical) y cambio único al fondo NOVA si seguías con
     el fondo por defecto.
   - Diálogo de novedades de la 12 (una vez), acceso a la EISENKU Store en el escritorio.
   - Todo lo de PRIME 11.1 se conserva: este módulo solo añade.
   ===================================================================== */
(() => {
  'use strict';
  const E = window.EISEN, K = window.EISENKU; if (!E || !K) return;
  const S = E.storage, tr = K.tr || (x => x), esc = E.esc || (s => String(s));
  const $ = s => document.querySelector(s), root = document.documentElement;
  const N12 = K.n12 = { version: '12.0.0', store: 'https://eisenku.netlify.app' };

  /* ---------- Diseño NOVA ---------- */
  N12.design = on => { if (on !== undefined) S.set('n12_design', !!on); const v = S.get('n12_design', true) !== false; root.classList.toggle('n12', v); return v; };
  N12.design();

  // animación de entrada cuando una ventana pasa a abierta
  if (E.openWindow) {
    const O = E.openWindow;
    E.openWindow = function (id) {
      const w = document.getElementById('win-' + id), was = !!(w && w.classList.contains('open') && !w.classList.contains('minimized'));
      const r = O.apply(this, arguments);
      const w2 = document.getElementById('win-' + id);
      if (w2 && !was && root.classList.contains('n12')) { w2.classList.remove('n12-opening'); void w2.offsetWidth; w2.classList.add('n12-opening'); setTimeout(() => w2.classList.remove('n12-opening'), 320); }
      return r;
    };
  }

  /* ---------- Fondos NOVA ---------- */
  const WPN = { aurora: 'Aurora', horizonte: 'Horizonte', ondas: 'Ondas', cristal: 'Cristal', constelacion: 'Constelación', amanecer: 'Amanecer (claro)' };
  const vp = $('#desktop-viewport');
  if (E.WALLPAPERS) {
    const sel = $('#cfg-wallpaper');
    Object.entries(WPN).forEach(([k, label]) => {
      E.WALLPAPERS['n12-' + k] = `url("media/wallpapers/nova-${k}.webp")`;
      if (sel && !sel.querySelector(`option[value="n12-${k}"]`)) sel.insertAdjacentHTML('afterbegin', `<option value="n12-${k}">NOVA · ${esc(label)}</option>`);
    });
  }
  const markWp = () => { if (!vp) return; const w = S.get('wp', ''); const m = /^n12-(\w+)$/.exec(w || ''); if (m && WPN[m[1]] && S.get('customWallpaper', '') === '') vp.dataset.n12wp = m[1]; else delete vp.dataset.n12wp; };
  document.addEventListener('eisen:wallpaper', markWp);
  // primera vez en la 12: si seguías con el fondo por defecto, pasa al fondo NOVA (se puede volver en Configuración)
  if (!S.get('n12_wp_migrated', false)) {
    S.set('n12_wp_migrated', true);
    const cur = S.get('wp', null);
    if ((cur == null || cur === 'e9-noir' || cur === 'p11-prime') && !S.get('customWallpaper', '') && E.setWp) { try { E.setWp('n12-aurora'); } catch { /* sin escritorio */ } }
  }
  markWp();

  /* ---------- Novedades de la 12 ---------- */
  const NEWS = [
    ['🛍️', 'EISENKU Store', 'La tienda oficial de EISENKU dentro de EISEN: descarga apps, juegos, fondos y temas, todo gratis.'],
    ['🔎', 'Buscador EISEN', 'Búsquedas web y de videos más rápidas y fiables, sin depender de servicios de terceros.'],
    ['🎨', 'Diseño NOVA', 'Cristal, bordes con degradado, animaciones suaves y 6 fondos nuevos para horizontal y vertical.'],
    ['🎙️', 'Estudio de Stream', 'PNGtuber, chat de Twitch en pantalla, temporizador, metas y escenas para tus directos.'],
    ['🎞️', 'Animador y Miniaturas', 'Animación cuadro a cuadro con papel cebolla y un editor de miniaturas y memes.'],
    ['🥁', 'Caja de ritmos', 'Secuenciador de 16 pasos con batería y bajo sintetizados; exporta tus ritmos en WAV.'],
    ['📖', 'Lector de manga', 'Lee cómics y manga en CBZ, ZIP o imágenes: modo manga (derecha a izquierda) y webtoon.'],
    ['🎮', '8 juegos nuevos', 'Solitario, Neko Run, Damas, Batalla naval, Ahorcado, Palabra del día, Rompecabezas 15 y Ritmo Neko.']
  ];
  N12.whatsNew = (force) => {
    if ($('.n12-veil')) return;
    const veil = document.createElement('div'); veil.className = 'n12-veil';
    veil.setAttribute('role', 'dialog'); veil.setAttribute('aria-modal', 'true'); veil.setAttribute('aria-label', tr('Novedades de EISEN OS 12'));
    veil.innerHTML = `<div class="n12-card"><div class="n12-hero"><img src="media/brand/mascota.svg" alt="" style="width:150px;height:150px;border-radius:30px;background:radial-gradient(circle at 70% 20%,#ff4fa355,transparent 60%),radial-gradient(circle at 20% 90%,#22e3a344,transparent 60%),#1a1220;box-shadow:0 16px 40px -12px rgba(255,79,163,.5)"><div><h2>${esc(tr('Bienvenido a'))} <b>EISEN OS 12 NOVA</b></h2><p>${esc(tr('Tus archivos, apps y ajustes se conservaron. Esto es lo nuevo:'))}</p></div></div>
      <div class="n12-list">${NEWS.map(([i, t, d]) => `<div class="n12-li"><i>${i}</i><div><b>${esc(tr(t))}</b>${esc(tr(d))}</div></div>`).join('')}</div>
      <div class="n12-actions"><button data-n12="design">${esc(tr(N12.design() ? 'Usar el diseño anterior' : 'Activar el diseño NOVA'))}</button><button data-n12="store">${esc(tr('Abrir EISENKU Store'))}</button><button class="pri" data-n12="ok">${esc(tr('Empezar'))}</button></div></div>`;
    const close = () => { S.set('n12_seen', N12.version); veil.remove(); };
    veil.addEventListener('click', e => {
      const b = e.target.closest('[data-n12]'); if (!b) { if (e.target === veil) close(); return; }
      if (b.dataset.n12 === 'design') { const v = N12.design(!N12.design()); b.textContent = tr(v ? 'Usar el diseño anterior' : 'Activar el diseño NOVA'); return; }
      close(); if (b.dataset.n12 === 'store') E.launch('eisenku-store');
    });
    veil.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    document.body.appendChild(veil); setTimeout(() => { const p = veil.querySelector('.pri'); if (p) p.focus(); }, 50);
  };
  const ready = () => {
    // la EISENKU Store aparece una vez en el escritorio
    if (!S.get('n12_desk', false) && E.addDesktopShortcut) { S.set('n12_desk', true); setTimeout(() => { try { E.addDesktopShortcut('eisenku-store'); E.addDesktopShortcut('buscador'); } catch { /* sin escritorio */ } }, 400); }
    if (S.get('n12_seen', '') === N12.version || K.safeMode || new URLSearchParams(location.search).has('nonews')) return;
    const wait = () => { if ($('#s9-welcome') || $('#k10-login') || document.querySelector('.login-screen.open')) return setTimeout(wait, 1200); N12.whatsNew(); };
    setTimeout(wait, 1500);
  };
  if (document.readyState === 'complete') ready(); else window.addEventListener('load', ready);

  /* ---------- Buscador EISEN: acceso directo ---------- */
  E.registerApp({ id: 'buscador', name: 'Buscador EISEN', icon: '🔎', cat: 'Internet', grad: ['#ff4fa3', '#22e3a3'], noWindow: true, desc: 'Busca en la web, en videos y en Wikipedia desde el Navegador EISEN, con el Buscador EISEN (rápido y sin rastreo).', launch: q => { if (E.ebOpenUrl) E.ebOpenUrl(q ? 'about:search?q=' + encodeURIComponent(q) : 'about:newtab', true); setTimeout(() => { const i = $('#nav-url-input'); if (i && !q) { i.focus(); i.select(); } }, 300); return true; } });
})();
