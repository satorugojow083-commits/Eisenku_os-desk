/* EISENKU OMNI · puente con la app de Android (solo se carga dentro del APK) */
(() => {
  'use strict';
  const P = window.__eisenPort;
  if (!P || window.OmniNative) return;
  let port = null, seq = 0;
  const wait = new Map(), q = [];
  function attach(p) {
    port = p;
    p.onmessage = e => {
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.i && wait.has(m.i)) { const w = wait.get(m.i); wait.delete(m.i); if (m.e) w.no(new Error(m.e)); else w.ok(m.r); }
      else if (m.ev) window.dispatchEvent(new CustomEvent('omni-native', { detail: m }));
    };
    q.splice(0).forEach(s => p.postMessage(s));
  }
  P.wait.push(attach);
  if (P.port) attach(P.port);
  setTimeout(() => { if (!port) { try { window.EisenAndroid.hello(); } catch { /* sin carcasa */ } } }, 2500);
  const call = (m, a) => new Promise((ok, no) => { const i = ++seq; wait.set(i, { ok, no }); const s = JSON.stringify({ i, m, a: a || {} }); if (port) port.postMessage(s); else q.push(s); });
  const b64 = buf => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  async function save(blob, name) {
    const mime = blob.type || 'application/octet-stream';
    if (blob.size <= (3 << 20)) return call('save', { name, mime, b64: b64(await blob.arrayBuffer()) });
    const st = await call('save.begin', { name, mime }), CH = 3 << 20;
    try { for (let o = 0; o < blob.size; o += CH) await call('save.part', { sid: st.sid, b64: b64(await blob.slice(o, o + CH).arrayBuffer()) }); return await call('save.end', { sid: st.sid }); }
    catch (x) { call('save.end', { sid: st.sid, abort: true }).catch(() => { /* ignorar */ }); throw x; }
  }
  if (!navigator.share) { try { navigator.share = d => call('share', { title: (d && d.title) || '', text: (d && d.text) || '', url: (d && d.url) || '' }).then(() => undefined); } catch { /* ignorar */ } }
  window.OmniNative = { call, save, info: () => call('device.info'), vibrate: ms => call('vibrate', { ms }), keepAwake: on => call('keepAwake', { on }) };
  // mantener la pantalla encendida mientras las manos están activas
  document.addEventListener('omni-hands', e => { call('keepAwake', { on: !!(e.detail && e.detail.on) }).catch(() => { /* ignorar */ }); });
})();
