/* EISENKU OMNI · Fotomatón AR: filtros y efectos que salen de tus manos; foto con 👍 y video corto */
(() => {
  'use strict';
  const O = window.Omni, h = O.h;
  const FILTERS = [['none', 'Normal'], ['grayscale(1) contrast(1.15)', 'B/N'], ['sepia(.7) saturate(1.3)', 'Retro'], ['saturate(1.8) contrast(1.1)', 'Vivo'], ['hue-rotate(200deg) saturate(1.6)', 'Neón'], ['saturate(.8) hue-rotate(-15deg) brightness(1.08)', 'Frío'], ['contrast(1.4) brightness(.92)', 'Drama']];
  const FX = [['spark', '✨ Chispas'], ['fire', '🔥 Fuego'], ['heart', '💖 Corazones'], ['bolt', '⚡ Rayos'], ['trail', '🌈 Estela'], ['none', 'Sin efecto']];
  let F = null;
  function mount(box) {
    F = { filter: 'none', fx: 'spark', parts: [], trails: [[], []], own: null, raf: 0, count: 0 };
    const cv = h('canvas', { class: 'stage', width: 1280, height: 720 }), x = cv.getContext('2d');
    F.cv = cv;
    const fb = FILTERS.map(([f, n]) => O.btn(n, () => { F.filter = f; fb.forEach(b => b.classList.toggle('on', b === fb[FILTERS.findIndex(q => q[0] === f)])); }, f === 'none' ? 'on' : ''));
    const xb = FX.map(([f, n]) => O.btn(n, () => { F.fx = f; xb.forEach((b, i) => b.classList.toggle('on', FX[i][0] === f)); }, f === 'spark' ? 'on' : ''));
    const recB = O.btn('🎥 Video 6 s', rec);
    const tb = h('div', { class: 'tb' }, ...xb, h('span', { class: 'sep' }), ...fb, h('span', { style: { flex: 1 } }), recB, O.btn('📸 Foto', () => shoot(), 'pri'));
    const msg = h('div', { class: 'empty' }, h('div', null, h('b', null, '📷 Fotomatón AR'), 'Activa las manos para ver efectos saliendo de tus dedos. Haz 👍 para una foto con cuenta regresiva.'));
    box.append(h('div', { style: { position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column' } }, tb, h('div', { style: { flex: 1, position: 'relative', background: '#000' } }, cv, msg)));
    F.msg = msg;
    const fit = () => { const r = cv.getBoundingClientRect(); if (r.width) { cv.width = Math.round(r.width * Math.min(1.5, devicePixelRatio || 1)); cv.height = Math.round(r.height * Math.min(1.5, devicePixelRatio || 1)); } };
    F.ro = new ResizeObserver(fit); F.ro.observe(cv);
    camera();
    const loop = () => { draw(x); F.raf = requestAnimationFrame(loop); };
    loop();
    F.onH = e => { if (e.detail.on) camera(); };
    document.addEventListener('omni-hands', F.onH);
  }
  async function camera() {
    if (O.hands.on && O.hands.video) { stopOwn(); F.video = O.hands.video; F.msg.style.display = 'none'; return; }
    if (F.own) return;
    try {
      F.own = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
      const v = document.createElement('video'); v.playsInline = true; v.muted = true; v.srcObject = F.own; await v.play(); F.video = v;
      F.msg.querySelector('div').lastChild.textContent = 'Toca «Manos» arriba para que los efectos salgan de tus dedos. 📸 Foto o 🎥 Video cuando quieras.';
      setTimeout(() => { if (F && F.msg) F.msg.style.display = 'none'; }, 3500);
    } catch (e) { F.msg.querySelector('div').lastChild.textContent = 'No se pudo usar la cámara: ' + (e.message || e); }
  }
  function stopOwn() { if (F && F.own) { F.own.getTracks().forEach(t => t.stop()); F.own = null; } }
  function draw(x) {
    const cv = F.cv, W = cv.width, H = cv.height, v = F.video;
    x.save(); x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
    let map = null;
    if (v && v.readyState >= 2 && v.videoWidth) {
      const s = Math.max(W / v.videoWidth, H / v.videoHeight), w = v.videoWidth * s, hh = v.videoHeight * s, ox = (W - w) / 2, oy = (H - hh) / 2;
      x.filter = F.filter;
      x.translate(W, 0); x.scale(-1, 1);   // espejo, como un espejo de verdad
      x.drawImage(v, W - ox - w, oy, w, hh);
      x.setTransform(1, 0, 0, 1, 0, 0); x.filter = 'none';
      map = p => ({ x: ox + p.x * w, y: oy + p.y * hh });
    }
    x.restore();
    if (map && O.hands.on) effects(x, map, W, H);
    // partículas
    const now = performance.now();
    F.parts = F.parts.filter(p => now - p.t < p.life);
    for (const p of F.parts) {
      const k = (now - p.t) / p.life; p.x += p.vx; p.y += p.vy; p.vy += p.g;
      x.globalAlpha = 1 - k;
      if (p.e) { x.font = `${p.s}px serif`; x.fillText(p.e, p.x, p.y); }
      else { x.fillStyle = p.c; x.shadowColor = p.c; x.shadowBlur = 14; x.beginPath(); x.arc(p.x, p.y, p.s * (1 - k * 0.6), 0, 7); x.fill(); x.shadowBlur = 0; }
    }
    x.globalAlpha = 1;
    if (F.count) { x.fillStyle = '#ffffffee'; x.font = `800 ${Math.round(H * 0.3)}px Sora, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(F.count, W / 2, H / 2); x.textAlign = 'start'; x.textBaseline = 'alphabetic'; }
    if (F.flash) { x.fillStyle = `rgba(255,255,255,${F.flash})`; x.fillRect(0, 0, W, H); F.flash = Math.max(0, F.flash - 0.08); }
    if (F.recT) { x.fillStyle = '#ef4444'; x.beginPath(); x.arc(30, 30, 11, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = '700 20px sans-serif'; x.fillText('REC ' + Math.ceil((F.recT - now) / 1000), 50, 37); }
  }
  const rnd = (a, b) => a + Math.random() * (b - a);
  function effects(x, map, W, H) {
    const hs = O.hands.list, now = performance.now(), sc = W / 1280;
    hs.forEach((s, i) => {
      const tip = map(s.lm[8]), palm = map(s.lm[9]);
      if (F.fx === 'spark') for (const k of [4, 8, 12, 16, 20]) { const p = map(s.lm[k]); if (Math.random() < 0.5) F.parts.push({ x: p.x, y: p.y, vx: rnd(-2, 2) * sc, vy: rnd(-3, 0) * sc, g: 0.08 * sc, s: rnd(2, 5) * sc, c: ['#fff', '#facc15', '#f472b6', '#34d399'][Math.floor(Math.random() * 4)], t: now, life: 700 }); }
      if (F.fx === 'fire') for (let k = 0; k < 4; k++) F.parts.push({ x: palm.x + rnd(-30, 30) * sc, y: palm.y + rnd(-20, 20) * sc, vx: rnd(-1, 1) * sc, vy: rnd(-6, -2.5) * sc, g: -0.02 * sc, s: rnd(6, 14) * sc, c: ['#f97316', '#facc15', '#ef4444'][k % 3], t: now, life: 650 });
      if (F.fx === 'heart' && (s.pinch || Math.random() < 0.08)) F.parts.push({ x: tip.x, y: tip.y, vx: rnd(-1.5, 1.5) * sc, vy: rnd(-4, -1.5) * sc, g: -0.01, s: rnd(26, 46) * sc, e: ['💖', '💗', '💕', '✨'][Math.floor(Math.random() * 4)], t: now, life: 1500 });
      if (F.fx === 'trail') { const tr = F.trails[i] || (F.trails[i] = []); tr.push({ ...tip, t: now }); while (tr.length && now - tr[0].t > 600) tr.shift(); x.lineCap = 'round'; for (let j = 1; j < tr.length; j++) { x.strokeStyle = `hsl(${(j * 12 + now / 6) % 360} 90% 60%)`; x.lineWidth = (6 + j * 0.5) * sc; x.beginPath(); x.moveTo(tr[j - 1].x, tr[j - 1].y); x.lineTo(tr[j].x, tr[j].y); x.stroke(); } }
    });
    if (F.fx === 'bolt' && hs.length === 2) {
      const a = map(hs[0].lm[8]), b = map(hs[1].lm[8]);
      x.save(); x.strokeStyle = '#a5f3fc'; x.shadowColor = '#22d3ee'; x.shadowBlur = 24; x.lineWidth = 4 * sc;
      for (let n = 0; n < 2; n++) { x.beginPath(); x.moveTo(a.x, a.y); for (let k = 1; k < 12; k++) { const t = k / 12; x.lineTo(a.x + (b.x - a.x) * t + rnd(-22, 22) * sc, a.y + (b.y - a.y) * t + rnd(-22, 22) * sc); } x.lineTo(b.x, b.y); x.stroke(); }
      x.restore();
    } else if (F.fx === 'bolt' && hs.length === 1) { const p = map(hs[0].lm[8]); x.fillStyle = '#ffffffaa'; x.font = `700 ${18 * sc}px sans-serif`; x.fillText('Levanta la otra mano ⚡', p.x + 20, p.y); }
  }
  async function shoot() {
    for (const n of [3, 2, 1]) { F.count = n; beep(660); await new Promise(r => setTimeout(r, 750)); if (!F) return; }
    F.count = 0; beep(1320); F.flash = 1;
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    F.cv.toBlob(b => O.save(b, `OMNI_foto_${O.stamp()}.png`), 'image/png');
  }
  async function rec() {
    if (F.recT || !window.MediaRecorder) return;
    const mime = ['video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m));
    const r = new MediaRecorder(F.cv.captureStream(30), { mimeType: mime, videoBitsPerSecond: 6e6 }), ch = [];
    r.ondataavailable = e => e.data.size && ch.push(e.data);
    r.onstop = () => { const type = mime.split(';')[0]; O.save(new Blob(ch, { type }), `OMNI_clip_${O.stamp()}.${type.includes('mp4') ? 'mp4' : 'webm'}`); };
    F.recT = performance.now() + 6000; r.start(250);
    setTimeout(() => { r.stop(); if (F) F.recT = 0; }, 6000);
  }
  function beep(f) { const ac = O.actx(); if (!ac || ac.state !== 'running') return; const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0.2, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.18); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.2); }
  O.reg({ id: 'photo', order: 5, name: 'Fotomatón AR', short: 'Fotos', icon: '📸', color: ['#facc15', '#f472b6'], hands: true, desc: 'Chispas, fuego, corazones y rayos que salen de tus manos. Haz 👍 para tomarte una foto.', mount,
    unmount: () => { if (!F) return; cancelAnimationFrame(F.raf); F.ro.disconnect(); stopOwn(); document.removeEventListener('omni-hands', F.onH); F = null; },
    onGesture: g => { if (!F) return false; if (g.type === 'thumb') { shoot(); return true; } if (g.type === 'swipe' && (g.dir === 'left' || g.dir === 'right')) { const i = FX.findIndex(q => q[0] === F.fx), n = FX[(i + (g.dir === 'right' ? 1 : FX.length - 1)) % FX.length]; F.fx = n[0]; O.toast(n[1], 900); return true; } return false; } });
})();
