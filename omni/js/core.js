/* EISENKU OMNI · núcleo: módulos, inicio, menú rápido, controles táctiles y guardado */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const view = $('#view');
  const S = {
    get(k, d) { try { const v = localStorage.getItem('omni_' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem('omni_' + k, JSON.stringify(v)); } catch { /* sin espacio */ } }
  };
  const Omni = window.Omni = { mods: [], cur: null, store: S, $, booted: false, version: '1.0.0' };

  /* ---------- constructor de elementos ---------- */
  const h = Omni.h = (tag, a, ...kids) => {
    const el = document.createElement(tag);
    if (a) for (const [k, v] of Object.entries(a)) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'html') el.innerHTML = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c)));
    return el;
  };
  Omni.btn = (label, fn, cls = '') => h('button', { class: 'btn ' + cls, type: 'button', onclick: e => { e.stopPropagation(); fn && fn(e); } }, label);
  Omni.fmt = t => { t = Math.max(0, t || 0); const m = Math.floor(t / 60), s = Math.floor(t % 60), d = Math.floor((t * 10) % 10); return m + ':' + String(s).padStart(2, '0') + '.' + d; };
  Omni.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  Omni.uid = () => Math.random().toString(36).slice(2, 9);

  /* deslizador propio: funciona con dedo, ratón y manos (eventos de puntero) */
  Omni.slider = ({ min = 0, max = 1, step = 0, value = 0, label = '', width = 150, onInput } = {}) => {
    const fi = h('div', { class: 'fi' }), kn = h('div', { class: 'kn' });
    const tr = h('div', { class: 'tr' }, fi);
    const el = h('div', { class: 'sld', role: 'slider', tabindex: '0', 'aria-label': label, 'aria-valuemin': min, 'aria-valuemax': max, style: { width: width + 'px' } }, label ? h('label', null, label) : null, tr, kn);
    let v = value;
    const paint = () => { const p = (v - min) / (max - min || 1); fi.style.width = (p * 100) + '%'; kn.style.left = `calc(10px + ${p} * (100% - 20px))`; el.setAttribute('aria-valuenow', v); };
    const setFromX = x => { const r = tr.getBoundingClientRect(); let p = Omni.clamp((x - r.left) / r.width, 0, 1); let nv = min + p * (max - min); if (step) nv = Math.round(nv / step) * step; if (nv !== v) { v = nv; paint(); onInput && onInput(v); } };
    let drag = null;
    el.addEventListener('pointerdown', e => { drag = e.pointerId; setFromX(e.clientX); e.preventDefault(); e.stopPropagation(); try { el.setPointerCapture(e.pointerId); } catch { /* sintético */ } });
    window.addEventListener('pointermove', e => { if (drag === e.pointerId) setFromX(e.clientX); });
    window.addEventListener('pointerup', e => { if (drag === e.pointerId) drag = null; });
    el.addEventListener('keydown', e => { const d = (step || (max - min) / 20) * (e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0); if (d) { v = Omni.clamp(v + d, min, max); paint(); onInput && onInput(v); e.preventDefault(); } });
    Object.defineProperty(el, 'value', { get: () => v, set: nv => { v = Omni.clamp(+nv, min, max); paint(); } });
    requestAnimationFrame(paint); paint();
    return el;
  };

  /* ---------- avisos y diálogos ---------- */
  let tt = 0;
  Omni.toast = (msg, ms = 2600) => { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), ms); };
  Omni.dialog = ({ title, text = '', input = null, buttons = [{ label: 'Aceptar', value: true, pri: true }] }) => new Promise(res => {
    const inp = input ? h(input.multiline ? 'textarea' : 'input', { type: 'text', placeholder: input.placeholder || '', rows: input.multiline ? 4 : null }) : null;
    if (inp) inp.value = input.value || '';
    const close = val => { d.remove(); res(val); };
    const d = h('div', { class: 'dlg', onclick: e => { if (e.target === d) close(null); } },
      h('div', { role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, h('h3', null, title), text ? h('p', null, text) : null, inp,
        h('div', { class: 'row' }, buttons.map(b => Omni.btn(b.label, () => close(inp && b.value === true ? inp.value : b.value), b.pri ? 'pri' : '')))));
    document.body.append(d);
    if (inp) setTimeout(() => inp.focus(), 50);
  });
  Omni.pickFiles = (accept, multiple = true) => new Promise(res => {
    const i = h('input', { type: 'file', accept, multiple, style: { display: 'none' } });
    i.onchange = () => { res([...i.files]); i.remove(); };
    document.body.append(i); i.click();
    setTimeout(() => { if (!i.files || !i.files.length) { /* el usuario puede cancelar */ } }, 0);
  });

  /* ---------- guardar archivos (en Android: carpeta Descargas/EISENKU OMNI) ---------- */
  Omni.save = async (blob, name) => {
    try {
      if (window.OmniNative) { const r = await window.OmniNative.save(blob, name); Omni.toast('Guardado en ' + ((r && r.path) || 'Descargas')); return r; }
    } catch (e) { Omni.toast('No se pudo guardar: ' + (e.message || e)); return null; }
    const a = h('a', { href: URL.createObjectURL(blob), download: name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    Omni.toast('Descargado: ' + name);
    return { name };
  };
  Omni.stamp = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`; };

  /* ---------- módulos ---------- */
  Omni.reg = m => { if (Omni.mods.some(x => x.id === m.id)) return; Omni.mods.push(m); Omni.mods.sort((a, b) => (a.order || 50) - (b.order || 50)); if (Omni.booted && !Omni.cur) home(); };
  function unmount() {
    if (!Omni.cur) { view.innerHTML = ''; return; }
    try { Omni.cur.unmount && Omni.cur.unmount(); } catch (e) { console.warn(e); }
    Omni.cur = null; view.innerHTML = '';
  }
  function home() {
    unmount();
    $('#b-back').hidden = true;
    $('#b-title').innerHTML = 'EISENKU <span class="gt">OMNI</span>';
    const el = h('div', { class: 'home' },
      h('div', { class: 'hero' }, h('img', { src: 'img/mascota.svg', alt: '' }),
        h('div', null, h('h1', null, 'Todo, con tus ', h('span', { class: 'gt' }, 'manos')),
          h('p', null, 'Edita videos, dibuja en el aire, mueve objetos 3D, toca música y juega sin tocar la pantalla. También funciona con el dedo y el ratón.'))),
      h('div', { class: 'tiles' }, Omni.mods.map(m => h('button', { class: 'tile', type: 'button', style: { '--c1': m.color[0] + '40', '--c2': m.color[1] + '33' }, onclick: () => Omni.open(m.id) },
        m.hands ? h('i', null, '🖐️ manos') : null, h('div', { class: 'em' }, m.icon), h('b', null, m.name), h('span', null, m.desc)))),
      h('div', { class: 'howto' },
        h('div', null, h('b', null, '1 · Activa tus manos'), 'Toca «Manos» arriba y permite la cámara. Ponte a un brazo de distancia, con luz.'),
        h('div', null, h('b', null, '👌 Pellizca = tocar'), 'Junta pulgar e índice para tocar, arrastrar y dibujar. Suelta para soltar.'),
        h('div', null, h('b', null, '✋ Palma 1 segundo = menú'), 'Abre el menú rápido o pausa el video. 👋 Desliza para cambiar.'),
        h('div', null, h('b', null, '🙌 Dos manos = zoom'), 'Pellizca con las dos manos y sepáralas para acercar o girar.')),
      h('p', { style: { color: 'var(--dim)', fontSize: '12px', marginTop: '22px' } }, 'EISENKU OMNI ' + Omni.version + ' · EISENKU Technology · Innova. Explora. Crea. · ',
        h('a', { href: '#', style: { color: 'inherit' }, onclick: e => { e.preventDefault(); about(); } }, 'Acerca de')));
    view.append(el);
  }
  Omni.home = home;
  Omni.open = id => {
    const m = Omni.mods.find(x => x.id === id); if (!m) return;
    closeMenu(); unmount();
    Omni.cur = m;
    $('#b-back').hidden = false;
    $('#b-title').textContent = m.icon + ' ' + m.name;
    const box = h('div', { class: 'full' });
    view.append(box);
    try { m.mount(box); } catch (e) { console.error(e); Omni.toast('Error al abrir ' + m.name + ': ' + e.message); }
    S.set('last', id);
  };
  function about() {
    Omni.dialog({ title: 'EISENKU OMNI ' + Omni.version, text: 'Hecho por EISENKU Technology. Funciona sin internet: la detección de manos corre en tu dispositivo y la cámara nunca sale de él. Incluye MediaPipe Hands (Apache 2.0, Google) y three.js (MIT).', buttons: [{ label: 'Cerrar', value: true, pri: true }] });
  }

  /* ---------- menú rápido (palma abierta 1 s) ---------- */
  let menu = null;
  function closeMenu() { if (menu) { menu.remove(); menu = null; } }
  Omni.menu = () => {
    if (menu) return closeMenu();
    menu = h('div', { class: 'menu', onclick: e => { if (e.target === menu) closeMenu(); } },
      h('div', { class: 'ring' },
        h('button', { onclick: () => { closeMenu(); home(); } }, h('span', null, '🏠'), 'Inicio'),
        Omni.mods.map(m => h('button', { onclick: () => Omni.open(m.id) }, h('span', null, m.icon), m.short || m.name)),
        h('button', { onclick: () => { closeMenu(); Omni.hands && Omni.hands.stop(); } }, h('span', null, '🚫'), 'Apagar manos')));
    document.body.append(menu);
  };
  /* gestos: primero el módulo abierto; si no los usa, acciones globales */
  Omni.gesture = g => {
    if (Omni.cur && Omni.cur.onGesture) { try { if (Omni.cur.onGesture(g)) return; } catch (e) { console.warn(e); } }
    if (g.type === 'palmhold') Omni.menu();
  };

  /* ---------- arranque ---------- */
  Omni.boot = () => {
    Omni.booted = true;
    $('#b-back').onclick = () => home();
    $('#b-hands').onclick = () => Omni.hands && Omni.hands.toggle();
    $('#b-cam').onclick = () => { const p = $('#pip'); if (Omni.hands && !Omni.hands.on) { Omni.hands.start(); p.hidden = false; } else p.hidden = !p.hidden; };
    $('#b-full').onclick = () => { const d = document; if (d.fullscreenElement) d.exitFullscreen && d.exitFullscreen(); else d.documentElement.requestFullscreen && d.documentElement.requestFullscreen().catch(() => { /* sin permiso */ }); };
    window.addEventListener('omni-native', e => {
      const m = e.detail || {};
      if (m.ev === 'back') { if (document.querySelector('.dlg')) document.querySelector('.dlg').remove(); else if (menu) closeMenu(); else if (Omni.cur) home(); else if (window.OmniNative) window.OmniNative.call('home').catch(() => { /* ignorar */ }); }
      if (m.ev === 'pause' && Omni.cur && Omni.cur.onPause) Omni.cur.onPause();
    });
    window.addEventListener('keydown', e => { if (e.key === 'Escape') { if (menu) closeMenu(); else if (Omni.cur && !document.querySelector('.dlg')) home(); } });
    home();
    const q = new URLSearchParams(location.search).get('m');
    if (q) setTimeout(() => Omni.open(q), 50);
    if ('serviceWorker' in navigator && !window.__eisenPort && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { /* sin SW */ });
  };
})();
