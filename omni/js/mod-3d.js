/* EISENKU OMNI · Mundo 3D: crea figuras y muévelas, lánzalas, gíralas y escálalas con las manos */
import * as THREE from '../vendor/three.module.min.js';
const O = window.Omni, h = O.h;
const COLORS = ['#f472b6', '#34d399', '#60a5fa', '#facc15', '#a78bfa', '#fb923c', '#f5f1fa', '#ef4444'];
let W = null;

function mount(box) {
  const cv = h('canvas', { class: 'stage' });
  const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true });
  R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#0d0b14'); scene.fog = new THREE.Fog('#0d0b14', 16, 34);
  const cam = new THREE.PerspectiveCamera(52, 1, 0.1, 100);
  const orb = { th: 0.7, ph: 1.05, r: 13, tgt: new THREE.Vector3(0, 1, 0) };
  scene.add(new THREE.HemisphereLight('#c4b5fd', '#140f1f', 0.9));
  const sun = new THREE.DirectionalLight('#ffffff', 1.6); sun.position.set(6, 12, 5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12 }); scene.add(sun);
  const pl1 = new THREE.PointLight('#f472b6', 30, 20); pl1.position.set(-6, 4, -4); scene.add(pl1);
  const pl2 = new THREE.PointLight('#34d399', 30, 20); pl2.position.set(6, 3, 5); scene.add(pl2);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(12, 64), new THREE.MeshStandardMaterial({ color: '#15121e', roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const grid = new THREE.GridHelper(24, 24, '#f472b6', '#2a2438'); grid.material.transparent = true; grid.material.opacity = 0.35; scene.add(grid);
  const objs = [];
  let sel = null, gravity = false, color = COLORS[0];
  const geos = {
    cubo: () => new THREE.BoxGeometry(1.6, 1.6, 1.6), esfera: () => new THREE.SphereGeometry(1, 48, 32), dona: () => new THREE.TorusGeometry(0.9, 0.38, 24, 64),
    cono: () => new THREE.ConeGeometry(1, 1.9, 40), gema: () => new THREE.IcosahedronGeometry(1.05, 0), cilindro: () => new THREE.CylinderGeometry(0.8, 0.8, 1.8, 40), nudo: () => new THREE.TorusKnotGeometry(0.75, 0.26, 128, 16)
  };
  function add(kind, c = color, pos) {
    const g = geos[kind](); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: c, roughness: 0.32, metalness: 0.18, emissive: c, emissiveIntensity: 0.06 }));
    m.castShadow = true; m.receiveShadow = true;
    const r = g.boundingSphere.radius;
    m.position.copy(pos || new THREE.Vector3((Math.random() - 0.5) * 6, r + 2 + Math.random() * 2, (Math.random() - 0.5) * 6));
    m.userData = { r, vel: new THREE.Vector3(), spin: new THREE.Vector3((Math.random() - .5) * .6, (Math.random() - .5) * .6, 0), kind };
    scene.add(m); objs.push(m); pick(m);
    return m;
  }
  function pick(m) {
    if (sel) sel.material.emissiveIntensity = 0.06;
    sel = m; if (sel) sel.material.emissiveIntensity = 0.45;
  }
  const btns = Object.keys(geos).map(k => O.btn({ cubo: '🧊', esfera: '⚪', dona: '🍩', cono: '🔺', gema: '💎', cilindro: '🥫', nudo: '➰' }[k] + ' ' + k[0].toUpperCase() + k.slice(1), () => add(k)));
  const sws = COLORS.map(c => h('button', { class: 'sw' + (c === color ? ' on' : ''), style: { background: c }, 'aria-label': 'Color', onclick: () => { color = c; sws.forEach((b, i) => b.classList.toggle('on', COLORS[i] === c)); if (sel) { sel.material.color.set(c); sel.material.emissive.set(c); } } }));
  const gb = O.btn('🌍 Gravedad', () => { gravity = !gravity; gb.classList.toggle('on', gravity); });
  const tb = h('div', { class: 'tb' }, ...btns, h('span', { class: 'sep' }), ...sws, h('span', { class: 'sep' }), gb,
    O.btn('💥 Explosión', () => { gravity = true; gb.classList.add('on'); objs.forEach(o => o.userData.vel.set((Math.random() - .5) * 14, 6 + Math.random() * 8, (Math.random() - .5) * 14)); }),
    O.btn('🗑 Borrar', () => { if (!sel) return; scene.remove(sel); sel.geometry.dispose(); sel.material.dispose(); objs.splice(objs.indexOf(sel), 1); pick(objs[objs.length - 1] || null); }),
    O.btn('↺ Vista', () => Object.assign(orb, { th: 0.7, ph: 1.05, r: 13 })), h('span', { style: { flex: 1 } }),
    O.btn('📸 Foto', () => { frame(); cv.toBlob(b => O.save(b, `OMNI_3D_${O.stamp()}.png`), 'image/png'); }, 'pri'));
  const tip = h('div', { style: { position: 'absolute', left: '12px', bottom: '12px', padding: '10px 14px', borderRadius: '14px', background: '#000a', fontSize: '13px', color: '#ddd', pointerEvents: 'none', maxWidth: '420px' } },
    '👌 Pellizca una figura para moverla y suéltala para lanzarla · 🙌 dos manos: gira y escala la figura (o la cámara) · 👋 desliza para girar la vista');
  box.append(h('div', { style: { position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column' } }, tb, h('div', { style: { flex: 1, position: 'relative' } }, cv, tip)));

  // interacción con puntero (dedo, ratón o manos)
  const ray = new THREE.Raycaster(), nd = new THREE.Vector2();
  const ptrs = new Map();
  const ndc = e => { const r = cv.getBoundingClientRect(); nd.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); return nd; };
  cv.addEventListener('pointerdown', e => {
    e.preventDefault();
    ray.setFromCamera(ndc(e), cam);
    const hit = ray.intersectObjects(objs, false)[0];
    if (hit) {
      const m = hit.object; pick(m);
      const n = new THREE.Vector3(); cam.getWorldDirection(n);
      const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(n.negate(), hit.point);
      ptrs.set(e.pointerId, { m, plane, off: m.position.clone().sub(hit.point), last: m.position.clone(), lt: performance.now(), v: new THREE.Vector3() });
      m.userData.held = true; m.userData.vel.set(0, 0, 0);
    } else ptrs.set(e.pointerId, { orbit: true, x: e.clientX, y: e.clientY });
  });
  const mv = e => {
    const p = ptrs.get(e.pointerId); if (!p) return;
    if (p.orbit) { orb.th -= (e.clientX - p.x) * 0.006; orb.ph = O.clamp(orb.ph - (e.clientY - p.y) * 0.005, 0.25, 1.5); p.x = e.clientX; p.y = e.clientY; return; }
    ray.setFromCamera(ndc(e), cam);
    const pt = new THREE.Vector3();
    if (ray.ray.intersectPlane(p.plane, pt)) {
      pt.add(p.off); pt.y = Math.max(p.m.userData.r * p.m.scale.y, pt.y);
      const now = performance.now(), dt = Math.max(0.008, (now - p.lt) / 1000);
      p.v.copy(pt).sub(p.last).divideScalar(dt); p.last.copy(pt); p.lt = now;
      p.m.position.copy(pt);
    }
  };
  const up = e => { const p = ptrs.get(e.pointerId); ptrs.delete(e.pointerId); if (p && p.m) { p.m.userData.held = false; if (gravity) p.m.userData.vel.copy(p.v.clampLength(0, 22)); } };
  window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { orb.r = O.clamp(orb.r * (1 + e.deltaY * 0.001), 5, 28); e.preventDefault(); }, { passive: false });

  const fitR = () => { const r = cv.getBoundingClientRect(); if (!r.width) return; R.setSize(r.width, r.height, false); cam.aspect = r.width / r.height; cam.updateProjectionMatrix(); };
  const ro = new ResizeObserver(fitR); ro.observe(cv);
  let last = performance.now(), raf = 0;
  function frame() {
    cam.position.set(orb.tgt.x + orb.r * Math.sin(orb.ph) * Math.sin(orb.th), orb.tgt.y + orb.r * Math.cos(orb.ph), orb.tgt.z + orb.r * Math.sin(orb.ph) * Math.cos(orb.th));
    cam.lookAt(orb.tgt); R.render(scene, cam);
  }
  function loop() {
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
    for (const o of objs) {
      const u = o.userData;
      if (!u.held) {
        o.rotation.x += u.spin.x * dt; o.rotation.y += u.spin.y * dt;
        if (gravity) {
          u.vel.y -= 18 * dt; o.position.addScaledVector(u.vel, dt);
          const fy = u.r * o.scale.y;
          if (o.position.y < fy) { o.position.y = fy; u.vel.y = Math.abs(u.vel.y) > 1.2 ? -u.vel.y * 0.55 : 0; u.vel.x *= 0.86; u.vel.z *= 0.86; }
          const d = Math.hypot(o.position.x, o.position.z);
          if (d > 11) { o.position.x *= 11 / d; o.position.z *= 11 / d; u.vel.x *= -0.6; u.vel.z *= -0.6; }
        } else { o.position.y += Math.sin(now / 700 + o.id) * 0.002; }
      }
    }
    pl1.position.x = Math.sin(now / 2400) * 7; pl2.position.z = Math.cos(now / 2900) * 7;
    frame();
    raf = requestAnimationFrame(loop);
  }
  if (!W || !W.seeded) { add('cubo', '#f472b6', new THREE.Vector3(-3, 1.3, 0)); add('esfera', '#34d399', new THREE.Vector3(0, 1.5, 1)); add('dona', '#60a5fa', new THREE.Vector3(3, 1.6, -1)); pick(null); }
  fitR(); loop();
  let g0 = null;
  W = {
    seeded: true,
    off: () => { cancelAnimationFrame(raf); ro.disconnect(); window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); R.dispose(); },
    gesture: g => {
      if (g.type === 'two') {
        if (g.phase === 'start') g0 = { r: orb.r, th: orb.th, s: sel ? sel.scale.x : 1, ry: sel ? sel.rotation.y : 0 };
        else if (g.phase === 'move' && g0) {
          if (sel) { const s = O.clamp(g0.s * g.scale, 0.3, 4); sel.scale.setScalar(s); sel.rotation.y = g0.ry - g.rot * 1.5; }
          else { orb.r = O.clamp(g0.r / g.scale, 5, 28); orb.th = g0.th - g.rot; }
        } else g0 = null;
        return true;
      }
      if (g.type === 'swipe' && (g.dir === 'left' || g.dir === 'right')) { orb.th += g.dir === 'left' ? 0.8 : -0.8; return true; }
      if (g.type === 'thumb') { add(Object.keys(geos)[Math.floor(Math.random() * 7)], COLORS[Math.floor(Math.random() * COLORS.length)]); O.toast('👍 ¡Figura nueva!', 900); return true; }
      return false;
    }
  };
}
O.reg({ id: '3d', order: 3, name: 'Mundo 3D', short: '3D', icon: '🧊', color: ['#60a5fa', '#34d399'], hands: true, desc: 'Crea figuras 3D y agárralas, lánzalas, gíralas y escálalas con las manos. Con gravedad y explosiones.', mount, unmount: () => W && W.off && W.off(), onGesture: g => !!(W && W.gesture(g)) });
