/* =====================================================================
   EISEN OS 12 NOVA · 8 juegos nuevos para el Game Hub
   Solitario · Neko Run · Damas · Batalla naval · Ahorcado · Palabra del día · Rompecabezas 15 · Ritmo Neko
   Todos funcionan sin conexión, con ratón, táctil, teclado y (los de acción) mando.
   ===================================================================== */
(() => {
  'use strict';
  const E = window.EISEN; if (!E || !E.addGame || !E.canvasGame) return;
  const S = E.storage, esc = E.esc, best = E.gameBest || (() => 0);
  const add = E.addGame;
  const dom = (st, html) => { st.innerHTML = `<div class="gm gm-dom">${html}</div>`; return st.firstElementChild; };
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const setBest = (id, v, lower) => { const b = best(id); if (!b || (lower ? v < b : v > b)) { best(id, v); return true; } return false; };
  const css = document.createElement('style');
  css.textContent = `
  .g12{display:flex;flex-direction:column;align-items:center;gap:10px;width:100%;padding:8px;box-sizing:border-box;user-select:none;-webkit-user-select:none;touch-action:manipulation}
  .g12-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center;font-size:14px}
  .g12-bar b{font-weight:700}.g12-msg{min-height:22px;font-weight:600;text-align:center}
  .sol{position:relative;width:min(760px,100%);aspect-ratio:7/5.2;--cw:calc(100%/7.6);background:radial-gradient(circle at 50% 0,#1f6b4f,#0e3b2b);border-radius:14px;padding:1.5%;box-sizing:border-box;touch-action:none}
  .sol-card{position:absolute;width:12.2%;aspect-ratio:5/7;border-radius:7%;background:#fff;color:#111;box-shadow:0 2px 6px #0006;font:700 clamp(10px,1.9vw,18px)/1 system-ui;display:flex;flex-direction:column;justify-content:space-between;padding:4%;box-sizing:border-box;cursor:grab;transition:left .12s,top .12s}
  .sol-card.r{color:#d0263b}.sol-card.down{background:repeating-linear-gradient(45deg,#ff4fa3 0 6px,#e0418f 6px 12px);border:2px solid #fff}.sol-card.down *{display:none}
  .sol-card .c{font-size:180%;align-self:center}.sol-card.drag{transition:none;z-index:999!important;box-shadow:0 12px 24px #0008}
  .sol-slot{position:absolute;width:12.2%;aspect-ratio:5/7;border-radius:7%;border:2px dashed #ffffff40;box-sizing:border-box;display:grid;place-items:center;color:#ffffff50;font:700 22px system-ui}
  .ck{display:grid;grid-template-columns:repeat(8,1fr);width:min(520px,92vw);aspect-ratio:1;border-radius:10px;overflow:hidden;box-shadow:0 8px 30px #0007}
  .ck button{border:0;padding:0;position:relative;display:grid;place-items:center}.ck .l{background:#f3d9b1}.ck .d{background:#7a4a2a}
  .ck i{width:76%;aspect-ratio:1;border-radius:50%;box-shadow:inset 0 -4px 0 #0005,0 3px 6px #0006}.ck i.r{background:radial-gradient(circle at 35% 30%,#ff8fc6,#e0418f)}.ck i.b{background:radial-gradient(circle at 35% 30%,#555,#111)}
  .ck i.k::after{content:"♛";color:#ffd34d;font-size:min(4vw,26px);display:grid;place-items:center;height:100%}.ck .sel{outline:3px solid #22e3a3;outline-offset:-3px}.ck .mv::before{content:"";position:absolute;width:30%;height:30%;border-radius:50%;background:#22e3a3aa}
  .bs-wrap{display:flex;flex-wrap:wrap;gap:18px;justify-content:center}.bs{display:grid;grid-template-columns:repeat(10,1fr);gap:2px;width:min(330px,88vw);aspect-ratio:1;background:#0b3550;padding:4px;border-radius:10px}
  .bs button{border:0;border-radius:3px;background:#145b84;padding:0}.bs button.s{background:#7c8a99}.bs button.h{background:#ef4444}.bs button.m{background:#0d3e5d}.bs button.m::after{content:"•";color:#9cc}.bs button.k{background:#7f1d1d}.bs.enemy button:hover{background:#1e7ab0}
  .hm-word{font:700 clamp(22px,5vw,38px)/1.2 ui-monospace,monospace;letter-spacing:.25em;text-align:center}
  .kb{display:flex;flex-direction:column;gap:6px;width:min(560px,96vw)}.kb div{display:flex;gap:5px;justify-content:center}.kb button{flex:1;max-width:46px;height:48px;border-radius:8px;border:0;background:#3a3342;color:#fff;font:700 15px system-ui}.kb button.w{max-width:72px;font-size:12px}
  .kb button.g{background:#16a34a}.kb button.y{background:#ca8a04}.kb button.x{background:#2a2530;color:#777}
  .wd{display:grid;grid-template-rows:repeat(6,1fr);gap:6px;width:min(330px,80vw)}.wd div{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}
  .wd span{aspect-ratio:1;display:grid;place-items:center;border:2px solid #ffffff2a;border-radius:8px;font:800 clamp(20px,5vw,30px) system-ui;text-transform:uppercase}
  .wd span.g{background:#16a34a;border-color:#16a34a}.wd span.y{background:#ca8a04;border-color:#ca8a04}.wd span.x{background:#3a3342;border-color:#3a3342}.wd span.f{border-color:#ffffff66}
  .p15{display:grid;gap:6px;width:min(380px,88vw);aspect-ratio:1;background:#1b1520;padding:6px;border-radius:14px}.p15 button{border:0;border-radius:10px;font:800 clamp(18px,5vw,32px) system-ui;color:#fff;background:linear-gradient(135deg,#ff4fa3,#9b7bff);box-shadow:inset 0 -4px 0 #0004;transition:transform .08s}.p15 button.e{visibility:hidden}.p15.img button{background-size:400% 400%;color:transparent;text-shadow:none}`;
  document.head.appendChild(css);

  /* =================== Solitario (Klondike) =================== */
  add({ id: 'solitaire', name: 'Solitario', cat: 'Cartas', icon: '🃏', grad: ['#166534', '#22e3a3'], desc: 'El clásico Klondike: ordena las cartas por palo del As al Rey.', how: 'Arrastra cartas · Doble toque: subir a la base · Toca el mazo para robar',
    mount(st) {
      const root = dom(st, `<div class="g12"><div class="g12-bar"><button class="btn-primary" data-new>Nueva partida</button><select class="input-text" data-draw style="width:auto"><option value="1">Robar 1</option><option value="3">Robar 3</option></select><button class="btn-secondary" data-undo>↶ Deshacer</button><span>Movimientos: <b data-m>0</b></span><span>Tiempo: <b data-t>0:00</b></span></div><div class="sol" data-b></div><div class="g12-msg" data-msg></div></div>`);
      const B = root.querySelector('[data-b]'), SU = ['♠', '♥', '♦', '♣'], RK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
      let st0, moves, t0, tick, hist, won;
      const red = c => c.s === 1 || c.s === 2;
      function deal() {
        const deck = shuffle([...Array(52)].map((_, i) => ({ s: i % 4, r: Math.floor(i / 4) + 1, up: false })));
        st0 = { stock: [], waste: [], found: [[], [], [], []], tab: [[], [], [], [], [], [], []] };
        for (let c = 0; c < 7; c++) for (let k = 0; k <= c; k++) { const cd = deck.pop(); cd.up = k === c; st0.tab[c].push(cd); }
        st0.stock = deck; moves = 0; hist = []; won = false; t0 = Date.now(); clearInterval(tick); tick = setInterval(() => { if (!st.isConnected) return clearInterval(tick); if (!won) root.querySelector('[data-t]').textContent = fmt((Date.now() - t0) / 1000); }, 1000); render();
      }
      const fmt = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
      const snap = () => { hist.push(JSON.stringify(st0)); if (hist.length > 60) hist.shift(); };
      const X = c => 1.5 + c * 14, Y0 = 4, YT = 28;
      function render(msg) {
        const html = [];
        html.push(`<div class="sol-slot" data-stock style="left:${X(0)}%;top:${Y0}%">↻</div>`);
        for (let f = 0; f < 4; f++) html.push(`<div class="sol-slot" data-f="${f}" style="left:${X(3 + f)}%;top:${Y0}%">${SU[f]}</div>`);
        for (let c = 0; c < 7; c++) html.push(`<div class="sol-slot" data-col="${c}" style="left:${X(c)}%;top:${YT}%"></div>`);
        const card = (cd, x, y, z, attrs) => `<div class="sol-card${cd.up ? '' : ' down'}${red(cd) ? ' r' : ''}" style="left:${x}%;top:${y}%;z-index:${z}" ${attrs}><span>${RK[cd.r - 1]}${SU[cd.s]}</span><span class="c">${SU[cd.s]}</span><span style="align-self:flex-end;transform:rotate(180deg)">${RK[cd.r - 1]}${SU[cd.s]}</span></div>`;
        if (st0.stock.length) html.push(card({ up: false, s: 0, r: 1 }, X(0), Y0, 1, 'data-stock'));
        const vis = st0.waste.slice(-3);
        vis.forEach((cd, i) => html.push(card(cd, X(1) + i * 2.2, Y0, 2 + i, i === vis.length - 1 ? 'data-src="w"' : '')));
        st0.found.forEach((p, f) => { if (p.length) html.push(card(p[p.length - 1], X(3 + f), Y0, 3, `data-src="f${f}"`)); });
        st0.tab.forEach((col, c) => { let y = YT; col.forEach((cd, k) => { html.push(card(cd, X(c), y, 10 + k, cd.up ? `data-src="t${c}:${k}"` : '')); y += cd.up ? 5.2 : 2.6; }); });
        B.innerHTML = html.join('');
        root.querySelector('[data-m]').textContent = moves;
        root.querySelector('[data-msg]').textContent = msg || '';
      }
      const pick = src => { if (src === 'w') return [st0.waste, st0.waste.length - 1]; if (src[0] === 'f') return [st0.found[+src[1]], st0.found[+src[1]].length - 1]; const [c, k] = src.slice(1).split(':').map(Number); return [st0.tab[c], k]; };
      const canFound = (cd, f) => { const p = st0.found[f]; return p.length ? (p[p.length - 1].s === cd.s && p[p.length - 1].r === cd.r - 1) : cd.r === 1 && cd.s === f || (cd.r === 1 && !p.length); };
      const canTab = (cd, c) => { const col = st0.tab[c]; if (!col.length) return cd.r === 13; const t = col[col.length - 1]; return t.up && red(t) !== red(cd) && t.r === cd.r + 1; };
      function moveTo(src, dst) {
        const [arr, k] = pick(src), cards = arr.slice(k);
        if (dst[0] === 'f') { const f = +dst.slice(1); if (cards.length !== 1 || !canFound(cards[0], f)) return false; }
        else { const c = +dst.slice(1); if (!canTab(cards[0], c)) return false; }
        snap(); arr.splice(k); (dst[0] === 'f' ? st0.found[+dst.slice(1)] : st0.tab[+dst.slice(1)]).push(...cards);
        st0.tab.forEach(col => { if (col.length && !col[col.length - 1].up) col[col.length - 1].up = true; });
        moves++; check(); return true;
      }
      function autoFound(src) { const [arr, k] = pick(src); if (k !== arr.length - 1) return false; for (let f = 0; f < 4; f++) if (canFound(arr[k], f)) return moveTo(src, 'f' + f); return false; }
      function check() { if (st0.found.every(p => p.length === 13)) { won = true; const secs = Math.round((Date.now() - t0) / 1000); const rec = setBest('solitaire', 10000 - secs - moves); render(`🎉 ¡Ganaste en ${fmt(secs)} con ${moves} movimientos!${rec ? ' Nuevo récord.' : ''}`); return; } render(); }
      function draw() { snap(); if (!st0.stock.length) { st0.stock = st0.waste.reverse().map(c => ({ ...c, up: false })); st0.waste = []; } else { const n = +root.querySelector('[data-draw]').value; for (let i = 0; i < n && st0.stock.length; i++) { const c = st0.stock.pop(); c.up = true; st0.waste.push(c); } } moves++; render(); }
      // arrastrar con puntero (ratón y táctil)
      let drag = null, lastTap = { src: '', t: 0 };
      B.addEventListener('pointerdown', e => {
        if (won) return;
        if (e.target.closest('[data-stock]')) { draw(); return; }
        const el = e.target.closest('[data-src]'); if (!el) return;
        const src = el.dataset.src, now = Date.now();
        if (lastTap.src === src && now - lastTap.t < 350) { lastTap = { src: '', t: 0 }; autoFound(src); return; }
        lastTap = { src, t: now };
        const [arr, k] = pick(src); const els = [];
        if (src[0] === 't') { const c = src.slice(1).split(':')[0]; B.querySelectorAll('[data-src^="t' + c + ':"]').forEach(x => { if (+x.dataset.src.split(':')[1] >= k) els.push(x); }); } else els.push(el);
        const r = B.getBoundingClientRect();
        drag = { src, els, sx: e.clientX, sy: e.clientY, orig: els.map(x => [x.style.left, x.style.top]), r, n: arr.length - k };
        els.forEach(x => x.classList.add('drag')); B.setPointerCapture(e.pointerId);
      });
      B.addEventListener('pointermove', e => { if (!drag) return; const dx = (e.clientX - drag.sx) / drag.r.width * 100, dy = (e.clientY - drag.sy) / drag.r.height * 100; drag.els.forEach((x, i) => { x.style.left = parseFloat(drag.orig[i][0]) + dx + '%'; x.style.top = parseFloat(drag.orig[i][1]) + dy + '%'; }); });
      B.addEventListener('pointerup', e => {
        if (!drag) return; const d = drag; drag = null; d.els.forEach(x => x.classList.remove('drag'));
        const px = (e.clientX - d.r.left) / d.r.width * 100, py = (e.clientY - d.r.top) / d.r.height * 100;
        if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 6) return render();
        let ok = false;
        if (py < 26) { for (let f = 0; f < 4; f++) if (Math.abs(px - (X(3 + f) + 6)) < 8) ok = moveTo(d.src, 'f' + f); }
        else { const c = Math.max(0, Math.min(6, Math.round((px - 1.5 - 6) / 14))); ok = moveTo(d.src, 't' + c); }
        if (!ok) render();
      });
      root.querySelector('[data-new]').onclick = deal;
      root.querySelector('[data-undo]').onclick = () => { if (hist.length) { st0 = JSON.parse(hist.pop()); moves++; render(); } };
      deal();
      return () => clearInterval(tick);
    } });

  /* =================== Neko Run (plataformas) =================== */
  add({ id: 'nekorun', name: 'Neko Run', cat: 'Acción', icon: '🐾', grad: ['#ff4fa3', '#22e3a3'], desc: 'Corre con la gatita de EISENKU, salta plataformas, junta estrellas y esquiva drones.', how: 'Espacio / ↑ / toque: saltar (doble salto) · ↓ caer rápido',
    mount(st) {
      const G = E.canvasGame(st, 800, 400, { pad: ['ArrowUp', 'ArrowDown', 'Space'] }), { ctx, W, H, keys, pressed } = G;
      let P, plats, stars, foes, speed, dist, score, over, jumps, parts, t;
      const reset = () => { P = { x: 140, y: 200, vy: 0, on: false, sq: 1 }; plats = [{ x: 0, y: 320, w: 900 }]; stars = []; foes = []; parts = []; speed = 260; dist = 0; score = 0; over = false; jumps = 0; t = 0; G.hideOver(); };
      const cv = G.cv; cv.addEventListener('pointerdown', () => { pressed.Space = true; keys.Space = true; setTimeout(() => keys.Space = false, 120); });
      function spawn() {
        const last = plats[plats.length - 1]; if (last.x + last.w > W + 60) return;
        const gap = 70 + Math.random() * (90 + speed * .12), y = Math.max(170, Math.min(340, last.y + (Math.random() - .5) * 140)), w = 160 + Math.random() * 260;
        const p = { x: last.x + last.w + gap, y, w }; plats.push(p);
        for (let i = 0; i < 3; i++) if (Math.random() < .7) stars.push({ x: p.x + 30 + i * 46, y: p.y - 40 - Math.random() * 30, got: false });
        if (Math.random() < Math.min(.55, .15 + dist / 30000)) foes.push({ x: p.x + p.w * .6, y: p.y - 70 - Math.random() * 60, ph: Math.random() * 6 });
      }
      reset();
      G.loop(dt => {
        if (over) return;
        t += dt; speed += dt * 6; dist += speed * dt;
        if ((pressed.Space || pressed.ArrowUp) && jumps < 2) { P.vy = jumps ? -560 : -620; jumps++; P.on = false; P.sq = .7; for (let i = 0; i < 8; i++) parts.push({ x: P.x, y: P.y + 18, vx: (Math.random() - .5) * 120, vy: Math.random() * -60, l: .4, c: '#ff9bd0' }); }
        P.vy += (keys.ArrowDown ? 3400 : 1700) * dt; const py = P.y; P.y += P.vy * dt; P.sq += (1 - P.sq) * dt * 10;
        P.on = false;
        for (const p of plats) { p.x -= speed * dt; if (P.x + 14 > p.x && P.x - 14 < p.x + p.w && py + 20 <= p.y && P.y + 20 >= p.y && P.vy >= 0) { P.y = p.y - 20; P.vy = 0; P.on = true; jumps = 0; } }
        plats = plats.filter(p => p.x + p.w > -50); spawn();
        stars.forEach(s => { s.x -= speed * dt; if (!s.got && Math.hypot(s.x - P.x, s.y - P.y) < 28) { s.got = true; score += 10; for (let i = 0; i < 10; i++) parts.push({ x: s.x, y: s.y, vx: (Math.random() - .5) * 260, vy: (Math.random() - .5) * 260, l: .5, c: '#ffe066' }); } });
        stars = stars.filter(s => s.x > -20 && !s.got);
        foes.forEach(f => { f.x -= (speed + 60) * dt; f.ph += dt * 4; f.yy = f.y + Math.sin(f.ph) * 18; if (Math.hypot(f.x - P.x, f.yy - P.y) < 30) over = true; });
        foes = foes.filter(f => f.x > -40);
        if (P.y > H + 60) over = true;
        parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.l -= dt; }); parts = parts.filter(p => p.l > 0);
        // dibujo
        const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1b1028'); g.addColorStop(1, '#3b1736'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#ffffff22'; for (let i = 0; i < 40; i++) { const sx = (i * 97 - dist * .05) % W; ctx.fillRect((sx + W) % W, (i * 53) % 200, 2, 2); }
        ctx.fillStyle = '#2a1636'; for (let i = 0; i < 6; i++) { const bx = ((i * 180 - dist * .2) % (W + 180) + W + 180) % (W + 180) - 90; ctx.fillRect(bx, 240 - (i % 3) * 40, 70, 200); }
        for (const p of plats) { ctx.fillStyle = '#22e3a3'; ctx.fillRect(p.x, p.y, p.w, 8); ctx.fillStyle = '#123d33'; ctx.fillRect(p.x, p.y + 8, p.w, H - p.y); }
        stars.forEach(s => { ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(t * 2); ctx.fillStyle = '#ffe066'; ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? 5 : 11; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.fill(); ctx.restore(); });
        foes.forEach(f => { ctx.fillStyle = '#8b5cf6'; ctx.beginPath(); ctx.arc(f.x, f.yy, 15, 0, 7); ctx.fill(); ctx.fillStyle = '#ff4f4f'; ctx.fillRect(f.x - 9, f.yy - 4, 18, 5); ctx.strokeStyle = '#c4b5fd'; ctx.beginPath(); ctx.moveTo(f.x - 18, f.yy - 14); ctx.lineTo(f.x + 18, f.yy - 14); ctx.stroke(); });
        parts.forEach(p => { ctx.globalAlpha = Math.max(0, p.l * 2); ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, 4, 4); }); ctx.globalAlpha = 1;
        // gatita
        ctx.save(); ctx.translate(P.x, P.y); ctx.scale(1 / P.sq ** .3, P.sq); const run = P.on ? Math.sin(t * 20) * 3 : 0;
        ctx.fillStyle = '#f28dbc'; ctx.beginPath(); ctx.ellipse(0, 4, 18, 15, 0, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.moveTo(-14, -8); ctx.lineTo(-10, -24); ctx.lineTo(-2, -10); ctx.moveTo(14, -8); ctx.lineTo(10, -24); ctx.lineTo(2, -10); ctx.fill();
        ctx.strokeStyle = '#f28dbc'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-16, 8); ctx.quadraticCurveTo(-34, 0 + run, -30, -16); ctx.stroke();
        ctx.fillStyle = '#261b26'; ctx.beginPath(); ctx.ellipse(-6, 0, 5, 6, 0, 0, 7); ctx.ellipse(8, 0, 5, 6, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#7fa85e'; ctx.fillRect(-8, -2, 3, 3); ctx.fillRect(6, -2, 3, 3);
        ctx.fillStyle = '#fbeaf4'; ctx.fillRect(-2, -14, 3, 8); ctx.restore();
        const sc = score + Math.floor(dist / 20);
        G.hud(`<b>Puntos ${sc}</b><span>Velocidad ${Math.round(speed)}</span><span>Récord ${best('nekorun')}</span>`);
        if (over) { const rec = setBest('nekorun', sc); G.over('💥 ¡Fin del recorrido!', `${sc} puntos${rec ? ' · ¡Nuevo récord!' : ''}`, 'Correr otra vez', reset); }
      });
      return G.destroy;
    } });

  /* =================== Damas =================== */
  add({ id: 'checkers', name: 'Damas', cat: 'Estrategia', icon: '⛀', grad: ['#7a4a2a', '#ff4fa3'], desc: 'Damas internacionales en tablero de 8×8 contra la computadora. Capturar es obligatorio.', how: 'Toca una ficha rosa y luego su destino · Las damas se coronan al llegar al final',
    mount(st) {
      const root = dom(st, `<div class="g12"><div class="g12-bar"><select class="input-text" data-d style="width:auto"><option value="2">Fácil</option><option value="4" selected>Normal</option><option value="6">Difícil</option></select><button class="btn-primary" data-new>Nueva partida</button></div><div class="ck" data-b></div><div class="g12-msg" data-msg></div></div>`);
      let g, sel, busy, over;
      const P = 1, C = 2; // P = jugador (rosa, abajo) · C = computadora (negras, arriba)
      const own = (v, p) => v && (v & 3) === p, king = v => v & 4;
      function reset() { g = Array(64).fill(0); for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) if ((r + c) % 2) g[r * 8 + c] = C; for (let r = 5; r < 8; r++) for (let c = 0; c < 8; c++) if ((r + c) % 2) g[r * 8 + c] = P; sel = -1; busy = false; over = false; draw('Te toca: mueve una ficha rosa.'); }
      function movesOf(b, p) {
        const caps = [], steps = [];
        for (let i = 0; i < 64; i++) { if (!own(b[i], p)) continue; const r = i >> 3, c = i & 7, dirs = king(b[i]) ? [[-1, -1], [-1, 1], [1, -1], [1, 1]] : p === P ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]];
          for (const [dr, dc] of dirs) { const r1 = r + dr, c1 = c + dc, r2 = r + 2 * dr, c2 = c + 2 * dc; if (r1 < 0 || r1 > 7 || c1 < 0 || c1 > 7) continue; const j = r1 * 8 + c1; if (!b[j]) steps.push([i, j, -1]); else if (own(b[j], 3 - p) && r2 >= 0 && r2 < 8 && c2 >= 0 && c2 < 8 && !b[r2 * 8 + c2]) caps.push([i, r2 * 8 + c2, j]); } }
        return caps.length ? caps : steps;
      }
      function apply(b, m) { const n = b.slice(), v = n[m[0]]; n[m[0]] = 0; n[m[1]] = v; if (m[2] >= 0) n[m[2]] = 0; const r = m[1] >> 3; if ((v & 3) === P && r === 0) n[m[1]] |= 4; if ((v & 3) === C && r === 7) n[m[1]] |= 4; return n; }
      const more = (b, i, p) => movesOf(b, p).filter(m => m[0] === i && m[2] >= 0);
      const evalB = b => { let s = 0; for (let i = 0; i < 64; i++) { if (!b[i]) continue; const v = (king(b[i]) ? 3 : 1) + ((b[i] & 3) === C ? (i >> 3) * .05 : (7 - (i >> 3)) * .05); s += (b[i] & 3) === C ? v : -v; } return s; };
      function seq(b, m, p) { let nb = apply(b, m); if (m[2] >= 0) { let ext = more(nb, m[1], p); while (ext.length) { nb = apply(nb, ext[0]); ext = more(nb, ext[0][1], p); } } return nb; }
      function mm(b, d, al, be, p) { const ms = movesOf(b, p); if (!d || !ms.length) return ms.length ? evalB(b) : (p === C ? -99 : 99); if (p === C) { let v = -Infinity; for (const m of ms) { v = Math.max(v, mm(seq(b, m, C), d - 1, al, be, P)); al = Math.max(al, v); if (al >= be) break; } return v; } let v = Infinity; for (const m of ms) { v = Math.min(v, mm(seq(b, m, P), d - 1, al, be, C)); be = Math.min(be, v); if (al >= be) break; } return v; }
      function draw(msg) {
        const legal = sel >= 0 ? movesOf(g, P).filter(m => m[0] === sel).map(m => m[1]) : [];
        root.querySelector('[data-b]').innerHTML = g.map((v, i) => `<button data-i="${i}" class="${((i >> 3) + (i & 7)) % 2 ? 'd' : 'l'}${i === sel ? ' sel' : ''}${legal.includes(i) ? ' mv' : ''}">${v ? `<i class="${(v & 3) === P ? 'r' : 'b'}${king(v) ? ' k' : ''}"></i>` : ''}</button>`).join('');
        if (msg) root.querySelector('[data-msg]').textContent = msg;
      }
      function cpu() {
        const ms = movesOf(g, C); if (!ms.length) { over = true; setBest('checkers', best('checkers') + 1); return draw('🎉 ¡Ganaste! La computadora no tiene jugadas.'); }
        const d = +root.querySelector('[data-d]').value; let bm = ms[0], bv = -Infinity;
        for (const m of shuffle(ms.slice())) { const v = mm(seq(g, m, C), d - 1, -Infinity, Infinity, P); if (v > bv) { bv = v; bm = m; } }
        g = seq(g, bm, C); busy = false;
        if (!movesOf(g, P).length) { over = true; return draw('😿 Perdiste: no te quedan jugadas.'); }
        draw('Te toca.' + (movesOf(g, P)[0][2] >= 0 ? ' Hay captura obligatoria.' : ''));
      }
      root.querySelector('[data-b]').addEventListener('click', e => {
        const b = e.target.closest('[data-i]'); if (!b || busy || over) return; const i = +b.dataset.i;
        if (own(g[i], P)) { sel = i; return draw(); }
        if (sel < 0) return;
        const m = movesOf(g, P).find(x => x[0] === sel && x[1] === i); if (!m) return;
        g = apply(g, m);
        if (m[2] >= 0 && more(g, i, P).length) { sel = i; return draw('¡Sigue capturando con la misma ficha!'); }
        sel = -1; busy = true; draw('La computadora piensa…'); setTimeout(cpu, 350);
      });
      root.querySelector('[data-new]').onclick = reset; reset();
    } });

  /* =================== Batalla naval =================== */
  add({ id: 'battleship', name: 'Batalla naval', cat: 'Estrategia', icon: '🚢', grad: ['#0b3550', '#38bdf8'], desc: 'Hunde la flota enemiga antes de que la computadora hunda la tuya.', how: 'Dispara tocando el tablero enemigo · ✕ rojo = impacto',
    mount(st) {
      const root = dom(st, `<div class="g12"><div class="g12-bar"><button class="btn-primary" data-new>Nueva partida</button><button class="btn-secondary" data-shuffle>Recolocar mi flota</button></div><div class="bs-wrap"><div><p style="text-align:center;margin:0 0 6px">Tu flota</p><div class="bs" data-me></div></div><div><p style="text-align:center;margin:0 0 6px">Enemigo</p><div class="bs enemy" data-en></div></div></div><div class="g12-msg" data-msg></div></div>`);
      const SH = [5, 4, 3, 3, 2]; let me, en, turn, over, targets, shots;
      function place() { const b = Array(100).fill(0), ships = []; SH.forEach((n, id) => { for (;;) { const h = Math.random() < .5, r = Math.floor(Math.random() * (h ? 10 : 11 - n)), c = Math.floor(Math.random() * (h ? 11 - n : 10)); const cells = [...Array(n)].map((_, k) => h ? r * 10 + c + k : (r + k) * 10 + c); if (cells.every(i => !b[i])) { cells.forEach(i => b[i] = id + 1); ships.push(cells); break; } } }); return { b, ships, hit: new Set(), miss: new Set() }; }
      const sunk = (P, id) => P.ships[id].every(i => P.hit.has(i));
      const allSunk = P => P.ships.every((_, id) => sunk(P, id));
      function draw(msg) {
        const cell = (P, i, show) => { const s = P.b[i]; let c = ''; if (P.hit.has(i)) c = s && sunk(P, s - 1) ? 'k' : 'h'; else if (P.miss.has(i)) c = 'm'; else if (show && s) c = 's'; return `<button data-i="${i}" class="${c}" aria-label="${String.fromCharCode(65 + Math.floor(i / 10))}${i % 10 + 1}"></button>`; };
        root.querySelector('[data-me]').innerHTML = me.b.map((_, i) => cell(me, i, true)).join('');
        root.querySelector('[data-en]').innerHTML = en.b.map((_, i) => cell(en, i, over)).join('');
        if (msg) root.querySelector('[data-msg]').textContent = msg;
      }
      function reset() { me = place(); en = place(); turn = 'me'; over = false; targets = []; shots = 0; draw('Dispara al tablero enemigo.'); }
      function fire(P, i) { if (P.b[i]) { P.hit.add(i); return sunk(P, P.b[i] - 1) ? 'sunk' : 'hit'; } P.miss.add(i); return 'miss'; }
      function cpu() {
        let i; targets = targets.filter(x => !me.hit.has(x) && !me.miss.has(x));
        if (targets.length) i = targets.shift(); else { const free = [...Array(100).keys()].filter(x => !me.hit.has(x) && !me.miss.has(x) && ((Math.floor(x / 10) + x) % 2 === 0)); const pool = free.length ? free : [...Array(100).keys()].filter(x => !me.hit.has(x) && !me.miss.has(x)); i = pool[Math.floor(Math.random() * pool.length)]; }
        const r = fire(me, i);
        if (r === 'hit') { const rr = Math.floor(i / 10), c = i % 10; [[rr - 1, c], [rr + 1, c], [rr, c - 1], [rr, c + 1]].forEach(([a, b]) => { if (a >= 0 && a < 10 && b >= 0 && b < 10) targets.push(a * 10 + b); }); }
        if (r === 'sunk') targets = [];
        if (allSunk(me)) { over = true; return draw('😿 La computadora hundió tu flota.'); }
        turn = 'me'; draw(r === 'miss' ? 'Te toca.' : r === 'hit' ? '¡Te dieron! Te toca.' : '¡Hundieron un barco tuyo! Te toca.');
      }
      root.querySelector('[data-en]').addEventListener('click', e => {
        const b = e.target.closest('[data-i]'); if (!b || turn !== 'me' || over) return; const i = +b.dataset.i;
        if (en.hit.has(i) || en.miss.has(i)) return; shots++;
        const r = fire(en, i);
        if (allSunk(en)) { over = true; const rec = setBest('battleship', 1000 - shots); return draw(`🎉 ¡Victoria en ${shots} disparos!${rec ? ' Nuevo récord.' : ''}`); }
        turn = 'cpu'; draw(r === 'miss' ? 'Agua. Turno de la computadora…' : r === 'hit' ? '¡Impacto! Turno de la computadora…' : '¡Hundido! Turno de la computadora…'); setTimeout(cpu, 500);
      });
      root.querySelector('[data-new]').onclick = reset;
      root.querySelector('[data-shuffle]').onclick = () => { if (!me.hit.size && !me.miss.size) { me = place(); draw('Flota recolocada.'); } else draw('Solo puedes recolocar antes de que empiecen los disparos.'); };
      reset();
    } });

  /* =================== Ahorcado =================== */
  const WORDS = { Animales: ['ajolote', 'jaguar', 'colibri', 'tortuga', 'delfin', 'murcielago', 'pinguino', 'quetzal', 'camaleon', 'elefante', 'mariposa', 'tiburon', 'coyote', 'flamenco', 'armadillo'], Tecnologia: ['teclado', 'pantalla', 'algoritmo', 'servidor', 'navegador', 'procesador', 'internet', 'programa', 'tableta', 'escritorio', 'memoria', 'videojuego', 'robot', 'satelite', 'bateria'], Comida: ['tamales', 'pozole', 'enchilada', 'quesadilla', 'chilaquiles', 'guacamole', 'churros', 'elote', 'tlayuda', 'mole', 'horchata', 'pambazo', 'sopes', 'tostada', 'concha'], Ciencia: ['molecula', 'gravedad', 'galaxia', 'fotosintesis', 'electron', 'volcan', 'planeta', 'celula', 'energia', 'magnetismo', 'oxigeno', 'evolucion', 'atomo', 'cometa', 'eclipse'] };
  add({ id: 'hangman', name: 'Ahorcado', cat: 'Palabras', icon: '🔤', grad: ['#7c3aed', '#ff4fa3'], desc: 'Adivina la palabra letra por letra antes de completar el dibujo. 4 categorías.', how: 'Toca las letras o usa el teclado',
    mount(st) {
      const root = dom(st, `<div class="g12"><div class="g12-bar"><select class="input-text" data-c style="width:auto">${Object.keys(WORDS).map(k => `<option>${k}</option>`).join('')}</select><button class="btn-primary" data-new>Nueva palabra</button><span>Racha: <b data-s>0</b></span></div><canvas width="220" height="200" data-cv style="background:#1b1520;border-radius:12px"></canvas><div class="hm-word" data-w></div><div class="kb" data-kb></div><div class="g12-msg" data-msg></div></div>`);
      const cv = root.querySelector('[data-cv]'), cx = cv.getContext('2d'); let word, got, bad, streak = 0, done;
      const ROWS = ['qwertyuiop', 'asdfghjklñ', 'zxcvbnm'];
      function art() { cx.clearRect(0, 0, 220, 200); cx.strokeStyle = '#d8cfe0'; cx.lineWidth = 4; cx.lineCap = 'round'; const L = [[20, 185, 140, 185], [50, 185, 50, 20], [50, 20, 140, 20], [140, 20, 140, 45]]; L.forEach(([a, b, c, d]) => { cx.beginPath(); cx.moveTo(a, b); cx.lineTo(c, d); cx.stroke(); }); cx.strokeStyle = '#ff4fa3';
        const parts = [() => { cx.beginPath(); cx.arc(140, 62, 17, 0, 7); cx.stroke(); }, () => { cx.beginPath(); cx.moveTo(140, 79); cx.lineTo(140, 125); cx.stroke(); }, () => { cx.beginPath(); cx.moveTo(140, 90); cx.lineTo(118, 108); cx.stroke(); }, () => { cx.beginPath(); cx.moveTo(140, 90); cx.lineTo(162, 108); cx.stroke(); }, () => { cx.beginPath(); cx.moveTo(140, 125); cx.lineTo(122, 155); cx.stroke(); }, () => { cx.beginPath(); cx.moveTo(140, 125); cx.lineTo(158, 155); cx.stroke(); }];
        for (let i = 0; i < bad.size; i++) parts[i] && parts[i](); }
      function draw(msg) { root.querySelector('[data-w]').textContent = [...word].map(ch => got.has(ch) || done ? ch : '_').join(''); root.querySelector('[data-kb]').innerHTML = ROWS.map(r => `<div>${[...r].map(ch => `<button data-k="${ch}" class="${got.has(ch) ? 'g' : bad.has(ch) ? 'x' : ''}">${ch.toUpperCase()}</button>`).join('')}</div>`).join(''); root.querySelector('[data-s]').textContent = streak; root.querySelector('[data-msg]').textContent = msg || `Vidas: ${6 - bad.size}`; art(); }
      function reset() { const l = WORDS[root.querySelector('[data-c]').value]; word = l[Math.floor(Math.random() * l.length)]; got = new Set(); bad = new Set(); done = false; draw(); }
      function guess(ch) { if (done || got.has(ch) || bad.has(ch)) return; if (word.includes(ch)) got.add(ch); else bad.add(ch);
        if ([...word].every(c => got.has(c))) { done = true; streak++; setBest('hangman', streak); return draw('🎉 ¡Correcto!'); }
        if (bad.size >= 6) { done = true; streak = 0; return draw('😿 Era: ' + word.toUpperCase()); } draw(); }
      root.addEventListener('click', e => { const k = e.target.closest('[data-k]'); if (k) guess(k.dataset.k); });
      const kd = e => { if (!st.isConnected) return document.removeEventListener('keydown', kd); const w = st.closest('.window'); if (!w || !w.classList.contains('active') || e.target.matches('input,select,textarea')) return; const k = e.key.toLowerCase(); if (/^[a-zñ]$/.test(k)) guess(k); };
      document.addEventListener('keydown', kd);
      root.querySelector('[data-new]').onclick = reset; root.querySelector('[data-c]').onchange = reset; reset();
      return () => document.removeEventListener('keydown', kd);
    } });

  /* =================== Palabra del día (Wordle en español) =================== */
  const W5 = 'abeja,abrir,actor,agudo,aguja,ahora,ajeno,ajeno,alado,alamo,album,alegre,alero,algas,alivio,almas,altar,alzar,amado,amigo,ancho,andar,angel,anime,antes,apoyo,arbol,arena,armas,aroma,arroz,asado,atlas,avena,aviso,ayuda,azote,bahia,baile,bajar,balon,banco,barco,barro,bello,besos,bicho,bingo,blusa,bocas,bolsa,bomba,borde,bravo,brazo,breve,brisa,broma,bruja,bueno,buzon,cable,cabra,cacao,caida,cajon,calle,calma,calor,cambio,campo,canal,canoa,canto,caoba,capaz,carne,carro,carta,casas,causa,cazar,cebra,cerca,cerdo,cerro,chile,chiste,cielo,cinco,cinta,circo,clase,clave,clima,cobre,coche,colas,color,comer,copia,coral,corto,costa,crema,cruce,cubos,cuero,cuento,cuerda,cueva,culto,curso,dados,danza,datos,decir,dedos,delta,denso,deseo,diana,dicha,diente,dieta,disco,dobla,dolor,donde,dorso,drama,ducha,dulce,dunas,duque,ellos,enano,enero,entre,envio,epoca,error,escoba,etapa,exito,fabula,falda,falta,fango,farol,faros,fecha,feria,fibra,fiera,fiesta,final,firma,flaco,flota,fluir,focos,forma,fosil,freno,fresa,frio,fruta,fuego,fuera,fuerte,furia,gafas,galas,ganar,ganso,garra,gatos,gemir,genio,gente,globo,gorra,gotas,grado,grano,grasa,grito,grupo,guapo,guiar,gusto,habla,hacer,hacia,hadas,hasta,heroe,hielo,hijos,hilos,hogar,hojas,hombre,hongo,horno,hotel,huella,huevo,humor,iglu,igual,indio,isla,jabon,jamas,jardin,jaula,joven,joyas,juego,jugar,junio,junto,justo,labio,lados,lapiz,largo,latas,lavar,leche,lento,letra,libro,lider,limon,lindo,linea,listo,llama,llano,llave,lleno,lluvia,lobos,local,locos,lomas,luces,lugar,lunes,madre,magia,mango,manos,manta,mapas,marco,mareo,marzo,mayor,medio,mejor,menos,mente,metal,metro,miedo,miel,minas,mirar,mismo,mitad,modos,molde,monos,monte,moral,morir,motor,mover,mucho,mundo,museo,muslo,nacer,nadar,nariz,naves,negro,nieve,nivel,noche,norte,notas,novia,nubes,nueve,nuevo,obras,ocaso,ocupa,oeste,oidos,olivo,ollas,ondas,opera,orden,oreja,oruga,otoño,padre,pagar,pajaro,palma,palos,panal,papel,parar,pared,parte,pasar,paseo,pasta,patas,patio,pausa,pecho,pegar,peine,perla,perro,pesca,piano,picar,pieza,pinta,pista,plano,plata,playa,plaza,pluma,pobre,poder,poema,pollo,polvo,poner,porte,posar,potro,prado,precio,premio,presa,prisa,prosa,pueblo,puede,pulpo,punto,quedo,queso,rabia,radio,ramas,rampa,rango,rapaz,rasgo,ratas,rayos,razon,reina,reloj,remar,resto,retos,reyes,rezar,ricos,riego,rival,robar,rocas,rodeo,rojas,rollo,rombo,ronda,ropas,rosas,rubio,rueda,ruido,rumbo,sabio,sabor,sacar,salir,salsa,salto,salud,santo,sauce,secar,sello,selva,senda,señal,serie,siglo,silla,sitio,sobre,solar,soñar,sonar,sopas,suave,subir,sucio,suelo,sueño,suave,sumar,tabla,tacos,talla,tanto,tarde,tarea,techo,tecla,telar,temas,tenis,tiara,tigre,tinta,tirar,titan,tocar,todos,tomar,torre,total,traje,trato,trazo,trigo,tropa,tumba,turno,ultra,union,usado,vacas,vagon,valle,valor,vapor,vasos,vejez,velas,veloz,vena,venir,venta,verde,versos,viaje,vidas,video,vieja,viejo,vigor,vinos,visto,vivir,volar,votos,yerba,yogur,zanja,zorro'.split(',').filter(w => /^[a-zñ]{5}$/.test(w));
  const W5S = [...new Set(W5)];
  add({ id: 'wordle', name: 'Palabra del día', cat: 'Palabras', icon: '🟩', grad: ['#16a34a', '#ca8a04'], desc: 'Adivina la palabra de 5 letras en 6 intentos. Una nueva cada día, y modo libre.', how: 'Escribe una palabra y pulsa Enviar · Verde: letra en su lugar · Amarillo: está en otro lugar',
    mount(st) {
      const root = dom(st, `<div class="g12"><div class="g12-bar"><button class="btn-secondary" data-day>Del día</button><button class="btn-secondary" data-free>Libre</button><span data-mode></span><span>Racha: <b data-s>0</b></span></div><div class="wd" data-g></div><div class="g12-msg" data-msg></div><div class="kb" data-kb></div></div>`);
      const dayN = Math.floor((Date.now() - new Date(2026, 0, 1)) / 864e5);
      let target, rows, cur, done, mode, streak = +S.get('wd_streak', 0) || 0;
      const ROWS = ['qwertyuiop', 'asdfghjklñ', '↵zxcvbnm⌫'];
      function score(g) { const res = Array(5).fill('x'), t = [...target]; [...g].forEach((ch, i) => { if (t[i] === ch) { res[i] = 'g'; t[i] = null; } }); [...g].forEach((ch, i) => { if (res[i] === 'g') return; const j = t.indexOf(ch); if (j >= 0) { res[i] = 'y'; t[j] = null; } }); return res; }
      function draw(msg) {
        const all = rows.map(r => ({ w: r, s: score(r) }));
        root.querySelector('[data-g]').innerHTML = [...Array(6)].map((_, i) => { const r = all[i], w = r ? r.w : i === rows.length ? cur : ''; return `<div>${[...Array(5)].map((_, j) => `<span class="${r ? r.s[j] : w[j] ? 'f' : ''}">${w[j] || ''}</span>`).join('')}</div>`; }).join('');
        const kc = {}; all.forEach(r => [...r.w].forEach((ch, i) => { const s = r.s[i]; if (s === 'g' || (s === 'y' && kc[ch] !== 'g') || (!kc[ch])) kc[ch] = s === 'x' && kc[ch] ? kc[ch] : s; }));
        root.querySelector('[data-kb]').innerHTML = ROWS.map(r => `<div>${[...r].map(ch => `<button data-k="${ch}" class="${ch === '↵' || ch === '⌫' ? 'w' : ''} ${kc[ch] || ''}">${ch === '↵' ? 'ENVIAR' : ch === '⌫' ? '⌫' : ch.toUpperCase()}</button>`).join('')}</div>`).join('');
        root.querySelector('[data-mode]').textContent = mode === 'day' ? `Palabra #${dayN + 1}` : 'Modo libre';
        root.querySelector('[data-s]').textContent = streak;
        root.querySelector('[data-msg]').textContent = msg || '';
      }
      function start(m) { mode = m; target = m === 'day' ? W5S[(dayN * 7919) % W5S.length] : W5S[Math.floor(Math.random() * W5S.length)]; rows = []; cur = ''; done = false;
        if (m === 'day') { const sv = S.get('wd_day', null); if (sv && sv.n === dayN) { rows = sv.rows; done = sv.done; } } draw(done ? (rows[rows.length - 1] === target ? '✅ Ya resolviste la palabra de hoy.' : 'Era: ' + target.toUpperCase()) : ''); }
      function key(ch) {
        if (done) return;
        if (ch === '⌫') cur = cur.slice(0, -1);
        else if (ch === '↵') { if (cur.length < 5) return draw('Faltan letras'); if (!W5S.includes(cur)) return draw('No está en la lista de palabras'); rows.push(cur); const won = cur === target; cur = '';
          if (won || rows.length === 6) { done = true; if (won) { streak++; setBest('wordle', streak); } else streak = 0; S.set('wd_streak', streak); }
          if (mode === 'day') S.set('wd_day', { n: dayN, rows, done });
          return draw(done ? (rows[rows.length - 1] === target ? `🎉 ¡Lo lograste en ${rows.length}!` : 'Era: ' + target.toUpperCase()) : ''); }
        else if (cur.length < 5) cur += ch;
        draw();
      }
      root.addEventListener('click', e => { const k = e.target.closest('[data-k]'); if (k) key(k.dataset.k); });
      const kd = e => { if (!st.isConnected) return document.removeEventListener('keydown', kd); const w = st.closest('.window'); if (!w || !w.classList.contains('active') || e.target.matches('input,select,textarea')) return; const k = e.key.toLowerCase(); if (k === 'enter') key('↵'); else if (k === 'backspace') key('⌫'); else if (/^[a-zñ]$/.test(k)) key(k); };
      document.addEventListener('keydown', kd);
      root.querySelector('[data-day]').onclick = () => start('day'); root.querySelector('[data-free]').onclick = () => start('free');
      start('day');
      return () => document.removeEventListener('keydown', kd);
    } });

  /* =================== Rompecabezas 15 =================== */
  add({ id: 'puzzle15', name: 'Rompecabezas 15', cat: 'Puzles', icon: '🔢', grad: ['#9b7bff', '#ff4fa3'], desc: 'Ordena las fichas deslizándolas al hueco. Con números o con la imagen de la mascota.', how: 'Toca una ficha junto al hueco · Flechas del teclado',
    mount(st) {
      const root = dom(st, `<div class="g12"><div class="g12-bar"><select class="input-text" data-n style="width:auto"><option value="3">3×3</option><option value="4" selected>4×4</option><option value="5">5×5</option></select><select class="input-text" data-v style="width:auto"><option value="num">Números</option><option value="img">Imagen</option></select><button class="btn-primary" data-new>Mezclar</button><span>Movimientos: <b data-m>0</b></span></div><div class="p15" data-b></div><div class="g12-msg" data-msg></div></div>`);
      let n, b, moves, done;
      const solvable = a => { let inv = 0; const f = a.filter(x => x); for (let i = 0; i < f.length; i++) for (let j = i + 1; j < f.length; j++) if (f[i] > f[j]) inv++; if (n % 2) return inv % 2 === 0; const row = Math.floor(a.indexOf(0) / n); return (inv + (n - row)) % 2 === 1; };
      function reset() { n = +root.querySelector('[data-n]').value; do { b = shuffle([...Array(n * n).keys()]); } while (!solvable(b) || b.every((v, i) => v === (i + 1) % (n * n))); moves = 0; done = false; draw(); }
      function draw(msg) { const B = root.querySelector('[data-b]'), img = root.querySelector('[data-v]').value === 'img'; B.className = 'p15' + (img ? ' img' : ''); B.style.gridTemplateColumns = `repeat(${n},1fr)`;
        B.innerHTML = b.map((v, i) => { if (!v) return `<button class="e" data-i="${i}"></button>`; const k = v - 1, x = k % n, y = Math.floor(k / n); return `<button data-i="${i}" style="${img ? `background-image:url(media/brand/mascota.svg),linear-gradient(135deg,#2a1b2c,#170f19);background-size:${n * 100}% ${n * 100}%,cover;background-position:${x / (n - 1) * 100}% ${y / (n - 1) * 100}%,0 0` : ''}">${img ? '' : v}</button>`; }).join('');
        root.querySelector('[data-m]').textContent = moves; root.querySelector('[data-msg]').textContent = msg || ''; }
      function tap(i) { if (done) return; const e = b.indexOf(0), r = Math.floor(i / n), c = i % n, er = Math.floor(e / n), ec = e % n; if (Math.abs(r - er) + Math.abs(c - ec) !== 1) return; [b[i], b[e]] = [b[e], b[i]]; moves++;
        if (b.every((v, k) => v === (k + 1) % (n * n))) { done = true; const rec = setBest('puzzle15', 10000 - moves * (6 - n)); return draw(`🎉 ¡Resuelto en ${moves} movimientos!${rec ? ' Nuevo récord.' : ''}`); } draw(); }
      root.querySelector('[data-b]').addEventListener('click', e => { const t = e.target.closest('[data-i]'); if (t) tap(+t.dataset.i); });
      const kd = e => { if (!st.isConnected) return document.removeEventListener('keydown', kd); const w = st.closest('.window'); if (!w || !w.classList.contains('active')) return; const em = b.indexOf(0), d = { ArrowUp: n, ArrowDown: -n, ArrowLeft: 1, ArrowRight: -1 }[e.key]; if (d === undefined) return; const t = em + d; if (t < 0 || t >= n * n || (Math.abs(d) === 1 && Math.floor(t / n) !== Math.floor(em / n))) return; e.preventDefault(); tap(t); };
      document.addEventListener('keydown', kd);
      root.querySelector('[data-new]').onclick = reset; root.querySelector('[data-n]').onchange = reset; root.querySelector('[data-v]').onchange = () => draw();
      reset(); return () => document.removeEventListener('keydown', kd);
    } });

  /* =================== Ritmo Neko =================== */
  add({ id: 'rhythm', name: 'Ritmo Neko', cat: 'Acción', icon: '🎵', grad: ['#ff4fa3', '#9b7bff'], desc: 'Juego de ritmo de 4 carriles con música sintetizada en vivo. ¡Pulsa al compás!', how: 'D F J K o toca los carriles cuando la nota llegue a la línea',
    mount(st) {
      const G = E.canvasGame(st, 520, 640, { pad: false }), { ctx, W, H } = G;
      const LANES = 4, LX = i => 70 + i * 100, HIT = H - 110, KEYS = ['KeyD', 'KeyF', 'KeyJ', 'KeyK'], COLS = ['#ff4fa3', '#9b7bff', '#22e3a3', '#ffd166'];
      let ac = null, notes = [], t0 = 0, bpm = 112, score = 0, combo = 0, maxc = 0, judge = '', jt = 0, over = false, flash = [0, 0, 0, 0], started = false, nextBeat = 0, song = 0;
      const pat = [[0, 2], [1], [2], [3, 1], [0], [2, 3], [1], [3], [0, 1], [2], [1, 3], [0], [3], [2], [1, 0], [3, 2]];
      function tone(time, f, dur, type = 'sine', vol = .15) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, time); g.gain.setValueAtTime(vol, time); g.gain.exponentialRampToValueAtTime(.001, time + dur); o.connect(g).connect(ac.destination); o.start(time); o.stop(time + dur + .02); }
      function kick(time) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(150, time); o.frequency.exponentialRampToValueAtTime(40, time + .15); g.gain.setValueAtTime(.6, time); g.gain.exponentialRampToValueAtTime(.001, time + .2); o.connect(g).connect(ac.destination); o.start(time); o.stop(time + .22); }
      const SCALE = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3];
      function start() { if (started) return; started = true; try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { ac = null; } t0 = (ac ? ac.currentTime : performance.now() / 1000) + 1.2; nextBeat = 0; notes = []; score = 0; combo = 0; maxc = 0; over = false; G.hideOver(); song = 0; }
      const now = () => ac ? ac.currentTime : performance.now() / 1000;
      function hit(l) { if (!started) { start(); return; } flash[l] = .15; const tn = now(); let bestN = null, bd = 1; notes.forEach(n => { if (n.l === l && !n.done) { const d = Math.abs(n.t - tn); if (d < bd) { bd = d; bestN = n; } } });
        if (bestN && bd < .16) { bestN.done = true; const p = bd < .05 ? 300 : bd < .1 ? 150 : 50; score += p * (1 + Math.floor(combo / 10) * .1); combo++; maxc = Math.max(maxc, combo); judge = bd < .05 ? '¡PERFECTO!' : bd < .1 ? '¡BIEN!' : 'OK'; jt = .5; if (ac) tone(tn, SCALE[(l * 2 + combo) % 8] * 2, .12, 'triangle', .08); }
        else { combo = 0; judge = 'FALLO'; jt = .4; } }
      const kd = e => { if (!st.isConnected) return; const w = st.closest('.window'); if (!w || !w.classList.contains('active')) return; const i = KEYS.indexOf(e.code); if (i >= 0 && !e.repeat) { e.preventDefault(); hit(i); } if (e.code === 'Space' && !started) start(); };
      document.addEventListener('keydown', kd);
      G.cv.addEventListener('pointerdown', e => { const [x] = G.ptr(e); hit(Math.max(0, Math.min(3, Math.floor((x - 20) / 100)))); });
      G.loop(dt => {
        const tn = now(); const spb = 60 / bpm / 2;
        if (started) {
          while (!over && t0 + nextBeat * spb < tn + 2.2) { const bt = t0 + nextBeat * spb, step = nextBeat % 16, bar = Math.floor(nextBeat / 16);
            if (ac && bt > tn) { if (step % 4 === 0) kick(bt); if (step % 2 === 0) tone(bt, 65.4 * (bar % 4 === 3 ? 1.5 : 1), .18, 'sawtooth', .05); tone(bt, SCALE[(step * 3 + bar) % 8], .1, 'sine', .04); }
            if (step % 2 === 0 || bar > 3) { const p = pat[(nextBeat + bar) % pat.length]; (bar > 1 ? p : p.slice(0, 1)).forEach(l => notes.push({ t: bt, l, done: false })); }
            nextBeat++; if (nextBeat > 16 * 24) { over = true; } }
          notes.forEach(n => { if (!n.done && tn - n.t > .2) { n.done = true; n.miss = true; combo = 0; judge = 'FALLO'; jt = .3; } });
          notes = notes.filter(n => tn - n.t < .5);
          if (over && !notes.some(n => !n.done)) { const sc = Math.round(score), rec = setBest('rhythm', sc); G.over('🎶 ¡Canción terminada!', `${sc} puntos · combo máximo ${maxc}${rec ? ' · ¡Nuevo récord!' : ''}`, 'Jugar otra vez', () => { started = false; start(); }); started = false; }
        }
        const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#120b18'); g.addColorStop(1, '#2a1030'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        for (let i = 0; i < LANES; i++) { ctx.fillStyle = i % 2 ? '#ffffff08' : '#ffffff04'; ctx.fillRect(LX(i) - 48, 0, 96, H); if (flash[i] > 0) { ctx.fillStyle = COLS[i] + '40'; ctx.fillRect(LX(i) - 48, 0, 96, H); flash[i] -= dt; } }
        ctx.strokeStyle = '#ffffffaa'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(20, HIT); ctx.lineTo(W - 20, HIT); ctx.stroke();
        for (let i = 0; i < LANES; i++) { ctx.strokeStyle = COLS[i]; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(LX(i), HIT, 30, 0, 7); ctx.stroke(); ctx.fillStyle = '#fff8'; ctx.font = '700 14px system-ui'; ctx.textAlign = 'center'; ctx.fillText('DFJK'[i], LX(i), HIT + 58); }
        notes.forEach(n => { if (n.done) return; const y = HIT - (n.t - tn) * 380; if (y < -30 || y > H + 30) return; ctx.fillStyle = COLS[n.l]; ctx.beginPath(); ctx.arc(LX(n.l), y, 24, 0, 7); ctx.fill(); ctx.fillStyle = '#fff6'; ctx.beginPath(); ctx.arc(LX(n.l) - 7, y - 7, 7, 0, 7); ctx.fill(); });
        if (jt > 0) { jt -= dt; ctx.globalAlpha = Math.min(1, jt * 3); ctx.fillStyle = judge === 'FALLO' ? '#ff6b6b' : '#fff'; ctx.font = '800 34px system-ui'; ctx.textAlign = 'center'; ctx.fillText(judge, W / 2, HIT - 160); ctx.globalAlpha = 1; }
        if (!started && !over) { ctx.fillStyle = '#fff'; ctx.font = '800 30px system-ui'; ctx.textAlign = 'center'; ctx.fillText('Ritmo Neko', W / 2, H / 2 - 40); ctx.font = '16px system-ui'; ctx.fillStyle = '#d8cfe0'; ctx.fillText('Toca un carril o pulsa Espacio para empezar', W / 2, H / 2); ctx.fillText('Usa D · F · J · K o toca los carriles', W / 2, H / 2 + 26); }
        G.hud(`<b>Puntos ${Math.round(score)}</b><span>Combo ${combo}</span><span>Récord ${best('rhythm')}</span>`);
      });
      return () => { document.removeEventListener('keydown', kd); G.destroy(); if (ac) ac.close().catch(() => {}); };
    } });

  // catálogo: los juegos nuevos aparecen en Inicio, búsqueda, App Center y Game Hub
  const list = E.apps();
  ['solitaire', 'nekorun', 'checkers', 'battleship', 'hangman', 'wordle', 'puzzle15', 'rhythm'].forEach(id => {
    const g = E.GAMES.find(x => x.id === id);
    if (g && !list.find(a => a.id === 'game-' + id)) list.push({ id: 'game-' + id, name: g.name, cat: 'Juegos', icon: g.icon, desc: g.desc, grad: g.grad, game: g.id, gcat: g.cat, v12: true });
  });
  if (E.GAME_CATS) ['Cartas', 'Palabras'].forEach(c => { if (!E.GAME_CATS.includes(c)) E.GAME_CATS.push(c); });
})();
