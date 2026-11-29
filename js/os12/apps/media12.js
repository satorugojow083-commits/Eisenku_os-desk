/* =====================================================================
   EISEN OS 12 NOVA · Caja de ritmos y Lector de manga
   ===================================================================== */
(() => {
  'use strict';
  const E = window.EISEN, K = window.EISENKU, S = E.storage, esc = E.esc, tr = K.tr || (x => x);
  const q = (r, s) => r.querySelector(s), qa = (r, s) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const css = document.createElement('style');
  css.textContent = `
  .bm{display:flex;flex-direction:column;height:100%;background:var(--e9-bg,#0e0c12);color:var(--e9-text,#eee);font-size:13px}
  .bm-top{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px 12px;border-bottom:1px solid var(--e9-line,#ffffff14);background:var(--e9-elev,#141118)}
  .bm-top label{display:flex;align-items:center;gap:6px;color:var(--e9-muted,#aaa);font-size:12px}.bm-top input[type=range]{width:110px}
  .bm-play{width:46px;height:46px;border-radius:50%;border:0;font-size:20px;color:#fff;background:linear-gradient(135deg,#ff5fae,#e0418f);cursor:pointer;box-shadow:0 8px 20px -8px #ff4fa3}
  .bm-grid{flex:1;overflow:auto;padding:12px;display:flex;flex-direction:column;gap:6px}
  .bm-row{display:grid;grid-template-columns:150px repeat(16,minmax(26px,1fr));gap:4px;align-items:center}
  .bm-name{display:flex;gap:6px;align-items:center;padding-right:6px}.bm-name b{flex:1;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bm-name button{width:24px;height:24px;border-radius:6px;border:1px solid var(--e9-line,#ffffff22);background:transparent;color:inherit;cursor:pointer;font-size:11px}.bm-name button.on{background:#e5484d;border-color:#e5484d}
  .bm-cell{height:34px;border-radius:7px;border:0;background:#ffffff10;cursor:pointer;position:relative}.bm-cell:nth-child(4n+2){background:#ffffff18}
  .bm-cell.on{background:var(--c);box-shadow:0 0 14px -2px var(--c)}.bm-cell.now{outline:2px solid #fff;outline-offset:-2px}
  .bm-cell small{position:absolute;inset:0;display:grid;place-items:center;font:700 10px system-ui;color:#000a}
  .bm-vol{width:46px}
  @media (max-width:760px){.bm-row{grid-template-columns:96px repeat(16,minmax(18px,1fr));gap:2px}.bm-cell{height:28px}}
  .mr{display:flex;flex-direction:column;height:100%;background:#0b0a0e;color:#eee}
  .mr-top{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:8px 10px;background:var(--e9-elev,#141118);border-bottom:1px solid var(--e9-line,#ffffff14)}
  .mr-top .sp{flex:1}.mr-view{flex:1;min-height:0;position:relative;overflow:hidden;display:flex;align-items:center;justify-content:center;touch-action:pan-y pinch-zoom}
  .mr-view.webtoon{display:block;overflow-y:auto}.mr-view.webtoon img{display:block;width:min(100%,820px);margin:0 auto}
  .mr-pages{display:flex;gap:4px;max-width:100%;max-height:100%;align-items:center;justify-content:center}.mr-pages img{max-height:calc(100vh - 0px);max-width:100%;object-fit:contain;user-select:none;-webkit-user-drag:none}
  .mr-view.fitH .mr-pages img{height:100%;max-height:100%}.mr-view.fitW .mr-pages img{width:100%;height:auto;max-height:none}
  .mr-zone{position:absolute;top:0;bottom:0;width:30%;z-index:2;cursor:pointer}.mr-zone.l{left:0}.mr-zone.r{right:0}
  .mr-bar{display:flex;gap:10px;align-items:center;padding:8px 12px;background:var(--e9-elev,#141118);border-top:1px solid var(--e9-line,#ffffff14)}.mr-bar input{flex:1}
  .mr-empty{text-align:center;padding:30px;max-width:520px;color:#cfc4d6;line-height:1.5}.mr-empty h3{margin:8px 0}
  .mr-lib{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px;margin-top:14px;text-align:left}.mr-lib button{padding:10px;border-radius:10px;border:1px solid #ffffff1a;background:#ffffff0a;color:inherit;cursor:pointer;font-size:12.5px}`;
  document.head.appendChild(css);

  /* ======================================================================
     CAJA DE RITMOS
     ====================================================================== */
  const TRACKS = [['kick', 'Bombo', '#ff4fa3'], ['snare', 'Caja', '#f97316'], ['clap', 'Palmas', '#facc15'], ['hat', 'Hi-hat cerrado', '#22e3a3'], ['open', 'Hi-hat abierto', '#38bdf8'], ['tom', 'Tom', '#9b7bff'], ['rim', 'Aro', '#e879f9'], ['bass', 'Bajo', '#4ade80']];
  const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], BASSF = n => 32.703 * Math.pow(2, n / 12);
  const P = (s) => s.split('').map(c => c === 'x' ? 1 : 0);
  const PRESETS = {
    'Hip hop': { bpm: 90, swing: 18, g: { kick: P('x.....x...x.....'), snare: P('....x.......x...'), hat: P('x.x.x.x.x.x.x.x.'), clap: P('............x...'), bass: [12, 0, 0, 0, 0, 0, 12, 0, 0, 0, 15, 0, 0, 0, 0, 0] } },
    'Reggaetón': { bpm: 96, swing: 0, g: { kick: P('x...x...x...x...'), snare: P('...x..x....x..x.'), hat: P('..x...x...x...x.'), rim: P('x..x..x.x..x..x.'), bass: [12, 0, 0, 12, 0, 0, 12, 0, 15, 0, 0, 15, 0, 0, 14, 0] } },
    'House': { bpm: 124, swing: 0, g: { kick: P('x...x...x...x...'), clap: P('....x.......x...'), hat: P('..x...x...x...x.'), open: P('..x...x...x...x.').map((v, i) => i % 8 === 6 ? 1 : 0), bass: [0, 0, 12, 0, 0, 0, 12, 0, 0, 0, 12, 0, 0, 0, 17, 0] } },
    'Trap': { bpm: 140, swing: 0, g: { kick: P('x......x..x.....'), snare: P('........x.......'), hat: P('xxxxxxxxxxxx.xxx'), open: P('..............x.'), rim: P('......x.......x.'), bass: [12, 0, 0, 0, 0, 0, 0, 12, 0, 0, 10, 0, 0, 0, 0, 0] } },
    'Rock': { bpm: 118, swing: 0, g: { kick: P('x.......x.x.....'), snare: P('....x.......x...'), hat: P('x.x.x.x.x.x.x.x.'), tom: P('..............xx'), bass: [12, 0, 12, 0, 12, 0, 12, 0, 15, 0, 15, 0, 17, 0, 17, 0] } }
  };
  function voice(ac, out, k, t, vel, note) {
    const g = ac.createGain(); g.connect(out);
    const noise = (dur) => { const n = ac.createBufferSource(), buf = ac.createBuffer(1, Math.ceil(ac.sampleRate * dur), ac.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; n.buffer = buf; return n; };
    if (k === 'kick') { const o = ac.createOscillator(); o.frequency.setValueAtTime(165, t); o.frequency.exponentialRampToValueAtTime(42, t + .14); g.gain.setValueAtTime(1.1 * vel, t); g.gain.exponentialRampToValueAtTime(.001, t + .42); o.connect(g); o.start(t); o.stop(t + .45); }
    else if (k === 'snare') { const n = noise(.25), f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1400; n.connect(f).connect(g); g.gain.setValueAtTime(.7 * vel, t); g.gain.exponentialRampToValueAtTime(.001, t + .2); n.start(t); const o = ac.createOscillator(), g2 = ac.createGain(); o.frequency.value = 190; g2.gain.setValueAtTime(.45 * vel, t); g2.gain.exponentialRampToValueAtTime(.001, t + .1); o.connect(g2).connect(out); o.start(t); o.stop(t + .12); }
    else if (k === 'clap') { const n = noise(.3), f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = .8; n.connect(f).connect(g); g.gain.setValueAtTime(0, t); [0, .012, .024].forEach(d => { g.gain.setValueAtTime(.8 * vel, t + d); g.gain.exponentialRampToValueAtTime(.12, t + d + .01); }); g.gain.exponentialRampToValueAtTime(.001, t + .25); n.start(t); }
    else if (k === 'hat' || k === 'open') { const n = noise(.5), f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7500; n.connect(f).connect(g); g.gain.setValueAtTime(.35 * vel, t); g.gain.exponentialRampToValueAtTime(.001, t + (k === 'open' ? .38 : .06)); n.start(t); }
    else if (k === 'tom') { const o = ac.createOscillator(); o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(95, t + .25); g.gain.setValueAtTime(.7 * vel, t); g.gain.exponentialRampToValueAtTime(.001, t + .35); o.connect(g); o.start(t); o.stop(t + .38); }
    else if (k === 'rim') { const o = ac.createOscillator(); o.type = 'square'; o.frequency.value = 1750; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1700; o.connect(f).connect(g); g.gain.setValueAtTime(.3 * vel, t); g.gain.exponentialRampToValueAtTime(.001, t + .05); o.start(t); o.stop(t + .06); }
    else if (k === 'bass') { const o = ac.createOscillator(), f = ac.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = BASSF(note); f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(180, t + .25); f.Q.value = 6; o.connect(f).connect(g); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.45 * vel, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + .32); o.start(t); o.stop(t + .34); }
  }
  function wav(buf) {
    const ch = buf.numberOfChannels, len = buf.length, out = new DataView(new ArrayBuffer(44 + len * ch * 2)), w = (o, s) => [...s].forEach((c, i) => out.setUint8(o + i, c.charCodeAt(0)));
    w(0, 'RIFF'); out.setUint32(4, 36 + len * ch * 2, true); w(8, 'WAVE'); w(12, 'fmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, ch, true); out.setUint32(24, buf.sampleRate, true); out.setUint32(28, buf.sampleRate * ch * 2, true); out.setUint16(32, ch * 2, true); out.setUint16(34, 16, true); w(36, 'data'); out.setUint32(40, len * ch * 2, true);
    const data = [...Array(ch)].map((_, c) => buf.getChannelData(c)); let o = 44; for (let i = 0; i < len; i++) for (let c = 0; c < ch; c++) { const v = clamp(data[c][i], -1, 1); out.setInt16(o, v < 0 ? v * 0x8000 : v * 0x7fff, true); o += 2; }
    return new Blob([out.buffer], { type: 'audio/wav' });
  }
  K.define('beatmaker', {
    init(b) {
      const empty = () => Object.fromEntries(TRACKS.map(([k]) => [k, k === 'bass' ? Array(16).fill(0) : Array(16).fill(0)]));
      let st = Object.assign({ bpm: 100, swing: 0, vol: Object.fromEntries(TRACKS.map(([k]) => [k, .8])), mute: {}, g: empty(), bassNote: 12 }, S.get('s12_beat', {}));
      TRACKS.forEach(([k]) => { if (!st.g[k]) st.g[k] = Array(16).fill(0); if (st.vol[k] == null) st.vol[k] = .8; });
      const save = () => S.set('s12_beat', st);
      b.innerHTML = `<div class="bm"><div class="bm-top"><button class="bm-play" data-play aria-label="${esc(tr('Reproducir'))}">▶</button>
        <label>BPM <input type="range" min="60" max="200" data-bpm><b data-bpmv></b></label><label>Swing <input type="range" min="0" max="60" data-swing></label>
        <select class="input-text" data-pre style="width:auto"><option value="">${esc(tr('Estilos…'))}</option>${Object.keys(PRESETS).map(p => `<option>${p}</option>`).join('')}</select>
        <label>${esc(tr('Nota del bajo'))} <select class="input-text" data-note style="width:auto">${[...Array(25)].map((_, i) => `<option value="${i}">${NOTES[i % 12]}${1 + Math.floor(i / 12)}</option>`).join('')}</select></label>
        <button class="k9-btn" data-clear>${esc(tr('Vaciar'))}</button><button class="k9-btn" data-rand>🎲 ${esc(tr('Sorpréndeme'))}</button><button class="k9-btn pri" data-wav>⬇ WAV</button></div>
        <div class="bm-grid" data-grid></div></div>`;
      let ac = null, master = null, playing = false, step = 0, nextT = 0, timer = 0, uiStep = -1;
      const ensure = () => { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createDynamicsCompressor(); master.connect(ac.destination); } if (ac.state === 'suspended') ac.resume(); };
      function grid() {
        q(b, '[data-grid]').innerHTML = TRACKS.map(([k, name, c]) => `<div class="bm-row" style="--c:${c}"><div class="bm-name"><button data-mute="${k}" class="${st.mute[k] ? 'on' : ''}" title="${esc(tr('Silenciar'))}">M</button><b>${esc(tr(name))}</b><input class="bm-vol" type="range" min="0" max="1" step=".05" value="${st.vol[k]}" data-vol="${k}" title="${esc(tr('Volumen'))}"></div>${st.g[k].map((v, i) => `<button class="bm-cell${v ? ' on' : ''}" data-k="${k}" data-i="${i}" aria-label="${esc(name)} ${i + 1}">${k === 'bass' && v ? `<small>${NOTES[v % 12]}</small>` : ''}</button>`).join('')}</div>`).join('');
        q(b, '[data-bpm]').value = st.bpm; q(b, '[data-bpmv]').textContent = st.bpm; q(b, '[data-swing]').value = st.swing; q(b, '[data-note]').value = st.bassNote;
      }
      function schedule() {
        const spb = 60 / st.bpm / 4;
        while (nextT < ac.currentTime + .12) {
          const sw = step % 2 ? spb * st.swing / 100 : 0;
          TRACKS.forEach(([k]) => { const v = st.g[k][step]; if (v && !st.mute[k]) voice(ac, master, k, nextT + sw, st.vol[k], k === 'bass' ? v : 0); });
          const s = step, at = nextT + sw; setTimeout(() => mark(s), Math.max(0, (at - ac.currentTime) * 1000));
          nextT += spb; step = (step + 1) % 16;
        }
      }
      function mark(s) { if (!playing) return; qa(b, '.bm-cell.now').forEach(x => x.classList.remove('now')); qa(b, `.bm-cell[data-i="${s}"]`).forEach(x => x.classList.add('now')); uiStep = s; }
      function toggle() { ensure(); playing = !playing; q(b, '[data-play]').textContent = playing ? '⏸' : '▶'; if (playing) { step = 0; nextT = ac.currentTime + .05; timer = setInterval(() => { if (!b.isConnected) return stop(); schedule(); }, 25); } else stop(); }
      function stop() { playing = false; clearInterval(timer); qa(b, '.bm-cell.now').forEach(x => x.classList.remove('now')); const p = q(b, '[data-play]'); if (p) p.textContent = '▶'; }
      b.addEventListener('click', async e => {
        const t = e.target.closest('button'); if (!t) return;
        if (t.dataset.k) { const k = t.dataset.k, i = +t.dataset.i; st.g[k][i] = st.g[k][i] ? 0 : (k === 'bass' ? +st.bassNote || 12 : 1); save(); grid(); if (!playing && st.g[k][i]) { ensure(); voice(ac, master, k, ac.currentTime, st.vol[k], st.g[k][i]); } }
        if (t.dataset.mute) { st.mute[t.dataset.mute] = !st.mute[t.dataset.mute]; save(); grid(); }
        if (t.hasAttribute('data-play')) toggle();
        if (t.hasAttribute('data-clear')) { st.g = empty(); save(); grid(); }
        if (t.hasAttribute('data-rand')) { const pr = PRESETS[Object.keys(PRESETS)[Math.floor(Math.random() * 5)]]; TRACKS.forEach(([k]) => { st.g[k] = (pr.g[k] || Array(16).fill(0)).map(v => (v && Math.random() < .85) || (!v && Math.random() < .06 && k !== 'kick') ? (k === 'bass' ? (v || 12 + [0, 3, 5, 7][Math.floor(Math.random() * 4)]) : 1) : 0); }); st.bpm = pr.bpm; save(); grid(); }
        if (t.hasAttribute('data-wav')) {
          const bars = 4, spb = 60 / st.bpm / 4, dur = bars * 16 * spb + .6, oc = new OfflineAudioContext(2, Math.ceil(44100 * dur), 44100), comp = oc.createDynamicsCompressor(); comp.connect(oc.destination);
          for (let i = 0; i < bars * 16; i++) { const s = i % 16, sw = s % 2 ? spb * st.swing / 100 : 0; TRACKS.forEach(([k]) => { const v = st.g[k][s]; if (v && !st.mute[k]) voice(oc, comp, k, i * spb + sw + .02, st.vol[k], k === 'bass' ? v : 0); }); }
          E.toast(tr('Creando WAV…')); const buf = await oc.startRendering(); const blob = wav(buf), name = 'ritmo_' + st.bpm + 'bpm_' + new Date().toISOString().slice(0, 10) + '.wav';
          try { await E.saveToFiles(name, blob, 'music'); } catch { /* sin Archivos */ } E.download(name, blob);
        }
      });
      b.addEventListener('input', e => { const t = e.target; if (t.dataset.vol) { st.vol[t.dataset.vol] = +t.value; save(); } if (t.hasAttribute('data-bpm')) { st.bpm = +t.value; q(b, '[data-bpmv]').textContent = st.bpm; save(); } if (t.hasAttribute('data-swing')) { st.swing = +t.value; save(); } });
      q(b, '[data-pre]').addEventListener('change', e => { const pr = PRESETS[e.target.value]; if (!pr) return; st.bpm = pr.bpm; st.swing = pr.swing; TRACKS.forEach(([k]) => { st.g[k] = (pr.g[k] || Array(16).fill(0)).slice(); }); save(); grid(); e.target.value = ''; });
      q(b, '[data-note]').addEventListener('change', e => { st.bassNote = +e.target.value; save(); });
      b.addEventListener('keydown', e => { if (e.code === 'Space' && !e.target.matches('input,select,textarea')) { e.preventDefault(); toggle(); } });
      if (!Object.values(st.g).some(r => r.some(Boolean))) { const pr = PRESETS['Hip hop']; st.bpm = pr.bpm; st.swing = pr.swing; TRACKS.forEach(([k]) => { st.g[k] = (pr.g[k] || Array(16).fill(0)).slice(); }); }
      grid(); b.__bmStop = () => { stop(); if (ac) { ac.close().catch(() => {}); ac = null; } };
    },
    onClose(b) { if (b.__bmStop) b.__bmStop(); }
  });

  /* ======================================================================
     LECTOR DE MANGA Y CÓMICS
     ====================================================================== */
  const IMG = /\.(jpe?g|png|webp|gif|avif|bmp)$/i;
  const natural = (a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
  K.define('mangareader', {
    init(b) {
      let pages = [], urls = [], idx = 0, book = null, mode = S.get('mr_mode', 'manga'), fit = S.get('mr_fit', 'fitH');
      const progress = S.get('mr_progress', {}) || {};
      b.innerHTML = `<div class="mr"><div class="mr-top"><label class="k9-btn" style="cursor:pointer">📂 ${esc(tr('Abrir'))}<input type="file" accept=".cbz,.zip,image/*" multiple data-open hidden></label><button class="k9-btn" data-files>${esc(tr('Desde Archivos'))}</button><span class="sp" data-title></span>
        <select class="input-text" data-mode style="width:auto"><option value="manga">${esc(tr('Manga (der. a izq.)'))}</option><option value="comic">${esc(tr('Cómic (izq. a der.)'))}</option><option value="double">${esc(tr('Doble página'))}</option><option value="webtoon">${esc(tr('Webtoon (vertical)'))}</option></select>
        <select class="input-text" data-fit style="width:auto"><option value="fitH">${esc(tr('Ajustar alto'))}</option><option value="fitW">${esc(tr('Ajustar ancho'))}</option></select><button class="k9-btn" data-full>⛶</button></div>
        <div class="mr-view" data-view tabindex="0"><div class="mr-empty"><div style="font-size:52px">📖</div><h3>${esc(tr('Lector de manga y cómics'))}</h3><p>${esc(tr('Abre un archivo CBZ o ZIP, o elige varias imágenes. EISEN recuerda en qué página te quedaste de cada libro.'))}</p><div class="mr-lib" data-lib></div></div></div>
        <div class="mr-bar"><button class="k9-btn" data-prev>◀</button><input type="range" min="1" max="1" value="1" data-slider><span data-pg>0 / 0</span><button class="k9-btn" data-next>▶</button></div></div>`;
      const view = q(b, '[data-view]');
      q(b, '[data-mode]').value = mode; q(b, '[data-fit]').value = fit;
      function lib() { const box = q(b, '[data-lib]'); if (!box) return; const e2 = Object.entries(progress).sort((x, y) => y[1].t - x[1].t).slice(0, 8); box.innerHTML = e2.length ? e2.map(([k, v]) => `<button disabled title="${esc(tr('Vuelve a abrir el archivo para seguir leyendo'))}">📘 ${esc(v.name)}<br><small>${esc(tr('Página'))} ${v.p + 1} / ${v.n}</small></button>`).join('') : ''; }
      async function load(name, entries) {
        urls.forEach(u => URL.revokeObjectURL(u));
        pages = entries.filter(x => IMG.test(x.name) && !/(^|\/)(__MACOSX|\.)/.test(x.name)).sort((x, y) => natural(x.name, y.name));
        if (!pages.length) { E.toast(tr('No encontré imágenes en ese archivo')); return; }
        urls = pages.map(p => URL.createObjectURL(p.blob || new Blob([p.data], { type: /png$/i.test(p.name) ? 'image/png' : /webp$/i.test(p.name) ? 'image/webp' : /gif$/i.test(p.name) ? 'image/gif' : 'image/jpeg' })));
        book = name.replace(/\.(cbz|zip)$/i, '').slice(0, 80) + ' (' + pages.length + ')';
        idx = progress[book] ? clamp(progress[book].p, 0, pages.length - 1) : 0;
        q(b, '[data-title]').textContent = name; q(b, '[data-slider]').max = pages.length; draw();
        if (progress[book] && idx) E.toast(tr('Sigues donde te quedaste') + ': ' + tr('página') + ' ' + (idx + 1));
      }
      async function openFiles(files) {
        files = [...files]; if (!files.length) return;
        try {
          if (files.length === 1 && /\.(cbz|zip)$/i.test(files[0].name)) { E.toast(tr('Abriendo') + '…'); const ents = await K.unzip(files[0], 800 * 1024 * 1024); await load(files[0].name, ents); }
          else await load(files.length === 1 ? files[0].name : (files[0].name.replace(/[-_ ]?\d+\.\w+$/, '') || tr('Imágenes')), files.map(f => ({ name: f.name, blob: f })));
        } catch (e) { E.toast(tr('No se pudo abrir') + ': ' + (e.message || e)); }
      }
      function draw() {
        if (!pages.length) return lib();
        view.className = 'mr-view ' + (mode === 'webtoon' ? 'webtoon' : fit); view.innerHTML = '';
        if (mode === 'webtoon') { urls.forEach((u, i) => { const im = new Image(); im.loading = 'lazy'; im.src = u; im.alt = ''; im.dataset.i = i; view.appendChild(im); }); const t = view.querySelector(`img[data-i="${idx}"]`); if (t) setTimeout(() => t.scrollIntoView(), 30); }
        else {
          const box = document.createElement('div'); box.className = 'mr-pages'; const two = mode === 'double' && idx + 1 < pages.length && idx > 0;
          const list = two ? [idx, idx + 1] : [idx]; (mode === 'manga' || mode === 'double' ? list.reverse() : list).forEach(i => { const im = new Image(); im.src = urls[i]; im.alt = tr('Página') + ' ' + (i + 1); box.appendChild(im); });
          view.appendChild(box); view.insertAdjacentHTML('beforeend', '<div class="mr-zone l" data-z="l"></div><div class="mr-zone r" data-z="r"></div>');
          [idx + 1, idx + 2].forEach(i => { if (urls[i]) { const p = new Image(); p.src = urls[i]; } });
        }
        q(b, '[data-slider]').value = idx + 1; q(b, '[data-pg]').textContent = (idx + 1) + ' / ' + pages.length;
        progress[book] = { p: idx, n: pages.length, name: book, t: Date.now() }; const keys = Object.keys(progress); if (keys.length > 60) delete progress[keys.sort((x, y) => progress[x].t - progress[y].t)[0]]; S.set('mr_progress', progress);
      }
      const step = () => mode === 'double' ? 2 : 1;
      const go = d => { if (!pages.length || mode === 'webtoon') return; idx = clamp(idx + d * step(), 0, pages.length - 1); draw(); };
      const leftIsNext = () => mode === 'manga' || mode === 'double';
      b.addEventListener('click', async e => {
        const z = e.target.closest('[data-z]'); if (z) { go((z.dataset.z === 'l') === leftIsNext() ? 1 : -1); return; }
        const t = e.target.closest('button'); if (!t) return;
        if (t.hasAttribute('data-prev')) go(leftIsNext() ? 1 : -1);
        if (t.hasAttribute('data-next')) go(leftIsNext() ? -1 : 1);
        if (t.hasAttribute('data-full')) { (b.requestFullscreen ? b.requestFullscreen() : Promise.reject()).catch(() => {}); }
        if (t.hasAttribute('data-files')) {
          let all = []; try { all = (K.files ? await K.files.allRaw() : await E.vaultAll()) || []; } catch { all = []; }
          const books = all.filter(f => f && f.blob && !f.trash && /\.(cbz|zip)$/i.test(f.name || ''));
          if (!books.length) return E.toast(tr('No hay archivos CBZ o ZIP en Archivos'));
          const r = await E.form({ title: tr('Abrir desde Archivos'), fields: [{ k: 'f', label: tr('Libro'), type: 'select', options: books.map((f, i) => [String(i), f.name]) }] });
          if (r && books[+r.f]) { const f = books[+r.f]; const ents = await K.unzip(f.blob, 800 * 1024 * 1024); await load(f.name, ents); }
        }
      });
      q(b, '[data-open]').addEventListener('change', e => { openFiles(e.target.files); e.target.value = ''; });
      q(b, '[data-mode]').addEventListener('change', e => { mode = e.target.value; S.set('mr_mode', mode); draw(); });
      q(b, '[data-fit]').addEventListener('change', e => { fit = e.target.value; S.set('mr_fit', fit); draw(); });
      q(b, '[data-slider]').addEventListener('input', e => { idx = +e.target.value - 1; draw(); });
      view.addEventListener('scroll', () => { if (mode !== 'webtoon') return; const ims = qa(view, 'img'); const top = view.scrollTop + 10; let i = 0; for (const im of ims) { if (im.offsetTop <= top) i = +im.dataset.i; else break; } if (i !== idx) { idx = i; q(b, '[data-slider]').value = idx + 1; q(b, '[data-pg]').textContent = (idx + 1) + ' / ' + pages.length; progress[book] = { p: idx, n: pages.length, name: book, t: Date.now() }; S.set('mr_progress', progress); } }, { passive: true });
      b.addEventListener('keydown', e => { if (e.target.matches('input,select')) return; if (e.key === 'ArrowLeft') go(leftIsNext() ? 1 : -1); if (e.key === 'ArrowRight') go(leftIsNext() ? -1 : 1); if (e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); go(1); } if (e.key === 'PageUp') go(-1); });
      let sx = null; view.addEventListener('touchstart', e => { sx = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
      view.addEventListener('touchend', e => { if (sx == null || mode === 'webtoon') return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 60) go((dx > 0) === leftIsNext() ? 1 : -1); sx = null; }, { passive: true });
      b.addEventListener('dragover', e => e.preventDefault()); b.addEventListener('drop', e => { e.preventDefault(); openFiles(e.dataTransfer.files); });
      lib();
      b.__mrStop = () => urls.forEach(u => URL.revokeObjectURL(u));
    },
    onClose() { /* las páginas se quedan cargadas para volver rápido */ }
  });
})();
