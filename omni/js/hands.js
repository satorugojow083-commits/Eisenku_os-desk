/* EISENKU OMNI · motor de manos: cámara + MediaPipe Hands (en el dispositivo), cursores, gestos y puntero virtual */
(() => {
  'use strict';
  const O = window.Omni, $ = O.$;
  const H = O.hands = { on: false, starting: false, list: [], video: null, stream: null, fps: 0, subs: new Set() };
  H.sub = fn => { H.subs.add(fn); return () => H.subs.delete(fn); };
  const cur = $('#cur'), pip = $('#pip'), pc = pip.querySelector('canvas'), px = pc.getContext('2d');
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  /* audio compartido: Android y los navegadores solo lo encienden con un toque real */
  let actx = null;
  O.actx = () => { if (!actx) { const C = window.AudioContext || window.webkitAudioContext; if (C) actx = new C({ latencyHint: 'interactive' }); } if (actx && actx.state === 'suspended') actx.resume().catch(() => { /* espera un toque */ }); return actx; };
  ['pointerdown', 'keydown', 'touchstart'].forEach(t => window.addEventListener(t, e => { if (e.isTrusted && actx && actx.state === 'suspended') actx.resume().catch(() => { /* ignorar */ }); }, true));

  /* filtro «One Euro»: cursor estable sin retraso al mover rápido */
  class OE {
    constructor(min = 1.2, beta = 0.012, dc = 1) { this.min = min; this.beta = beta; this.dc = dc; this.x = null; this.dx = 0; this.t = 0; }
    a(c, dt) { const r = 2 * Math.PI * c * dt; return r / (r + 1); }
    f(x, t) {
      if (this.x == null) { this.x = x; this.t = t; return x; }
      const dt = Math.max(1e-3, t - this.t); this.t = t;
      const dx = (x - this.x) / dt; this.dx += this.a(this.dc, dt) * (dx - this.dx);
      const c = this.min + this.beta * Math.abs(this.dx);
      this.x += this.a(c, dt) * (x - this.x);
      return this.x;
    }
  }

  function setPill() {
    const b = $('#b-hands');
    b.setAttribute('aria-pressed', String(H.on));
    b.querySelector('.t').textContent = H.on ? (H.list.length ? (H.list.length === 1 ? '1 mano' : '2 manos') : 'Busco tus manos…') : 'Manos apagadas';
  }
  const load = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('No se encontró ' + src)); document.head.append(s); });

  let mp = null, busy = false, raf = 0, frames = 0, fpsT = 0;
  H.start = async () => {
    if (H.on || H.starting) return;
    H.starting = true; setPill();
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('este navegador no permite usar la cámara');
      O.actx();
      O.toast('Encendiendo la cámara…');
      H.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } }, audio: false });
      const v = H.video = document.createElement('video');
      v.playsInline = true; v.muted = true; v.autoplay = true; v.srcObject = H.stream;
      await v.play();
      if (!window.Hands) await load('vendor/mediapipe/hands.js');
      if (!mp) { mp = new window.Hands({ locateFile: f => 'vendor/mediapipe/' + f }); mp.onResults(onResults); }
      mp.setOptions({ maxNumHands: 2, modelComplexity: O.store.get('handsFull', false) ? 1 : 0, minDetectionConfidence: 0.6, minTrackingConfidence: 0.5, selfieMode: true });
      H.on = true;
      loop();
      O.toast('Manos activas · pellizca 👌 para tocar', 3200);
      document.dispatchEvent(new CustomEvent('omni-hands', { detail: { on: true } }));
    } catch (e) {
      stopCam();
      O.toast('No se pudo activar la cámara: ' + ((e && e.message) || e), 4500);
    }
    H.starting = false; setPill();
  };
  function stopCam() { if (H.stream) H.stream.getTracks().forEach(t => t.stop()); H.stream = null; if (H.video) H.video.srcObject = null; H.video = null; }
  H.stop = () => {
    H.on = false; cancelAnimationFrame(raf);
    slots.forEach(s => { if (s) lose(s); });
    slots = [null, null]; H.list = []; two = null;
    stopCam(); cur.innerHTML = ''; pip.hidden = true; setPill();
    document.dispatchEvent(new CustomEvent('omni-hands', { detail: { on: false } }));
  };
  H.toggle = () => (H.on ? H.stop() : H.start());

  function loop() {
    if (!H.on) return;
    const v = H.video;
    if (v && v.requestVideoFrameCallback) v.requestVideoFrameCallback(tick); else raf = requestAnimationFrame(tick);
  }
  async function tick() {
    if (!H.on) return;
    if (!busy && !document.hidden && H.video && H.video.readyState >= 2) {
      busy = true;
      try { await mp.send({ image: H.video }); } catch (e) { console.warn('manos', e); }
      busy = false;
    }
    loop();
  }

  function onResults(res) {
    frames++;
    const now = performance.now();
    if (now - fpsT > 1000) { H.fps = frames; frames = 0; fpsT = now; }
    process(res.multiHandLandmarks || [], res.multiHandedness || [], now);
    if (!pip.hidden && res.image) drawPip(res.image);
  }
  H._feed = (lms, t) => process(lms, [], t || performance.now());   // pruebas automáticas

  /* ---------- estado de cada mano ---------- */
  let slots = [null, null], two = null, hovered = [null, null];
  const W = () => innerWidth, Hh = () => innerHeight;
  const mapP = p => ({ x: O.clamp((p.x - 0.1) / 0.8, 0, 1) * W(), y: O.clamp((p.y - 0.08) / 0.76, 0, 1) * Hh() });

  function mkHand(id) {
    const el = document.createElement('div');
    el.className = 'hc' + (id ? ' r' : '');
    el.innerHTML = '<span class="ring"></span><em></em>';
    cur.append(el);
    return { id, el, fx: new OE(), fy: new OE(), tx: new OE(2, 0.02), ty: new OE(2, 0.02), x: 0, y: 0, tip: { x: 0, y: 0 }, vx: 0, vy: 0, pinch: false, pose: '', count: 0, fingers: [], lost: 0, down: null, ch: [], off: null, hist: [], palmT: 0, palmFired: false, thumbT: 0, thumbFired: false, poseT: 0, t: 0 };
  }

  function process(lms, hd, t) {
    const dets = lms.map(lm => ({ lm, taken: false }));
    const next = [null, null];
    // emparejar por posición de la muñeca (las manos no saltan de lugar)
    slots.forEach((s, i) => {
      if (!s) return;
      let best = null, bd = 0.3;
      dets.forEach(d => { if (!d.taken) { const dd = dist(d.lm[0], s.lm[0]); if (dd < bd) { bd = dd; best = d; } } });
      if (best) { best.taken = true; next[i] = { s, lm: best.lm }; }
    });
    dets.filter(d => !d.taken).forEach(d => { const i = next[0] ? (next[1] ? -1 : 1) : 0; if (i >= 0) { if (!slots[i]) slots[i] = mkHand(i); next[i] = { s: slots[i], lm: d.lm }; } });
    slots.forEach((s, i) => {
      if (!s) return;
      if (next[i]) { s.lost = 0; update(s, next[i].lm, t); }
      else if (++s.lost > 4) { lose(s); slots[i] = null; }
    });
    H.list = slots.filter(s => s && !s.lost);
    twoHands(t);
    for (const fn of H.subs) { try { fn(H.list, t); } catch (e) { console.warn(e); } }
    setPill();
  }

  function lose(s) {
    if (s.pinch) { s.pinch = false; endPinch(s, true); }
    if (hovered[s.id]) { hovered[s.id].classList.remove('hh'); hovered[s.id] = null; }
    s.el.remove();
  }

  function update(s, lm, t) {
    s.lm = lm;
    const sc = dist(lm[0], lm[9]) || 0.1;
    const pd = dist(lm[4], lm[8]) / sc;
    const ext = (tip, j) => dist(lm[0], lm[tip]) > dist(lm[0], lm[j]) * 1.12;
    const f = s.fingers = [dist(lm[4], lm[5]) / sc > 0.6 && dist(lm[4], lm[17]) > dist(lm[3], lm[17]), ext(8, 6), ext(12, 10), ext(16, 14), ext(20, 18)];
    s.count = f.filter(Boolean).length;
    const wasPinch = s.pinch;
    if (!s.pinch && pd < 0.33) s.pinch = true; else if (s.pinch && pd > 0.5) s.pinch = false;
    const pose = s.pinch ? 'pinch' : (f[1] && f[2] && f[3] && f[4]) ? 'palm' : s.count === 0 ? 'fist'
      : (f[0] && !f[1] && !f[2] && !f[3] && !f[4] && lm[4].y < lm[2].y - 0.04) ? 'thumb'
        : (f[1] && f[2] && !f[3] && !f[4]) ? 'victory' : (f[1] && !f[2] && !f[3] && !f[4]) ? 'point' : 'hand';
    if (pose !== s.pose) { s.pose = pose; s.poseT = t; }
    const ts = t / 1000;
    const raw = mapP({ x: lm[8].x * 0.62 + lm[4].x * 0.38, y: lm[8].y * 0.62 + lm[4].y * 0.38 });
    const fx = s.fx.f(raw.x, ts), fy = s.fy.f(raw.y, ts);
    // al cerrar los dedos el punto se mueve: se toca donde apuntabas justo antes de pellizcar
    s.ch.push({ x: fx, y: fy, t }); while (s.ch.length > 2 && t - s.ch[0].t > 400) s.ch.shift();
    if (s.pinch && !wasPinch) { let aim = s.ch[0]; for (let i = s.ch.length - 1; i >= 0; i--) if (t - s.ch[i].t >= 110) { aim = s.ch[i]; break; } s.off = { x: aim.x - fx, y: aim.y - fy }; }
    if (!s.pinch) s.off = null;
    s.x = fx + (s.off ? s.off.x : 0); s.y = fy + (s.off ? s.off.y : 0);
    const tp = mapP(lm[8]);
    const nx = s.tx.f(tp.x, ts), ny = s.ty.f(tp.y, ts), dt = Math.max(0.008, (t - (s.t || t - 33)) / 1000);
    s.vx = (nx - s.tip.x) / dt; s.vy = (ny - s.tip.y) / dt;
    s.tip = { x: nx, y: ny };
    s.t = t;
    s.el.style.transform = `translate(${s.x}px,${s.y}px)`;
    s.el.classList.toggle('p', s.pinch);
    s.el.classList.toggle('f', pose === 'fist');
    s.el.classList.toggle('hold', pose === 'palm' && t - s.poseT > 150 && !s.palmFired);
    s.el.querySelector('em').textContent = { pinch: '👌', palm: '✋', fist: '✊', thumb: '👍', victory: '✌️', point: '☝️' }[pose] || '';

    // puntero virtual (con dos manos pellizcando manda el gesto de zoom/giro)
    if (s.pinch && !wasPinch) startPinch(s, t);
    else if (!s.pinch && wasPinch) endPinch(s, false);
    else if (s.pinch && s.down && !two) movePinch(s);
    if (!s.pinch) hover(s);

    // palma quieta 0,9 s → menú (o la acción del módulo)
    if (pose === 'palm') {
      if (!s.palmFired && t - s.poseT > 900 && Math.hypot(s.vx, s.vy) < 900) { s.palmFired = true; O.gesture({ type: 'palmhold', hand: s }); }
    } else s.palmFired = false;
    if (pose === 'thumb') { if (!s.thumbFired && t - s.poseT > 650) { s.thumbFired = true; O.gesture({ type: 'thumb', hand: s }); } } else s.thumbFired = false;

    // deslizar con la mano abierta
    const c = mapP(lm[9]);
    s.hist.push({ x: c.x, y: c.y, t });
    while (s.hist.length && t - s.hist[0].t > 320) s.hist.shift();
    if (!s.pinch && (pose === 'palm' || pose === 'hand') && s.hist.length > 3 && t - (H.swipeT || 0) > 750) {
      const a = s.hist[0], dx = c.x - a.x, dy = c.y - a.y;
      if (Math.abs(dx) > W() * 0.26 && Math.abs(dy) < Hh() * 0.2) { H.swipeT = t; s.hist = []; O.gesture({ type: 'swipe', dir: dx > 0 ? 'right' : 'left', hand: s }); }
      else if (Math.abs(dy) > Hh() * 0.3 && Math.abs(dx) < W() * 0.18) { H.swipeT = t; s.hist = []; O.gesture({ type: 'swipe', dir: dy > 0 ? 'down' : 'up', hand: s }); }
    }
  }

  function ptr(type, s, target) {
    const ev = new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, clientX: s.x, clientY: s.y, screenX: s.x, screenY: s.y, pointerId: 70 + s.id, pointerType: 'touch', isPrimary: s.id === 0, button: type === 'pointermove' ? -1 : 0, buttons: type === 'pointerdown' || (type === 'pointermove' && s.pinch) ? 1 : 0, pressure: s.pinch ? 0.6 : 0, width: 24, height: 24 });
    ev.omni = s;
    (target || document.elementFromPoint(s.x, s.y) || document.body).dispatchEvent(ev);
  }
  function startPinch(s, t) {
    const other = slots.find(o => o && o !== s && o.pinch);
    if (other) { // segunda mano: cancela el arrastre y empieza el gesto a dos manos
      if (other.down) { ptr('pointercancel', other, other.down.tgt); other.down = null; }
      s.down = null;
      return;
    }
    const tgt = document.elementFromPoint(s.x, s.y);
    if (!tgt) return;
    if (/^(INPUT|TEXTAREA)$/.test(tgt.tagName) && tgt.type !== 'file') tgt.focus();
    s.down = { tgt, x: s.x, y: s.y, t, moved: 0 };
    ptr('pointerdown', s, tgt);
    if (navigator.vibrate) { try { navigator.vibrate(12); } catch { /* sin vibración */ } }
  }
  function movePinch(s) { s.down.moved = Math.max(s.down.moved, Math.hypot(s.x - s.down.x, s.y - s.down.y)); ptr('pointermove', s, s.down.tgt); }
  function endPinch(s, cancel) {
    const d = s.down; s.down = null;
    if (!d) return;
    ptr(cancel ? 'pointercancel' : 'pointerup', s, d.tgt);
    if (!cancel && d.moved < 40 && performance.now() - d.t < 1400) {
      const el = document.elementFromPoint(s.x, s.y) || d.tgt;
      const target = d.tgt.contains(el) ? el : d.tgt;
      target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: s.x, clientY: s.y, view: window }));
    }
  }
  function hover(s) {
    const el = document.elementFromPoint(s.x, s.y);
    const hit = el && el.closest('button, .tile, .sw, .sld, [data-hand], a');
    if (hovered[s.id] !== hit) { if (hovered[s.id]) hovered[s.id].classList.remove('hh'); if (hit) hit.classList.add('hh'); hovered[s.id] = hit; }
    if (el) ptr('pointermove', s, el);
  }

  function twoHands(t) {
    const p = H.list.filter(s => s.pinch);
    if (p.length === 2) {
      const [a, b] = p.sort((x, y) => x.id - y.id);
      const d = Math.hypot(b.x - a.x, b.y - a.y), ang = Math.atan2(b.y - a.y, b.x - a.x), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
      if (!two) { two = { d0: d, a0: ang, cx0: cx, cy0: cy }; O.gesture({ type: 'two', phase: 'start', scale: 1, rot: 0, cx, cy, dx: 0, dy: 0 }); }
      else O.gesture({ type: 'two', phase: 'move', scale: d / (two.d0 || 1), rot: ang - two.a0, cx, cy, dx: cx - two.cx0, dy: cy - two.cy0 });
    } else if (two) { two = null; O.gesture({ type: 'two', phase: 'end' }); }
  }

  /* ---------- ventana de la cámara ---------- */
  const LINKS = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]];
  function drawPip(img) {
    px.drawImage(img, 0, 0, pc.width, pc.height);
    for (const s of H.list) {
      px.strokeStyle = s.id ? '#f472b6' : '#34d399'; px.lineWidth = 3; px.beginPath();
      for (const [a, b] of LINKS) { px.moveTo(s.lm[a].x * pc.width, s.lm[a].y * pc.height); px.lineTo(s.lm[b].x * pc.width, s.lm[b].y * pc.height); }
      px.stroke();
      px.fillStyle = '#fff';
      for (const p of s.lm) { px.beginPath(); px.arc(p.x * pc.width, p.y * pc.height, 2.6, 0, 7); px.fill(); }
    }
    px.fillStyle = '#000a'; px.fillRect(pc.width - 66, pc.height - 22, 62, 18);
    px.fillStyle = '#fff'; px.font = 'bold 11px sans-serif'; px.fillText(H.fps + ' fps', pc.width - 58, pc.height - 9);
  }
  let pd = null;
  pip.addEventListener('pointerdown', e => { pd = { x: e.clientX, y: e.clientY, r: pip.getBoundingClientRect() }; e.stopPropagation(); });
  window.addEventListener('pointermove', e => { if (!pd || e.omni) return; pip.style.left = O.clamp(pd.r.left + e.clientX - pd.x, 0, innerWidth - pd.r.width) + 'px'; pip.style.top = O.clamp(pd.r.top + e.clientY - pd.y, 0, innerHeight - pd.r.height) + 'px'; pip.style.right = 'auto'; pip.style.bottom = 'auto'; });
  window.addEventListener('pointerup', () => { pd = null; });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && H.on) loop(); });
})();
