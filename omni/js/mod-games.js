/* EISENKU OMNI · Juegos con las manos: Burbujas, Corta frutas, Pong de manos y Cuenta con los dedos */
(() => {
  'use strict';
  const O = window.Omni, h = O.h;
  const GAMES = [
    { id: 'bubbles', name: 'Burbujas', icon: '🫧', desc: 'Revienta burbujas con la punta del dedo. 60 segundos.' },
    { id: 'slice', name: 'Corta frutas', icon: '🍉', desc: 'Pasa la mano rápido para cortar. ¡No toques las bombas!' },
    { id: 'pong', name: 'Pong de manos', icon: '🏓', desc: 'Tu mano es la paleta. Gana 7 puntos a la máquina.' },
    { id: 'fingers', name: 'Cuenta con los dedos', icon: '🖐️', desc: 'Resuelve la suma mostrando dedos a la cámara.' }];
  let G = null;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const best = (id, v) => { const b = O.store.get('best_' + id, 0); if (v != null && v > b) { O.store.set('best_' + id, v); return true; } return v == null ? b : false; };
  function sfx(f, d = 0.12, type = 'sine', vol = 0.18) { const ac = O.actx(); if (!ac || ac.state !== 'running') return; const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, ac.currentTime); o.frequency.exponentialRampToValueAtTime(f * 1.6, ac.currentTime + d); g.gain.setValueAtTime(vol, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + d); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + d); }

  function mount(box) { G = { box }; O.gamesPeek = () => (G && G.peek ? G.peek() : []); menu(); }
  function stop() { if (!G) return; cancelAnimationFrame(G.raf); if (G.off) G.off(); G.off = null; }
  function menu() {
    stop(); G.box.innerHTML = '';
    G.box.append(h('div', { class: 'home' }, h('div', { class: 'tiles' }, GAMES.map(g => h('button', { class: 'tile', type: 'button', onclick: () => start(g.id) }, h('i', null, '🏆 ' + best(g.id)), h('div', { class: 'em' }, g.icon), h('b', null, g.name), h('span', null, g.desc)))),
      h('p', { style: { color: 'var(--mut)', marginTop: '18px' } }, O.hands.on ? '🖐️ Tus manos ya están activas: usa la punta del dedo índice.' : 'Consejo: toca «Manos» arriba para jugar sin tocar la pantalla. También puedes jugar con el dedo.')));
  }
  function start(id) {
    stop(); G.box.innerHTML = '';
    const cv = h('canvas', { class: 'stage' }), x = cv.getContext('2d');
    const bar = h('div', { class: 'tb' }, O.btn('← Juegos', menu), h('b', { style: { fontFamily: 'var(--head)' } }, GAMES.find(g => g.id === id).icon + ' ' + GAMES.find(g => g.id === id).name), h('span', { style: { flex: 1 } }), O.btn('↻ Reiniciar', () => start(id)));
    G.box.append(h('div', { style: { position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column' } }, bar, h('div', { style: { flex: 1, position: 'relative' } }, cv)));
    const dp = Math.min(2, devicePixelRatio || 1);
    const size = () => { const r = cv.getBoundingClientRect(); if (cv.width !== Math.round(r.width * dp)) { cv.width = Math.round(r.width * dp); cv.height = Math.round(r.height * dp); } return r; };
    // entradas: puntas de dedos (manos) + dedos/ratón presionados
    const ptr = new Map();
    const pd = e => { if (e.omni) return; const r = cv.getBoundingClientRect(); ptr.set(e.pointerId, { x: (e.clientX - r.left) * dp, y: (e.clientY - r.top) * dp, px: null, py: null, down: true }); O.actx(); };
    const pm = e => { if (e.omni) return; const p = ptr.get(e.pointerId); if (!p) return; const r = cv.getBoundingClientRect(); p.px = p.x; p.py = p.y; p.x = (e.clientX - r.left) * dp; p.y = (e.clientY - r.top) * dp; };
    const pu = e => ptr.delete(e.pointerId);
    cv.addEventListener('pointerdown', pd); window.addEventListener('pointermove', pm); window.addEventListener('pointerup', pu); window.addEventListener('pointercancel', pu);
    const prevTip = {};
    const tips = () => {
      const r = cv.getBoundingClientRect(), out = [];
      for (const s of O.hands.list) { const tx = (s.tip.x - r.left) * dp, ty = (s.tip.y - r.top) * dp, k = 'h' + s.id, pv = prevTip[k]; out.push({ x: tx, y: ty, px: pv ? pv.x : tx, py: pv ? pv.y : ty, hand: s }); prevTip[k] = { x: tx, y: ty }; }
      for (const p of ptr.values()) { out.push({ x: p.x, y: p.y, px: p.px == null ? p.x : p.px, py: p.py == null ? p.y : p.py }); p.px = p.x; p.py = p.y; }
      return out;
    };
    G.off = () => { cv.removeEventListener('pointerdown', pd); window.removeEventListener('pointermove', pm); window.removeEventListener('pointerup', pu); window.removeEventListener('pointercancel', pu); };
    const game = { bubbles, slice, pong, fingers }[id]({ cv, x, dp, size, tips, id });
    let last = performance.now();
    const loop = now => { const dt = Math.min(0.05, (now - last) / 1000); last = now; size(); game(dt, now); G.raf = requestAnimationFrame(loop); };
    G.raf = requestAnimationFrame(loop);
  }
  function hud(x, W, dp, left, right) { x.fillStyle = '#ffffffee'; x.font = `800 ${26 * dp}px Sora, sans-serif`; x.textAlign = 'left'; x.fillText(left, 18 * dp, 40 * dp); x.textAlign = 'right'; x.fillText(right, W - 18 * dp, 40 * dp); x.textAlign = 'left'; }
  function over(x, W, H, dp, title, sub) { x.fillStyle = '#000b'; x.fillRect(0, 0, W, H); x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = `800 ${46 * dp}px Sora, sans-serif`; x.fillText(title, W / 2, H / 2 - 10 * dp); x.font = `600 ${20 * dp}px sans-serif`; x.fillStyle = '#c9c1d8'; x.fillText(sub, W / 2, H / 2 + 30 * dp); x.textAlign = 'left'; }
  function cursorDots(x, ts, dp) { for (const t of ts) { x.fillStyle = '#ffffffcc'; x.beginPath(); x.arc(t.x, t.y, 9 * dp, 0, 7); x.fill(); x.strokeStyle = '#34d399'; x.lineWidth = 3 * dp; x.stroke(); } }

  /* ---------- Burbujas ---------- */
  function bubbles({ cv, x, dp, tips }) {
    let B = [], P = [], score = 0, t0 = performance.now(), end = false, combo = 0, lastPop = 0, rec = false;
    G.peek = () => B.map(b => ({ x: b.x / dp, y: b.y / dp }));
    return (dt, now) => {
      const W = cv.width, H = cv.height, left = Math.max(0, 60 - (now - t0) / 1000);
      if (!end && Math.random() < dt * (1.6 + (60 - left) / 25)) { const r = rnd(26, 58) * dp, gold = Math.random() < 0.07; B.push({ x: rnd(r, W - r), y: H + r, r, vy: rnd(70, 140) * dp * (gold ? 1.5 : 1), ph: rnd(0, 6), hue: gold ? 48 : rnd(150, 340), gold }); }
      const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b1a2b'); g.addColorStop(1, '#120c1f'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      const ts = end ? [] : tips();
      B = B.filter(b => {
        b.y -= b.vy * dt; b.x += Math.sin(now / 500 + b.ph) * 0.6 * dp;
        for (const t of ts) if (Math.hypot(t.x - b.x, t.y - b.y) < b.r + 10 * dp) {
          combo = now - lastPop < 600 ? combo + 1 : 1; lastPop = now;
          score += (b.gold ? 5 : 1) * Math.min(5, combo);
          for (let i = 0; i < 12; i++) P.push({ x: b.x, y: b.y, vx: rnd(-220, 220) * dp, vy: rnd(-220, 220) * dp, t: now, c: `hsl(${b.hue} 90% 70%)` });
          sfx(b.gold ? 1200 : 520 + Math.random() * 300); return false;
        }
        if (b.y < -b.r) return false;
        x.fillStyle = `hsla(${b.hue},90%,65%,.22)`; x.strokeStyle = `hsla(${b.hue},95%,75%,.9)`; x.lineWidth = 3 * dp;
        x.beginPath(); x.arc(b.x, b.y, b.r, 0, 7); x.fill(); x.stroke();
        x.fillStyle = '#ffffffaa'; x.beginPath(); x.arc(b.x - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.18, 0, 7); x.fill();
        return true;
      });
      P = P.filter(p => { const k = (now - p.t) / 500; if (k > 1) return false; p.x += p.vx * dt; p.y += p.vy * dt; x.globalAlpha = 1 - k; x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, 5 * dp, 0, 7); x.fill(); x.globalAlpha = 1; return true; });
      cursorDots(x, ts, dp);
      hud(x, W, dp, '🫧 ' + score + (combo > 1 && now - lastPop < 600 ? '  ×' + Math.min(5, combo) : ''), '⏱ ' + Math.ceil(left));
      if (left <= 0) { if (!end) { end = true; rec = best('bubbles', score); } over(x, W, H, dp, '¡' + score + ' puntos!', rec ? '🏆 ¡Nuevo récord!' : 'Récord: ' + best('bubbles') + ' · toca Reiniciar'); }
    };
  }

  /* ---------- Corta frutas ---------- */
  function slice({ cv, x, dp, tips }) {
    const FR = ['🍉', '🍍', '🍎', '🍊', '🍓', '🥝', '🍑', '🥭'];
    let F = [], halves = [], juice = [], trail = [], score = 0, lives = 3, end = false, next = 0, rec = false;
    G.peek = () => F.map(f => ({ x: f.x / dp, y: f.y / dp, vy: f.vy / dp, bomb: f.e === '💣' }));
    return (dt, now) => {
      const W = cv.width, H = cv.height, gr = 900 * dp;
      if (!end && now > next) { next = now + rnd(500, 1100) - Math.min(400, score * 6); const n = Math.random() < 0.3 ? 2 : 1; for (let i = 0; i < n; i++) F.push({ x: rnd(W * 0.15, W * 0.85), y: H + 40 * dp, vx: rnd(-160, 160) * dp, vy: -rnd(820, 1080) * dp * Math.sqrt(H / (800 * dp)), r: 40 * dp, e: Math.random() < 0.16 ? '💣' : FR[Math.floor(Math.random() * FR.length)], rot: 0, vr: rnd(-3, 3) }); }
      x.fillStyle = '#1a1010'; x.fillRect(0, 0, W, H);
      const g = x.createRadialGradient(W / 2, H, 10, W / 2, H, H); g.addColorStop(0, '#3b1d12'); g.addColorStop(1, '#120a0a'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      const ts = end ? [] : tips();
      for (const t of ts) { trail.push({ x: t.x, y: t.y, t: now }); }
      trail = trail.filter(p => now - p.t < 180);
      x.strokeStyle = '#fff'; x.lineCap = 'round'; x.shadowColor = '#fde68a'; x.shadowBlur = 16;
      for (let i = 1; i < trail.length; i++) { const a = trail[i - 1], b = trail[i]; if (Math.hypot(b.x - a.x, b.y - a.y) > 160 * dp) continue; x.lineWidth = 9 * dp * (1 - (now - b.t) / 180); x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b.x, b.y); x.stroke(); }
      x.shadowBlur = 0;
      F = F.filter(f => {
        f.vy += gr * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.vr * dt;
        for (const t of ts) {
          const sp = Math.hypot(t.x - t.px, t.y - t.py) / Math.max(dt, 0.008);
          if (sp > 700 * dp && segDist(t.px, t.py, t.x, t.y, f.x, f.y) < f.r) {
            if (f.e === '💣') { lives = 0; sfx(90, 0.5, 'sawtooth', 0.3); }
            else { score++; sfx(300 + Math.random() * 200, 0.08, 'triangle'); halves.push({ ...f, vx: f.vx - 120 * dp, side: -1 }, { ...f, vx: f.vx + 120 * dp, side: 1 }); for (let i = 0; i < 14; i++) juice.push({ x: f.x, y: f.y, vx: rnd(-300, 300) * dp, vy: rnd(-300, 200) * dp, t: now }); }
            return false;
          }
        }
        if (f.y > H + 80 * dp && f.vy > 0) { if (f.e !== '💣' && !end) { lives--; sfx(160, 0.2, 'square', 0.1); } return false; }
        x.save(); x.translate(f.x, f.y); x.rotate(f.rot); x.font = `${f.r * 2}px serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(f.e, 0, 0); x.restore();
        return true;
      });
      halves = halves.filter(f => { f.vy += gr * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.side * 4 * dt; if (f.y > H + 100 * dp) return false; x.save(); x.translate(f.x, f.y); x.rotate(f.rot); x.beginPath(); x.rect(f.side < 0 ? -f.r * 1.2 : 0, -f.r * 1.2, f.r * 1.2, f.r * 2.4); x.clip(); x.font = `${f.r * 2}px serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(f.e, 0, 0); x.restore(); return true; });
      juice = juice.filter(p => { const k = (now - p.t) / 600; if (k > 1) return false; p.vy += gr * dt * 0.5; p.x += p.vx * dt; p.y += p.vy * dt; x.globalAlpha = 1 - k; x.fillStyle = '#f87171'; x.beginPath(); x.arc(p.x, p.y, 4 * dp, 0, 7); x.fill(); x.globalAlpha = 1; return true; });
      hud(x, W, dp, '🍉 ' + score, '❤️'.repeat(Math.max(0, lives)) || '💥');
      if (lives <= 0) { if (!end) { end = true; rec = best('slice', score); } over(x, W, H, dp, '¡' + score + ' frutas!', rec ? '🏆 ¡Nuevo récord!' : 'Récord: ' + best('slice') + ' · toca Reiniciar'); }
    };
  }
  function segDist(x1, y1, x2, y2, px, py) { const dx = x2 - x1, dy = y2 - y1, l = dx * dx + dy * dy || 1, t = O.clamp(((px - x1) * dx + (py - y1) * dy) / l, 0, 1); return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy)); }

  /* ---------- Pong de manos ---------- */
  function pong({ cv, x, dp, tips }) {
    let py = 0.5, ay = 0.5, b = null, sp = 0, so = 0, end = false, rec = false;
    const serve = dir => { b = { x: 0.5, y: 0.5, vx: 0.45 * dir, vy: rnd(-0.3, 0.3) }; };
    serve(1);
    return dt => {
      const W = cv.width, H = cv.height, ph = 0.2, pw = 14 * dp;
      x.fillStyle = '#0b1020'; x.fillRect(0, 0, W, H);
      x.strokeStyle = '#ffffff22'; x.setLineDash([12 * dp, 14 * dp]); x.lineWidth = 4 * dp; x.beginPath(); x.moveTo(W / 2, 0); x.lineTo(W / 2, H); x.stroke(); x.setLineDash([]);
      const ts = tips(); if (ts.length) py = O.clamp(ts[0].y / H, ph / 2, 1 - ph / 2);
      if (!end) {
        ay += O.clamp(b.y - ay, -0.55 * dt, 0.55 * dt) * (b.vx > 0 ? 1 : 0.4); ay = O.clamp(ay, ph / 2, 1 - ph / 2);
        b.x += b.vx * dt * (W / H > 1 ? 1 : 0.8); b.y += b.vy * dt;
        if (b.y < 0.02 || b.y > 0.98) { b.vy *= -1; b.y = O.clamp(b.y, 0.02, 0.98); sfx(300, 0.05); }
        const bx = b.x * W, by = b.y * H, r = 12 * dp;
        if (b.vx < 0 && bx - r < 40 * dp + pw && bx > 30 * dp && Math.abs(by - py * H) < ph * H / 2 + r) { b.vx = Math.abs(b.vx) * 1.07; b.vy = (b.y - py) * 3.2; sfx(660, 0.06, 'square', 0.12); }
        if (b.vx > 0 && bx + r > W - 40 * dp - pw && bx < W - 30 * dp && Math.abs(by - ay * H) < ph * H / 2 + r) { b.vx = -Math.abs(b.vx) * 1.05; b.vy = (b.y - ay) * 3; sfx(500, 0.06, 'square', 0.12); }
        if (b.x < -0.03) { so++; sfx(140, 0.3, 'sawtooth'); serve(1); }
        if (b.x > 1.03) { sp++; sfx(880, 0.2); serve(-1); }
        if (sp >= 7 || so >= 7) { end = true; rec = sp >= 7 && best('pong', sp - so); }
      }
      x.fillStyle = '#34d399'; x.shadowColor = '#34d399'; x.shadowBlur = 20; x.fillRect(40 * dp, py * H - ph * H / 2, pw, ph * H);
      x.fillStyle = '#f472b6'; x.shadowColor = '#f472b6'; x.fillRect(W - 40 * dp - pw, ay * H - ph * H / 2, pw, ph * H);
      x.fillStyle = '#fff'; x.shadowColor = '#fff'; x.beginPath(); x.arc(b.x * W, b.y * H, 12 * dp, 0, 7); x.fill(); x.shadowBlur = 0;
      x.textAlign = 'center'; x.font = `800 ${54 * dp}px Sora, sans-serif`; x.fillStyle = '#ffffff55'; x.fillText(sp, W / 2 - 70 * dp, 70 * dp); x.fillText(so, W / 2 + 70 * dp, 70 * dp); x.textAlign = 'left';
      if (!ts.length) { x.fillStyle = '#ffffff99'; x.font = `600 ${17 * dp}px sans-serif`; x.textAlign = 'center'; x.fillText('Mueve tu mano arriba y abajo (o arrastra el dedo)', W / 2, H - 24 * dp); x.textAlign = 'left'; }
      if (end) over(x, W, H, dp, sp >= 7 ? '¡Ganaste ' + sp + '-' + so + '!' : 'La máquina ganó ' + so + '-' + sp, rec ? '🏆 ¡Nuevo récord!' : 'Toca Reiniciar para la revancha');
    };
  }

  /* ---------- Cuenta con los dedos ---------- */
  function fingers({ cv, x, dp }) {
    let round = 0, ok = 0, q = null, holdV = -1, holdT = 0, fb = null, end = false, rec = false, t0 = performance.now();
    const pads = h('div', { style: { position: 'absolute', left: 0, right: 0, bottom: '10px', display: 'flex', justifyContent: 'center', gap: '6px', flexWrap: 'wrap', padding: '0 10px' } },
      Array.from({ length: 11 }, (_, i) => O.btn(String(i), () => answer(i))));
    cv.parentElement.append(pads);
    const next = () => { round++; const a = Math.floor(rnd(0, 6)), c = Math.floor(rnd(0, 11 - a)); const sub = Math.random() < 0.3 && a + c > 0; q = sub ? { a: a + c, b: c, op: '−', r: a } : { a, b: c, op: '+', r: a + c }; holdV = -1; };
    const answer = v => { if (end || fb) return; const good = v === q.r; if (good) ok++; fb = { good, t: performance.now(), v }; sfx(good ? 880 : 180, good ? 0.15 : 0.3, good ? 'sine' : 'sawtooth'); setTimeout(() => { fb = null; if (round >= 10) { end = true; rec = best('fingers', ok); } else next(); }, 900); };
    next();
    return (dt, now) => {
      const W = cv.width, H = cv.height;
      x.fillStyle = '#0f0c1a'; x.fillRect(0, 0, W, H);
      const hs = O.hands.list, n = hs.reduce((s, hh) => s + hh.count, 0);
      if (!end && !fb && hs.length) { if (n !== holdV) { holdV = n; holdT = now; } else if (now - holdT > 1100) answer(n); }
      x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = `800 ${Math.min(W * 0.14, H * 0.24)}px Sora, sans-serif`;
      if (!end) x.fillText(`${q.a} ${q.op} ${q.b} = ?`, W / 2, H * 0.38);
      x.font = `600 ${20 * dp}px sans-serif`; x.fillStyle = '#c9c1d8';
      x.fillText(hs.length ? `Muestras ${n} dedo${n === 1 ? '' : 's'} · sostén 1 segundo` : 'Muestra la respuesta con tus dedos a la cámara (o toca un número)', W / 2, H * 0.52);
      if (hs.length && !fb && !end) { const k = Math.min(1, (now - holdT) / 1100); x.strokeStyle = '#34d399'; x.lineWidth = 8 * dp; x.beginPath(); x.arc(W / 2, H * 0.66, 34 * dp, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); x.stroke(); x.fillStyle = '#fff'; x.font = `800 ${30 * dp}px Sora`; x.fillText(n, W / 2, H * 0.66 + 11 * dp); }
      if (fb) { x.font = `800 ${60 * dp}px Sora, sans-serif`; x.fillStyle = fb.good ? '#34d399' : '#f87171'; x.fillText(fb.good ? '¡Bien! ✔' : `Era ${q.r}`, W / 2, H * 0.8); }
      x.textAlign = 'left';
      hud(x, W, dp, `✔ ${ok}`, `${Math.min(round, 10)} / 10`);
      if (end) over(x, W, H, dp, `${ok} de 10`, (rec ? '🏆 ¡Nuevo récord! · ' : '') + 'Tiempo: ' + Math.round((now - t0) / 1000) + ' s');
    };
  }

  O.reg({ id: 'games', order: 8, name: 'Juegos con manos', short: 'Juegos', icon: '🎮', color: ['#fb923c', '#f472b6'], hands: true, desc: 'Burbujas, Corta frutas, Pong de manos y Cuenta con los dedos. Con récords.', mount, unmount: () => { stop(); G = null; } });
})();
