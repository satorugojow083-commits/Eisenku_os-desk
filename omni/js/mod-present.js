/* EISENKU OMNI · Presentador: pasa diapositivas deslizando la mano, apunta con láser y haz zoom con las dos manos */
(() => {
  'use strict';
  const O = window.Omni, h = O.h;
  let P = null;
  const DEMO = [
    { type: 'txt', title: 'EISENKU OMNI', body: 'Todo, con tus manos.\nInnova. Explora. Crea.', c: '#f472b6' },
    { type: 'txt', title: '👋 Desliza para avanzar', body: 'Mueve la mano abierta a la izquierda o a la derecha para cambiar de diapositiva.', c: '#34d399' },
    { type: 'txt', title: '👌 Pellizca = láser', body: 'Mantén el pellizco y mueve la mano: dibujas un trazo de luz que se borra solo.', c: '#60a5fa' },
    { type: 'txt', title: '🙌 Dos manos = zoom', body: 'Pellizca con las dos manos y sepáralas para acercar una foto o un detalle.', c: '#facc15' },
    { type: 'txt', title: '＋ Tus propias diapositivas', body: 'Importa imágenes o capturas de tus diapositivas, o escribe diapositivas de texto aquí mismo.', c: '#a78bfa' }];
  function mount(box) {
    P = P || { slides: DEMO.slice(), i: 0, zoom: 1, ink: [], show: false };
    const cv = h('canvas', { class: 'stage' }), x = cv.getContext('2d');
    const cnt = h('span', { class: 'lbl', style: { minWidth: '70px', textAlign: 'center' } });
    const tb = h('div', { class: 'tb' }, O.btn('◀', () => go(-1)), cnt, O.btn('▶', () => go(1)), h('span', { class: 'sep' }),
      O.btn('＋ Imágenes', async () => { const fs = await O.pickFiles('image/*'); for (const f of fs) { const im = new Image(); im.src = URL.createObjectURL(f); await im.decode().catch(() => { /* ignorar */ }); P.slides.push({ type: 'img', im }); } if (fs.length) { P.i = P.slides.length - fs.length; draw(); } }),
      O.btn('✏️ Texto', async () => { const t = await O.dialog({ title: 'Diapositiva de texto', input: { value: '', placeholder: 'Título (primera línea) y texto', multiline: true }, buttons: [{ label: 'Cancelar', value: null }, { label: 'Agregar', value: true, pri: true }] }); if (t && t.trim()) { const [ti, ...b] = t.trim().split('\n'); P.slides.splice(P.i + 1, 0, { type: 'txt', title: ti, body: b.join('\n'), c: ['#f472b6', '#34d399', '#60a5fa', '#facc15'][P.slides.length % 4] }); go(1); } }),
      O.btn('🗑 Quitar', () => { if (P.slides.length > 1) { P.slides.splice(P.i, 1); P.i = Math.min(P.i, P.slides.length - 1); draw(); } }),
      h('span', { style: { flex: 1 } }), O.btn('🎤 Presentar', () => { P.show = !P.show; tb.style.display = P.show ? 'none' : ''; O.toast('Modo presentación · ✋ palma 1 s para salir', 1800); }, 'pri'));
    box.append(h('div', { style: { position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', background: '#000' } }, tb, h('div', { style: { flex: 1, position: 'relative' } }, cv)));
    P.tb = tb;
    function go(d) { const n = O.clamp(P.i + d, 0, P.slides.length - 1); if (n !== P.i) { P.i = n; P.zoom = 1; P.slideT = performance.now(); P.dir = d; } }
    P.go = go;
    function draw() {
      const r = cv.getBoundingClientRect(), dp = Math.min(2, devicePixelRatio || 1);
      if (cv.width !== Math.round(r.width * dp) || cv.height !== Math.round(r.height * dp)) { cv.width = Math.round(r.width * dp); cv.height = Math.round(r.height * dp); }
      const W = cv.width, H = cv.height, s = P.slides[P.i], now = performance.now();
      const k = P.slideT ? Math.min(1, (now - P.slideT) / 350) : 1, e = 1 - Math.pow(1 - k, 3);
      x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#0b0a10'; x.fillRect(0, 0, W, H);
      x.save(); x.globalAlpha = e; x.translate((1 - e) * (P.dir || 1) * W * 0.08, 0);
      x.translate(W / 2, H / 2); x.scale(P.zoom, P.zoom); x.translate(-W / 2, -H / 2);
      if (s.type === 'img') { const sc = Math.min(W / s.im.naturalWidth, H / s.im.naturalHeight) || 1, w = s.im.naturalWidth * sc, hh = s.im.naturalHeight * sc; x.drawImage(s.im, (W - w) / 2, (H - hh) / 2, w, hh); }
      else {
        const g = x.createRadialGradient(W * 0.8, H * 0.1, 0, W * 0.8, H * 0.1, W * 0.8); g.addColorStop(0, s.c + '55'); g.addColorStop(1, '#0b0a10'); x.fillStyle = g; x.fillRect(0, 0, W, H);
        x.fillStyle = s.c; x.fillRect(W * 0.08, H * 0.3, W * 0.06, H * 0.012);
        x.fillStyle = '#f5f1fa'; x.font = `800 ${Math.round(Math.min(W * 0.06, H * 0.12))}px Sora, sans-serif`; x.fillText(s.title, W * 0.08, H * 0.27);
        x.fillStyle = '#c9c1d8'; x.font = `500 ${Math.round(Math.min(W * 0.028, H * 0.055))}px system-ui, sans-serif`;
        wrap(x, s.body, W * 0.08, H * 0.42, W * 0.8, Math.min(W * 0.028, H * 0.055) * 1.45);
        x.fillStyle = '#ffffff44'; x.font = `700 ${Math.round(H * 0.028)}px Sora, sans-serif`; x.fillText('EISENKU OMNI', W * 0.08, H * 0.92);
      }
      x.restore();
      // tinta láser que se desvanece
      P.ink = P.ink.filter(p => now - p.t < 1600);
      x.lineCap = 'round'; x.lineJoin = 'round';
      for (let i = 1; i < P.ink.length; i++) { const a = P.ink[i - 1], b = P.ink[i]; if (b.s !== a.s) continue; x.globalAlpha = 1 - (now - b.t) / 1600; x.strokeStyle = '#ff3b5c'; x.shadowColor = '#ff3b5c'; x.shadowBlur = 18; x.lineWidth = 6 * dp; x.beginPath(); x.moveTo(a.x * dp, a.y * dp); x.lineTo(b.x * dp, b.y * dp); x.stroke(); }
      x.globalAlpha = 1; x.shadowBlur = 0;
      cnt.textContent = (P.i + 1) + ' / ' + P.slides.length;
      P.raf = requestAnimationFrame(draw);
    }
    function wrap(x, txt, X, Y, maxW, lh) { let y = Y; for (const para of String(txt || '').split('\n')) { let line = ''; for (const w of para.split(' ')) { const t = line ? line + ' ' + w : w; if (x.measureText(t).width > maxW && line) { x.fillText(line, X, y); y += lh; line = w; } else line = t; } x.fillText(line, X, y); y += lh; } }
    let seg = 0;
    cv.addEventListener('pointerdown', e => { seg++; const r = cv.getBoundingClientRect(); P.ink.push({ x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now(), s: seg }); P.down = e.pointerId; P.dx = e.clientX; });
    P.mv = e => { if (P.down !== e.pointerId) return; const r = cv.getBoundingClientRect(); P.ink.push({ x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now(), s: seg }); };
    P.up = e => { if (P.down === e.pointerId) { P.down = null; if (!e.omni && Math.abs(e.clientX - P.dx) > 120) go(e.clientX < P.dx ? 1 : -1); } };
    window.addEventListener('pointermove', P.mv); window.addEventListener('pointerup', P.up);
    P.keys = e => { if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') go(1); if (e.key === 'ArrowLeft' || e.key === 'PageUp') go(-1); };
    window.addEventListener('keydown', P.keys);
    draw();
  }
  let z0 = 1;
  O.reg({ id: 'present', order: 7, name: 'Presentador', short: 'Presentar', icon: '🎤', color: ['#facc15', '#34d399'], hands: true, desc: 'Expón sin control remoto: desliza para avanzar, pellizca para el láser y haz zoom con dos manos.', mount,
    unmount: () => { if (!P) return; cancelAnimationFrame(P.raf); window.removeEventListener('pointermove', P.mv); window.removeEventListener('pointerup', P.up); window.removeEventListener('keydown', P.keys); P.show = false; },
    onGesture: g => {
      if (!P) return false;
      if (g.type === 'swipe' && (g.dir === 'left' || g.dir === 'right')) { P.go(g.dir === 'left' ? 1 : -1); return true; }
      if (g.type === 'two') { if (g.phase === 'start') z0 = P.zoom; else if (g.phase === 'move') P.zoom = O.clamp(z0 * g.scale, 1, 4); return true; }
      if (g.type === 'palmhold' && P.show) { P.show = false; P.tb.style.display = ''; return true; }
      return false;
    } });
})();
