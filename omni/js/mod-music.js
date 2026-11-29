/* EISENKU OMNI · Música aérea: theremin con las manos y batería de pads (todo sintetizado, sin internet) */
(() => {
  'use strict';
  const O = window.Omni, h = O.h;
  const SCALES = { 'Pentatónica': [0, 2, 4, 7, 9], 'Mayor': [0, 2, 4, 5, 7, 9, 11], 'Menor': [0, 2, 3, 5, 7, 8, 10], 'Cromática': [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] };
  const NAMES = ['Do', 'Do#', 'Re', 'Re#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si'];
  const PADS = [['Bombo', 'kick', '#f472b6'], ['Caja', 'snare', '#34d399'], ['Hi-hat', 'hat', '#60a5fa'], ['Palmas', 'clap', '#facc15'], ['Tom', 'tom', '#a78bfa'], ['Platillo', 'crash', '#fb923c'], ['Bajo', 'bass1', '#22d3ee'], ['Bajo alto', 'bass2', '#ef4444']];
  let M = null;
  function out() {
    const ac = O.actx(); if (!ac) return null;
    if (!M.bus || M.bus.context !== ac) {
      M.bus = ac.createGain(); M.bus.gain.value = 0.8;
      const dl = ac.createDelay(1), fb = ac.createGain(), wet = ac.createGain();
      dl.delayTime.value = 0.28; fb.gain.value = 0.32; wet.gain.value = 0.25;
      M.bus.connect(ac.destination); M.bus.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(ac.destination);
      M.an = ac.createAnalyser(); M.an.fftSize = 1024; M.bus.connect(M.an);
    }
    return M.bus;
  }
  function voice() {
    const ac = O.actx(), bus = out(); if (!ac || !bus) return null;
    const o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
    o.type = 'sawtooth'; o2.type = 'triangle'; o2.detune.value = 7; f.type = 'lowpass'; f.Q.value = 6; g.gain.value = 0;
    o.connect(f); o2.connect(f); f.connect(g); g.connect(bus); o.start(); o2.start();
    return { o, o2, f, g, on: false };
  }
  function noteFreq(y01) {
    const sc = SCALES[M.scale], steps = sc.length * 2 + 1, i = Math.round((1 - y01) * (steps - 1));
    const oct = Math.floor(i / sc.length), semi = sc[i % sc.length] + oct * 12;
    return { f: 220 * Math.pow(2, (semi + 3) / 12), name: NAMES[(semi + 3) % 12], i };
  }
  function playV(k, x01, y01, on) {
    const ac = O.actx(); if (!ac) return;
    let v = M.voices[k]; if (!v) v = M.voices[k] = voice(); if (!v) return;
    const n = noteFreq(y01), t = ac.currentTime;
    v.o.frequency.setTargetAtTime(n.f, t, 0.03); v.o2.frequency.setTargetAtTime(n.f * 2, t, 0.03);
    v.f.frequency.setTargetAtTime(300 + x01 * 5200, t, 0.05);
    v.g.gain.setTargetAtTime(on ? 0.22 : 0, t, on ? 0.02 : 0.08);
    v.on = on; v.n = n; v.x = x01; v.y = y01;
  }
  function drum(kind) {
    const ac = O.actx(), bus = out(); if (!ac || !bus) return;
    const t = ac.currentTime, g = ac.createGain(); g.connect(bus);
    const noise = (dur, type, fq) => { const b = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(); s.buffer = b; const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = fq; s.connect(f); f.connect(g); s.start(t); s.stop(t + dur); };
    const tone = (f0, f1, dur, type = 'sine') => { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); o.connect(g); o.start(t); o.stop(t + dur); };
    const env = (a, d) => { g.gain.setValueAtTime(a, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); };
    if (kind === 'kick') { env(1, 0.45); tone(160, 40, 0.45); }
    else if (kind === 'snare') { env(0.6, 0.22); noise(0.22, 'bandpass', 1800); tone(240, 160, 0.1, 'triangle'); }
    else if (kind === 'hat') { env(0.35, 0.07); noise(0.07, 'highpass', 7000); }
    else if (kind === 'clap') { [0, 0.012, 0.026].forEach(d => { const gg = ac.createGain(); gg.connect(bus); gg.gain.setValueAtTime(0.5, t + d); gg.gain.exponentialRampToValueAtTime(0.001, t + d + 0.12); const b = ac.createBuffer(1, ac.sampleRate * 0.13, ac.sampleRate), dd = b.getChannelData(0); for (let i = 0; i < dd.length; i++) dd[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(); s.buffer = b; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1300; s.connect(f); f.connect(gg); s.start(t + d); }); }
    else if (kind === 'tom') { env(0.8, 0.35); tone(230, 110, 0.35); }
    else if (kind === 'crash') { env(0.4, 1.3); noise(1.3, 'highpass', 4500); }
    else if (kind === 'bass1' || kind === 'bass2') { env(0.5, 0.5); const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 600; const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = kind === 'bass1' ? 55 : 82.4; o.connect(f); f.connect(g); o.start(t); o.stop(t + 0.5); }
  }
  function mount(box) {
    M = M || { mode: 'theremin', scale: 'Pentatónica', voices: {} };
    const stage = h('div', { style: { flex: 1, position: 'relative' } });
    const modeB = [O.btn('🎻 Theremin', () => setMode('theremin')), O.btn('🥁 Batería', () => setMode('pads'))];
    const scB = Object.keys(SCALES).map(k => O.btn(k, () => { M.scale = k; scB.forEach(b => b.classList.toggle('on', b.textContent === k)); }, k === M.scale ? 'on' : ''));
    const tb = h('div', { class: 'tb' }, ...modeB, h('span', { class: 'sep' }), ...scB, h('span', { style: { flex: 1 } }), h('span', { class: 'lbl' }, 'Sube o baja la mano = nota · izquierda/derecha = brillo · 👌 pellizca = suena'));
    box.append(h('div', { style: { position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column' } }, tb, stage));
    M.stage = stage;
    function setMode(m) { M.mode = m; modeB[0].classList.toggle('on', m === 'theremin'); modeB[1].classList.toggle('on', m === 'pads'); scB.forEach(b => { b.style.display = m === 'theremin' ? '' : 'none'; }); build(); }
    setMode(M.mode);
    M.unsub = O.hands.sub(list => {
      if (M.mode !== 'theremin' || !M.cv) return;
      const r = M.cv.getBoundingClientRect();
      [0, 1].forEach(i => { const s = list.find(q => q.id === i); if (s) playV('h' + i, O.clamp((s.x - r.left) / r.width, 0, 1), O.clamp((s.y - r.top) / r.height, 0, 1), s.pinch || s.pose === 'palm'); else if (M.voices['h' + i] && M.voices['h' + i].on) playV('h' + i, M.voices['h' + i].x, M.voices['h' + i].y, false); });
    });
    M.keys = e => { const i = 'asdfghjk'.indexOf(e.key); if (i >= 0 && M.mode === 'pads') hit(i); };
    window.addEventListener('keydown', M.keys);
  }
  function build() {
    const st = M.stage; st.innerHTML = ''; cancelAnimationFrame(M.raf); M.cv = null;
    if (M.mode === 'pads') {
      const g = h('div', { style: { position: 'absolute', inset: '14px', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gridTemplateRows: 'repeat(2, 1fr)', gap: '14px' } });
      M.padEls = PADS.map(([n, k, c], i) => { const b = h('button', { 'data-hand': '', style: { borderRadius: '24px', border: '2px solid ' + c + '88', background: `radial-gradient(80% 80% at 50% 30%, ${c}44, #15121e)`, font: '800 clamp(16px,2.4vw,26px)/1.1 var(--head)', transition: 'transform .08s, box-shadow .1s', touchAction: 'none' }, onpointerdown: e => { e.preventDefault(); hit(i); } }, n, h('div', { class: 'lbl', style: { marginTop: '6px' } }, 'tecla ' + 'ASDFGHJK'[i])); return b; });
      M.padEls.forEach(b => g.append(b)); st.append(g);
      return;
    }
    const cv = h('canvas', { class: 'stage' }), x = cv.getContext('2d'); M.cv = cv; st.append(cv);
    let pid = null;
    cv.addEventListener('pointerdown', e => { if (e.omni) return; pid = e.pointerId; const r = cv.getBoundingClientRect(); playV('p', (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, true); });
    cv.addEventListener('pointermove', e => { if (e.omni || e.pointerId !== pid) return; const r = cv.getBoundingClientRect(); playV('p', O.clamp((e.clientX - r.left) / r.width, 0, 1), O.clamp((e.clientY - r.top) / r.height, 0, 1), true); });
    const off = e => { if (e.pointerId === pid && M.voices.p) { playV('p', M.voices.p.x, M.voices.p.y, false); pid = null; } };
    cv.addEventListener('pointerup', off); cv.addEventListener('pointercancel', off);
    const buf = new Uint8Array(1024);
    const loop = () => {
      const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
      if (cv.width !== Math.round(r.width * d)) { cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); }
      const W = cv.width, H = cv.height;
      x.fillStyle = '#0d0b14'; x.fillRect(0, 0, W, H);
      const sc = SCALES[M.scale], steps = sc.length * 2 + 1;
      for (let i = 0; i < steps; i++) { const y = H - (i + 0.5) * H / steps; x.fillStyle = i % sc.length === 0 ? '#f472b622' : '#ffffff08'; x.fillRect(0, y - H / steps / 2 + 1, W, H / steps - 2); x.fillStyle = '#ffffff55'; x.font = `600 ${12 * d}px sans-serif`; x.fillText(NAMES[(sc[i % sc.length] + 3) % 12], 10 * d, y + 4 * d); }
      if (M.an) { M.an.getByteTimeDomainData(buf); x.strokeStyle = '#34d399aa'; x.lineWidth = 2 * d; x.beginPath(); for (let i = 0; i < buf.length; i++) { const px = i / buf.length * W, py = H / 2 + (buf[i] - 128) / 128 * H * 0.3; i ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); }
      for (const [k, v] of Object.entries(M.voices)) if (v && v.y != null) {
        const px = v.x * W, py = v.y * H, c = k === 'h1' ? '#f472b6' : '#34d399';
        x.fillStyle = c; x.shadowColor = c; x.shadowBlur = v.on ? 40 : 8; x.globalAlpha = v.on ? 1 : 0.35;
        x.beginPath(); x.arc(px, py, (v.on ? 26 : 16) * d, 0, 7); x.fill(); x.shadowBlur = 0; x.globalAlpha = 1;
        if (v.on && v.n) { x.fillStyle = '#fff'; x.font = `800 ${22 * d}px Sora, sans-serif`; x.fillText(v.n.name, px + 34 * d, py + 8 * d); }
      }
      if (!Object.values(M.voices).some(v => v && v.y != null)) { x.fillStyle = '#ffffffaa'; x.font = `700 ${20 * d}px Sora, sans-serif`; x.textAlign = 'center'; x.fillText('Toca y arrastra, o pellizca en el aire para tocar 🎻', W / 2, H / 2); x.textAlign = 'start'; }
      M.raf = requestAnimationFrame(loop);
    };
    loop();
  }
  function hit(i) {
    const p = PADS[i]; drum(p[1]);
    const b = M.padEls && M.padEls[i]; if (!b) return;
    b.style.transform = 'scale(.94)'; b.style.boxShadow = `0 0 40px ${p[2]}`;
    setTimeout(() => { b.style.transform = ''; b.style.boxShadow = ''; }, 120);
  }
  O.reg({ id: 'music', order: 6, name: 'Música aérea', short: 'Música', icon: '🎻', color: ['#22d3ee', '#a78bfa'], hands: true, desc: 'Un theremin que tocas moviendo las manos y una batería de pads. Sintetizado en tu equipo.', mount,
    unmount: () => { if (!M) return; cancelAnimationFrame(M.raf); M.unsub && M.unsub(); window.removeEventListener('keydown', M.keys); Object.keys(M.voices).forEach(k => { const v = M.voices[k]; if (v) { try { v.g.gain.value = 0; v.o.stop(); v.o2.stop(); } catch { /* ya detenido */ } } }); M.voices = {}; },
    onGesture: g => { if (!M) return false; if (g.type === 'swipe' && (g.dir === 'left' || g.dir === 'right') && M.mode === 'theremin') { const ks = Object.keys(SCALES), i = ks.indexOf(M.scale); M.scale = ks[(i + (g.dir === 'right' ? 1 : ks.length - 1)) % ks.length]; O.toast('Escala ' + M.scale, 900); return true; } return false; } });
})();
