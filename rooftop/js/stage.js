// المكان: سطوح عمارة في إسكندرية وقت الغروب
import * as THREE from '../vendor/three.min.js';
import { toon } from './char3d.js';
import { PLATFORMS } from './config.js';

const lamCache = new Map();
const lam = (c, o = {}) => {
  const k = c + JSON.stringify(o);
  if (!lamCache.has(k)) lamCache.set(k, new THREE.MeshLambertMaterial({ color: new THREE.Color(c), ...o }));
  return lamCache.get(k);
};

function canvasTex(w, h, draw, repeat) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}

function rnd(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

// واجهة عمارة بشبابيك
function facadeTex(base, trim, shutter, seed = 1, floors = 8, cols = 6) {
  const r = rnd(seed);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = `rgba(0,0,0,${r() * 0.05})`;
      g.fillRect(r() * w, r() * h, 2 + r() * 4, 2 + r() * 4);
    }
    const fh = h / floors, cw = w / cols;
    for (let f = 0; f < floors; f++) {
      g.fillStyle = trim; g.fillRect(0, f * fh, w, 6);
      for (let c = 0; c < cols; c++) {
        const x = c * cw + cw * 0.22, y = f * fh + fh * 0.22, ww = cw * 0.56, hh = fh * 0.6;
        g.fillStyle = trim; g.fillRect(x - 5, y - 5, ww + 10, hh + 10);
        const lit = r() < 0.3;
        g.fillStyle = lit ? '#ffd98a' : '#3b3530';
        g.fillRect(x, y, ww, hh);
        if (!lit && r() < 0.7) {
          g.fillStyle = shutter;
          g.fillRect(x, y, ww / 2 - 1, hh); g.fillRect(x + ww / 2 + 1, y, ww / 2 - 1, hh);
          g.fillStyle = 'rgba(0,0,0,0.25)';
          for (let k = 6; k < hh; k += 7) { g.fillRect(x, y + k, ww, 2); }
        }
        // تكييف
        if (r() < 0.18) { g.fillStyle = '#e8e8e8'; g.fillRect(x + ww * 0.1, y + hh + 6, ww * 0.8, fh * 0.12); }
      }
    }
  });
}

// بندمج الحاجات الثابتة اللي ليها نفس الخامة في رسمة واحدة (أخف على الموبايل)
function mergeStatic(root, keep) {
  root.updateMatrixWorld(true);
  const byMat = new Map();
  const victims = [];
  root.traverse((o) => {
    if (!o.isMesh || Array.isArray(o.material) || o.material.transparent) return;
    for (let p = o; p; p = p.parent) if (keep.has(p)) return;
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    if (!geo.attributes.normal || !geo.attributes.uv) return;
    geo.applyMatrix4(o.matrixWorld);
    if (!byMat.has(o.material)) byMat.set(o.material, []);
    byMat.get(o.material).push(geo);
    victims.push(o);
  });
  for (const o of victims) o.parent.remove(o);
  for (const [mat, geos] of byMat) {
    const n = geos.reduce((a, gg) => a + gg.attributes.position.count, 0);
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    let k = 0;
    for (const gg of geos) {
      pos.set(gg.attributes.position.array, k * 3);
      nor.set(gg.attributes.normal.array, k * 3);
      uv.set(gg.attributes.uv.array, k * 2);
      k += gg.attributes.position.count;
      gg.dispose();
    }
    const merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    merged.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const m = new THREE.Mesh(merged, mat);
    m.matrixAutoUpdate = false;
    root.add(m);
  }
}

export function buildStage(scene) {
  const g = new THREE.Group();
  scene.add(g);
  const anim = [];

  // ===== السما =====
  const sky = canvasTex(16, 512, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#2c3e70');
    gr.addColorStop(0.38, '#8e5e9e');
    gr.addColorStop(0.62, '#f08a5d');
    gr.addColorStop(0.78, '#ffc36b');
    gr.addColorStop(1, '#ffe3a3');
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
  });
  const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(400, 24, 16), new THREE.MeshBasicMaterial({ map: sky, side: THREE.BackSide, fog: false, depthWrite: false }));
  skyMesh.rotation.y = Math.PI;
  g.add(skyMesh);
  scene.fog = new THREE.Fog('#f2a974', 48, 230);

  // الشمس
  const sun = new THREE.Mesh(new THREE.CircleGeometry(14, 40), new THREE.MeshBasicMaterial({ color: '#fff1c1', fog: false }));
  sun.position.set(-40, 10, -300);
  g.add(sun);
  const glow = new THREE.Mesh(new THREE.CircleGeometry(30, 40), new THREE.MeshBasicMaterial({ color: '#ffd18a', transparent: true, opacity: 0.35, fog: false }));
  glow.position.set(-40, 10, -301);
  g.add(glow);

  // البحر
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(1200, 400), lam('#3f7fa6', { fog: true }));
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(0, -14, -260);
  g.add(sea);
  const shine = new THREE.Mesh(new THREE.PlaneGeometry(26, 220), new THREE.MeshBasicMaterial({ color: '#ffd9a0', transparent: true, opacity: 0.45, fog: false }));
  shine.rotation.x = -Math.PI / 2;
  shine.position.set(-40, -13.9, -200);
  g.add(shine);

  // قلعة قايتباي من بعيد
  const fort = new THREE.Group();
  const stone = lam('#d9b98a');
  const keep = new THREE.Mesh(new THREE.BoxGeometry(16, 10, 8), stone); keep.position.y = 5; fort.add(keep);
  const top = new THREE.Mesh(new THREE.BoxGeometry(8, 5, 6), stone); top.position.y = 12.5; fort.add(top);
  for (const x of [-12, 12]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3, 8, 12), stone); t.position.set(x, 4, 0); fort.add(t); }
  const wall = new THREE.Mesh(new THREE.BoxGeometry(34, 4, 4), stone); wall.position.y = 2; fort.add(wall);
  fort.position.set(70, -14, -230);
  g.add(fort);

  // ===== مباني بعيدة =====
  const r = rnd(7);
  const palette = [['#e9c46a', '#f7e3b0', '#2e7d6b'], ['#f2b5a0', '#fde1d6', '#3b6ea5'], ['#e8d8c3', '#fff6e8', '#7a4b2a'], ['#cfe3d3', '#f3faf5', '#3d6b55'], ['#f0d7a1', '#fff2d0', '#a0522d']];
  const facades = palette.map((p, i) => new THREE.MeshLambertMaterial({ map: facadeTex(p[0], p[1], p[2], 11 + i) }));
  for (let row = 0; row < 3; row++) {
    const z = -32 - row * 26;
    for (let x = -110; x < 110;) {
      const w = 8 + r() * 10, h = 10 + r() * 17 - row * 1.5;
      const mat = facades[Math.floor(r() * facades.length)];
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 10), mat);
      b.position.set(x + w / 2, -16 + h / 2 - row * 1.5, z - r() * 6);
      g.add(b);
      // تانكات ودشوش على السطوح البعيدة
      if (r() < 0.6) {
        const tk = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 1.6, 10), lam('#2b2b2b'));
        tk.position.set(b.position.x + (r() - 0.5) * w * 0.6, b.position.y + h / 2 + 0.8, b.position.z);
        g.add(tk);
      }
      if (r() < 0.5) {
        const d = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, 1), lam('#eeeeee', { side: THREE.DoubleSide }));
        d.position.set(b.position.x + (r() - 0.5) * w * 0.6, b.position.y + h / 2 + 1.2, b.position.z + 2);
        d.rotation.x = -1.1;
        g.add(d);
      }
      x += w + 0.5 + r() * 2;
    }
  }
  // مادنة
  const min = new THREE.Group();
  const mm = lam('#efe2c6');
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, 26, 12), mm); shaft.position.y = 13; min.add(shaft);
  const bal = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 0.8, 12), mm); bal.position.y = 20; min.add(bal);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(1.2, 4, 12), lam('#2e7d6b')); cap.position.y = 28; min.add(cap);
  min.position.set(-48, -16, -58);
  g.add(min);

  // سحاب
  const cloudMat = new THREE.MeshBasicMaterial({ color: '#fbe3cf', fog: false });
  const clouds = [];
  for (let i = 0; i < 7; i++) {
    const c = new THREE.Group();
    for (let k = 0; k < 4; k++) {
      const p = new THREE.Mesh(new THREE.CircleGeometry(4 + r() * 4, 20), cloudMat);
      p.position.set(k * 5 - 8, (r() - 0.5) * 3, 0);
      p.scale.y = 0.55;
      c.add(p);
    }
    mergeStatic(c, new Set());
    c.position.set(-160 + i * 50, 40 + r() * 40, -250);
    g.add(c);
    clouds.push(c);
  }
  anim.push((t, dt) => { for (const c of clouds) { c.position.x += dt * 1.2; if (c.position.x > 200) c.position.x = -200; } });

  // ===== العمارة بتاعتنا =====
  const roof = PLATFORMS[0];
  const bw = roof.x2 - roof.x1;
  const bldg = new THREE.Mesh(new THREE.BoxGeometry(bw, 40, 7), [
    lam('#d9a441'), lam('#d9a441'), lam('#d9a441'), lam('#d9a441'),
    new THREE.MeshLambertMaterial({ map: facadeTex('#eec26a', '#fbe7b5', '#2e6b5e', 3, 8, 5) }),
    lam('#d9a441'),
  ]);
  bldg.position.set(0, -20.3, -2.3);
  g.add(bldg);
  // أرضية السطوح
  const floorTex = canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#c9b79c'; c.fillRect(0, 0, w, h);
    const rr = rnd(5);
    for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${rr() < 0.5 ? '0,0,0' : '255,255,255'},${rr() * 0.07})`; c.fillRect(rr() * w, rr() * h, 3, 3); }
    c.strokeStyle = 'rgba(90,70,50,0.25)'; c.lineWidth = 2;
    for (let x = 0; x <= w; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
    for (let y = 0; y <= h; y += 64) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
  }, [4, 2]);
  const slab = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.5, 0.35, 7.6), [
    lam('#bfa98a'), lam('#bfa98a'), new THREE.MeshLambertMaterial({ map: floorTex }), lam('#bfa98a'), lam('#e6d2b0'), lam('#bfa98a'),
  ]);
  slab.position.set(0, -0.175, -2.2);
  g.add(slab);
  // سور السطوح من ورا
  const para = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.5, 1.1, 0.35), lam('#e8d2a8'));
  para.position.set(0, 0.55, -5.8);
  g.add(para);
  for (const s of [-1, 1]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.1, 7.2), lam('#e8d2a8'));
    side.position.set(s * (bw / 2 + 0.1), 0.55, -2.4);
    side.scale.z = 0.62;
    side.position.z = -3.6;
    g.add(side);
  }
  // باب السلم
  const stair = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.8, 2), lam('#e2be7a'));
  stair.position.set(0.6, 1.4, -4.6);
  g.add(stair);
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.9, 0.05), lam('#6d4c33'));
  door.position.set(0.6, 0.95, -3.58);
  g.add(door);

  // ===== برج الحمام (المنصة الشمال) =====
  const pl = PLATFORMS[1];
  const wood = toon('#9c6b3f'), woodD = toon('#6d4826');
  const tower = new THREE.Group();
  const tw = pl.x2 - pl.x1;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, pl.y, 0.16), woodD);
    leg.position.set(sx * (tw / 2 - 0.3), pl.y / 2, -1.2 + sz * 0.9);
    tower.add(leg);
  }
  const cage = new THREE.Mesh(new THREE.BoxGeometry(tw - 0.5, 1.6, 1.8), new THREE.MeshToonMaterial({
    map: canvasTex(128, 64, (c, w, h) => {
      c.fillStyle = '#b07d4c'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#5a3a1e'; c.lineWidth = 3;
      for (let x = 0; x < w + h; x += 10) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x - h, h); c.stroke(); c.beginPath(); c.moveTo(x - h, 0); c.lineTo(x, h); c.stroke(); }
    }),
  }));
  cage.position.set(0, pl.y - 1.1, -1.2);
  tower.add(cage);
  const plank1 = new THREE.Mesh(new THREE.BoxGeometry(tw, 0.24, 2.6), wood);
  plank1.position.set(0, pl.y - 0.12, -0.6);
  tower.add(plank1);
  tower.position.x = (pl.x1 + pl.x2) / 2;
  g.add(tower);

  // ===== تانكات المية (المنصة اليمين) =====
  const pr = PLATFORMS[2];
  const tank = new THREE.Group();
  const tw2 = pr.x2 - pr.x1;
  const metal = toon('#8a8f96');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, pr.y - 1.6, 0.12), metal);
    leg.position.set(sx * (tw2 / 2 - 0.25), (pr.y - 1.6) / 2, -1.3 + sz * 0.8);
    tank.add(leg);
  }
  for (const x of [-0.8, 0.8]) {
    const tk = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 1.5, 18), toon('#222428'));
    tk.position.set(x, pr.y - 0.85, -1.3);
    tank.add(tk);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.12, 14), toon('#333'));
    lid.position.set(x, pr.y - 0.05, -1.3);
    tank.add(lid);
  }
  const grate = new THREE.Mesh(new THREE.BoxGeometry(tw2, 0.2, 1.4), toon('#5f6b73'));
  grate.position.set(0, pr.y - 0.1, -0.1);
  tank.add(grate);
  const base = new THREE.Mesh(new THREE.BoxGeometry(tw2 - 0.2, 0.15, 2), metal);
  base.position.set(0, pr.y - 1.6, -1.3);
  tank.add(base);
  tank.position.x = (pr.x1 + pr.x2) / 2;
  g.add(tank);

  // ===== حبل الغسيل (المنصة اللي فوق) =====
  const pt = PLATFORMS[3];
  const tw3 = pt.x2 - pt.x1;
  const poleM = toon('#7b5a3a');
  for (const s of [-1, 1]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, pt.y + 1.4, 8), poleM);
    pole.position.set(s * (tw3 / 2 + 1.4), (pt.y + 1.4) / 2, -2.2);
    g.add(pole);
  }
  const board = new THREE.Mesh(new THREE.BoxGeometry(tw3, 0.22, 1.3), toon('#a47448'));
  board.position.set(0, pt.y - 0.11, -0.1);
  g.add(board);
  for (const s of [-1, 1]) {
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.4, 4), toon('#ddd'));
    rope.position.set(s * (tw3 / 2 + 0.7), pt.y + 0.5, -1.1);
    rope.rotation.z = s * 0.6;
    rope.rotation.x = 0.4;
    g.add(rope);
  }
  // الغسيل المنشور
  const line = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, tw3 + 2.8, 4), toon('#eee'));
  line.rotation.z = Math.PI / 2;
  line.position.set(0, pt.y + 1.3, -2.2);
  g.add(line);
  const clothes = [];
  const cc = ['#e53935', '#fdd835', '#1e88e5', '#ffffff', '#8e24aa', '#43a047'];
  for (let i = 0; i < 6; i++) {
    const w = 0.4 + (i % 2) * 0.2;
    const cl = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.6), toon(cc[i], { side: THREE.DoubleSide }));
    cl.geometry.translate(0, -0.3, 0);
    cl.position.set(-(tw3 + 2.4) / 2 + 0.4 + i * ((tw3 + 2) / 5.5), pt.y + 1.28, -2.2);
    g.add(cl);
    clothes.push(cl);
  }
  anim.push((t) => clothes.forEach((c, i) => { c.rotation.x = Math.sin(t * 2 + i) * 0.25 - 0.1; }));

  // دش وكرسي بلاستك على السطوح
  const dish = new THREE.Mesh(new THREE.SphereGeometry(0.9, 18, 8, 0, Math.PI * 2, 0, 1.1), toon('#f2f2f2', { side: THREE.DoubleSide }));
  dish.position.set(-2.6, 1.7, -4.9);
  dish.rotation.x = -1.0;
  dish.rotation.z = 0.3;
  g.add(dish);
  const dpole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 6), metal);
  dpole.position.set(-2.6, 0.8, -5.1);
  g.add(dpole);
  const chair = new THREE.Group();
  const cm = toon('#e0e0e0');
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 0.7), cm); seat.position.y = 0.5; chair.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.08), cm); back.position.set(0, 0.85, -0.33); chair.add(back);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.06), cm); l.position.set(sx * 0.3, 0.25, sz * 0.3); chair.add(l); }
  chair.position.set(3.2, 0, -4.4);
  chair.rotation.y = -0.5;
  g.add(chair);

  // حمام طاير
  const birdMat = toon('#f5f5f5', { side: THREE.DoubleSide });
  const birds = [];
  for (let i = 0; i < 7; i++) {
    const b = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), birdMat); body.scale.set(1.6, 0.8, 0.8); b.add(body);
    for (const s of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.16), birdMat);
      w.geometry.translate(0, 0, s * 0.2);
      w.rotation.x = Math.PI / 2;
      w.userData.s = s;
      b.add(w);
    }
    b.scale.setScalar(0.65);
    b.userData = { a: i * 0.9, rad: 7 + (i % 3) * 2, h: 11 + (i % 4), sp: 0.35 + (i % 3) * 0.08 };
    g.add(b);
    birds.push(b);
  }
  anim.push((t) => {
    for (const b of birds) {
      const u = b.userData;
      const a = u.a + t * u.sp;
      b.position.set(-5 + Math.cos(a) * u.rad, u.h + Math.sin(a * 2) * 0.6, -16 + Math.sin(a) * 4);
      b.rotation.y = -a;
      b.children.slice(1).forEach((w) => { w.rotation.z = Math.sin(t * 14 + u.a) * 0.7 * w.userData.s; });
    }
  });

  // ===== الإضاءة =====
  scene.add(new THREE.HemisphereLight(0xffe7c4, 0x5a4a63, 1.35));
  const sunL = new THREE.DirectionalLight(0xffd7a8, 1.9);
  sunL.position.set(-6, 9, 10);
  scene.add(sunL);
  const rim = new THREE.DirectionalLight(0xff9a6b, 0.8);
  rim.position.set(-10, 4, -10);
  scene.add(rim);

  mergeStatic(g, new Set([skyMesh, ...clouds, ...clothes, ...birds]));
  return { group: g, update: (t, dt) => anim.forEach((f) => f(t, dt)) };
}
