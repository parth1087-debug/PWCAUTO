/* The 3D twin view for a real model: a GLB made in Blender (web/scripts/blender), drawn with three.js.
   Same board conventions as twin3d.jsx: views, live callouts, name tags, info side panel, Process / Thermal / Cutaway,
   click a part for its asset, double-click a unit to fly to it, hide the panel, full screen.
   The GLB carries, per object, glTF extras: asset (asset id), unit (view key), cutaway ('cover' hides in cutaway; with
   n, an outward normal, it hides only when it faces the camera, so the far walls stay as the inside of the box;
   'inner' shows only in cutaway), heat (key into the board's heat table), flow (medium for the moving stripes) and
   spin ('axis:rad/s' for rotors and fans). Coordinates in the board config are the twin's (x, y, z up), like twin3d. */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Mimic, useMimic } from './kit.jsx';
import { T, MUT, BAD, WARN, WARN_T, LINE, Btn, nf, NUM } from './cables-ui.jsx';
import { usePersist } from '../lib/store.js';
import { iron, HOT, rgb, lerp } from './twin-geo.js';
import { Side } from './twin3d.jsx';

const W = 1280, VY = 44, VH = 722, VX = 12;
const TINT = { warn: [232, 163, 23], bad: [229, 72, 77], sel: [37, 99, 235] };
const GREY = [196, 200, 206];
const FOV = 47;
const reduced = () => typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* twin (x, y, z up) <-> three (x, y up, z towards the viewer) */
const to3 = p => new THREE.Vector3(p[0], p[2], -p[1]);
const boxToTwin = b => [[b.min.x, -b.max.z, b.min.y], [b.max.x, -b.min.z, b.max.y]];
const col = (c, k = 1) => new THREE.Color().setRGB(Math.min(1, c[0] * k / 255), Math.min(1, c[1] * k / 255), Math.min(1, c[2] * k / 255), THREE.SRGBColorSpace);
const unionBox = (bb, ids) => { const u = [[1e9, 1e9, 1e9], [-1e9, -1e9, -1e9]]; let n = 0; ids.forEach(a => { const b = bb[a]; if (!b) return; n++; for (let i = 0; i < 3; i++) { u[0][i] = Math.min(u[0][i], b[0][i]); u[1][i] = Math.max(u[1][i], b[1][i]); } }); return n ? u : null; };

function stripeTexture() {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 4;
  const g = cv.getContext('2d'); const gr = g.createLinearGradient(0, 0, 64, 0);
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.15, 'rgba(255,255,255,1)'); gr.addColorStop(0.32, 'rgba(255,255,255,1)'); gr.addColorStop(0.42, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 4);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
function glowTexture(inner, outer) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const g = cv.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, inner); gr.addColorStop(0.4, outer); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
/** glTF extras of a mesh: on the mesh or on the nearest named parent (gltfpack moves meshes under their node). */
function extrasOf(o) { for (let p = o; p; p = p.parent) { const u = p.userData; if (u && (u.asset || u.unit || u.cutaway || u.flow || u.spin || u.heat)) return { ...u, node: p }; if (p.isScene) break; } return {}; }

/** Load the model and set up the scene once per mount. Returns a handle used by the render loop. */
function buildScene(gltf, B) {
  const scene = new THREE.Scene();
  const root = gltf.scene; scene.add(root);
  const recs = []; const spins = []; const flows = []; const byAsset = {};
  const stripes = stripeTexture();
  root.updateMatrixWorld(true);
  root.traverse(o => {
    if (!o.isMesh) return;
    const x = extrasOf(o);
    const mat = o.material.clone(); o.material = mat; mat.side = x.cutaway === 'cover' || x.cutaway === 'inner' ? THREE.DoubleSide : THREE.FrontSide;
    const ground = /^(lawn|asphalt|paving|gravel|water)/.test(o.material.name || '');
    o.castShadow = !ground; o.receiveShadow = true;
    const r = { mesh: o, asset: x.asset || null, unit: x.unit || null, cut: x.cutaway || null, heat: x.heat || null, flow: x.flow || null,
      n: x.n ? new THREE.Vector3(...x.n).normalize() : null, base: mat.color.clone(), metal: mat.metalness, rough: mat.roughness, emis: mat.emissive.clone(), emisI: mat.emissiveIntensity };
    const bx = new THREE.Box3().setFromObject(o); r.center = bx.getCenter(new THREE.Vector3()); r.box = bx;
    recs.push(r);
    if (r.asset) (byAsset[r.asset] = byAsset[r.asset] || []).push(r);
    if (x.spin && x.node && !spins.some(s => s.node === x.node)) { const [ax, rate] = String(x.spin).split(':'); spins.push({ node: x.node, ax, rate: +rate || 1, asset: r.asset }); }
    if (r.flow && o.geometry.attributes.uv) {
      const fm = new THREE.MeshBasicMaterial({ map: stripes, color: new THREE.Color(B.flowCol?.[r.flow] || '#9aa4ae'), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, side: THREE.FrontSide });
      const ov = new THREE.Mesh(o.geometry, fm); ov.position.copy(o.position); ov.quaternion.copy(o.quaternion); ov.scale.copy(o.scale); ov.renderOrder = 2;
      o.parent.add(ov); r.overlay = ov; flows.push(r);
    }
  });
  /* asset boxes in twin coordinates: without pipes and ducts (flow parts run far away), unless that is all there is */
  const bb = {}; const order = [];
  Object.entries(byAsset).forEach(([a, list]) => {
    const solid = list.filter(r => !r.flow); const use = solid.length ? solid : list; const b = new THREE.Box3();
    use.forEach(r => b.union(r.box)); bb[a] = boxToTwin(b); order.push(a);
  });
  const all = new THREE.Box3(); recs.forEach(r => { if (r.unit !== 'site') all.union(r.box); });
  /* lights: sky and ground fill, sun with shadows, room environment for the metal */
  scene.add(new THREE.HemisphereLight(0xeef3fa, 0x8a8f86, 1.1));
  const sun = new THREE.DirectionalLight(0xfff6ea, 2.6); const sp = to3([-90, -140, 170]); sun.position.copy(sp); sun.target.position.set(-25, 0, 20);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); const sc = sun.shadow.camera; sc.left = -150; sc.right = 150; sc.top = 150; sc.bottom = -150; sc.near = 10; sc.far = 520; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.6;
  /* large sites: move the shadow box to the site centre and widen it, so the far ends keep their shadows */
  if (!all.isEmpty()) { const c = all.getCenter(new THREE.Vector3()); const R = all.getSize(new THREE.Vector3()).length() / 2 + 10;
    if (R > 150) { const off = sp.clone().sub(sun.target.position); sun.target.position.copy(c); sun.position.copy(c).add(off.multiplyScalar(Math.max(1, R / 150)));
      sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.far = 520 * Math.max(1, R / 150) + R; sc.updateProjectionMatrix(); } }
  scene.add(sun, sun.target);
  /* furnace flame and plumes */
  const fx = { glows: [], plumes: [] };
  const flameTex = glowTexture('rgba(255,250,220,1)', 'rgba(255,150,40,0.75)');
  (B.glows || []).forEach(p => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); s.position.copy(to3(p)); s.renderOrder = 3; scene.add(s); fx.glows.push(s); });
  if (B.glows?.length) { const pl = new THREE.PointLight(0xff8a3a, 0, 60, 1.4); pl.position.copy(to3(B.glows[0])); scene.add(pl); fx.light = pl; }
  const steamTex = glowTexture('rgba(255,255,255,0.9)', 'rgba(240,244,248,0.5)');
  (B.plumes || []).forEach(([p, k, size]) => { for (let i = 0; i < k; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamTex, depthWrite: false, transparent: true, opacity: 0.5 })); s.userData = { p: to3(p), i, k, size }; scene.add(s); fx.plumes.push(s); } });
  return { scene, root, recs, spins, flows, stripes, bb, order, all, sun, fx };
}

function GltfView({ c, B }) {
  const m = useMimic();
  const hostRef = useRef(null); const gRef = useRef(null);
  const H = useRef(null); // three handle
  const [status, setStatus] = useState('loading');
  const [ready, setReady] = useState(0);
  const [view, setView] = useState('all');
  const [mode, setMode] = useState('process');
  const [cut, setCut] = useState(!!B.cutaway);
  const [spin, setSpin] = useState(() => !reduced() && B.spin !== false);
  const [panel, setPanel] = usePersist('twinpanel', true);
  const [full, setFull] = useState(false);
  const [hover, setHover] = useState(null);
  const [, setFrame] = useState(0);
  const VW = panel ? 920 : W - 2 * VX;
  const cam = useRef(null); const goal = useRef(null);
  const drag = useRef(null); const lastTap = useRef({ at: 0, u: null });
  const motion = useRef(!reduced());
  const live = useRef({}); live.current = { spin, cut, mode, view, panel };

  /* views: framed on their assets once the model is in (same rules as twin3d) */
  const S = useMemo(() => {
    if (!ready || !H.current) return null;
    const { bb, order, all } = H.current; const bAll = boxToTwin(all);
    const views = {}; const units = {}; const defYaw = B.yaw ?? -0.6, defPitch = B.pitch ?? 0.48;
    for (const [k, v] of Object.entries(B.views)) {
      const box = (v.assets && unionBox(bb, v.assets)) || bAll;
      const ext = [0, 1, 2].map(i => box[1][i] - box[0][i]); const r = 0.5 * Math.hypot(ext[0], ext[1], ext[2] * 0.8);
      const tgt = v.tgt || [(box[0][0] + box[1][0]) / 2, (box[0][1] + box[1][1]) / 2, box[0][2] + Math.max(0, ext[2]) * 0.32];
      views[k] = { label: v.label || (k === 'all' ? 'Overview' : k), tgt, yaw: v.yaw ?? defYaw, pitch: v.pitch ?? defPitch, dist: v.dist || (v.distK || 1) * Math.max(12, r * (k === 'all' ? 1.8 : 2.0)), assets: v.assets };
      if (k !== 'all') (v.assets || []).forEach(a => { if (!units[a]) units[a] = k; });
    }
    return { views, units, bb, order };
  }, [ready, B]);
  const VIEWS = S?.views;

  /* renderer, model, loop */
  useEffect(() => {
    const host = hostRef.current; if (!host) return undefined;
    let renderer; let disposed = false; let raf = 0;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch { setStatus('nogl'); return undefined; }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);
    const cv = renderer.domElement; cv.style.width = '100%'; cv.style.height = '100%'; cv.style.display = 'block'; cv.style.borderRadius = '8px';
    host.appendChild(cv);
    const camera = new THREE.PerspectiveCamera(FOV, 920 / VH, 1, 3000);
    const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
    const url = new URL(B.model, document.baseURI).href;
    loader.load(url, gltf => {
      if (disposed) return;
      const h = buildScene(gltf, B); h.scene.environment = envTex; h.scene.environmentIntensity = 0.55; h.renderer = renderer; h.camera = camera;
      H.current = h; setStatus('ok'); setReady(n => n + 1);
    }, undefined, () => { if (!disposed) setStatus('error'); });

    let last = performance.now(), acc = 0, t0 = performance.now();
    const loop = now => {
      raf = requestAnimationFrame(loop);
      const h = H.current; const dt = Math.min(0.1, (now - last) / 1000); last = now; acc += dt;
      if (!h || !cam.current) return;
      const L = live.current; const k = cam.current, g = goal.current;
      let moved = false;
      if (g) {
        const f = 1 - Math.pow(0.002, dt); const dy = ((g.yaw - k.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        k.yaw += dy * f; k.pitch = lerp(k.pitch, g.pitch, f); k.dist = lerp(k.dist, g.dist, f); k.tgt = k.tgt.map((v, i) => lerp(v, g.tgt[i], f)); moved = true;
        if (Math.abs(dy) < 0.002 && Math.abs(k.dist - g.dist) < 0.05 && Math.hypot(...k.tgt.map((v, i) => v - g.tgt[i])) < 0.02) goal.current = null;
      } else if (L.spin && !drag.current) { k.yaw += dt * 0.05; moved = true; }
      /* size: the drawing buffer follows the on-screen size of the viewport box */
      const rect = host.getBoundingClientRect(); const w = Math.max(2, Math.round(rect.width)), hh = Math.max(2, Math.round(rect.height));
      const sz = renderer.getSize(new THREE.Vector2()); if (sz.x !== w || sz.y !== hh) { renderer.setSize(w, hh, false); moved = true; }
      camera.aspect = (L.panel ? 920 : W - 2 * VX) / VH; camera.updateProjectionMatrix();
      const eye = [k.tgt[0] + k.dist * Math.cos(k.pitch) * Math.sin(k.yaw), k.tgt[1] - k.dist * Math.cos(k.pitch) * Math.cos(k.yaw), k.tgt[2] + k.dist * Math.sin(k.pitch)];
      camera.position.copy(to3(eye)); camera.up.set(0, 1, 0); camera.lookAt(to3(k.tgt)); camera.updateMatrixWorld();
      camera.near = Math.max(0.5, k.dist / 200); camera.far = Math.max(1500, k.dist * 6); camera.updateProjectionMatrix();
      /* cutaway: covers facing the camera hide, inner parts show */
      const ep = camera.position; const tmp = new THREE.Vector3();
      for (const r of h.recs) {
        let vis = true;
        if (r.cut === 'inner') vis = L.cut;
        else if (r.cut === 'cover' && L.cut) vis = r.n ? r.n.dot(tmp.copy(ep).sub(r.center)) <= 0 : false;
        r.mesh.visible = vis; if (r.overlay) r.overlay.visible = vis && L.mode === 'process';
      }
      const t = (now - t0) / 1000; const mo = motion.current;
      if (mo) {
        h.stripes.offset.x = -(t * 0.9) % 1;
        const V = h.V;
        for (const s of h.spins) { const on = !B.spinOn || !V || B.spinOn(s.asset, V); if (on) s.node.rotation[s.ax] += s.rate * dt; }
      }
      const flame = h.V ? h.V.r('FUR-01', 'flame', 90) / 100 : 0.9;
      h.fx.glows.forEach((s, i) => { s.visible = L.cut; const k2 = (B.glowSize || 9) * flame * (0.85 + 0.25 * Math.abs(Math.sin(t * (mo ? 6 : 0) + i))); s.scale.set(k2, k2, 1); });
      if (h.fx.light) h.fx.light.intensity = L.cut ? 900 * flame : 0;
      h.fx.plumes.forEach(s => { const { p, i, k: n, size } = s.userData; const f = ((mo ? t * 0.22 : 0) + i / n) % 1; s.position.set(p.x + f * 4, p.y + f * size * 2.6, p.z - f * 2); const sc = size * (0.6 + f * 1.6); s.scale.set(sc, sc, 1); s.material.opacity = 0.45 * (1 - f); });
      renderer.render(h.scene, camera);
      if (acc > 1 / 30 && (moved || mo)) { acc = 0; setFrame(n => (n + 1) % 1e6); }
    };
    raf = requestAnimationFrame(loop);
    const onFs = () => setFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFs);
    return () => {
      disposed = true; cancelAnimationFrame(raf); document.removeEventListener('fullscreenchange', onFs);
      const h = H.current; H.current = null;
      if (h) h.scene.traverse(o => { if (o.isMesh || o.isSprite) { o.geometry?.dispose?.(); const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(mm => { mm.map?.dispose?.(); mm.dispose?.(); }); } });
      envTex.dispose(); pmrem.dispose(); renderer.dispose(); renderer.forceContextLoss?.(); cv.remove();
    };
  }, [B]);

  /* first camera once the views exist */
  useEffect(() => { if (VIEWS && !cam.current) { cam.current = { ...VIEWS.all, tgt: [...VIEWS.all.tgt], dist: VIEWS.all.dist * 1.25, yaw: VIEWS.all.yaw - 0.5 }; goal.current = VIEWS.all; } }, [VIEWS]);

  /* wheel zoom (non-passive) */
  useEffect(() => {
    const el = gRef.current; if (!el) return undefined;
    const onWheel = e => { e.preventDefault(); if (!cam.current) return; goal.current = null; const k = cam.current; k.dist = Math.max(6, Math.min(900, k.dist * Math.exp(e.deltaY * 0.0012))); setFrame(n => n + 1); };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const rd = (a, tg, d) => { const v = m.read(a, tg).v; return v == null ? d : v; };
  const V = { r: rd, st: a => m.assetState(a) };
  const thermal = mode === 'thermal';
  const t = performance.now() / 1000; const blink = Math.floor(t * 2) % 2 === 0;
  if (H.current) H.current.V = V;

  /* paint: alarm tints, selection, hover, thermal and cutaway heat colours */
  const paintKey = `${m.tick}|${mode}|${cut}|${m.sel}|${hover}|${blink}|${ready}`;
  const lastPaint = useRef('');
  if (H.current && lastPaint.current !== paintKey) {
    lastPaint.current = paintKey;
    const states = {}; const stOf = a => (a in states ? states[a] : (states[a] = m.assetState(a)));
    const tmax = B.tmax || 1600; const black = new THREE.Color(0, 0, 0);
    for (const r of H.current.recs) {
      const mat = r.mesh.material; let c3 = r.base.clone(); let em = r.emis.clone(); let ei = r.emisI; let metal = r.metal, rough = r.rough;
      const f = r.heat ? B.heat?.[r.heat] : null; const T0 = !r.heat ? 0 : typeof f === 'function' ? f(V, r.asset) : +r.heat || 120;
      /* cutaway in Process mode: only the hot inside glows (furnace, pendants, banks); cool internals keep their paint */
      const hotInside = cut && r.heat && (r.cut === 'inner' || r.cut === 'cover') && T0 >= 250;
      if (r.heat && (thermal || hotInside)) {
        const ic = col(iron(T0 / tmax));
        c3 = thermal || r.cut === 'inner' ? ic : c3.lerp(ic, 0.6); em = ic.clone(); ei = T0 > 420 ? 0.55 : 0.12; metal = 0.1; rough = 0.7;
      } else if (thermal) { c3.lerp(col(GREY), 0.6); em = black.clone(); ei = 1; metal = Math.min(metal, 0.2); }
      if (!thermal && r.asset) {
        const st = stOf(r.asset);
        if (st === 'warn' || (st === 'bad' && blink)) { const tc = col(TINT[st]); c3.lerp(tc, st === 'bad' ? 0.55 : 0.45); em = tc.clone(); ei = 0.25; }
        if (r.asset === m.sel) { const sc = col(TINT.sel); c3.lerp(sc, 0.22); em = sc.clone(); ei = 0.14; }
      }
      if (hover && r.asset === hover) { em = em.equals(black) ? new THREE.Color(0.08, 0.1, 0.14) : em.clone().multiplyScalar(1.2); ei = Math.max(ei, 1); }
      mat.color.copy(c3); mat.emissive.copy(em); mat.emissiveIntensity = ei; mat.metalness = metal; mat.roughness = rough;
    }
  }

  /* projection to the SVG viewport */
  const camera = H.current?.camera; const near = 0.3;
  const P = p => { if (!camera) return [0, 0, -1]; const v = to3(p); const d = v.clone().applyMatrix4(camera.matrixWorldInverse); if (d.z > -near) return [0, 0, -1]; v.project(camera); return [VX + (v.x + 1) / 2 * VW, VY + (1 - v.y) / 2 * VH, -d.z]; };
  const k = cam.current;

  /* interaction */
  const pickHit = e => {
    const el = e.target.closest && e.target.closest('[data-a],[data-u]'); if (el) return { a: el.getAttribute('data-a'), u: el.getAttribute('data-u') };
    const h = H.current; if (!h || !camera) return null;
    const rect = hostRef.current.getBoundingClientRect(); if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) return null;
    const ndc = new THREE.Vector2((e.clientX - rect.left) / rect.width * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    const rc = new THREE.Raycaster(); rc.setFromCamera(ndc, camera);
    const vis = []; for (const r of h.recs) if (r.mesh.visible && r.unit !== 'site-ground') vis.push(r.mesh);
    const hit = rc.intersectObjects(vis, false).find(x => x.object.visible);
    if (!hit) return null; const r = h.recs.find(q => q.mesh === hit.object);
    return r ? { a: r.asset, u: r.unit } : null;
  };
  const onDown = e => { if (!cam.current) return; drag.current = { x: e.clientX, y: e.clientY, moved: false, pan: e.button === 2 || e.shiftKey, hit: pickHit(e) }; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ } };
  const onMove = e => {
    const d = drag.current;
    if (!d) { const hh = pickHit(e); const a = hh?.a || null; if (a !== hover) setHover(a); return; }
    const dx = e.clientX - d.x, dy = e.clientY - d.y; if (!d.moved && Math.hypot(dx, dy) < 4) return;
    d.moved = true; goal.current = null; setSpin(false); const kk = cam.current;
    if (d.pan) {
      const rect = hostRef.current.getBoundingClientRect(); const s = 2 * kk.dist * Math.tan(FOV * Math.PI / 360) / Math.max(1, rect.height);
      const rx = [Math.cos(kk.yaw), Math.sin(kk.yaw), 0]; const up = [-Math.sin(kk.pitch) * Math.sin(kk.yaw), Math.sin(kk.pitch) * Math.cos(kk.yaw), Math.cos(kk.pitch)];
      kk.tgt = kk.tgt.map((v, i) => v - rx[i] * dx * s + up[i] * dy * s);
    } else { kk.yaw -= dx * 0.0065; kk.pitch = Math.max(0.04, Math.min(1.45, kk.pitch + dy * 0.0045)); }
    d.x = e.clientX; d.y = e.clientY; setFrame(n => n + 1);
  };
  const fly = v => { if (!VIEWS?.[v]) return; setView(v); goal.current = { ...VIEWS[v] }; };
  const onUp = () => {
    const d = drag.current; drag.current = null; if (!d || d.moved || !d.hit) return;
    const u = d.hit.u && VIEWS?.[d.hit.u] ? d.hit.u : S?.units[d.hit.a]; const now = performance.now();
    if (u && lastTap.current.u === u && now - lastTap.current.at < 350) { fly(VIEWS[u] ? u : 'all'); lastTap.current = { at: 0, u: null }; return; }
    lastTap.current = { at: now, u };
    if (d.hit.a) m.select(d.hit.a);
  };
  const zoom = f => { if (!cam.current) return; goal.current = null; cam.current.dist = Math.max(6, Math.min(900, cam.current.dist * f)); setFrame(n => n + 1); };
  const toggleFull = () => { const host = gRef.current?.ownerSVGElement?.closest('.mimic'); if (document.fullscreenElement) document.exitFullscreen?.(); else host?.requestFullscreen?.().catch(() => {}); };

  /* overlays: callouts, unit tags, name tags (same placement rules as twin3d) */
  const inView = q => q[2] > near && q[0] > VX + 4 && q[0] < VX + VW - 4 && q[1] > VY + 70 && q[1] < VY + VH - 30;
  let callouts = [], tags = [], marks = [];
  if (S && k && camera) {
    const CX = VX + VW / 2;
    const anchorOf = (a, at, kth) => { if (at) return at; const b = S.bb[a]; if (!b) return null; const cx = (b[0][0] + b[1][0]) / 2, cy = (b[0][1] + b[1][1]) / 2;
      return kth === 0 ? [cx, cy, b[1][2]] : kth === 1 ? [cx, cy, (b[0][2] + b[1][2]) / 2] : [lerp(b[0][0], b[1][0], 0.25 * kth), cy, lerp(b[0][2], b[1][2], 0.6)]; };
    const callList = (B.calls || {})[view] || (view !== 'all' && VIEWS[view].assets ? (B.calls?.all || []).filter(x => VIEWS[view].assets.includes(x[0])) : []);
    const seenA = {};
    const raw = callList.map(([a, tg, label, at]) => { const kth = seenA[a] = (seenA[a] ?? -1) + 1; const p = anchorOf(a, at, kth); if (!p) return null; const q = P(p); if (!inView(q)) return null; const r = m.read(a, tg); if (!r.def) return null;
      const lab = label || r.def.name; return { a, tg, lab, q, r, w: Math.max(112, Math.min(210, lab.length * 5.6 + 16)), h: 34 }; }).filter(Boolean);
    const placed = [];
    ['L', 'R'].forEach(side => {
      const list = raw.filter(x => (side === 'L') === (x.q[0] < CX)).sort((a, b) => a.q[1] - b.q[1]); let yMin = VY + 74;
      list.forEach(x => { const off = 46 + Math.min(70, Math.abs(x.q[0] - CX) * 0.08); const bx = side === 'L' ? Math.max(VX + 6, x.q[0] - off - x.w) : Math.min(VX + VW - x.w - 6, x.q[0] + off);
        let by = Math.max(yMin, x.q[1] - 58); by = Math.min(by, VY + VH - x.h - 52); yMin = by + x.h + 6; placed.push({ ...x, bx, by }); });
    });
    callouts = placed.map(({ a, tg, lab, q, r, w, h, bx, by }) => {
      const ex = q[0] < bx ? bx : q[0] > bx + w ? bx + w : q[0], ey = q[1] < by ? by : q[1] > by + h ? by + h : q[1];
      const cc = r.st === 'bad' ? BAD : r.st === 'warn' ? WARN : LINE; const dec = r.unit === 'count' || Math.abs(r.v) >= 100 ? 0 : Math.abs(r.v) >= 10 ? 1 : 2;
      return <g key={a + tg} data-a={a} style={{ cursor: 'pointer' }}>
        <line x1={q[0]} y1={q[1]} x2={ex} y2={ey} style={{ stroke: r.st === 'good' ? 'var(--m-edge)' : cc, strokeWidth: 1, opacity: 0.85 }} />
        <circle cx={q[0]} cy={q[1]} r="3" style={{ fill: r.st === 'good' ? 'var(--brand)' : cc, stroke: 'var(--bg)', strokeWidth: 1.2 }} />
        <rect x={bx} y={by} width={w} height={h} rx="5" style={{ fill: r.st === 'bad' ? 'var(--bad-soft)' : 'var(--bg)', stroke: cc, strokeWidth: r.st === 'good' ? 1 : 1.8, opacity: 0.96 }} />
        <text x={bx + 8} y={by + 13} style={T(9.3, 400, MUT)}>{lab.length > 36 ? lab.slice(0, 35) + '…' : lab}</text>
        <text x={bx + 8} y={by + 28} key={m.tick} style={{ ...T(13, 700, r.st === 'bad' ? BAD : r.st === 'warn' ? WARN_T : 'var(--m-text)'), ...NUM }}>{r.v == null ? '—' : nf(r.v, dec)}<tspan style={T(9.5, 400, MUT)}> {r.unit}</tspan></text>
      </g>;
    });
    if (view === 'all') tags = Object.entries(B.tags || {}).map(([u, label]) => { const v = VIEWS[u]; const b = v && v.assets ? unionBox(S.bb, v.assets) : null; if (!b) return null;
      const q = P([(b[0][0] + b[1][0]) / 2, (b[0][1] + b[1][1]) / 2, b[1][2] + 1.5]); if (!inView(q)) return null; const w = label.length * 6.4 + 22;
      return <g key={u} data-u={u} style={{ cursor: 'pointer' }}><rect x={q[0] - w / 2} y={q[1] - 22} width={w} height={20} rx="10" style={{ fill: 'var(--m-text)', opacity: 0.88 }} /><text x={q[0]} y={q[1] - 8} textAnchor="middle" style={T(10.5, 650, 'var(--bg)', { letterSpacing: '.03em' })}>{label}</text><line x1={q[0]} y1={q[1] - 2} x2={q[0]} y2={q[1] + 8} style={{ stroke: 'var(--m-text)', opacity: 0.6 }} /></g>; }).filter(Boolean);
    const scaleR = 60 / Math.max(20, k.dist);
    const inUnit = view === 'all' || !VIEWS[view].assets ? null : VIEWS[view].assets;
    marks = (B.labels || []).map(([p, label, a, nearOnly, cutOnly], i) => { if (nearOnly && (scaleR < 0.62 || (VIEWS.all && k.dist > VIEWS.all.dist * 0.7))) return null; if (cutOnly && !cut) return null; if (inUnit && !inUnit.includes(a)) return null; const q = P(p); if (!inView(q)) return null;
      return <g key={'lb' + i} data-a={a} style={{ cursor: 'pointer' }}><circle cx={q[0]} cy={q[1]} r={3} style={{ fill: 'var(--m-text)', stroke: 'var(--bg)', strokeWidth: 1.2, opacity: 0.85 }} /><text x={q[0]} y={q[1] - 7} textAnchor="middle" style={{ ...T(9.5, 700, 'var(--m-text)'), paintOrder: 'stroke', stroke: 'var(--bg)', strokeWidth: 3, strokeOpacity: 0.7 }}>{label}</text></g>; }).filter(Boolean);
  }

  const btn = (x, y, w, label, on, click) => <Btn key={label} x={x} y={y} w={w} h={26} label={label} on={on} onClick={click} />;
  const vKeys = VIEWS ? Object.keys(VIEWS) : Object.keys(B.views); const vbw = Math.min(118, Math.floor((VW - 4 * 92 - 40) / vKeys.length) - 6);
  const flows = B.flows || []; let lx = VX + 22; const fcol = kk => B.flowCol?.[kk] || '#9aa';
  const legendItems = flows.map(([l, kk]) => { const x = lx; lx += l.length * 5.4 + 44; return { l, kk, x }; });
  const legendW = lx - VX - 12;
  const msg = status === 'loading' ? 'Loading the 3D model…' : status === 'error' ? 'The 3D model did not load. Check the connection and open the board again.' : status === 'nogl' ? 'This browser cannot show 3D (WebGL is off).' : null;
  return <g>
    <defs>
      <linearGradient id="tg-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--bg)" /><stop offset="1" stopColor="var(--m-bg)" /></linearGradient>
      <linearGradient id="tg-iron" x1="0" y1="0" x2="1" y2="0">{HOT.map(([o, cc]) => <stop key={o} offset={o} stopColor={rgb(cc)} />)}</linearGradient>
    </defs>
    <text x={16} y={28} className="m-title">{B.title}</text>
    <rect x={VX} y={VY} width={VW} height={VH} rx="8" style={{ fill: 'url(#tg-sky)', stroke: LINE }} />
    <g ref={gRef} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => { drag.current = null; }} onPointerLeave={() => hover && setHover(null)} onContextMenu={e => e.preventDefault()}
      style={{ cursor: drag.current?.moved ? 'grabbing' : hover ? 'pointer' : 'grab', touchAction: 'none' }}>
      <foreignObject x={VX} y={VY} width={VW} height={VH}>
        <div xmlns="http://www.w3.org/1999/xhtml" ref={hostRef} style={{ width: '100%', height: '100%', borderRadius: 8, overflow: 'hidden' }} />
      </foreignObject>
      {marks}{tags}{callouts}
    </g>
    {msg && <text x={VX + VW / 2} y={VY + VH / 2} textAnchor="middle" style={T(13, 600, MUT)}>{msg}</text>}

    {vKeys.map((v, i) => btn(VX + 12 + i * (vbw + 6), VY + 12, vbw, VIEWS ? VIEWS[v].label : (B.views[v].label || v), view === v, () => fly(v)))}
    {btn(VX + VW - 12 - 4 * 86 - 3 * 6, VY + 12, 86, 'Process', mode === 'process', () => setMode('process'))}
    {btn(VX + VW - 12 - 3 * 86 - 2 * 6, VY + 12, 86, 'Thermal', mode === 'thermal', () => { if (mode !== 'thermal' && B.thermalCut !== false) setCut(true); setMode('thermal'); })}
    {btn(VX + VW - 12 - 2 * 86 - 6, VY + 12, 86, 'Cutaway', cut, () => setCut(x => !x))}
    {btn(VX + VW - 12 - 86, VY + 12, 86, spin ? 'Orbit on' : 'Orbit off', spin, () => { setSpin(x => !x); goal.current = null; })}
    {btn(VX + VW - 12 - 2 * 110 - 6, VY + 44, 110, panel ? 'Hide panel ›' : '‹ Show panel', false, () => setPanel(p => !p))}
    {btn(VX + VW - 12 - 110, VY + 44, 110, full ? 'Exit full screen' : 'Full screen', full, toggleFull)}
    <text x={VX + 14} y={VY + 61} style={{ ...T(9.5, 400, MUT), paintOrder: 'stroke', stroke: 'var(--bg)', strokeWidth: 3, strokeOpacity: 0.6 }}>Drag to orbit · right-drag or shift-drag to pan · scroll to zoom · double-click a unit to fly to it · click a part for its asset</text>
    {btn(VX + VW - 12 - 30, VY + VH - 42, 30, '+', false, () => zoom(0.82))}
    {btn(VX + VW - 12 - 66, VY + VH - 42, 30, '−', false, () => zoom(1.22))}
    {btn(VX + VW - 12 - 66 - 64, VY + VH - 42, 58, 'Reset', false, () => fly(view))}
    {(thermal || cut) ? <g>
      <rect x={VX + 12} y={VY + VH - 52} width={250} height={40} rx="6" style={{ fill: 'var(--bg)', stroke: LINE, opacity: 0.94 }} />
      <text x={VX + 22} y={VY + VH - 37} style={T(9.5, 600, MUT)}>Process temperature{cut && !thermal ? ' · inside in cutaway' : ''}</text>
      <rect x={VX + 22} y={VY + VH - 31} width={170} height={8} rx="2" style={{ fill: 'url(#tg-iron)' }} />
      <text x={VX + 198} y={VY + VH - 24} style={{ ...T(9, 400, MUT), ...NUM }}>0–{(B.tmax || 1600).toLocaleString('en-IN')} °C</text>
    </g> : flows.length > 0 && legendW < VW - 160 && <g>
      <rect x={VX + 12} y={VY + VH - 42} width={legendW} height={28} rx="6" style={{ fill: 'var(--bg)', stroke: LINE, opacity: 0.94 }} />
      {legendItems.map(({ l, kk, x }) => <g key={l}><line x1={x} y1={VY + VH - 27} x2={x + 20} y2={VY + VH - 27} style={{ stroke: fcol(kk), strokeWidth: 4, strokeLinecap: 'round' }} /><text x={x + 26} y={VY + VH - 23} style={T(9.5, 400, MUT)}>{l}</text></g>)}
    </g>}

    {panel && S && <Side c={c} B={B} S={S} view={view} V={V} fly={fly} t={t} motion={motion.current} />}
  </g>;
}

/** Turn board configs { id: config } into board components (config as in twin3d, plus model: the GLB url). */
export function gltfBoards(BOARDS) {
  return Object.fromEntries(Object.entries(BOARDS).map(([id, cfg]) => {
    const B = { ...cfg, id };
    const Board = ({ c }) => <Mimic c={c} w={W} h={780} note={B.note}><GltfView c={c} B={B} /></Mimic>;
    Board.displayName = 'Gltf_' + id.replace(/-/g, '_');
    return [id, Board];
  }));
}
