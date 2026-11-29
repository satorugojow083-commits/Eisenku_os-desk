/* EISENKU OMNI · Lienzo en el aire: dibuja con el dedo o pellizcando en el aire, con trazos de neón */
(() => {
  'use strict';
  const O = window.Omni, h = O.h;
  const COLORS = ['#f472b6', '#34d399', '#60a5fa', '#facc15', '#fb923c', '#a78bfa', '#ffffff', '#ef4444'];
  let D = null;
  function mount(box) {
    D = D || { strokes: [], color: COLORS[0], size: 10, neon: true, bg: '#0b0a10', eraser: false };
    const cv = h('canvas', { class: 'stage' }), x = cv.getContext('2d');
    const live = new Map();
    const fit = () => { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); x.setTransform(d, 0, 0, d, 0, 0); redraw(); };
    const sw = COLORS.map(c => h('button', { class: 'sw' + (c === D.color ? ' on' : ''), style: { background: c }, 'aria-label': 'Color', onclick: () => { D.color = c; D.eraser = false; paintTools(); } }));
    const er = O.btn('🧽 Borrador', () => { D.eraser = !D.eraser; paintTools(); });
    const ne = O.btn('✨ Neón', () => { D.neon = !D.neon; paintTools(); });
    function paintTools() { sw.forEach((b, i) => b.classList.toggle('on', !D.eraser && COLORS[i] === D.color)); er.classList.toggle('on', D.eraser); ne.classList.toggle('on', D.neon); }
    const tb = h('div', { class: 'tb' }, ...sw, h('span', { class: 'sep' }), O.slider({ min: 2, max: 48, step: 1, value: D.size, label: 'Grosor', width: 160, onInput: v => { D.size = v; } }), ne, er,
      h('span', { class: 'sep' }), O.btn('↶ Deshacer', () => { D.strokes.pop(); redraw(); }), O.btn('🗑 Limpiar', () => { D.strokes = []; redraw(); }),
      h('span', { style: { flex: 1 } }), O.btn('💾 Guardar PNG', save, 'pri'));
    const hint = h('div', { class: 'empty' }, h('div', null, h('b', null, '✍️ Dibuja en el aire'), 'Pellizca 👌 y mueve la mano para pintar. Con las dos manos pintas a la vez. También funciona con el dedo.'));
    const wrap = h('div', { style: { position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column' } }, tb, h('div', { style: { flex: 1, position: 'relative' } }, cv, hint));
    box.append(wrap);
    function stroke(s, from) {
      if (s.pts.length < 1) return;
      x.save();
      x.lineCap = 'round'; x.lineJoin = 'round';
      x.globalCompositeOperation = s.er ? 'destination-out' : 'source-over';
      x.strokeStyle = s.c; x.lineWidth = s.w;
      if (s.neon && !s.er) { x.shadowColor = s.c; x.shadowBlur = s.w * 1.6; }
      x.beginPath();
      const p = s.pts, i0 = Math.max(0, (from || 0) - 2);
      x.moveTo(p[i0].x, p[i0].y);
      for (let i = i0 + 1; i < p.length - 1; i++) { const mx = (p[i].x + p[i + 1].x) / 2, my = (p[i].y + p[i + 1].y) / 2; x.quadraticCurveTo(p[i].x, p[i].y, mx, my); }
      const l = p[p.length - 1]; x.lineTo(l.x + 0.01, l.y);
      x.stroke();
      if (s.neon && !s.er) { x.shadowBlur = 0; x.strokeStyle = '#ffffffaa'; x.lineWidth = Math.max(1, s.w * 0.28); x.stroke(); }
      x.restore();
    }
    function redraw() { const r = cv.getBoundingClientRect(); x.clearRect(0, 0, r.width, r.height); D.strokes.forEach(s => stroke(s)); hint.style.display = D.strokes.length ? 'none' : ''; }
    cv.addEventListener('pointerdown', e => {
      e.preventDefault(); O.actx();
      const r = cv.getBoundingClientRect();
      const s = { c: D.color, w: D.size, neon: D.neon, er: D.eraser, pts: [{ x: e.clientX - r.left, y: e.clientY - r.top }] };
      D.strokes.push(s); live.set(e.pointerId, s); hint.style.display = 'none'; stroke(s);
    });
    const mv = e => {
      const s = live.get(e.pointerId); if (!s || !(e.buttons || e.pointerType === 'touch')) return;
      const r = cv.getBoundingClientRect(), p = { x: e.clientX - r.left, y: e.clientY - r.top }, q = s.pts[s.pts.length - 1];
      if (Math.hypot(p.x - q.x, p.y - q.y) < 1.5) return;
      s.pts.push(p); stroke(s, s.pts.length - 3);
    };
    const up = e => live.delete(e.pointerId);
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    async function save() {
      const r = cv.getBoundingClientRect(), out = document.createElement('canvas');
      out.width = cv.width; out.height = cv.height;
      const o = out.getContext('2d'); o.fillStyle = D.bg; o.fillRect(0, 0, out.width, out.height); o.drawImage(cv, 0, 0);
      o.font = `700 ${Math.round(14 * out.width / r.width)}px sans-serif`; o.fillStyle = '#ffffff55'; o.fillText('EISENKU OMNI', 14 * out.width / r.width, out.height - 14 * out.width / r.width);
      out.toBlob(b => O.save(b, `OMNI_dibujo_${O.stamp()}.png`), 'image/png');
    }
    const ro = new ResizeObserver(fit); ro.observe(cv);
    D.off = () => { ro.disconnect(); window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
    D.redraw = redraw;
    paintTools();
  }
  O.reg({ id: 'draw', order: 2, name: 'Lienzo en el aire', short: 'Dibujo', icon: '✍️', color: ['#34d399', '#60a5fa'], hands: true, desc: 'Pinta con luces de neón moviendo la mano en el aire. Guarda tu dibujo en PNG.', mount, unmount: () => D && D.off && D.off(),
    onGesture: g => { if (g.type === 'swipe' && g.dir === 'up' && D) { D.strokes.pop(); D.redraw && D.redraw(); O.toast('↶ Deshecho', 800); return true; } return false; } });
})();
