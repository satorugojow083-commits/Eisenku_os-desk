/* EISENKU OMNI · Estudio de video: línea de tiempo, recortes, textos animados, filtros, transiciones, música y exportación */
(() => {
  'use strict';
  const O = window.Omni, h = O.h;
  const RAT = { '16:9': [1280, 720], '9:16': [720, 1280], '1:1': [960, 960] };
  const FILTERS = [['none', 'Normal'], ['grayscale(1) contrast(1.1)', 'B/N'], ['sepia(.7) saturate(1.2) contrast(1.05)', 'Retro'], ['saturate(1.7) contrast(1.08)', 'Vivo'], ['hue-rotate(190deg) saturate(1.5) contrast(1.1)', 'Neón'], ['brightness(1.06) saturate(1.1) sepia(.22)', 'Cálido'], ['saturate(.9) hue-rotate(-14deg) brightness(1.05)', 'Frío'], ['contrast(1.35) brightness(.9) saturate(1.1)', 'Drama']];
  const TRS = [['none', 'Corte'], ['fade', 'Fundido'], ['slide', 'Deslizar'], ['zoom', 'Zoom'], ['flash', 'Destello']];
  const ANIMS = [['pop', 'Rebote'], ['fade', 'Aparecer'], ['type', 'Máquina'], ['slide', 'Subir']];
  const COLORS = ['#ffffff', '#ffe066', '#f472b6', '#34d399', '#60a5fa', '#a78bfa', '#fb923c', '#111111'];
  const TR_LEN = 0.6;
  let S = null;   // el proyecto vive mientras OMNI está abierto, aunque vuelvas al inicio

  function state() {
    if (S) return S;
    S = { media: new Map(), proj: { ratio: '16:9', clips: [], texts: [], music: null, vol: 1 }, sel: null, t: 0, playing: false, pps: 70, total: 0 };
    return S;
  }
  const P = () => S.proj;
  function layout() { let t = 0; for (const c of P().clips) { c.start = t; c.len = Math.max(0.05, (c.out - c.in) / c.speed); t += c.len; } S.total = t; return t; }
  const clipAt = t => { const cs = P().clips; for (const c of cs) if (t < c.start + c.len) return c; return cs[cs.length - 1] || null; };
  const fmt = O.fmt;

  /* ---------- audio ---------- */
  function master() {
    const ac = O.actx(); if (!ac) return null;
    if (!S.master || S.master.context !== ac) { S.master = ac.createGain(); S.master.connect(ac.destination); }
    S.master.gain.value = P().vol;
    return S.master;
  }
  function route(el) {
    const m = master(); if (!m || el._g) return;
    try { const ac = O.actx(); el._src = ac.createMediaElementSource(el); el._g = ac.createGain(); el._src.connect(el._g); el._g.connect(m); } catch (e) { console.warn(e); }
  }

  /* ---------- medios ---------- */
  async function importFiles(files) {
    let n = 0;
    for (const f of files) {
      const kind = f.type.startsWith('video') ? 'video' : f.type.startsWith('image') ? 'image' : f.type.startsWith('audio') ? 'audio' : '';
      if (!kind) continue;
      const url = URL.createObjectURL(f), id = O.uid();
      const m = { id, name: f.name, kind, url, dur: 3, thumb: '' };
      try {
        if (kind === 'image') { const im = new Image(); im.src = url; await im.decode(); m.el = im; m.w = im.naturalWidth; m.h = im.naturalHeight; m.thumb = thumbOf(im, m.w, m.h); }
        else {
          const el = document.createElement(kind === 'video' ? 'video' : 'audio');
          el.preload = 'auto'; el.playsInline = true; el.src = url; el.crossOrigin = 'anonymous';
          await new Promise((ok, no) => { el.onloadedmetadata = ok; el.onerror = () => no(new Error('formato no compatible')); });
          m.el = el; m.dur = isFinite(el.duration) ? el.duration : 10;
          if (kind === 'video') {
            m.w = el.videoWidth; m.h = el.videoHeight;
            el.currentTime = Math.min(0.3, m.dur / 2);
            await new Promise(ok => { el.onseeked = ok; setTimeout(ok, 1500); });
            m.thumb = thumbOf(el, m.w, m.h);
          }
          route(el);
        }
      } catch (e) { O.toast('No se pudo abrir ' + f.name + ': ' + e.message); continue; }
      S.media.set(id, m); n++;
      if (kind === 'audio') P().music = { mid: id, offset: 0, vol: 0.8 };
      else P().clips.push({ id: O.uid(), mid: id, kind, in: 0, out: kind === 'image' ? 3 : m.dur, speed: 1, filter: 'none', tr: P().clips.length ? 'fade' : 'none', fit: 'cover', vol: 1 });
    }
    layout(); renderAll(); seek(S.t);
    if (n) O.toast(n === 1 ? 'Agregado a la línea de tiempo' : n + ' archivos agregados');
  }
  function thumbOf(src, w, hh) { const c = document.createElement('canvas'); c.width = 160; c.height = 90; const x = c.getContext('2d'); drawFit(x, src, w, hh, 160, 90, 'cover'); return c.toDataURL('image/jpeg', 0.7); }
  function drawFit(x, src, sw, sh, W, H, fit) {
    if (!sw || !sh) return;
    const s = fit === 'contain' ? Math.min(W / sw, H / sh) : Math.max(W / sw, H / sh);
    const w = sw * s, hh = sh * s;
    x.drawImage(src, (W - w) / 2, (H - hh) / 2, w, hh);
  }

  /* ---------- dibujo ---------- */
  function canvasSize() { return RAT[P().ratio] || RAT['16:9']; }
  function ensureCanvas() {
    const [W, H] = canvasSize();
    if (S.cv.width !== W || S.cv.height !== H) { S.cv.width = W; S.cv.height = H; S.layer.width = W; S.layer.height = H; S.last.width = W; S.last.height = H; }
  }
  function draw(t) {
    ensureCanvas();
    const x = S.ctx, W = S.cv.width, H = S.cv.height, lx = S.lctx;
    const c = clipAt(t);
    lx.save(); lx.fillStyle = '#000'; lx.fillRect(0, 0, W, H);
    if (c) {
      const m = S.media.get(c.mid);
      if (m && m.el && (m.kind === 'image' || m.el.readyState >= 2)) {
        lx.filter = c.filter || 'none';
        if (c.fit === 'contain') { lx.save(); lx.filter = 'blur(28px) brightness(.55)'; drawFit(lx, m.el, m.w, m.h, W, H, 'cover'); lx.restore(); lx.filter = c.filter || 'none'; }
        const k = m.kind === 'image' ? 1 + 0.06 * ((t - c.start) / c.len) : 1;   // zoom lento tipo «Ken Burns» en fotos
        if (k !== 1) { lx.translate(W / 2, H / 2); lx.scale(k, k); lx.translate(-W / 2, -H / 2); }
        drawFit(lx, m.el, m.w, m.h, W, H, c.fit);
      }
    }
    lx.restore();
    // transición desde el último cuadro del clip anterior
    x.save();
    const into = c ? t - c.start : 99;
    if (c && c.tr !== 'none' && into < TR_LEN && S.fromId && S.fromId !== c.id) {
      const p = Math.min(1, into / TR_LEN), e = p * p * (3 - 2 * p);
      x.drawImage(S.last, 0, 0);
      if (c.tr === 'fade') { x.globalAlpha = e; x.drawImage(S.layer, 0, 0); }
      else if (c.tr === 'slide') { x.drawImage(S.layer, (1 - e) * W, 0); }
      else if (c.tr === 'zoom') { const s = 0.6 + 0.4 * e; x.globalAlpha = e; x.translate(W / 2, H / 2); x.scale(s, s); x.drawImage(S.layer, -W / 2, -H / 2); }
      else if (c.tr === 'flash') { x.drawImage(S.layer, 0, 0); x.globalAlpha = 1 - e; x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); }
      else x.drawImage(S.layer, 0, 0);
    } else {
      x.drawImage(S.layer, 0, 0);
      if (c) { S.lastCtx.drawImage(S.layer, 0, 0); S.fromId = c.id; }
    }
    x.restore();
    for (const tx of P().texts) if (t >= tx.start && t < tx.start + tx.dur) drawText(x, tx, t - tx.start, W, H);
    if (!c) { x.fillStyle = '#ffffff55'; x.font = `700 ${Math.round(H * 0.045)}px Sora, sans-serif`; x.textAlign = 'center'; x.fillText('Importa videos o fotos para empezar', W / 2, H / 2); }
  }
  function drawText(x, tx, lt, W, H) {
    const size = Math.round(tx.size * Math.min(W, H));
    let a = 1, sc = 1, dy = 0, str = tx.text;
    const inP = Math.min(1, lt / 0.45), out = Math.min(1, (tx.dur - lt) / 0.3);
    if (tx.anim === 'pop') { const p = inP; sc = p < 1 ? 0.4 + 0.6 * (1 + 1.6 * Math.pow(p - 1, 3) + 0.6 * Math.pow(p - 1, 2)) : 1; a = Math.min(1, p * 2); }
    else if (tx.anim === 'fade') a = inP;
    else if (tx.anim === 'slide') { a = inP; dy = (1 - inP) * size * 1.2; }
    else if (tx.anim === 'type') str = tx.text.slice(0, Math.ceil(tx.text.length * Math.min(1, lt / Math.max(0.5, tx.text.length * 0.06))));
    a *= Math.max(0, out);
    x.save();
    x.globalAlpha = Math.max(0, Math.min(1, a));
    x.translate(tx.x * W, tx.y * H + dy); x.scale(sc, sc);
    x.font = `800 ${size}px Sora, ui-sans-serif, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
    const lines = str.split('\n'), lh = size * 1.15, top = -(lines.length - 1) * lh / 2;
    if (tx.bg) { const w = Math.max(...lines.map(l => x.measureText(l).width)) + size; x.fillStyle = '#000000aa'; roundRect(x, -w / 2, top - lh / 2 - size * 0.1, w, lh * lines.length + size * 0.2, size * 0.3); x.fill(); }
    lines.forEach((l, i) => {
      x.lineJoin = 'round'; x.lineWidth = Math.max(3, size * 0.12); x.strokeStyle = tx.color === '#111111' ? '#ffffffcc' : '#000000cc';
      x.strokeText(l, 0, top + i * lh); x.fillStyle = tx.color; x.fillText(l, 0, top + i * lh);
    });
    x.restore();
  }
  function roundRect(x, X, Y, w, hh, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + hh, r); x.arcTo(X + w, Y + hh, X, Y + hh, r); x.arcTo(X, Y + hh, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }

  /* ---------- reproducción ---------- */
  function videoFor(c) { const m = c && S.media.get(c.mid); return m && m.kind === 'video' ? m.el : null; }
  function pauseOthers(keep) { for (const m of S.media.values()) if (m.el && m.el !== keep && m.kind !== 'image' && !m.el.paused) m.el.pause(); }
  function syncMusic(force) {
    const mu = P().music, m = mu && S.media.get(mu.mid);
    if (!m) return;
    const lt = S.t - mu.offset;
    if (m.el._g) m.el._g.gain.value = mu.vol;
    if (S.playing && lt >= 0 && lt < m.dur) { if (force || Math.abs(m.el.currentTime - lt) > 0.35) m.el.currentTime = lt; if (m.el.paused) m.el.play().catch(() => { /* sin permiso */ }); }
    else if (!m.el.paused) m.el.pause();
  }
  function play() {
    if (!P().clips.length) return O.toast('Primero importa un video o una foto');
    master();
    if (S.t >= S.total - 0.05) S.t = 0;
    S.playing = true; S.t0 = performance.now(); S.ts = S.t; S.cur = null;
    syncMusic(true); loop(); paintPlay();
  }
  function pause() {
    S.playing = false; cancelAnimationFrame(S.raf);
    pauseOthers(null); syncMusic(); paintPlay();
    if (S.onEnd) { const f = S.onEnd; S.onEnd = null; f(); }
  }
  function loop() {
    if (!S.playing) return;
    const now = performance.now();
    const c = clipAt(S.t), v = videoFor(c);
    if (c !== S.cur) {   // cambio de clip
      S.cur = c; pauseOthers(v);
      if (v) { v.currentTime = c.in + Math.max(0, S.t - c.start) * c.speed; v.playbackRate = c.speed; if (v._g) v._g.gain.value = c.vol; v.play().catch(() => { /* sin permiso */ }); }
      S.t0 = now; S.ts = S.t;
    }
    if (v && !v.paused && v.readyState >= 2 && !v.seeking) {   // el video manda el reloj
      S.t = c.start + (v.currentTime - c.in) / c.speed;
      if (v.currentTime >= c.out - 0.04 || v.ended) S.t = c.start + c.len + 0.001;
      S.t0 = now; S.ts = S.t;
    } else S.t = S.ts + (now - S.t0) / 1000;
    if (S.t >= S.total) { S.t = S.total; draw(Math.max(0, S.total - 0.001)); playhead(); pause(); return; }
    draw(S.t); playhead(); syncMusic();
    S.raf = requestAnimationFrame(loop);
  }
  function seek(t) {
    S.t = O.clamp(t, 0, S.total);
    const c = clipAt(S.t), v = videoFor(c);
    if (S.playing) { S.cur = null; S.ts = S.t; S.t0 = performance.now(); return; }
    if (v) {
      const lt = c.in + (S.t - c.start) * c.speed;
      const go = () => { v.currentTime = Math.min(lt, (v.duration || lt) - 0.02); };
      v.onseeked = () => { draw(S.t); if (S.seekNext != null) { const n = S.seekNext; S.seekNext = null; seek(n); } };
      if (v.seeking) S.seekNext = S.t; else go();
    }
    draw(S.t); playhead();
  }

  /* ---------- exportar ---------- */
  async function exportVideo() {
    if (!P().clips.length) return O.toast('No hay nada que exportar todavía');
    if (!window.MediaRecorder || !S.cv.captureStream) return O.toast('Este dispositivo no puede grabar video');
    const ac = O.actx();
    if (ac && ac.state !== 'running') { try { await ac.resume(); } catch { /* sigue sin audio */ } }
    const mime = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m));
    if (!mime) return O.toast('No hay un formato de video disponible');
    pause(); S.t = 0; draw(0);
    const vs = S.cv.captureStream(30), tracks = [...vs.getVideoTracks()];
    let dest = null;
    if (ac && ac.state === 'running') { dest = ac.createMediaStreamDestination(); master().connect(dest); tracks.push(...dest.stream.getAudioTracks()); }
    const rec = new MediaRecorder(new MediaStream(tracks), { mimeType: mime, videoBitsPerSecond: 8e6, audioBitsPerSecond: 160000 });
    const chunks = [];
    rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
    const stopped = new Promise(r => { rec.onstop = r; });
    const bar = h('div', { style: { height: '8px', borderRadius: '8px', background: 'var(--grad)', width: '0%' } });
    let cancel = false;
    const ov = h('div', { class: 'dlg' }, h('div', null, h('h3', null, '🎬 Exportando tu video'), h('p', null, 'Se graba en tiempo real con su audio. Deja OMNI abierto.'),
      h('div', { style: { height: '8px', borderRadius: '8px', background: '#ffffff1a', marginBottom: '14px' } }, bar), h('div', { class: 'row' }, O.btn('Cancelar', () => { cancel = true; pause(); }))));
    document.body.append(ov);
    S.exporting = true;
    const prog = setInterval(() => { bar.style.width = (100 * S.t / (S.total || 1)).toFixed(1) + '%'; }, 200);
    rec.start(250);
    await new Promise(res => { S.onEnd = res; play(); });
    await new Promise(r => setTimeout(r, 250));
    rec.stop(); await stopped;
    clearInterval(prog); ov.remove(); S.exporting = false;
    if (dest) try { master().disconnect(dest); } catch { /* ignorar */ }
    vs.getTracks().forEach(t => t.stop());
    if (cancel) return O.toast('Exportación cancelada');
    const type = mime.split(';')[0];
    await O.save(new Blob(chunks, { type }), `OMNI_video_${O.stamp()}.${type.includes('mp4') ? 'mp4' : 'webm'}`);
  }

  /* ---------- edición ---------- */
  function selected() { const s = S.sel; if (!s) return null; const arr = s.type === 'clip' ? P().clips : s.type === 'text' ? P().texts : null; return arr ? arr.find(x => x.id === s.id) : s.type === 'music' ? P().music : null; }
  function select(type, id) { S.sel = type ? { type, id } : null; renderTimeline(); renderInspector(); }
  function split() {
    const c = clipAt(S.t); if (!c) return;
    const lt = c.in + (S.t - c.start) * c.speed;
    if (lt - c.in < 0.15 || c.out - lt < 0.15) return O.toast('Mueve la aguja más adentro del clip');
    const i = P().clips.indexOf(c), b = Object.assign({}, c, { id: O.uid(), in: lt, tr: 'none' });
    c.out = lt; P().clips.splice(i + 1, 0, b); layout(); select('clip', b.id); O.toast('Clip dividido ✂️');
  }
  function del() {
    const s = S.sel; if (!s) return;
    if (s.type === 'clip') P().clips = P().clips.filter(c => c.id !== s.id);
    if (s.type === 'text') P().texts = P().texts.filter(c => c.id !== s.id);
    if (s.type === 'music') P().music = null;
    S.sel = null; layout(); renderAll(); seek(S.t);
  }
  function dup() {
    const o = selected(); if (!o || !S.sel || S.sel.type === 'music') return;
    const c = Object.assign({}, o, { id: O.uid() });
    if (S.sel.type === 'clip') P().clips.splice(P().clips.indexOf(o) + 1, 0, c); else { c.start = o.start + o.dur; P().texts.push(c); }
    layout(); select(S.sel.type, c.id); seek(S.t);
  }
  async function addText() {
    const v = await O.dialog({ title: 'Nuevo texto', input: { value: '', placeholder: 'Escribe tu texto', multiline: true }, buttons: [{ label: 'Cancelar', value: null }, { label: 'Agregar', value: true, pri: true }] });
    if (!v || !v.trim()) return;
    const tx = { id: O.uid(), text: v.trim(), start: S.t, dur: 3, x: 0.5, y: P().ratio === '9:16' ? 0.7 : 0.78, size: 0.085, color: '#ffffff', anim: 'pop', bg: false };
    P().texts.push(tx); select('text', tx.id); seek(S.t);
  }

  /* ---------- interfaz ---------- */
  function mount(box) {
    state();
    const playB = O.btn('▶ Reproducir', () => (S.playing ? pause() : play()), 'pri');
    S.playB = playB;
    const tlbl = h('span', { class: 'lbl', style: { minWidth: '110px' } });
    S.tlbl = tlbl;
    const ratios = Object.keys(RAT).map(r => O.btn(r, () => { P().ratio = r; ratios.forEach(b => b.classList.toggle('on', b.textContent === r)); seek(S.t); }, P().ratio === r ? 'on' : ''));
    const tb = h('div', { class: 'tb' },
      O.btn('＋ Importar', async () => { if (navigator.userActivation && !navigator.userActivation.isActive) O.toast('Toca el botón con el dedo para elegir archivos'); importFiles(await O.pickFiles('video/*,image/*,audio/*')); }, 'pri'),
      O.btn('🅣 Texto', addText), O.btn('✂️ Dividir', split), O.btn('⧉ Duplicar', dup), O.btn('🗑 Borrar', del),
      h('span', { class: 'sep' }), ...ratios, h('span', { class: 'sep' }), playB, tlbl, h('span', { style: { flex: 1 } }),
      O.btn('⬇ Exportar', exportVideo, 'pri'));
    S.cv = h('canvas', { class: 'vcv', style: { maxWidth: '100%', maxHeight: '100%', borderRadius: '10px', boxShadow: '0 20px 50px -20px #000', touchAction: 'none', background: '#000' } });
    S.ctx = S.cv.getContext('2d');
    S.layer = document.createElement('canvas'); S.lctx = S.layer.getContext('2d');
    S.last = document.createElement('canvas'); S.lastCtx = S.last.getContext('2d');
    const stage = h('div', { style: { flex: 1, minWidth: 0, display: 'grid', placeItems: 'center', padding: '12px', background: 'radial-gradient(60% 60% at 50% 40%, #1d1a28, #0b0a10)' } }, S.cv);
    S.insp = h('div', { style: { width: '310px', flex: 'none', overflow: 'auto', padding: '14px', borderLeft: '1px solid var(--line)', background: 'var(--bg2)' } });
    S.tl = h('div', { style: { height: '214px', flex: 'none', borderTop: '1px solid var(--line)', background: '#0e0c14', overflowX: 'auto', overflowY: 'hidden', position: 'relative', touchAction: 'none' } });
    const root = h('div', { style: { position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column' } }, tb,
      h('div', { style: { flex: 1, minHeight: 0, display: 'flex' } }, stage, S.insp), S.tl);
    box.append(root);
    if (innerWidth < 760) S.insp.style.width = '230px';
    textDrag();
    S.keys = e => {
      if (/INPUT|TEXTAREA/.test(document.activeElement && document.activeElement.tagName)) return;
      if (e.code === 'Space') { e.preventDefault(); S.playing ? pause() : play(); }
      else if (e.key === 'Delete' || e.key === 'Backspace') del();
      else if (e.key === 's') split();
      else if (e.key === 'ArrowRight') seek(S.t + 1); else if (e.key === 'ArrowLeft') seek(S.t - 1);
    };
    window.addEventListener('keydown', S.keys);
    layout(); renderAll(); seek(S.t);
  }
  function unmount() { pause(); window.removeEventListener('keydown', S.keys); }
  function paintPlay() { if (S.playB) S.playB.textContent = S.playing ? '⏸ Pausa' : '▶ Reproducir'; }
  function renderAll() { renderTimeline(); renderInspector(); }

  function playhead() {
    if (S.tlbl) S.tlbl.textContent = fmt(S.t) + ' / ' + fmt(S.total);
    if (S.ph) { S.ph.style.transform = `translateX(${S.t * S.pps}px)`; if (S.playing) { const x = S.t * S.pps, tl = S.tl; if (x > tl.scrollLeft + tl.clientWidth - 80 || x < tl.scrollLeft) tl.scrollLeft = x - 80; } }
  }

  function renderTimeline() {
    const tl = S.tl; if (!tl) return;
    const pps = S.pps, W = Math.max(tl.clientWidth || 800, (S.total + 8) * pps);
    tl.innerHTML = '';
    const inner = h('div', { style: { position: 'relative', width: W + 'px', height: '100%' } });
    // regla
    const ruler = h('div', { style: { position: 'absolute', left: 0, right: 0, top: 0, height: '26px', borderBottom: '1px solid var(--line)', cursor: 'pointer' } });
    const step = pps > 110 ? 1 : pps > 40 ? 2 : 5;
    for (let s = 0; s * pps < W; s += step) ruler.append(h('span', { style: { position: 'absolute', left: s * pps + 'px', top: '5px', fontSize: '10px', color: 'var(--dim)', borderLeft: '1px solid #ffffff22', paddingLeft: '4px' } }, fmt(s).replace(/\.\d$/, '')));
    drag(ruler, e => seek((e.clientX - inner.getBoundingClientRect().left) / pps), e => seek((e.clientX - inner.getBoundingClientRect().left) / pps));
    inner.append(ruler);
    const lane = (top, hh, label) => { const l = h('div', { style: { position: 'absolute', left: 0, right: 0, top: top + 'px', height: hh + 'px' } }); l.append(h('span', { style: { position: 'sticky', left: '4px', zIndex: 3, fontSize: '10px', fontWeight: 800, color: 'var(--dim)' } }, label)); inner.append(l); return l; };
    const vl = lane(32, 84, ''), tlane = lane(122, 40, ''), al = lane(168, 38, '');
    // clips
    for (const c of P().clips) {
      const m = S.media.get(c.mid), on = S.sel && S.sel.id === c.id;
      const el = h('div', { 'data-hand': '', style: { position: 'absolute', left: c.start * pps + 'px', top: 0, width: Math.max(10, c.len * pps - 3) + 'px', height: '84px', borderRadius: '10px', overflow: 'hidden', border: on ? '2px solid #f472b6' : '1px solid #ffffff2a', background: `#222 url(${m ? m.thumb : ''}) left/auto 100% repeat-x`, boxShadow: on ? '0 0 0 3px #f472b644' : 'none' } },
        h('span', { style: { position: 'absolute', left: '6px', bottom: '5px', fontSize: '11px', fontWeight: 800, textShadow: '0 1px 3px #000', whiteSpace: 'nowrap' } }, (c.kind === 'image' ? '🖼 ' : '🎞 ') + fmt(c.len) + (c.speed !== 1 ? ' · ' + c.speed + '×' : '') + (c.filter !== 'none' ? ' · 🎨' : '')),
        c.tr !== 'none' ? h('span', { style: { position: 'absolute', left: '4px', top: '4px', fontSize: '10px', background: '#000a', padding: '1px 5px', borderRadius: '6px' } }, '⟡ ' + (TRS.find(t => t[0] === c.tr) || [0, ''])[1]) : null);
      if (on) { el.append(h('div', { 'data-trim': 'l', style: handleCss('left') }), h('div', { 'data-trim': 'r', style: handleCss('right') })); }
      clipDrag(el, c);
      vl.append(el);
    }
    for (const tx of P().texts) {
      const on = S.sel && S.sel.id === tx.id;
      const el = h('div', { 'data-hand': '', style: { position: 'absolute', left: tx.start * pps + 'px', top: 0, width: Math.max(16, tx.dur * pps - 2) + 'px', height: '36px', borderRadius: '9px', background: on ? '#a78bfa' : '#a78bfa66', color: '#0b0a10', fontWeight: 800, fontSize: '12px', padding: '9px 8px', overflow: 'hidden', whiteSpace: 'nowrap', border: on ? '2px solid #fff' : 'none' } }, '🅣 ' + tx.text.replace(/\n/g, ' '));
      if (on) el.append(h('div', { 'data-trim': 'r', style: handleCss('right') }));
      itemDrag(el, tx, 'text');
      tlane.append(el);
    }
    const mu = P().music;
    if (mu) {
      const m = S.media.get(mu.mid), on = S.sel && S.sel.type === 'music';
      const el = h('div', { 'data-hand': '', style: { position: 'absolute', left: mu.offset * pps + 'px', top: 0, width: Math.max(16, (m ? m.dur : 5) * pps) + 'px', height: '34px', borderRadius: '9px', background: on ? '#34d399' : '#34d39966', color: '#0b0a10', fontWeight: 800, fontSize: '12px', padding: '8px', overflow: 'hidden', whiteSpace: 'nowrap', border: on ? '2px solid #fff' : 'none' } }, '♪ ' + (m ? m.name : 'música'));
      itemDrag(el, mu, 'music');
      al.append(el);
    } else al.append(h('span', { style: { position: 'absolute', left: '8px', top: '10px', fontSize: '11px', color: 'var(--dim)' } }, 'Importa un audio para ponerle música'));
    if (!P().clips.length) vl.append(h('div', { style: { position: 'absolute', left: '8px', top: '28px', color: 'var(--mut)', fontSize: '13px' } }, '＋ Importa videos y fotos: aparecerán aquí en orden.'));
    S.ph = h('div', { style: { position: 'absolute', top: 0, bottom: 0, left: 0, width: '2px', background: '#fff', boxShadow: '0 0 10px #fff', zIndex: 4, pointerEvents: 'none' } }, h('div', { style: { position: 'absolute', top: 0, left: '-7px', width: '16px', height: '16px', borderRadius: '50% 50% 50% 0', transform: 'rotate(-45deg)', background: '#f472b6' } }));
    inner.append(S.ph);
    tl.append(inner);
    playhead();
  }
  const handleCss = side => ({ position: 'absolute', [side]: 0, top: 0, bottom: 0, width: '18px', background: '#f472b6cc', cursor: 'ew-resize', borderRadius: side === 'left' ? '8px 0 0 8px' : '0 8px 8px 0' });

  /* arrastre genérico con eventos de puntero (dedo, ratón o manos) */
  function drag(el, down, move, up) {
    el.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation();
      const id = e.pointerId;
      down && down(e);
      const mv = ev => { if (ev.pointerId === id) move && move(ev); };
      const end = ev => { if (ev.pointerId !== id) return; window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', end); window.removeEventListener('pointercancel', end); up && up(ev); };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
    });
  }
  function clipDrag(el, c) {
    let mode = '', x0 = 0, in0 = 0, out0 = 0, moved = 0;
    drag(el, e => {
      x0 = e.clientX; in0 = c.in; out0 = c.out; moved = 0;
      mode = e.target.dataset.trim || 'move';
      if (!S.sel || S.sel.id !== c.id) { select('clip', c.id); mode = 'sel'; }
    }, e => {
      const dx = e.clientX - x0; moved = Math.max(moved, Math.abs(dx));
      const dt = dx / S.pps * c.speed, m = S.media.get(c.mid), max = c.kind === 'image' ? 600 : (m ? m.dur : out0);
      if (mode === 'l') { c.in = O.clamp(in0 + dt, 0, c.out - 0.2); layout(); renderTimeline(); seek(c.start); }
      else if (mode === 'r') { c.out = O.clamp(out0 + dt, c.in + 0.2, max); layout(); renderTimeline(); seek(c.start + c.len - 0.01); }
      else if (mode === 'move' || mode === 'sel') { el.style.transform = `translateX(${dx}px)`; el.style.zIndex = 5; el.style.opacity = 0.85; }
    }, e => {
      if ((mode === 'move' || mode === 'sel') && moved > 12) {   // reordenar
        const x = (c.start + c.len / 2) + (e.clientX - x0) / S.pps;
        const arr = P().clips.filter(o => o !== c);
        let i = arr.findIndex(o => x < o.start + o.len / 2);
        if (i < 0) i = arr.length;
        arr.splice(i, 0, c); P().clips = arr; layout(); seek(S.t);
      } else if (mode === 'move' && moved <= 12) seek(c.start + (e.clientX - el.getBoundingClientRect().left) / S.pps);
      renderAll();
    });
  }
  function itemDrag(el, it, type) {
    let x0 = 0, s0 = 0, d0 = 0, mode = '';
    drag(el, e => {
      x0 = e.clientX; mode = e.target.dataset.trim ? 'r' : 'move';
      if (type === 'text') { s0 = it.start; d0 = it.dur; } else s0 = it.offset;
      if (!S.sel || S.sel.id !== (it.id || 'music')) { S.sel = { type, id: it.id || 'music' }; renderInspector(); el.style.border = '2px solid #fff'; }
    }, e => {
      const dt = (e.clientX - x0) / S.pps;
      if (type === 'text') { if (mode === 'r') it.dur = Math.max(0.3, d0 + dt); else it.start = Math.max(0, s0 + dt); el.style.left = it.start * S.pps + 'px'; el.style.width = Math.max(16, it.dur * S.pps - 2) + 'px'; }
      else { it.offset = Math.max(0, s0 + dt); el.style.left = it.offset * S.pps + 'px'; }
      if (!S.playing) draw(S.t);
    }, () => renderAll());
  }
  /* mover textos directamente sobre el video */
  function textDrag() {
    let tx = null, ox = 0, oy = 0;
    drag(S.cv, e => {
      const r = S.cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      tx = P().texts.filter(t => S.t >= t.start && S.t < t.start + t.dur).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0] || null;
      if (tx && Math.hypot(tx.x - x, tx.y - y) > 0.25) tx = null;
      if (tx) { ox = tx.x - x; oy = tx.y - y; select('text', tx.id); } else if (!S.playing) { S.playing ? pause() : play(); }
    }, e => {
      if (!tx) return;
      const r = S.cv.getBoundingClientRect();
      tx.x = O.clamp((e.clientX - r.left) / r.width + ox, 0.05, 0.95); tx.y = O.clamp((e.clientY - r.top) / r.height + oy, 0.05, 0.95);
      if (!S.playing) draw(S.t);
    });
  }

  function renderInspector() {
    const el = S.insp; if (!el) return;
    el.innerHTML = '';
    const o = selected(), s = S.sel;
    const sec = (t, ...k) => h('div', { style: { marginBottom: '16px' } }, h('div', { class: 'lbl', style: { marginBottom: '8px' } }, t), h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '6px' } }, ...k));
    const redraw = () => { layout(); renderTimeline(); seek(S.t); };
    if (!o) {
      el.append(h('h3', { style: { margin: '0 0 6px', fontFamily: 'var(--head)' } }, 'Tu proyecto'),
        h('p', { style: { color: 'var(--mut)', fontSize: '13px', margin: '0 0 14px' } }, 'Toca un clip, texto o música para editarlo. Con las manos: ✋ palma = reproducir/pausa, 👋 desliza = adelantar o regresar, 🙌 dos manos = zoom de la línea de tiempo.'),
        sec('Volumen general', O.slider({ min: 0, max: 1.5, step: 0.05, value: P().vol, width: 250, onInput: v => { P().vol = v; if (S.master) S.master.gain.value = v; } })),
        sec('Zoom de la línea de tiempo', O.slider({ min: 15, max: 220, step: 1, value: S.pps, width: 250, onInput: v => { S.pps = v; renderTimeline(); } })),
        h('p', { class: 'lbl' }, P().clips.length + ' clips · ' + P().texts.length + ' textos · duración ' + fmt(S.total)));
      return;
    }
    if (s.type === 'clip') {
      const m = S.media.get(o.mid);
      el.append(h('h3', { style: { margin: '0 0 4px', fontFamily: 'var(--head)', fontSize: '16px', wordBreak: 'break-all' } }, (m ? m.name : 'Clip')), h('p', { class: 'lbl', style: { margin: '0 0 14px' } }, 'Dura ' + fmt(o.len) + (o.kind === 'video' ? ' · corta los bordes rosas en la línea de tiempo' : '')),
        o.kind === 'image' ? sec('Duración de la foto', O.slider({ min: 0.5, max: 15, step: 0.5, value: o.out - o.in, width: 250, onInput: v => { o.out = o.in + v; redraw(); } })) : null,
        o.kind === 'video' ? sec('Velocidad', ...[0.25, 0.5, 1, 1.5, 2, 3].map(v => O.btn(v + '×', () => { o.speed = v; redraw(); renderInspector(); }, o.speed === v ? 'on' : ''))) : null,
        sec('Filtro', ...FILTERS.map(([f, n]) => O.btn(n, () => { o.filter = f; redraw(); renderInspector(); }, o.filter === f ? 'on' : ''))),
        sec('Entrada (transición)', ...TRS.map(([f, n]) => O.btn(n, () => { o.tr = f; redraw(); renderInspector(); }, o.tr === f ? 'on' : ''))),
        sec('Encuadre', O.btn('Llenar', () => { o.fit = 'cover'; redraw(); renderInspector(); }, o.fit === 'cover' ? 'on' : ''), O.btn('Completo', () => { o.fit = 'contain'; redraw(); renderInspector(); }, o.fit === 'contain' ? 'on' : '')),
        o.kind === 'video' ? sec('Volumen del clip', O.slider({ min: 0, max: 1.5, step: 0.05, value: o.vol, width: 250, onInput: v => { o.vol = v; } })) : null,
        sec('Orden', O.btn('◀ Antes', () => move(o, -1)), O.btn('Después ▶', () => move(o, 1))),
        sec('Acciones', O.btn('✂️ Dividir', split), O.btn('⧉ Duplicar', dup), O.btn('🗑 Borrar', del)));
    } else if (s.type === 'text') {
      const ta = h('textarea', { rows: 3, style: { width: '100%', padding: '10px', borderRadius: '12px', border: '1px solid var(--line2)', background: 'var(--card)', marginBottom: '12px' }, oninput: e => { o.text = e.target.value || ' '; if (!S.playing) draw(S.t); }, onchange: () => renderTimeline() });
      ta.value = o.text;
      el.append(h('h3', { style: { margin: '0 0 10px', fontFamily: 'var(--head)', fontSize: '16px' } }, '🅣 Texto'), ta,
        sec('Tamaño', O.slider({ min: 0.03, max: 0.2, step: 0.005, value: o.size, width: 250, onInput: v => { o.size = v; if (!S.playing) draw(S.t); } })),
        sec('Color', ...COLORS.map(c => h('button', { class: 'sw' + (o.color === c ? ' on' : ''), style: { background: c }, 'aria-label': 'Color ' + c, onclick: () => { o.color = c; renderInspector(); if (!S.playing) draw(S.t); } }))),
        sec('Animación', ...ANIMS.map(([a, n]) => O.btn(n, () => { o.anim = a; renderInspector(); seek(o.start + 0.01); }, o.anim === a ? 'on' : ''))),
        sec('Fondo', O.btn(o.bg ? 'Con fondo' : 'Sin fondo', () => { o.bg = !o.bg; renderInspector(); if (!S.playing) draw(S.t); }, o.bg ? 'on' : '')),
        h('p', { class: 'lbl' }, 'Arrástralo sobre el video para moverlo. Cambia cuándo sale arrastrándolo en la línea de tiempo.'),
        sec('Acciones', O.btn('⧉ Duplicar', dup), O.btn('🗑 Borrar', del)));
    } else if (s.type === 'music') {
      el.append(h('h3', { style: { margin: '0 0 10px', fontFamily: 'var(--head)', fontSize: '16px' } }, '♪ Música'),
        sec('Volumen', O.slider({ min: 0, max: 1.5, step: 0.05, value: o.vol, width: 250, onInput: v => { o.vol = v; syncMusic(); } })),
        h('p', { class: 'lbl' }, 'Arrástrala en la línea de tiempo para que empiece antes o después.'),
        sec('Acciones', O.btn('🗑 Quitar música', del)));
    }
  }
  function move(c, d) { const a = P().clips, i = a.indexOf(c), j = O.clamp(i + d, 0, a.length - 1); if (i === j) return; a.splice(i, 1); a.splice(j, 0, c); layout(); renderAll(); seek(c.start); }

  function onGesture(g) {
    if (!S || S.exporting) return false;
    if (g.type === 'palmhold') { S.playing ? pause() : play(); return true; }
    if (g.type === 'swipe' && (g.dir === 'left' || g.dir === 'right')) {
      if (S.playing) seek(S.t + (g.dir === 'right' ? 3 : -3));
      else { const cs = P().clips, c = clipAt(S.t), i = cs.indexOf(c), n = cs[O.clamp(i + (g.dir === 'right' ? 1 : -1), 0, cs.length - 1)]; if (n) { seek(n.start + 0.01); O.toast(g.dir === 'right' ? 'Siguiente clip ▶' : '◀ Clip anterior', 900); } }
      return true;
    }
    if (g.type === 'two') {
      if (g.phase === 'start') S.pps0 = S.pps;
      else if (g.phase === 'move') { S.pps = O.clamp(S.pps0 * g.scale, 15, 260); renderTimeline(); }
      return true;
    }
    return false;
  }

  O.reg({ id: 'video', order: 1, name: 'Estudio de video', short: 'Video', icon: '🎬', color: ['#f472b6', '#a78bfa'], hands: true, desc: 'Corta, une, pon textos animados, filtros, transiciones y música. Exporta en HD.', mount, unmount, onGesture, onPause: () => S && !S.exporting && pause() });
})();
