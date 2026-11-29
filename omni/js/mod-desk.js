/* EISENKU OMNI · Escritorio flotante: notas, fotos, reloj, temporizador y listas que acomodas con las manos */
(() => {
  'use strict';
  const O = window.Omni, h = O.h;
  const TINTS = ['#f472b6', '#34d399', '#60a5fa', '#facc15', '#a78bfa', '#fb923c'];
  let K = null;
  const save = () => O.store.set('desk', K.items.map(({ el, ...r }) => r));
  function mount(box) {
    K = { items: (O.store.get('desk', null) || [
      { id: 'a', type: 'note', x: 0.06, y: 0.1, w: 300, h: 220, s: 1, tint: '#f472b6', text: '¡Hola! 👋\nPellizca la barra de arriba de cada tarjeta para moverla.\nCon dos manos la haces más grande o más chica.' },
      { id: 'b', type: 'clock', x: 0.42, y: 0.12, w: 280, h: 170, s: 1, tint: '#34d399' },
      { id: 'c', type: 'list', x: 0.7, y: 0.16, w: 280, h: 260, s: 1, tint: '#60a5fa', items: [['Probar el editor de video', false], ['Dibujar en el aire', true], ['Jugar Burbujas', false]] }]), sel: null, timers: [] };
    const area = h('div', { style: { position: 'absolute', inset: 0, overflow: 'hidden', background: 'radial-gradient(50% 60% at 30% 30%, #1c1729, #0b0a10)' } });
    const tb = h('div', { class: 'tb' }, O.btn('📝 Nota', () => add({ type: 'note', text: '' })), O.btn('✅ Lista', () => add({ type: 'list', items: [['Nueva tarea', false]] })), O.btn('⏰ Reloj', () => add({ type: 'clock' })), O.btn('⏱ Temporizador', () => add({ type: 'timer', secs: 300 })),
      O.btn('🖼 Foto', async () => { const [f] = await O.pickFiles('image/*', false); if (f) add({ type: 'photo', src: await shrink(f) }); }), h('span', { class: 'sep' }), O.btn('🧹 Ordenar', arrange), h('span', { style: { flex: 1 } }), h('span', { class: 'lbl' }, '👌 arrastra · 🙌 escala la tarjeta elegida'));
    box.append(h('div', { style: { position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column' } }, tb, h('div', { style: { flex: 1, position: 'relative' } }, area)));
    K.area = area;
    K.items.forEach(render);
    K.tick = setInterval(() => K.items.forEach(it => it.upd && it.upd()), 500);
  }
  async function shrink(f) {
    const im = new Image(); im.src = URL.createObjectURL(f); await im.decode();
    const s = Math.min(1, 640 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    URL.revokeObjectURL(im.src); return c.toDataURL('image/jpeg', 0.8);
  }
  function add(o) {
    const n = K.items.length;
    const it = Object.assign({ id: O.uid(), x: 0.08 + (n % 5) * 0.06, y: 0.1 + (n % 4) * 0.07, w: o.type === 'photo' ? 320 : 280, h: o.type === 'list' ? 260 : 200, s: 1, tint: TINTS[n % TINTS.length] }, o);
    K.items.push(it); render(it); focus(it); save();
  }
  function arrange() {
    const r = K.area.getBoundingClientRect(), cols = Math.max(1, Math.floor(r.width / 320));
    K.items.forEach((it, i) => { it.s = 1; it.x = ((i % cols) * 320 + 16) / r.width; it.y = (Math.floor(i / cols) * 290 + 16) / r.height; place(it); });
    save();
  }
  function place(it) { const e = it.el; if (!e) return; e.style.left = (it.x * 100) + '%'; e.style.top = (it.y * 100) + '%'; e.style.width = it.w + 'px'; e.style.minHeight = it.h + 'px'; e.style.transform = `scale(${it.s})`; }
  function focus(it) { K.sel = it; K.items.forEach(o => o.el && o.el.classList.toggle('on', o === it)); K.z = (K.z || 10) + 1; it.el.style.zIndex = K.z; }
  function render(it) {
    const head = h('div', { 'data-hand': '', style: { height: '40px', display: 'flex', alignItems: 'center', gap: '8px', padding: '0 8px 0 12px', background: it.tint + '33', borderBottom: '1px solid #ffffff14', cursor: 'grab', touchAction: 'none' } },
      h('b', { style: { flex: 1, fontSize: '13px' } }, { note: '📝 Nota', list: '✅ Lista', clock: '⏰ Reloj', timer: '⏱ Temporizador', photo: '🖼 Foto' }[it.type]),
      h('button', { class: 'ib', style: { height: '30px', minWidth: '30px', fontSize: '13px' }, 'aria-label': 'Cerrar', onclick: e => { e.stopPropagation(); K.items = K.items.filter(o => o !== it); it.el.remove(); save(); } }, '✕'));
    const body = h('div', { style: { padding: '12px', flex: 1 } });
    const el = it.el = h('div', { class: 'dk', style: { position: 'absolute', display: 'flex', flexDirection: 'column', borderRadius: '18px', background: '#1a1724ee', border: '1px solid ' + it.tint + '66', boxShadow: '0 20px 50px -20px #000, 0 0 0 1px #ffffff08', overflow: 'hidden', transformOrigin: 'top left', backdropFilter: 'blur(8px)' }, onpointerdown: () => focus(it) }, head, body);
    if (it.type === 'note') { const ta = h('textarea', { placeholder: 'Escribe aquí…', style: { width: '100%', minHeight: (it.h - 70) + 'px', background: 'transparent', border: 0, outline: 'none', resize: 'vertical', fontSize: '16px', lineHeight: '1.45' }, oninput: e => { it.text = e.target.value; save(); } }); ta.value = it.text || ''; body.append(ta); }
    if (it.type === 'list') {
      const draw = () => { body.innerHTML = ''; it.items.forEach((r, i) => body.append(h('label', { 'data-hand': '', style: { display: 'flex', gap: '10px', alignItems: 'center', padding: '8px 4px', fontSize: '15px', textDecoration: r[1] ? 'line-through' : 'none', opacity: r[1] ? 0.55 : 1 } }, h('input', { type: 'checkbox', checked: r[1], style: { width: '22px', height: '22px', accentColor: it.tint }, onchange: e => { r[1] = e.target.checked; save(); draw(); } }), r[0])));
        body.append(O.btn('＋ Agregar', async () => { const v = await O.dialog({ title: 'Nueva tarea', input: { value: '' }, buttons: [{ label: 'Cancelar', value: null }, { label: 'Agregar', value: true, pri: true }] }); if (v) { it.items.push([v, false]); save(); draw(); } })); };
      draw();
    }
    if (it.type === 'clock') { const t = h('div', { style: { font: '800 52px/1 var(--head)', letterSpacing: '-.03em' } }), d = h('div', { class: 'lbl', style: { marginTop: '8px', fontSize: '14px' } }); body.append(t, d); it.upd = () => { const n = new Date(); t.textContent = n.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }); d.textContent = n.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }); }; it.upd(); }
    if (it.type === 'timer') {
      let left = it.secs, run = false, endT = 0;
      const t = h('div', { style: { font: '800 50px/1 var(--head)', margin: '4px 0 12px' } });
      const show = () => { t.textContent = Math.floor(left / 60) + ':' + String(Math.floor(left % 60)).padStart(2, '0'); };
      const sb = O.btn('▶ Iniciar', () => { run = !run; if (run) endT = Date.now() + left * 1000; sb.textContent = run ? '⏸ Pausa' : '▶ Seguir'; });
      body.append(t, h('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } }, sb, ...[1, 5, 10].map(m => O.btn(m + ' min', () => { left = m * 60; it.secs = left; run = false; sb.textContent = '▶ Iniciar'; show(); save(); }))));
      it.upd = () => { if (!run) return; left = Math.max(0, (endT - Date.now()) / 1000); show(); if (left <= 0) { run = false; sb.textContent = '▶ Iniciar'; O.toast('⏱ ¡Se acabó el tiempo!', 4000); beep(); if (window.OmniNative) window.OmniNative.call('vibrate', { ms: 600 }).catch(() => { /* ignorar */ }); } };
      show();
    }
    if (it.type === 'photo') body.append(h('img', { src: it.src, alt: '', style: { width: '100%', borderRadius: '10px', display: 'block', pointerEvents: 'none' } }));
    // mover con la barra superior
    head.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return;
      e.preventDefault(); focus(it);
      const r = K.area.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY, ix = it.x, iy = it.y, id = e.pointerId;
      const mv = ev => { if (ev.pointerId !== id) return; it.x = O.clamp(ix + (ev.clientX - x0) / r.width, -0.1, 0.95); it.y = O.clamp(iy + (ev.clientY - y0) / r.height, 0, 0.95); place(it); };
      const up = ev => { if (ev.pointerId !== id) return; window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); save(); };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    });
    K.area.append(el); place(it);
  }
  function beep() { const ac = O.actx(); if (!ac) return; [0, 0.25, 0.5].forEach(d => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(0.0001, ac.currentTime + d); g.gain.exponentialRampToValueAtTime(0.3, ac.currentTime + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + d + 0.2); o.connect(g).connect(ac.destination); o.start(ac.currentTime + d); o.stop(ac.currentTime + d + 0.22); }); }
  let g0 = 1;
  O.reg({ id: 'desk', order: 4, name: 'Escritorio flotante', short: 'Escritorio', icon: '🪟', color: ['#a78bfa', '#f472b6'], hands: true, desc: 'Notas, listas, fotos, reloj y temporizador flotando. Acomódalos con las manos como en una película.', mount,
    unmount: () => { if (K) { clearInterval(K.tick); save(); } },
    onGesture: g => { if (g.type === 'two' && K && K.sel) { if (g.phase === 'start') g0 = K.sel.s; else if (g.phase === 'move') { K.sel.s = O.clamp(g0 * g.scale, 0.5, 2.6); place(K.sel); } else save(); return true; } return false; } });
})();
