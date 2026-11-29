/* =====================================================================
   EISEN OS 12 NOVA · Apps creativas: Estudio de Stream, Animador y Miniaturas y memes
   Todo funciona sin conexión (salvo el chat de Twitch, que necesita internet).
   ===================================================================== */
(() => {
  'use strict';
  const E = window.EISEN, K = window.EISENKU, S = E.storage, esc = E.esc, tr = K.tr || (x => x);
  const q = (r, s) => r.querySelector(s), qa = (r, s) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const css = document.createElement('style');
  css.textContent = `
  .c12{display:flex;height:100%;min-height:0;background:var(--e9-bg,#0e0c12);color:var(--e9-text,#eee);font-size:13.5px}
  .c12-main{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:12px;gap:10px;overflow:auto;background:repeating-conic-gradient(#ffffff06 0 25%,transparent 0 50%) 0 0/24px 24px}
  .c12-side{width:300px;flex:0 0 300px;overflow:auto;border-left:1px solid var(--e9-line,#ffffff14);background:var(--e9-elev,#141118);padding:12px;display:flex;flex-direction:column;gap:12px}
  .c12-side h4{margin:4px 0 2px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--e9-muted,#aaa)}
  .c12-row{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.c12-row>label{flex:1 1 120px;display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--e9-muted,#aaa)}
  .c12 input[type=range]{width:100%}.c12 input[type=color]{width:40px;height:32px;border:0;padding:0;background:none;border-radius:8px}
  .c12 .k9-btn{padding:7px 10px}.c12 .k9-btn.on{background:linear-gradient(135deg,#ff5fae,#e0418f);color:#fff;border-color:transparent}
  .c12-note{font-size:12px;color:var(--e9-muted,#aaa);line-height:1.45;margin:0}
  @media (max-width:760px){.c12{flex-direction:column}.c12-side{width:auto;flex:0 0 auto;max-height:46%;border-left:0;border-top:1px solid var(--e9-line,#ffffff14)}}
  /* estudio de stream */
  .sk-stage{position:relative;width:100%;max-width:1100px;aspect-ratio:16/9;border-radius:14px;overflow:hidden;box-shadow:0 20px 50px #0008;font-family:system-ui,sans-serif;color:#fff;container-type:inline-size}
  .sk-stage:fullscreen{border-radius:0;max-width:none}.sk-bg{position:absolute;inset:0;background-size:cover;background-position:center}
  .sk-av{position:absolute;width:34cqw;aspect-ratio:352/482;transition:left .5s cubic-bezier(.2,.8,.2,1),top .5s cubic-bezier(.2,.8,.2,1),width .5s;transform-origin:50% 100%;filter:drop-shadow(0 1.5cqw 2cqw #0009)}
  .sk-av img{width:100%;height:100%;object-fit:contain;display:block}
  .sk-title{position:absolute;left:4cqw;right:4cqw;text-align:center;font-weight:900;letter-spacing:-.02em;text-shadow:0 .4cqw 1.6cqw #000a}
  .sk-big{top:12cqw;font-size:6.4cqw}.sk-sub{top:20.5cqw;font-size:2.6cqw;font-weight:600;opacity:.92}
  .sk-timer{position:absolute;left:0;right:0;top:27cqw;text-align:center;font:800 7cqw/1 ui-monospace,monospace;color:#fff;text-shadow:0 0 3cqw #ff4fa3}
  .sk-bar{position:absolute;left:2cqw;top:2cqw;display:flex;gap:1.2cqw;align-items:center;padding:1cqw 1.8cqw;border-radius:2cqw;background:#0009;backdrop-filter:blur(8px);font-size:1.8cqw;font-weight:700}
  .sk-live{background:#e5484d;padding:.3cqw 1cqw;border-radius:1cqw;font-size:1.4cqw;letter-spacing:.1em}
  .sk-chat{position:absolute;right:2cqw;top:2cqw;bottom:2cqw;width:31cqw;display:flex;flex-direction:column;justify-content:flex-end;gap:.8cqw;overflow:hidden;font-size:1.75cqw}
  .sk-msg{background:#0b0910cc;border-radius:1.4cqw;padding:.8cqw 1.2cqw;line-height:1.35;animation:sk-in .35s cubic-bezier(.2,.8,.2,1);word-wrap:break-word;border-left:.4cqw solid var(--c,#ff4fa3)}
  .sk-msg b{color:var(--c,#ff4fa3)}.sk-msg img{height:2.2cqw;vertical-align:middle}
  @keyframes sk-in{from{opacity:0;transform:translateX(4cqw)}}
  .sk-goal{position:absolute;left:4cqw;bottom:3cqw;width:40cqw;padding:1.2cqw 1.6cqw;border-radius:1.6cqw;background:#0009;font-size:1.7cqw;font-weight:700}
  .sk-goal i{display:block;height:1.2cqw;margin-top:.8cqw;border-radius:1cqw;background:#ffffff22;overflow:hidden}.sk-goal i b{display:block;height:100%;background:linear-gradient(90deg,#ff4fa3,#22e3a3);transition:width .6s}
  .sk-zz{position:absolute;font:800 4cqw system-ui;color:#fff;opacity:0;animation:sk-z 3s infinite}
  @keyframes sk-z{0%{opacity:0;transform:translate(0,0) scale(.6)}30%{opacity:1}100%{opacity:0;transform:translate(4cqw,-8cqw) scale(1.2)}}
  .sk-heart{position:absolute;font-size:3cqw;animation:sk-h 2.6s ease-out forwards;pointer-events:none}@keyframes sk-h{from{transform:translateY(0) scale(.6);opacity:1}to{transform:translateY(-30cqw) scale(1.3) rotate(25deg);opacity:0}}
  .sk-meter{height:8px;border-radius:6px;background:#ffffff18;overflow:hidden}.sk-meter b{display:block;height:100%;width:0;background:linear-gradient(90deg,#22e3a3,#ff4fa3)}
  .sk-slots{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.sk-slots label{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:11px;color:var(--e9-muted,#aaa);cursor:pointer;text-align:center}
  .sk-slots img{width:100%;aspect-ratio:1;object-fit:contain;border-radius:10px;background:#ffffff0d;border:1px dashed #ffffff2a}
  /* animador */
  .fb-canvas{position:relative;max-width:100%;max-height:calc(100% - 120px);aspect-ratio:var(--ar);background:#fff;box-shadow:0 10px 40px #0008;border-radius:6px;touch-action:none;cursor:crosshair}
  .fb-canvas canvas{position:absolute;inset:0;width:100%;height:100%;border-radius:6px}
  .fb-strip{display:flex;gap:6px;overflow-x:auto;width:100%;max-width:1100px;padding:4px 2px}
  .fb-th{flex:0 0 auto;width:86px;aspect-ratio:var(--ar);background:#fff;border-radius:6px;border:3px solid transparent;cursor:pointer;position:relative;overflow:hidden}
  .fb-th.on{border-color:#ff4fa3}.fb-th span{position:absolute;left:3px;top:2px;font:700 10px system-ui;color:#333;background:#fffc;border-radius:4px;padding:0 4px}.fb-th canvas{width:100%;height:100%;display:block}
  .fb-pal{display:grid;grid-template-columns:repeat(8,1fr);gap:5px}.fb-pal button{aspect-ratio:1;border-radius:8px;border:2px solid #0000;cursor:pointer}.fb-pal button.on{border-color:#fff;box-shadow:0 0 0 2px #ff4fa3}
  /* miniaturas */
  .tm-wrap{position:relative;max-width:100%;max-height:100%;aspect-ratio:var(--ar);box-shadow:0 10px 40px #0008;border-radius:6px;overflow:hidden;touch-action:none}
  .tm-wrap canvas{width:100%;height:100%;display:block}
  .tm-layers{display:flex;flex-direction:column;gap:4px}.tm-layers button{text-align:left;display:flex;gap:6px;align-items:center;padding:6px 8px;border-radius:8px;border:1px solid var(--e9-line,#ffffff14);background:transparent;color:inherit;cursor:pointer;font-size:12.5px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
  .tm-layers button.on{border-color:#ff4fa3;background:#ff4fa31a}
  .tm-st{display:grid;grid-template-columns:repeat(8,1fr);gap:4px}.tm-st button{font-size:22px;padding:4px;border-radius:8px;border:1px solid var(--e9-line,#ffffff14);background:transparent;cursor:pointer}`;
  document.head.appendChild(css);
  const toBlob = (cv, type = 'image/png', qv = .92) => new Promise(r => cv.toBlob(r, type, qv));
  async function saveOut(name, blob, folder = 'images') { try { await E.saveToFiles(name, blob, folder); } catch { /* sin Archivos */ } E.download(name, blob); }
  const stamp = () => new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');

  /* ======================================================================
     GIF animado (GIF89a, paleta global por popularidad, LZW como omggif)
     ====================================================================== */
  function gifEncode(frames, w, h, delayMs) {
    const counts = new Map();
    for (const f of frames) { const d = f.data; for (let i = 0; i < d.length; i += 16) { const k = (d[i] >> 3) << 10 | (d[i + 1] >> 3) << 5 | (d[i + 2] >> 3); counts.set(k, (counts.get(k) || 0) + 1); } }
    const pal = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 256).map(([k]) => [((k >> 10) & 31) * 8 + 4, ((k >> 5) & 31) * 8 + 4, (k & 31) * 8 + 4]);
    while (pal.length < 256) pal.push([0, 0, 0]);
    const cache = new Map();
    const near = (r, g, b) => { const k = (r >> 2) << 12 | (g >> 2) << 6 | (b >> 2); let v = cache.get(k); if (v !== undefined) return v; let bi = 0, bd = 1e9; for (let i = 0; i < 256; i++) { const p = pal[i], dr = p[0] - r, dg = p[1] - g, db = p[2] - b, dd = dr * dr * 2 + dg * dg * 4 + db * db * 3; if (dd < bd) { bd = dd; bi = i; } } cache.set(k, bi); return bi; };
    const out = []; const push = (...b) => { for (const x of b) out.push(x); }; const u16 = v => [v & 255, (v >> 8) & 255];
    push(...[...'GIF89a'].map(c => c.charCodeAt(0)), ...u16(w), ...u16(h), 0xF7, 0, 0);
    pal.forEach(p => push(p[0], p[1], p[2]));
    push(0x21, 0xFF, 11, ...[...'NETSCAPE2.0'].map(c => c.charCodeAt(0)), 3, 1, 0, 0, 0);
    const delay = Math.max(2, Math.round(delayMs / 10));
    for (const f of frames) {
      push(0x21, 0xF9, 4, 0x04, ...u16(delay), 0, 0, 0x2C, 0, 0, 0, 0, ...u16(w), ...u16(h), 0, 8);
      const d = f.data, idx = new Uint8Array(w * h); for (let i = 0, j = 0; i < idx.length; i++, j += 4) idx[i] = near(d[j], d[j + 1], d[j + 2]);
      const bytes = lzw(idx, 8); for (let i = 0; i < bytes.length; i += 255) { const n = Math.min(255, bytes.length - i); out.push(n); for (let k = 0; k < n; k++) out.push(bytes[i + k]); } out.push(0);
    }
    out.push(0x3B); return new Blob([new Uint8Array(out)], { type: 'image/gif' });
  }
  function lzw(ix, minCode) {
    const clear = 1 << minCode, eoi = clear + 1, out = []; let size = minCode + 1, next = eoi + 1, table = new Map(), cur = 0, shift = 0;
    const emit = c => { cur |= c << shift; shift += size; while (shift >= 8) { out.push(cur & 255); cur >>>= 8; shift -= 8; } };
    emit(clear); let ib = ix[0];
    for (let i = 1; i < ix.length; i++) {
      const k = ix[i], key = ib << 8 | k, c = table.get(key);
      if (c === undefined) { emit(ib); if (next === 4096) { emit(clear); size = minCode + 1; next = eoi + 1; table = new Map(); } else { if (next >= (1 << size)) size++; table.set(key, next++); } ib = k; } else ib = c;
    }
    emit(ib); emit(eoi); if (shift > 0) out.push(cur & 255); return out;
  }
  K.gifEncode = gifEncode;

  /* ======================================================================
     ESTUDIO DE STREAM
     ====================================================================== */
  const SKDEF = { scene: 'start', bg: 'nova', title: '¡Empezamos en un momento!', sub: 'Innova. Explora. Crea.', liveTitle: 'Charla y proyectos', pauseText: 'Ya volvemos', endText: '¡Gracias por acompañarme!', socials: '', minutes: 5, goalLabel: 'Meta de seguidores', goalCur: 0, goalTgt: 100, channel: '', sens: 35, bounce: 1, chat: true, av: {} };
  K.define('streamkit', {
    init(b) {
      const C = Object.assign({}, SKDEF, S.get('s12_stream', {}));
      const save = () => { try { S.set('s12_stream', C); } catch { E.toast(tr('No se pudo guardar: las imágenes son muy grandes')); } };
      const AV = { a: 'media/brand/mascota-seria.svg', b: 'media/brand/mascota.svg', c: 'media/brand/mascota-seria-parpadeo.svg', d: 'media/brand/mascota-parpadeo.svg' };
      const av = k => C.av[k] || (k === 'c' || k === 'd' ? (C.av.a ? '' : AV[k]) : AV[k]);
      b.innerHTML = `<div class="c12"><div class="c12-main"><div class="sk-stage" data-stage tabindex="0"><div class="sk-bg" data-bg></div><div data-layer></div><div class="sk-av" data-av><img data-img alt=""></div></div>
        <div class="c12-row" style="justify-content:center">${[['start', '⏳ Empezando'], ['live', '🔴 En vivo'], ['pause', '☕ Pausa'], ['end', '👋 Despedida']].map(([k, l], i) => `<button class="k9-btn" data-scene="${k}" title="${i + 1}">${esc(tr(l))}</button>`).join('')}<button class="k9-btn" data-full>⛶ ${esc(tr('Pantalla completa'))}</button><button class="k9-btn" data-hearts>💖</button></div>
        <p class="c12-note" style="text-align:center;max-width:720px">${esc(tr('Para transmitir: pon el escenario en pantalla completa y captura la pantalla con PRISM Live, OBS o Streamlabs. Teclas 1–4 cambian de escena.'))}</p></div>
        <aside class="c12-side">
          <h4>${esc(tr('Fondo'))}</h4><div class="c12-row">${[['nova', 'NOVA'], ['dark', tr('Oscuro')], ['green', tr('Croma verde')], ['pink', tr('Rosa')]].map(([k, l]) => `<button class="k9-btn" data-bgk="${k}">${esc(l)}</button>`).join('')}</div>
          <h4>${esc(tr('Avatar PNGtuber'))}</h4>
          <div class="sk-slots">${[['a', 'Boca cerrada'], ['b', 'Boca abierta'], ['c', 'Parpadeo'], ['d', 'Parpadeo hablando']].map(([k, l]) => `<label><img data-slot="${k}" alt=""><span>${esc(tr(l))}</span><input type="file" accept="image/*" data-file="${k}" hidden></label>`).join('')}</div>
          <div class="c12-row"><button class="k9-btn" data-resetav>${esc(tr('Usar la mascota EISENKU'))}</button></div>
          <div class="c12-row"><button class="k9-btn" data-mic>🎤 ${esc(tr('Activar micrófono'))}</button><span class="c12-note" data-micst></span></div>
          <div class="sk-meter"><b data-meter></b></div>
          <div class="c12-row"><label>${esc(tr('Sensibilidad'))}<input type="range" min="5" max="90" data-k="sens"></label><label>${esc(tr('Rebote'))}<input type="range" min="0" max="2" step=".1" data-k="bounce"></label></div>
          <p class="c12-note">${esc(tr('En Android, algunas apps de directo dejan de oír el micrófono si otra app lo usa. Haz una prueba corta antes de transmitir.'))}</p>
          <h4>${esc(tr('Chat de Twitch'))}</h4>
          <div class="c12-row"><input class="input-text" data-k="channel" placeholder="${esc(tr('nombre_del_canal'))}" style="flex:1"><button class="k9-btn" data-chat>${esc(tr('Conectar'))}</button></div>
          <p class="c12-note" data-chatst>${esc(tr('Solo lectura, sin cuenta ni claves.'))}</p>
          <h4>${esc(tr('Textos'))}</h4>
          <label class="c12-note">${esc(tr('Título al empezar'))}<input class="input-text" data-k="title"></label>
          <label class="c12-note">${esc(tr('Subtítulo'))}<input class="input-text" data-k="sub"></label>
          <label class="c12-note">${esc(tr('Tema del directo'))}<input class="input-text" data-k="liveTitle"></label>
          <label class="c12-note">${esc(tr('Texto de pausa'))}<input class="input-text" data-k="pauseText"></label>
          <label class="c12-note">${esc(tr('Despedida'))}<input class="input-text" data-k="endText"></label>
          <label class="c12-note">${esc(tr('Redes (se ven en la despedida)'))}<input class="input-text" data-k="socials" placeholder="twitch.tv/…"></label>
          <h4>${esc(tr('Cuenta regresiva y meta'))}</h4>
          <div class="c12-row"><label>${esc(tr('Minutos'))}<input class="input-text" type="number" min="0" max="120" data-k="minutes"></label><button class="k9-btn" data-restart>↻ ${esc(tr('Reiniciar'))}</button></div>
          <label class="c12-note">${esc(tr('Meta'))}<input class="input-text" data-k="goalLabel"></label>
          <div class="c12-row"><label>${esc(tr('Actual'))}<input class="input-text" type="number" min="0" data-k="goalCur"></label><label>${esc(tr('Objetivo'))}<input class="input-text" type="number" min="1" data-k="goalTgt"></label></div>
          <div class="c12-row"><button class="k9-btn" data-goal="-1">−1</button><button class="k9-btn" data-goal="1">+1</button></div>
        </aside></div>`;
      const stage = q(b, '[data-stage]'), layer = q(b, '[data-layer]'), avEl = q(b, '[data-av]'), img = q(b, '[data-img]');
      qa(b, '[data-k]').forEach(i => { i.value = C[i.dataset.k]; i.addEventListener('input', () => { C[i.dataset.k] = i.type === 'number' || i.type === 'range' ? +i.value : i.value; save(); if (i.dataset.k === 'minutes') endAt = Date.now() + C.minutes * 60000; render(); }); });
      let endAt = Date.now() + C.minutes * 60000, talking = false, level = 0, blinkUntil = 0, nextBlink = Date.now() + 3000, raf = 0, mic = null, ws = null, msgs = [];
      const BG = { nova: 'url(media/wallpapers/nova-aurora.webp)', dark: 'radial-gradient(60% 60% at 80% 10%,#ff4fa344,transparent),radial-gradient(60% 60% at 10% 100%,#22e3a333,transparent),#0d0a12', green: '#00b140', pink: 'linear-gradient(135deg,#ffd1e8,#f28dbc 60%,#d079a2)' };
      function slots() { qa(b, '[data-slot]').forEach(i => { const v = av(i.dataset.slot); if (v) i.src = v; else i.removeAttribute('src'); }); }
      function render() {
        q(b, '[data-bg]').style.background = BG[C.bg] || BG.nova; q(b, '[data-bg]').style.backgroundSize = 'cover';
        qa(b, '[data-bgk]').forEach(x => x.classList.toggle('on', x.dataset.bgk === C.bg));
        qa(b, '[data-scene]').forEach(x => x.classList.toggle('on', x.dataset.scene === C.scene));
        const goal = `<div class="sk-goal">${esc(C.goalLabel)} · ${C.goalCur}/${C.goalTgt}<i><b style="width:${clamp(C.goalCur / Math.max(1, C.goalTgt) * 100, 0, 100)}%"></b></i></div>`;
        if (C.scene === 'start') { layer.innerHTML = `<div class="sk-title sk-big">${esc(C.title)}</div><div class="sk-title sk-sub">${esc(C.sub)}</div><div class="sk-timer" data-timer></div>${goal}`; Object.assign(avEl.style, { left: '64%', top: '30%', width: '30cqw' }); }
        if (C.scene === 'live') { layer.innerHTML = `<div class="sk-bar"><span class="sk-live">● LIVE</span>${esc(C.liveTitle)}</div><div class="sk-chat" data-chatbox></div>${goal}`; Object.assign(avEl.style, { left: '3%', top: '24%', width: '30cqw' }); drawChat(); }
        if (C.scene === 'pause') { layer.innerHTML = `<div class="sk-title sk-big" style="top:16cqw">${esc(C.pauseText)}</div><div class="sk-title sk-sub" style="top:25cqw">${esc(tr('No te vayas, regreso enseguida'))}</div><span class="sk-zz" style="left:60%;top:46%">z</span><span class="sk-zz" style="left:63%;top:42%;animation-delay:1s">Z</span>`; Object.assign(avEl.style, { left: '35%', top: '38%', width: '30cqw' }); }
        if (C.scene === 'end') { layer.innerHTML = `<div class="sk-title sk-big">${esc(C.endText)}</div><div class="sk-title sk-sub">${esc(C.socials || C.sub)}</div>`; Object.assign(avEl.style, { left: '35%', top: '36%', width: '30cqw' }); }
      }
      function drawChat() { const box = q(layer, '[data-chatbox]'); if (!box) return; box.innerHTML = msgs.slice(-12).map(m => `<div class="sk-msg" style="--c:${esc(m.c)}"><b>${esc(m.n)}</b>: ${m.h}</div>`).join(''); }
      function heart(n = 14, ch = '💖') { for (let i = 0; i < n; i++) { const h = document.createElement('span'); h.className = 'sk-heart'; h.textContent = ch; h.style.left = (8 + Math.random() * 84) + '%'; h.style.top = (70 + Math.random() * 20) + '%'; h.style.animationDelay = Math.random() * .8 + 's'; stage.appendChild(h); setTimeout(() => h.remove(), 3600); } }
      function frame() {
        raf = requestAnimationFrame(frame); if (!b.isConnected) return cancelAnimationFrame(raf);
        const now = Date.now();
        if (mic) { const a = mic.an, d = mic.buf; a.getByteTimeDomainData(d); let s = 0; for (let i = 0; i < d.length; i++) { const v = (d[i] - 128) / 128; s += v * v; } level = level * .6 + Math.sqrt(s / d.length) * 400 * .4; const th = 100 - C.sens; if (level > th) { talking = true; mic.hold = now + 180; } else if (now > (mic.hold || 0)) talking = false; const m = q(b, '[data-meter]'); if (m) m.style.width = clamp(level, 0, 100) + '%'; }
        if (now > nextBlink) { blinkUntil = now + 130; nextBlink = now + 2500 + Math.random() * 4000; }
        const bl = now < blinkUntil, sleep = C.scene === 'pause';
        const key = sleep ? (av('c') ? 'c' : 'a') : talking ? (bl && av('d') ? 'd' : 'b') : (bl && av('c') ? 'c' : 'a');
        const src = av(key) || av('a'); if (img.getAttribute('src') !== src) img.src = src;
        const bob = sleep ? Math.sin(now / 900) * .6 : Math.sin(now / 700) * .35;
        const jump = talking ? clamp(level / 60, 0, 1) * 2.2 * C.bounce : 0;
        avEl.style.transform = `translateY(${-(jump + bob)}cqw) scale(${1 + (talking ? .025 * C.bounce : 0)},${1 - (talking ? .02 * C.bounce : 0)}) rotate(${sleep ? -6 : Math.sin(now / 1300) * 1.2}deg)`;
        const t = q(layer, '[data-timer]'); if (t) { const left = Math.max(0, endAt - now); t.textContent = left ? Math.floor(left / 60000) + ':' + String(Math.floor(left / 1000) % 60).padStart(2, '0') : tr('¡Ya empezamos!'); }
      }
      async function toggleMic() {
        if (mic) { mic.stream.getTracks().forEach(t => t.stop()); mic.ctx.close(); mic = null; talking = false; q(b, '[data-mic]').textContent = '🎤 ' + tr('Activar micrófono'); q(b, '[data-micst]').textContent = ''; return; }
        try { const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true } }); const ctx = new (window.AudioContext || window.webkitAudioContext)(); const src = ctx.createMediaStreamSource(stream), an = ctx.createAnalyser(); an.fftSize = 1024; src.connect(an); mic = { stream, ctx, an, buf: new Uint8Array(an.fftSize) }; q(b, '[data-mic]').textContent = '🔇 ' + tr('Apagar micrófono'); q(b, '[data-micst]').textContent = tr('Escuchando'); }
        catch (e) { q(b, '[data-micst]').textContent = tr('Sin permiso de micrófono'); }
      }
      function connectChat() {
        const ch = String(C.channel || '').trim().toLowerCase().replace(/^#|^https?:\/\/(www\.)?twitch\.tv\//, '').replace(/[^a-z0-9_]/g, '');
        const st = q(b, '[data-chatst]');
        if (ws) { try { ws.close(); } catch { /* ignorar */ } ws = null; }
        if (!ch) { st.textContent = tr('Escribe el nombre de tu canal.'); return; }
        st.textContent = tr('Conectando…');
        try { ws = new WebSocket('wss://irc-ws.chat.twitch.tv:443'); } catch { st.textContent = tr('No se pudo conectar'); return; }
        ws.onopen = () => { ws.send('CAP REQ :twitch.tv/tags twitch.tv/commands'); ws.send('PASS SCHMOOPIIE'); ws.send('NICK justinfan' + (10000 + Math.floor(Math.random() * 80000))); ws.send('JOIN #' + ch); st.textContent = tr('Conectado a') + ' #' + ch; };
        ws.onclose = () => { if (st.isConnected) st.textContent = tr('Desconectado'); };
        ws.onmessage = e => String(e.data).split('\r\n').forEach(line => {
          if (!line) return; if (line.startsWith('PING')) return ws.send('PONG :tmi.twitch.tv');
          const m = /^(?:@(\S+) )?:(\w+)!\S+ PRIVMSG #\w+ :(.*)$/.exec(line); if (!m) return;
          const tags = Object.fromEntries((m[1] || '').split(';').map(kv => kv.split('=')));
          let text = m[3], html = esc(text);
          if (tags.emotes) { const parts = []; tags.emotes.split('/').forEach(e2 => { const [id, pos] = e2.split(':'); (pos || '').split(',').forEach(p => { const [a, z] = p.split('-').map(Number); parts.push([a, z, id]); }); }); parts.sort((x, y) => y[0] - x[0]); const chars = [...text]; let out = chars.slice(); parts.forEach(([a, z, id]) => { if (/^\w+$/.test(id)) out.splice(a, z - a + 1, `\u0000${id}\u0001`); }); html = esc(out.join('')).replace(/\u0000(\w+)\u0001/g, (x, id) => `<img src="https://static-cdn.jtvnw.net/emoticons/v2/${id}/default/dark/1.0" alt="">`); }
          msgs.push({ n: tags['display-name'] || m[2], c: /^#[0-9a-f]{6}$/i.test(tags.color || '') ? tags.color : '#ff7ac0', h: html });
          if (msgs.length > 60) msgs.shift();
          if (/<3|❤|💖|te quiero/i.test(text)) heart(6); else if (/^(hola|buenas)/i.test(text)) heart(5, '⭐');
          drawChat();
        });
      }
      b.addEventListener('click', e => {
        const t = e.target.closest('button'); if (!t) return;
        if (t.dataset.scene) { C.scene = t.dataset.scene; if (C.scene === 'start') endAt = Date.now() + C.minutes * 60000; save(); render(); }
        if (t.dataset.bgk) { C.bg = t.dataset.bgk; save(); render(); }
        if (t.hasAttribute('data-full')) { (stage.requestFullscreen ? stage.requestFullscreen() : Promise.reject()).catch(() => E.toast(tr('Pantalla completa no disponible aquí'))); }
        if (t.hasAttribute('data-hearts')) heart(18);
        if (t.hasAttribute('data-mic')) toggleMic();
        if (t.hasAttribute('data-chat')) connectChat();
        if (t.hasAttribute('data-restart')) { endAt = Date.now() + C.minutes * 60000; }
        if (t.dataset.goal) { C.goalCur = Math.max(0, C.goalCur + +t.dataset.goal); q(b, '[data-k="goalCur"]').value = C.goalCur; save(); render(); if (+t.dataset.goal > 0) heart(10); }
        if (t.hasAttribute('data-resetav')) { C.av = {}; save(); slots(); }
      });
      qa(b, '[data-file]').forEach(inp => inp.addEventListener('change', () => { const f = inp.files[0]; if (!f) return; if (f.size > 2.5e6) { E.toast(tr('Usa imágenes de menos de 2.5 MB')); return; } const r = new FileReader(); r.onload = () => { C.av[inp.dataset.file] = r.result; save(); slots(); }; r.readAsDataURL(f); }));
      stage.addEventListener('keydown', e => { const i = ['1', '2', '3', '4'].indexOf(e.key); if (i >= 0) { C.scene = ['start', 'live', 'pause', 'end'][i]; save(); render(); } });
      slots(); render(); frame();
      b.__skStop = () => { cancelAnimationFrame(raf); if (mic) { mic.stream.getTracks().forEach(t => t.stop()); mic.ctx.close(); mic = null; } if (ws) { try { ws.close(); } catch { /* ignorar */ } } };
    },
    onClose(b) { if (b.__skStop) b.__skStop(); },
    destroy() { /* recursos liberados en onClose */ }
  });

  /* ======================================================================
     ANIMADOR (cuadro a cuadro)
     ====================================================================== */
  const PAL = ['#261b26', '#ffffff', '#f28dbc', '#ff4fa3', '#d079a2', '#22e3a3', '#7fa85e', '#4e7238', '#3b82f6', '#9b7bff', '#facc15', '#f97316', '#ef4444', '#a16207', '#94a3b8', '#fbeef4'];
  K.define('flipbook', {
    init(b) {
      const SIZES = { '16:9': [960, 540], '1:1': [720, 720], '9:16': [540, 960] };
      let W = 960, H = 540, frames = [], cur = 0, tool = 'pen', color = '#261b26', size = 6, alpha = 1, onion = true, fps = 8, playing = 0, undo = [], redo = [], bgc = '#ffffff';
      b.innerHTML = `<div class="c12"><div class="c12-main"><div class="fb-canvas" data-cv><canvas data-onion></canvas><canvas data-draw></canvas></div><div class="fb-strip" data-strip></div></div>
        <aside class="c12-side">
          <h4>${esc(tr('Herramienta'))}</h4><div class="c12-row">${[['pen', '✏️ ' + tr('Lápiz')], ['eraser', '🧽 ' + tr('Borrador')], ['fill', '🪣 ' + tr('Relleno')]].map(([k, l]) => `<button class="k9-btn" data-tool="${k}">${esc(l)}</button>`).join('')}</div>
          <div class="fb-pal">${PAL.map(c => `<button data-c="${c}" style="background:${c}" aria-label="${c}"></button>`).join('')}</div>
          <div class="c12-row"><input type="color" data-custom value="#261b26"><label>${esc(tr('Grosor'))}<input type="range" min="1" max="60" value="6" data-size></label><label>${esc(tr('Opacidad'))}<input type="range" min="10" max="100" value="100" data-alpha></label></div>
          <div class="c12-row"><button class="k9-btn" data-undo>↶</button><button class="k9-btn" data-redo>↷</button><button class="k9-btn" data-clear>${esc(tr('Limpiar cuadro'))}</button></div>
          <h4>${esc(tr('Cuadros'))}</h4>
          <div class="c12-row"><button class="k9-btn" data-add>＋ ${esc(tr('Nuevo'))}</button><button class="k9-btn" data-dup>⧉ ${esc(tr('Duplicar'))}</button><button class="k9-btn" data-del>🗑</button><button class="k9-btn" data-left>◀</button><button class="k9-btn" data-right>▶</button></div>
          <div class="c12-row"><label style="flex-direction:row;align-items:center;gap:6px"><input type="checkbox" data-onion checked> ${esc(tr('Papel cebolla'))}</label></div>
          <div class="c12-row"><button class="k9-btn" data-play>▶ ${esc(tr('Reproducir'))}</button><label>${esc(tr('Velocidad'))} <span data-fpsv>8</span> fps<input type="range" min="1" max="24" value="8" data-fps></label></div>
          <h4>${esc(tr('Lienzo'))}</h4><div class="c12-row">${Object.keys(SIZES).map(k => `<button class="k9-btn" data-size-k="${k}">${k}</button>`).join('')}<input type="color" data-bg value="#ffffff" title="${esc(tr('Fondo'))}"></div>
          <h4>${esc(tr('Exportar'))}</h4><div class="c12-row"><button class="k9-btn pri" data-gif>GIF</button><button class="k9-btn" data-webm>WebM</button><button class="k9-btn" data-strippng>${esc(tr('Tira PNG'))}</button></div>
          <div class="c12-row"><button class="k9-btn" data-save>💾 ${esc(tr('Guardar proyecto'))}</button><label class="k9-btn" style="cursor:pointer">📂 ${esc(tr('Abrir'))}<input type="file" accept=".eisenanim,application/json" data-open hidden></label></div>
          <p class="c12-note" data-info></p>
        </aside></div>`;
      const box = q(b, '[data-cv]'), cvO = q(b, '[data-onion]'), cv = q(b, '[data-draw]'), ctx = cv.getContext('2d'), octx = cvO.getContext('2d');
      const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
      function setSize(w, h) { W = w; H = h; [cv, cvO].forEach(c => { c.width = W; c.height = H; }); box.style.setProperty('--ar', W + '/' + H); b.style.setProperty('--ar', W + '/' + H); box.style.width = W >= H ? 'min(100%, 1000px)' : 'auto'; box.style.height = W >= H ? 'auto' : 'min(100%, 620px)'; }
      function show() {
        ctx.clearRect(0, 0, W, H); ctx.fillStyle = bgc; ctx.fillRect(0, 0, W, H);
        octx.clearRect(0, 0, W, H);
        if (onion && !playing) { const tint = (f, a, c) => { if (!f) return; octx.globalAlpha = a; octx.drawImage(f, 0, 0); octx.globalCompositeOperation = 'source-atop'; octx.fillStyle = c; octx.globalAlpha = a * .6; octx.fillRect(0, 0, W, H); octx.globalCompositeOperation = 'source-over'; octx.globalAlpha = 1; }; tint(frames[cur - 1], .35, '#ff2d7a'); tint(frames[cur + 1], .18, '#00c48a'); }
        ctx.drawImage(frames[cur], 0, 0);
        cvO.style.zIndex = 2; cvO.style.pointerEvents = 'none'; cvO.style.mixBlendMode = 'multiply';
        q(b, '[data-info]').textContent = `${tr('Cuadro')} ${cur + 1} / ${frames.length} · ${W}×${H}`;
      }
      function strip() {
        const s = q(b, '[data-strip]'); s.innerHTML = frames.map((_, i) => `<div class="fb-th${i === cur ? ' on' : ''}" data-fi="${i}"><canvas width="${Math.round(W / 8)}" height="${Math.round(H / 8)}"></canvas><span>${i + 1}</span></div>`).join('');
        qa(s, 'canvas').forEach((c, i) => { const x = c.getContext('2d'); x.fillStyle = bgc; x.fillRect(0, 0, c.width, c.height); x.drawImage(frames[i], 0, 0, c.width, c.height); });
        const on = q(s, '.on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
      const pushUndo = () => { undo.push({ i: cur, d: frames[cur].getContext('2d').getImageData(0, 0, W, H) }); if (undo.length > 30) undo.shift(); redo = []; };
      function newProject(w, h) { setSize(w, h); frames = [mk()]; cur = 0; undo = []; redo = []; show(); strip(); }
      function pos(e) { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; }
      function flood(x0, y0) {
        const fc = frames[cur], fx = fc.getContext('2d'), img = fx.getImageData(0, 0, W, H), d = img.data; x0 |= 0; y0 |= 0;
        const at = (x, y) => (y * W + x) * 4, t = at(x0, y0), tr0 = d[t], tg = d[t + 1], tb = d[t + 2], ta = d[t + 3];
        const c = parseInt(color.slice(1), 16), nr = c >> 16, ng = (c >> 8) & 255, nb = c & 255, na = Math.round(alpha * 255);
        if (tr0 === nr && tg === ng && tb === nb && ta === na) return;
        const same = i => Math.abs(d[i] - tr0) + Math.abs(d[i + 1] - tg) + Math.abs(d[i + 2] - tb) + Math.abs(d[i + 3] - ta) < 48;
        const st = [[x0, y0]];
        while (st.length) { let [x, y] = st.pop(); while (x >= 0 && same(at(x, y))) x--; x++; let up = false, dn = false; while (x < W && same(at(x, y))) { const i = at(x, y); d[i] = nr; d[i + 1] = ng; d[i + 2] = nb; d[i + 3] = na; if (y > 0) { const s = same(at(x, y - 1)); if (s && !up) { st.push([x, y - 1]); up = true; } else if (!s) up = false; } if (y < H - 1) { const s = same(at(x, y + 1)); if (s && !dn) { st.push([x, y + 1]); dn = true; } else if (!s) dn = false; } x++; } }
        fx.putImageData(img, 0, 0);
      }
      let drawing = null;
      cv.addEventListener('pointerdown', e => {
        if (playing) return; e.preventDefault(); cv.setPointerCapture(e.pointerId); const [x, y] = pos(e);
        pushUndo(); if (tool === 'fill') { flood(x, y); show(); strip(); return; }
        drawing = { x, y, id: e.pointerId };
        const fx = frames[cur].getContext('2d'); fx.lineCap = fx.lineJoin = 'round'; fx.globalCompositeOperation = tool === 'eraser' ? 'destination-out' : 'source-over'; fx.strokeStyle = color; fx.fillStyle = color; fx.globalAlpha = alpha;
        const p = e.pressure > 0 && e.pointerType === 'pen' ? e.pressure : .6; fx.beginPath(); fx.arc(x, y, size * p * (tool === 'eraser' ? 2 : 1) / 1.2, 0, 7); fx.fill(); show();
      });
      cv.addEventListener('pointermove', e => {
        if (!drawing || e.pointerId !== drawing.id) return; const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; const fx = frames[cur].getContext('2d');
        for (const ev of evs) { const [x, y] = pos(ev); const p = ev.pressure > 0 && ev.pointerType === 'pen' ? ev.pressure : .6; fx.lineWidth = size * p * 1.66 * (tool === 'eraser' ? 2 : 1); fx.beginPath(); fx.moveTo(drawing.x, drawing.y); fx.lineTo(x, y); fx.stroke(); drawing.x = x; drawing.y = y; }
        show();
      });
      const end = () => { if (!drawing) return; drawing = null; const fx = frames[cur].getContext('2d'); fx.globalCompositeOperation = 'source-over'; fx.globalAlpha = 1; strip(); };
      cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
      function play() { if (playing) { clearInterval(playing); playing = 0; q(b, '[data-play]').textContent = '▶ ' + tr('Reproducir'); show(); return; } let i = cur; playing = setInterval(() => { if (!b.isConnected) return clearInterval(playing); i = (i + 1) % frames.length; ctx.fillStyle = bgc; ctx.fillRect(0, 0, W, H); ctx.drawImage(frames[i], 0, 0); octx.clearRect(0, 0, W, H); }, 1000 / fps); q(b, '[data-play]').textContent = '⏹ ' + tr('Detener'); }
      const flat = f => { const c = mk(), x = c.getContext('2d'); x.fillStyle = bgc; x.fillRect(0, 0, W, H); x.drawImage(f, 0, 0); return c; };
      b.addEventListener('click', async e => {
        const t = e.target.closest('button,[data-fi]'); if (!t) return;
        if (t.dataset.tool) { tool = t.dataset.tool; qa(b, '[data-tool]').forEach(x => x.classList.toggle('on', x === t)); }
        if (t.dataset.c) { color = t.dataset.c; q(b, '[data-custom]').value = color; qa(b, '[data-c]').forEach(x => x.classList.toggle('on', x === t)); if (tool === 'eraser') { tool = 'pen'; qa(b, '[data-tool]').forEach(x => x.classList.toggle('on', x.dataset.tool === 'pen')); } }
        if (t.dataset.fi !== undefined) { cur = +t.dataset.fi; show(); strip(); }
        if (t.hasAttribute('data-add')) { frames.splice(cur + 1, 0, mk()); cur++; show(); strip(); }
        if (t.hasAttribute('data-dup')) { const c = mk(); c.getContext('2d').drawImage(frames[cur], 0, 0); frames.splice(cur + 1, 0, c); cur++; show(); strip(); }
        if (t.hasAttribute('data-del')) { if (frames.length > 1) { frames.splice(cur, 1); cur = Math.min(cur, frames.length - 1); } else { frames[0] = mk(); } show(); strip(); }
        if (t.hasAttribute('data-left') && cur > 0) { [frames[cur - 1], frames[cur]] = [frames[cur], frames[cur - 1]]; cur--; show(); strip(); }
        if (t.hasAttribute('data-right') && cur < frames.length - 1) { [frames[cur + 1], frames[cur]] = [frames[cur], frames[cur + 1]]; cur++; show(); strip(); }
        if (t.hasAttribute('data-undo') && undo.length) { const u = undo.pop(); const fx = frames[u.i].getContext('2d'); redo.push({ i: u.i, d: fx.getImageData(0, 0, W, H) }); fx.putImageData(u.d, 0, 0); cur = u.i; show(); strip(); }
        if (t.hasAttribute('data-redo') && redo.length) { const u = redo.pop(); const fx = frames[u.i].getContext('2d'); undo.push({ i: u.i, d: fx.getImageData(0, 0, W, H) }); fx.putImageData(u.d, 0, 0); cur = u.i; show(); strip(); }
        if (t.hasAttribute('data-clear')) { pushUndo(); frames[cur].getContext('2d').clearRect(0, 0, W, H); show(); strip(); }
        if (t.hasAttribute('data-play')) play();
        if (t.dataset.sizeK) { if (frames.length > 1 || undo.length) { if (!await E.confirm(tr('Nuevo lienzo'), tr('Se empezará una animación nueva con este tamaño.'))) return; } newProject(...SIZES[t.dataset.sizeK]); }
        if (t.hasAttribute('data-gif')) { E.toast(tr('Creando GIF…')); await new Promise(r => setTimeout(r, 30)); const fr = frames.map(f => flat(f).getContext('2d').getImageData(0, 0, W, H)); const sc = Math.min(1, 640 / Math.max(W, H)); let out = fr, w = W, h = H; if (sc < 1) { w = Math.round(W * sc); h = Math.round(H * sc); out = frames.map(f => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.drawImage(flat(f), 0, 0, w, h); return x.getImageData(0, 0, w, h); }); } await saveOut('animacion_' + stamp() + '.gif', gifEncode(out, w, h, 1000 / fps)); }
        if (t.hasAttribute('data-webm')) {
          if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) return E.toast(tr('Este navegador no puede grabar video'));
          const c = mk(), x = c.getContext('2d'), stream = c.captureStream(fps), mime = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m)) || '';
          const rec = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 4e6 } : {}), chunks = []; rec.ondataavailable = ev => ev.data.size && chunks.push(ev.data);
          const loops = Math.max(1, Math.ceil(3 / (frames.length / fps)));
          rec.onstop = () => saveOut('animacion_' + stamp() + '.webm', new Blob(chunks, { type: 'video/webm' }), 'downloads');
          rec.start(); E.toast(tr('Grabando video…'));
          for (let k = 0; k < frames.length * loops; k++) { x.fillStyle = bgc; x.fillRect(0, 0, W, H); x.drawImage(frames[k % frames.length], 0, 0); await new Promise(r => setTimeout(r, 1000 / fps)); }
          rec.stop();
        }
        if (t.hasAttribute('data-strippng')) { const c = document.createElement('canvas'); c.width = W * frames.length; c.height = H; const x = c.getContext('2d'); frames.forEach((f, i) => x.drawImage(flat(f), i * W, 0)); await saveOut('tira_' + stamp() + '.png', await toBlob(c)); }
        if (t.hasAttribute('data-save')) { const data = { app: 'EISEN Animador', v: 1, w: W, h: H, fps, bg: bgc, frames: frames.map(f => f.toDataURL('image/png')) }; await saveOut('animacion_' + stamp() + '.eisenanim', new Blob([JSON.stringify(data)], { type: 'application/json' }), 'documents'); }
      });
      q(b, '[data-open]').addEventListener('change', async e => { const f = e.target.files[0]; if (!f) return; try { const d = JSON.parse(await f.text()); if (!d.frames || !d.w) throw 0; newProject(clamp(+d.w, 64, 2048), clamp(+d.h, 64, 2048)); fps = clamp(+d.fps || 8, 1, 24); bgc = /^#[0-9a-f]{6}$/i.test(d.bg) ? d.bg : '#ffffff'; q(b, '[data-bg]').value = bgc; frames = await Promise.all(d.frames.slice(0, 200).map(u => new Promise(res => { const im = new Image(); im.onload = () => { const c = mk(); c.getContext('2d').drawImage(im, 0, 0); res(c); }; im.onerror = () => res(mk()); im.src = /^data:image\//.test(u) ? u : ''; }))); cur = 0; show(); strip(); E.toast(tr('Proyecto abierto')); } catch { E.toast(tr('No es un proyecto del Animador')); } e.target.value = ''; });
      q(b, '[data-custom]').addEventListener('input', e => { color = e.target.value; });
      q(b, '[data-size]').addEventListener('input', e => { size = +e.target.value; });
      q(b, '[data-alpha]').addEventListener('input', e => { alpha = +e.target.value / 100; });
      q(b, '[data-fps]').addEventListener('input', e => { fps = +e.target.value; q(b, '[data-fpsv]').textContent = fps; if (playing) { play(); play(); } });
      q(b, '[data-onion]').addEventListener('change', e => { onion = e.target.checked; show(); });
      q(b, '[data-bg]').addEventListener('input', e => { bgc = e.target.value; show(); strip(); });
      b.addEventListener('keydown', e => { if (e.target.matches('input')) return; if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); q(b, '[data-undo]').click(); } if (e.key === 'ArrowRight' && cur < frames.length - 1) { cur++; show(); strip(); } if (e.key === 'ArrowLeft' && cur > 0) { cur--; show(); strip(); } });
      q(b, '[data-tool="pen"]').classList.add('on'); q(b, '[data-c="#261b26"]').classList.add('on');
      newProject(960, 540);
      b.__fbStop = () => { if (playing) clearInterval(playing); };
    },
    onClose(b) { if (b.__fbStop) b.__fbStop(); }
  });

  /* ======================================================================
     MINIATURAS Y MEMES
     ====================================================================== */
  const PRESETS = { yt: ['YouTube 16:9', 1280, 720], tt: ['TikTok / Reels 9:16', 1080, 1920], ig: ['Cuadrado 1:1', 1080, 1080], meme: ['Meme', 1080, 1080] };
  const FONTS = { impact: 'Impact, "Arial Black", "Segoe UI Black", "Roboto Black", sans-serif', round: '"Segoe UI", system-ui, sans-serif', serif: 'Georgia, "Times New Roman", serif', mono: 'ui-monospace, Consolas, monospace', hand: '"Comic Sans MS", "Chalkboard SE", "Comic Neue", cursive' };
  K.define('thumbmaker', {
    init(b) {
      let P = { w: 1280, h: 720, bg: { t: 'grad', c1: '#ff4fa3', c2: '#22e3a3', a: 135, img: null }, L: [] }, sel = -1, idn = 1;
      const images = new Map();
      b.innerHTML = `<div class="c12"><div class="c12-main"><div class="tm-wrap" data-wrap><canvas data-cv></canvas></div><p class="c12-note">${esc(tr('Arrastra para mover · Esquina inferior derecha para cambiar el tamaño · Doble toque en un texto para editarlo'))}</p></div>
        <aside class="c12-side">
          <h4>${esc(tr('Formato'))}</h4><div class="c12-row">${Object.entries(PRESETS).map(([k, p]) => `<button class="k9-btn" data-pre="${k}">${esc(tr(p[0]))}</button>`).join('')}</div>
          <h4>${esc(tr('Fondo'))}</h4><div class="c12-row"><input type="color" data-c1 value="#ff4fa3"><input type="color" data-c2 value="#22e3a3"><label>${esc(tr('Ángulo'))}<input type="range" min="0" max="360" value="135" data-ang></label></div>
          <div class="c12-row"><button class="k9-btn" data-bgt="grad">${esc(tr('Degradado'))}</button><button class="k9-btn" data-bgt="solid">${esc(tr('Color'))}</button><label class="k9-btn" style="cursor:pointer">🖼 ${esc(tr('Imagen'))}<input type="file" accept="image/*" data-bgimg hidden></label></div>
          <h4>${esc(tr('Añadir'))}</h4><div class="c12-row"><button class="k9-btn" data-addtext>T ${esc(tr('Texto'))}</button><label class="k9-btn" style="cursor:pointer">🖼 ${esc(tr('Imagen'))}<input type="file" accept="image/*" data-addimg hidden multiple></label><button class="k9-btn" data-mascot>✦ ${esc(tr('Mascota'))}</button></div>
          <div class="tm-st">${['🔥', '😱', '😂', '💖', '⭐', '✅', '❌', '👀', '🎮', '🏆', '⚡', '💯', '🤯', '👉', '🎉', '🐾'].map(s => `<button data-st="${s}">${s}</button>`).join('')}</div>
          <h4>${esc(tr('Capas'))}</h4><div class="tm-layers" data-layers></div>
          <div data-props></div>
          <h4>${esc(tr('Exportar'))}</h4><div class="c12-row"><button class="k9-btn pri" data-png>PNG</button><button class="k9-btn" data-jpg>JPG</button></div>
        </aside></div>`;
      const cv = q(b, '[data-cv]'), ctx = cv.getContext('2d'), wrap = q(b, '[data-wrap]');
      const loadImg = src => new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
      function setPreset(k) { const p = PRESETS[k]; P.w = p[1]; P.h = p[2]; cv.width = P.w; cv.height = P.h; wrap.style.setProperty('--ar', P.w + '/' + P.h); wrap.style.width = P.w >= P.h ? 'min(100%, 980px)' : 'auto'; wrap.style.height = P.w >= P.h ? 'auto' : 'min(100%, 640px)';
        if (k === 'meme' && !P.L.length) { addText('CUANDO ABRES EISEN OS 12', .5, .1); addText('Y TODO FUNCIONA', .5, .9); } render(); }
      function addText(txt = tr('Tu texto aquí'), x = .5, y = .5) { P.L.push({ id: idn++, k: 'text', txt, x: P.w * x, y: P.h * y, size: Math.round(P.h * .11), font: 'impact', fill: '#ffffff', fill2: '#ffd1ea', grad: false, stroke: '#000000', sw: 10, shadow: true, upper: true, rot: 0, align: 'center' }); sel = P.L.length - 1; layers(); render(); }
      async function addImage(src, x = .5, y = .5, scale = .5) { const im = await loadImg(src); if (!im) return E.toast(tr('No se pudo abrir la imagen')); const id = idn++; images.set(id, im); const h = P.h * scale, w = h * im.width / im.height; P.L.push({ id, k: 'img', x: P.w * x - w / 2, y: P.h * y - h / 2, w, h, rot: 0, round: 0, border: 0 }); sel = P.L.length - 1; layers(); render(); }
      function textBox(l) { ctx.font = `900 ${l.size}px ${FONTS[l.font]}`; const lines = String(l.upper ? l.txt.toUpperCase() : l.txt).split('\n'); const w = Math.max(...lines.map(s => ctx.measureText(s).width), 10), h = lines.length * l.size * 1.1; return { lines, w, h, x0: l.x - (l.align === 'center' ? w / 2 : l.align === 'right' ? w : 0), y0: l.y - h / 2 }; }
      function bounds(l) { if (l.k === 'img') return { x: l.x, y: l.y, w: l.w, h: l.h }; const t = textBox(l); return { x: t.x0 - 8, y: t.y0 - 8, w: t.w + 16, h: t.h + 16 }; }
      function render(noUi) {
        ctx.save(); ctx.clearRect(0, 0, P.w, P.h);
        const bg = P.bg; if (bg.t === 'img' && bg.img) { const im = bg.img, s = Math.max(P.w / im.width, P.h / im.height); ctx.drawImage(im, (P.w - im.width * s) / 2, (P.h - im.height * s) / 2, im.width * s, im.height * s); }
        else if (bg.t === 'solid') { ctx.fillStyle = bg.c1; ctx.fillRect(0, 0, P.w, P.h); }
        else { const a = bg.a * Math.PI / 180, cx = P.w / 2, cy = P.h / 2, r = Math.hypot(P.w, P.h) / 2; const g = ctx.createLinearGradient(cx - Math.cos(a) * r, cy - Math.sin(a) * r, cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.addColorStop(0, bg.c1); g.addColorStop(1, bg.c2); ctx.fillStyle = g; ctx.fillRect(0, 0, P.w, P.h); }
        ctx.restore();
        P.L.forEach((l, i) => {
          ctx.save(); const bb = bounds(l); ctx.translate(bb.x + bb.w / 2, bb.y + bb.h / 2); ctx.rotate(l.rot * Math.PI / 180); ctx.translate(-(bb.x + bb.w / 2), -(bb.y + bb.h / 2));
          if (l.k === 'img') { const im = images.get(l.id); if (im) { if (l.round) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(l.x, l.y, l.w, l.h, Math.min(l.w, l.h) * l.round / 100) : ctx.rect(l.x, l.y, l.w, l.h); ctx.clip(); } ctx.drawImage(im, l.x, l.y, l.w, l.h); } if (l.border) { ctx.lineWidth = l.border; ctx.strokeStyle = '#fff'; ctx.strokeRect(l.x, l.y, l.w, l.h); } }
          else { const t = textBox(l); ctx.font = `900 ${l.size}px ${FONTS[l.font]}`; ctx.textAlign = l.align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
            t.lines.forEach((s, k) => { const y = t.y0 + l.size * 1.1 * (k + .5);
              if (l.shadow) { ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = l.size * .18; ctx.shadowOffsetY = l.size * .06; ctx.fillStyle = '#000'; ctx.fillText(s, l.x, y); ctx.restore(); }
              if (l.sw) { ctx.lineWidth = l.sw; ctx.strokeStyle = l.stroke; ctx.strokeText(s, l.x, y); }
              if (l.grad) { const g = ctx.createLinearGradient(0, y - l.size / 2, 0, y + l.size / 2); g.addColorStop(0, l.fill); g.addColorStop(1, l.fill2); ctx.fillStyle = g; } else ctx.fillStyle = l.fill; ctx.fillText(s, l.x, y); }); }
          ctx.restore();
          if (!noUi && i === sel) { ctx.save(); ctx.strokeStyle = '#ff4fa3'; ctx.lineWidth = Math.max(2, P.w / 400); ctx.setLineDash([12, 8]); ctx.strokeRect(bb.x, bb.y, bb.w, bb.h); ctx.setLineDash([]); ctx.fillStyle = '#ff4fa3'; const hs = Math.max(14, P.w / 70); ctx.fillRect(bb.x + bb.w - hs / 2, bb.y + bb.h - hs / 2, hs, hs); ctx.restore(); }
        });
      }
      function layers() {
        q(b, '[data-layers]').innerHTML = P.L.map((l, i) => `<button data-li="${i}" class="${i === sel ? 'on' : ''}">${l.k === 'img' ? '🖼' : 'T'} ${esc(l.k === 'img' ? tr('Imagen') : l.txt.slice(0, 28))}</button>`).reverse().join('') || `<p class="c12-note">${esc(tr('Sin capas todavía.'))}</p>`;
        const l = P.L[sel], pr = q(b, '[data-props]');
        if (!l) { pr.innerHTML = ''; return; }
        pr.innerHTML = `<h4>${esc(tr('Capa seleccionada'))}</h4>` + (l.k === 'text' ? `<textarea class="input-text" data-p="txt" rows="2">${esc(l.txt)}</textarea>
          <div class="c12-row"><label>${esc(tr('Tamaño'))}<input type="range" min="16" max="400" data-p="size" value="${l.size}"></label><label>${esc(tr('Borde'))}<input type="range" min="0" max="40" data-p="sw" value="${l.sw}"></label></div>
          <div class="c12-row"><input type="color" data-p="fill" value="${l.fill}"><input type="color" data-p="fill2" value="${l.fill2}" title="${esc(tr('Segundo color'))}"><input type="color" data-p="stroke" value="${l.stroke}" title="${esc(tr('Borde'))}"><select class="input-text" data-p="font" style="flex:1">${Object.keys(FONTS).map(f => `<option value="${f}"${f === l.font ? ' selected' : ''}>${{ impact: 'Impacto', round: 'Moderna', serif: 'Clásica', mono: 'Código', hand: 'A mano' }[f]}</option>`).join('')}</select></div>
          <div class="c12-row"><label style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" data-p="grad"${l.grad ? ' checked' : ''}> ${esc(tr('Degradado'))}</label><label style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" data-p="shadow"${l.shadow ? ' checked' : ''}> ${esc(tr('Sombra'))}</label><label style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" data-p="upper"${l.upper ? ' checked' : ''}> ABC</label></div>`
          : `<div class="c12-row"><label>${esc(tr('Esquinas'))}<input type="range" min="0" max="50" data-p="round" value="${l.round}"></label><label>${esc(tr('Marco'))}<input type="range" min="0" max="30" data-p="border" value="${l.border}"></label></div>`)
          + `<div class="c12-row"><label>${esc(tr('Girar'))}<input type="range" min="-45" max="45" data-p="rot" value="${l.rot}"></label></div><div class="c12-row"><button class="k9-btn" data-z="1">${esc(tr('Subir'))}</button><button class="k9-btn" data-z="-1">${esc(tr('Bajar'))}</button><button class="k9-btn" data-dupl>⧉</button><button class="k9-btn" data-rm>🗑</button></div>`;
        qa(pr, '[data-p]').forEach(inp => inp.addEventListener('input', () => { const k = inp.dataset.p; l[k] = inp.type === 'checkbox' ? inp.checked : inp.type === 'range' ? +inp.value : inp.value; render(); if (k === 'txt') { const btn = q(b, `[data-li="${sel}"]`); if (btn) btn.textContent = 'T ' + l.txt.slice(0, 28); } }));
      }
      const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * P.w / r.width, (e.clientY - r.top) * P.h / r.height]; };
      let drag = null, lastDown = 0;
      cv.addEventListener('pointerdown', e => {
        const [x, y] = pt(e); cv.setPointerCapture(e.pointerId);
        if (sel >= 0) { const bb = bounds(P.L[sel]), hs = Math.max(24, P.w / 40); if (Math.abs(x - (bb.x + bb.w)) < hs && Math.abs(y - (bb.y + bb.h)) < hs) { drag = { mode: 'size', x, y, l: P.L[sel], o: JSON.parse(JSON.stringify(P.L[sel])) }; return; } }
        let hit = -1; for (let i = P.L.length - 1; i >= 0; i--) { const bb = bounds(P.L[i]); if (x >= bb.x && x <= bb.x + bb.w && y >= bb.y && y <= bb.y + bb.h) { hit = i; break; } }
        if (hit >= 0 && hit === sel && Date.now() - lastDown < 350 && P.L[hit].k === 'text') { const ta = q(b, '[data-p="txt"]'); if (ta) { ta.focus(); ta.select(); } }
        lastDown = Date.now(); sel = hit; layers(); render();
        if (hit >= 0) drag = { mode: 'move', x, y, l: P.L[hit], o: { x: P.L[hit].x, y: P.L[hit].y } };
      });
      cv.addEventListener('pointermove', e => { if (!drag) return; const [x, y] = pt(e), dx = x - drag.x, dy = y - drag.y, l = drag.l;
        if (drag.mode === 'move') { l.x = drag.o.x + dx; l.y = drag.o.y + dy; }
        else if (l.k === 'img') { const s = Math.max(.05, (drag.o.w + dx) / drag.o.w); l.w = drag.o.w * s; l.h = drag.o.h * s; }
        else { l.size = clamp(Math.round(drag.o.size * (1 + dy / Math.max(60, drag.o.size * 2))), 12, 600); }
        render(); });
      cv.addEventListener('pointerup', () => { if (drag && drag.mode === 'size') layers(); drag = null; });
      b.addEventListener('click', async e => {
        const t = e.target.closest('button'); if (!t) return;
        if (t.dataset.pre) setPreset(t.dataset.pre);
        if (t.dataset.bgt) { P.bg.t = t.dataset.bgt; render(); }
        if (t.hasAttribute('data-addtext')) addText();
        if (t.hasAttribute('data-mascot')) addImage('media/brand/mascota.svg', .78, .55, .8);
        if (t.dataset.st) { P.L.push({ id: idn++, k: 'text', txt: t.dataset.st, x: P.w * (.2 + Math.random() * .6), y: P.h * (.25 + Math.random() * .5), size: Math.round(P.h * .16), font: 'round', fill: '#ffffff', fill2: '#ffffff', grad: false, stroke: '#000000', sw: 0, shadow: true, upper: false, rot: 0, align: 'center' }); sel = P.L.length - 1; layers(); render(); }
        if (t.dataset.li !== undefined) { sel = +t.dataset.li; layers(); render(); }
        if (t.dataset.z && sel >= 0) { const j = sel + +t.dataset.z; if (j >= 0 && j < P.L.length) { [P.L[sel], P.L[j]] = [P.L[j], P.L[sel]]; sel = j; layers(); render(); } }
        if (t.hasAttribute('data-rm') && sel >= 0) { P.L.splice(sel, 1); sel = -1; layers(); render(); }
        if (t.hasAttribute('data-dupl') && sel >= 0) { const c = JSON.parse(JSON.stringify(P.L[sel])); c.id = idn++; if (P.L[sel].k === 'img') images.set(c.id, images.get(P.L[sel].id)); c.x += 30; c.y += 30; P.L.push(c); sel = P.L.length - 1; layers(); render(); }
        if (t.hasAttribute('data-png') || t.hasAttribute('data-jpg')) { const jpg = t.hasAttribute('data-jpg'); render(true); const blob = await toBlob(cv, jpg ? 'image/jpeg' : 'image/png', .92); render(); await saveOut('miniatura_' + stamp() + (jpg ? '.jpg' : '.png'), blob); }
      });
      const readFile = f => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(f); });
      q(b, '[data-addimg]').addEventListener('change', async e => { for (const f of [...e.target.files].slice(0, 6)) await addImage(await readFile(f)); e.target.value = ''; });
      q(b, '[data-bgimg]').addEventListener('change', async e => { const f = e.target.files[0]; if (!f) return; P.bg.img = await loadImg(await readFile(f)); P.bg.t = 'img'; render(); e.target.value = ''; });
      q(b, '[data-c1]').addEventListener('input', e => { P.bg.c1 = e.target.value; if (P.bg.t === 'img') P.bg.t = 'grad'; render(); });
      q(b, '[data-c2]').addEventListener('input', e => { P.bg.c2 = e.target.value; render(); });
      q(b, '[data-ang]').addEventListener('input', e => { P.bg.a = +e.target.value; render(); });
      b.addEventListener('keydown', e => { if (e.target.matches('input,textarea,select')) return; if ((e.key === 'Delete' || e.key === 'Backspace') && sel >= 0) { P.L.splice(sel, 1); sel = -1; layers(); render(); } });
      setPreset('yt'); addText('¡MIRA ESTO!', .32, .3); addImage('media/brand/mascota.svg', .76, .56, .92); sel = 0; layers(); render();
    }
  });
})();
