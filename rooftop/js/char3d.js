// شخصيات 3D كرتون مبنية بالكود من أشكال بسيطة + وش مرسوم كـ texture
import * as THREE from '../vendor/three.min.js';

// ===== خامات كرتون =====
let gradTex = null;
function gradient() {
  if (gradTex) return gradTex;
  const data = new Uint8Array([90, 90, 90, 255, 175, 175, 175, 255, 255, 255, 255, 255]);
  gradTex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  gradTex.minFilter = gradTex.magFilter = THREE.NearestFilter;
  gradTex.needsUpdate = true;
  return gradTex;
}
const matCache = new Map();
export function toon(color, extra = {}) {
  const key = color + JSON.stringify(extra);
  if (matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshToonMaterial({ color: new THREE.Color(color), gradientMap: gradient(), ...extra });
  matCache.set(key, m);
  return m;
}
const outlineMat = new THREE.MeshBasicMaterial({ color: 0x1b1612, side: THREE.BackSide });

function mesh(geo, color, opts = {}) {
  const m = new THREE.Mesh(geo, typeof color === 'string' ? toon(color) : color);
  if (opts.outline !== false) {
    const o = new THREE.Mesh(geo, outlineMat);
    o.scale.setScalar(opts.outline || 1.07);
    o.renderOrder = -1;
    m.add(o);
  }
  return m;
}
const sphere = (r, w = 22, h = 16) => new THREE.SphereGeometry(r, w, h);
const capsule = (r, len) => new THREE.CapsuleGeometry(r, len, 5, 12);
const shade = (hex, k) => {
  const c = new THREE.Color(hex);
  c.multiplyScalar(k);
  return '#' + c.getHexString();
};

// ===== الوش: بيترسم على canvas ويتلزق قدام الراس =====
function faceTexture(def) {
  const S = 256;
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const g = cv.getContext('2d');
  const ex = def.extras || {};
  const female = def.body === 'f';
  const eyeY = 116, eyeDX = 52, cx = S / 2;

  // دقن (تحت الوش)
  if (ex.beard) {
    g.fillStyle = ex.beard;
    g.globalAlpha = ex.beardThin ? 0.45 : 0.8;
    g.beginPath();
    g.moveTo(cx - 96, 140);
    g.quadraticCurveTo(cx - 90, 250, cx, 254);
    g.quadraticCurveTo(cx + 90, 250, cx + 96, 140);
    g.quadraticCurveTo(cx + 74, 214, cx, 218);
    g.quadraticCurveTo(cx - 74, 214, cx - 96, 140);
    g.fill();
    // شنب
    g.beginPath();
    g.ellipse(cx, 173, 27, 6, 0, 0, Math.PI * 2);
    g.fill();
    g.globalAlpha = 1;
  }
  // خدود
  if (ex.blush || female) {
    g.fillStyle = 'rgba(240,120,120,0.35)';
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * 72, 168, 18, 10, 0, 0, Math.PI * 2); g.fill(); }
  }
  // العيون (لوزية)
  for (const s of [-1, 1]) {
    const x = cx + s * eyeDX;
    g.save();
    g.translate(x, eyeY);
    g.scale(1.3, 1.3);
    g.fillStyle = '#fff';
    g.beginPath();
    g.moveTo(-22, 2);
    g.quadraticCurveTo(0, -22, 22, -1);
    g.quadraticCurveTo(0, 18, -22, 2);
    g.fill();
    g.save();
    g.clip();
    g.fillStyle = def.eyes || '#3a2414';
    g.beginPath(); g.arc(s * 2, 0, 13, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#120c08';
    g.beginPath(); g.arc(s * 2, 0, 7, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff';
    g.beginPath(); g.arc(s * 2 - 4, -5, 4, 0, Math.PI * 2); g.fill();
    g.restore();
    // الجفن
    g.strokeStyle = '#1b1612';
    g.lineWidth = female || ex.lashes ? 5 : 4;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-23, 2);
    g.quadraticCurveTo(0, -23, 23, -1);
    g.stroke();
    if (ex.lashes) {
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(s * 20, -6); g.lineTo(s * 28, -12);
      g.moveTo(s * 13, -12); g.lineTo(s * 18, -19);
      g.stroke();
    }
    g.restore();
    // الحواجب
    g.strokeStyle = (def.hair?.style === 'hijab' ? '#2a1d16' : def.hair?.color) || '#2a1d16';
    g.lineWidth = ex.boldBrows ? 9 : 6;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x - 20 * s * -1 - (s > 0 ? 0 : 0), eyeY - 30);
    g.moveTo(x - 20, eyeY - 31 + (s < 0 ? 3 : -1));
    g.quadraticCurveTo(x, eyeY - 40, x + 20, eyeY - 31 + (s > 0 ? 3 : -1));
    g.stroke();
  }
  // نضارة شفافة
  if (ex.clearGlasses) {
    g.strokeStyle = ex.clearGlasses;
    g.lineWidth = 5;
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * eyeDX, eyeY + 2, 33, 27, 0, 0, Math.PI * 2); g.stroke(); }
    g.beginPath(); g.moveTo(cx - 17, eyeY - 2); g.quadraticCurveTo(cx, eyeY - 10, cx + 17, eyeY - 2); g.stroke();
  }
  // مناخير صغيرة
  g.strokeStyle = 'rgba(120,60,40,0.55)';
  g.lineWidth = 4;
  g.beginPath(); g.moveTo(cx - 6, 160); g.quadraticCurveTo(cx, 166, cx + 6, 160); g.stroke();
  // البق
  const lips = ex.lips || '#a8564a';
  if (ex.grin) {
    g.fillStyle = '#5b1f1a';
    g.beginPath();
    g.moveTo(cx - 34, 182);
    g.quadraticCurveTo(cx, 186, cx + 34, 182);
    g.quadraticCurveTo(cx, 230, cx - 34, 182);
    g.fill();
    g.fillStyle = '#fff';
    g.beginPath();
    g.moveTo(cx - 30, 184);
    g.quadraticCurveTo(cx, 188, cx + 30, 184);
    g.quadraticCurveTo(cx, 200, cx - 30, 184);
    g.fill();
  } else if (ex.pout) {
    g.fillStyle = lips;
    g.beginPath(); g.ellipse(cx, 190, 15, 11, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.35)';
    g.beginPath(); g.ellipse(cx - 4, 186, 5, 3, 0, 0, Math.PI * 2); g.fill();
  } else {
    g.strokeStyle = ex.softSmile ? lips : '#5b2a22';
    g.lineWidth = 6;
    g.beginPath(); g.moveTo(cx - 24, 184); g.quadraticCurveTo(cx, 202, cx + 24, 184); g.stroke();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ===== الشعر =====
const R = 0.4; // نصف قطر الراس

function hairCap(color, theta, scale = 1.07, tilt = -0.28) {
  const m = mesh(new THREE.SphereGeometry(R * scale, 26, 16, 0, Math.PI * 2, 0, theta), color, { outline: 1.05 });
  m.rotation.x = tilt;
  return m;
}

function buildHair(def, head) {
  const h = def.hair || {};
  const col = h.color || '#2a1d16';
  const ex = def.extras || {};
  switch (h.style) {
    case 'shaved': {
      const c = hairCap(shade(def.skin, 0.72), 1.25, 1.015, -0.32);
      c.children[0].visible = false;
      head.add(c);
      break;
    }
    case 'fade':
      head.add(hairCap(col, 1.0, 1.08, -0.3));
      break;
    case 'crop': {
      head.add(hairCap(col, 1.08, 1.08, -0.22));
      const fr = mesh(sphere(R * 0.5), col, { outline: 1.05 });
      fr.scale.set(1.5, 0.45, 0.9);
      fr.position.set(0, R * 0.72, R * 0.45);
      head.add(fr);
      break;
    }
    case 'curlyFade': {
      head.add(hairCap(col, 0.95, 1.06, -0.3));
      const g = sphere(0.1, 10, 8);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2, rr = i % 2 ? 0.2 : 0.3;
        const c = mesh(g, col, { outline: false });
        c.position.set(Math.cos(a) * rr, R * 0.98 + (i % 3) * 0.03, Math.sin(a) * rr * 0.9);
        head.add(c);
      }
      break;
    }
    case 'wavyBob': {
      head.add(hairCap(col, 1.4, 1.1, -0.25));
      for (const s of [-1, 1]) {
        const b = mesh(sphere(0.2), col, { outline: 1.06 });
        b.scale.set(1, 1.45, 1);
        b.position.set(s * R * 0.92, -0.08, -0.04);
        head.add(b);
        const w = mesh(sphere(0.12), col, { outline: 1.08 });
        w.position.set(s * R * 0.95, -0.34, 0.02);
        head.add(w);
      }
      const back = mesh(sphere(R * 1.02), col, { outline: 1.04 });
      back.scale.set(1.05, 1.05, 0.8);
      back.position.set(0, -0.06, -0.12);
      head.add(back);
      break;
    }
    case 'longStraight': {
      head.add(hairCap(col, 1.35, 1.09, -0.2));
      const back = mesh(capsule(0.3, 0.55), col, { outline: 1.04 });
      back.scale.set(1.25, 1, 0.5);
      back.position.set(0, -0.45, -0.2);
      head.add(back);
      for (const s of [-1, 1]) {
        const st = mesh(capsule(0.07, 0.5), col, { outline: 1.06 });
        st.position.set(s * R * 1.0, -0.32, -0.08);
        head.add(st);
      }
      break;
    }
    case 'lowPonytail': {
      head.add(hairCap(col, 1.25, 1.08, -0.22));
      const bun = mesh(sphere(0.13), col);
      bun.position.set(0, -0.14, -R * 1.02);
      head.add(bun);
      const tail = mesh(capsule(0.1, 0.35), col);
      tail.position.set(0, -0.42, -R * 1.0);
      tail.rotation.x = 0.25;
      head.add(tail);
      break;
    }
    case 'hijab': {
      const top = mesh(new THREE.SphereGeometry(R * 1.13, 28, 14, 0, Math.PI * 2, 0, 1.0), col, { outline: 1.04 });
      head.add(top);
      const gap = 2.35;
      const wrap = mesh(new THREE.SphereGeometry(R * 1.09, 28, 16, Math.PI / 2 + gap / 2, Math.PI * 2 - gap, 0.95, Math.PI - 0.95),
        toon(col, { side: THREE.DoubleSide }), { outline: 1.04 });
      head.add(wrap);
      const drape = mesh(new THREE.CylinderGeometry(0.34, 0.52, 0.42, 22, 1, true), toon(col, { side: THREE.DoubleSide }), { outline: 1.03 });
      drape.position.set(0, -0.48, -0.02);
      head.add(drape);
      break;
    }
    default:
      head.add(hairCap(col, 1.1));
  }
  // نضارة شمس فوق الراس
  if (ex.sunglassesTop) {
    const gl = new THREE.Group();
    for (const s of [-1, 1]) {
      const lens = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 16), ex.sunglassesTop, { outline: 1.15 });
      lens.rotation.x = Math.PI / 2;
      lens.position.set(s * 0.13, 0, 0);
      gl.add(lens);
    }
    gl.position.set(0, R * 0.98, R * 0.3);
    gl.rotation.x = -0.9;
    head.add(gl);
  }
}

// ===== الأسلحة (بتتمسك في الإيد اليمين) =====
export function buildWeapon(type, color) {
  const g = new THREE.Group();
  const wood = '#8d5a2b';
  switch (type) {
    case 'slipper': {
      const sole = mesh(new THREE.BoxGeometry(0.15, 0.05, 0.36), color || '#1e88e5', { outline: 1.1 });
      sole.position.set(0, -0.2, 0);
      sole.rotation.x = Math.PI / 2;
      const strap = mesh(new THREE.TorusGeometry(0.075, 0.025, 8, 16, Math.PI), '#fafafa', { outline: 1.15 });
      strap.position.set(0, -0.12, 0.03);
      strap.rotation.y = Math.PI / 2;
      g.add(sole, strap);
      break;
    }
    case 'ladle': {
      const h = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.55, 8), '#b0bec5');
      h.position.y = -0.27;
      const bowl = mesh(new THREE.SphereGeometry(0.12, 16, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), toon('#cfd8dc', { side: THREE.DoubleSide }));
      bowl.position.y = -0.58;
      bowl.rotation.x = Math.PI / 2;
      g.add(h, bowl);
      break;
    }
    case 'broom': {
      const h = mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.1, 8), '#d32f2f');
      h.position.y = -0.4;
      const b = mesh(new THREE.CylinderGeometry(0.06, 0.2, 0.36, 12), '#d8b45c');
      b.position.y = -1.1;
      g.add(h, b);
      break;
    }
    case 'pan': {
      const h = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.32, 8), '#212121');
      h.position.y = -0.16;
      const p = mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.06, 20), '#37474f');
      p.position.y = -0.52;
      p.rotation.x = Math.PI / 2;
      g.add(h, p);
      break;
    }
    case 'stick':
    default: {
      const s = mesh(new THREE.CylinderGeometry(0.075, 0.04, 0.9, 10), wood);
      s.position.y = -0.38;
      g.add(s);
    }
  }
  return g;
}

// ===== بناء الشخصية =====
export function buildCharacter(def) {
  const ex = def.extras || {};
  const b = def.build || 1;
  const female = def.body === 'f';
  const outfit = def.outfitColor || '#888';
  const root = new THREE.Group();
  const body = new THREE.Group(); // بيلف ناحية الاتجاه
  root.add(body);

  const hipY = 0.56;
  const hips = new THREE.Group();
  hips.position.y = hipY;
  body.add(hips);

  // رجلين
  const legCol = def.pants || '#333';
  const legs = [];
  for (const s of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(s * 0.13 * b, 0, 0);
    hips.add(leg);
    if (def.shorts) {
      const up = mesh(capsule(0.115, 0.12), legCol);
      up.position.y = -0.12;
      const low = mesh(capsule(0.085, 0.2), def.skin);
      low.position.y = -0.33;
      leg.add(up, low);
    } else {
      const l = mesh(capsule(0.1, 0.34), def.skirt ? '#2f2e36' : legCol);
      l.position.y = -0.26;
      leg.add(l);
    }
    const shoe = mesh(new THREE.BoxGeometry(0.17, 0.11, 0.3), def.shoes || '#222', { outline: 1.08 });
    shoe.position.set(0, -0.5, 0.06);
    leg.add(shoe);
    legs.push(leg);
  }

  // الجسم
  const torso = new THREE.Group();
  hips.add(torso);
  const puffer = def.outfit === 'puffer';
  const tw = 0.25 * b * (puffer ? 1.12 : 1);
  const chest = mesh(capsule(tw, 0.24), outfit);
  chest.scale.set(1, 1, 0.82);
  chest.position.y = 0.3;
  torso.add(chest);
  if (puffer) {
    for (const y of [0.18, 0.38]) {
      const ring = mesh(new THREE.TorusGeometry(tw * 0.98, 0.035, 8, 26), shade(outfit, 0.82), { outline: false });
      ring.rotation.x = Math.PI / 2;
      ring.scale.set(1, 0.82, 1);
      ring.position.y = y;
      torso.add(ring);
    }
    if (def.inner) {
      const inner = mesh(new THREE.BoxGeometry(0.16, 0.42, 0.05), def.inner, { outline: false });
      inner.position.set(0, 0.3, tw * 0.8);
      torso.add(inner);
    }
  }
  if (def.outfit === 'suit') {
    const shirt = mesh(new THREE.BoxGeometry(0.14, 0.34, 0.05), '#fafafa', { outline: false });
    shirt.position.set(0, 0.36, tw * 0.79);
    const tie = mesh(new THREE.BoxGeometry(0.06, 0.3, 0.06), ex.tie || '#5aa9e6', { outline: false });
    tie.position.set(0, 0.34, tw * 0.82);
    torso.add(shirt, tie);
  }
  if (def.skirt) {
    const sk = mesh(new THREE.CylinderGeometry(0.23, 0.36, 0.34, 20), def.skirt);
    sk.position.y = -0.02;
    torso.add(sk);
  }
  if (ex.scarf || ex.highCollar || def.outfit === 'sweater') {
    const sc = mesh(new THREE.TorusGeometry(0.17, 0.07, 10, 20), ex.scarf || shade(outfit, 0.9), { outline: 1.1 });
    sc.rotation.x = Math.PI / 2;
    sc.position.y = 0.62;
    torso.add(sc);
  }
  if (ex.chain || ex.necklace) {
    const ch = mesh(new THREE.TorusGeometry(0.15, 0.015, 6, 20), ex.chain ? '#d4af37' : '#f5f0e6', { outline: false });
    ch.rotation.x = Math.PI / 2 - 0.35;
    ch.position.set(0, 0.56, 0.05);
    torso.add(ch);
  }
  if (ex.bag) {
    const bag = mesh(new THREE.BoxGeometry(0.22, 0.18, 0.08), '#c9a64a');
    bag.position.set(-tw - 0.06, 0.05, 0);
    torso.add(bag);
  }

  // الدراعات
  const arms = [];
  const sleeve = def.outfit === 'tshirt' || (!def.outfit && !puffer) ? outfit : outfit;
  for (const s of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(s * (tw + 0.07), 0.5, 0);
    torso.add(arm);
    const up = mesh(capsule(puffer ? 0.095 : 0.078, 0.24), sleeve);
    up.position.y = -0.18;
    arm.add(up);
    const hand = mesh(sphere(0.085, 12, 10), def.skin, { outline: 1.12 });
    hand.position.y = -0.4;
    arm.add(hand);
    if (s > 0 && ex.watch) {
      const w = mesh(new THREE.TorusGeometry(0.075, 0.02, 6, 14), typeof ex.watch === 'string' ? ex.watch : '#cfcfcf', { outline: false });
      w.rotation.x = Math.PI / 2;
      w.position.y = -0.33;
      arm.add(w);
    }
    arms.push(arm);
  }
  const weaponSlot = new THREE.Group();
  weaponSlot.position.y = -0.4;
  arms[1].add(weaponSlot);

  // الراس
  const head = new THREE.Group();
  head.position.y = 0.66;
  torso.add(head);
  const skull = mesh(sphere(R, 28, 20), def.skin, { outline: 1.04 });
  skull.position.y = R * 0.92;
  head.add(skull);
  // ودان
  for (const s of [-1, 1]) {
    const ear = mesh(sphere(0.08, 10, 8), def.skin, { outline: 1.12 });
    ear.scale.set(0.6, 1, 0.8);
    ear.position.set(s * R * 0.98, 0, 0);
    if (def.hair?.style !== 'hijab' && def.hair?.style !== 'longStraight' && def.hair?.style !== 'wavyBob') skull.add(ear);
  }
  const faceGeo = new THREE.SphereGeometry(R * 1.012, 32, 24, Math.PI / 2 - 1.05, 2.1, 0.7, 1.55);
  const faceMat = new THREE.MeshToonMaterial({
    map: faceTexture(def), transparent: true, alphaTest: 0.04, gradientMap: gradient(),
    polygonOffset: true, polygonOffsetFactor: -2,
  });
  const face = new THREE.Mesh(faceGeo, faceMat);
  skull.add(face);
  buildHair(def, skull);

  // علامة اللاعب فوق الراس
  const marker = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.2, 3), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  marker.rotation.x = Math.PI;
  marker.position.y = hipY + 0.66 + R * 2 + 0.42;
  root.add(marker);

  root.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });

  const rig = {
    root, body, hips, torso, head, skull, arms, legs, weaponSlot, marker, def,
    tilt: def.headTilt || 0, weapon: null, weaponType: null,
    cur: {}, female,
  };
  return rig;
}

// ===== الحركات =====
const lerp = (a, b, k) => a + (b - a) * k;

function setRot(rig, key, obj, axis, target, k) {
  const id = key + axis;
  const v = lerp(rig.cur[id] ?? obj.rotation[axis], target, k);
  rig.cur[id] = v;
  obj.rotation[axis] = v;
}

export function setWeapon(rig, type, color) {
  if (rig.weaponType === type && (!color || rig.weaponColor === color)) return;
  if (rig.weapon) { rig.weaponSlot.remove(rig.weapon); rig.weapon = null; }
  rig.weaponType = type || null;
  rig.weaponColor = color;
  if (type) {
    rig.weapon = buildWeapon(type, color);
    rig.weapon.rotation.x = -0.25;
    rig.weaponSlot.add(rig.weapon);
  }
}

/**
 * st = { anim, move, prog (0..1), windup, facing, t, speed, vy, hurtSpin, alpha }
 */
export function poseCharacter(rig, st, dt) {
  const k = Math.min(1, dt * 18);
  const t = st.t;
  const f = st.facing >= 0 ? 1 : -1;
  // نص لفة ناحية الكاميرا علشان الوش يبان
  const yaw = f * (Math.PI / 2 - 0.78);
  rig.body.rotation.y = lerp(rig.body.rotation.y, yaw, Math.min(1, dt * 14));

  let armL = 0.15, armR = 0.15, armLz = 0.25, armRz = -0.25;
  let legL = 0, legR = 0, lean = 0, twist = 0, headX = 0, bob = 0, squash = 1, spin = 0;
  const a = st.anim;

  if (a === 'idle') {
    bob = Math.sin(t * 3.2) * 0.02;
    armL = 0.08 + Math.sin(t * 3.2) * 0.05;
    armR = 0.08 - Math.sin(t * 3.2) * 0.05;
    if (rig.weaponType) armR = -0.5;
  } else if (a === 'run') {
    const p = t * 13;
    legL = Math.sin(p) * 0.85;
    legR = -legL;
    armL = -Math.sin(p) * 0.8;
    armR = -armL;
    lean = 0.2;
    bob = Math.abs(Math.cos(p)) * 0.06;
    if (rig.weaponType) armR = -0.7;
  } else if (a === 'air') {
    const up = st.vy > 0;
    legL = up ? -0.7 : -0.25;
    legR = up ? 0.35 : 0.3;
    armL = up ? -2.4 : -1.3;
    armR = up ? -2.2 : -1.1;
    armLz = 0.5; armRz = -0.5;
    if (st.flip) spin = st.flip;
  } else if (a === 'attack') {
    const m = st.move || 'jab';
    const p = st.prog;
    const wind = st.windup;
    const armed = !!rig.weaponType;
    if (m === 'jab' || m === 'heavy') {
      const big = m === 'heavy';
      if (armed) {
        // ضربة بالسلاح من فوق لقدام
        armR = wind ? -2.8 : lerp(-2.6, -0.7, Math.min(1, p * 1.6));
        twist = wind ? -0.4 : 0.5;
      } else {
        armR = wind ? (big ? 0.9 : 0.4) : -1.55;
        armL = wind ? -0.6 : 0.6;
        twist = wind ? -0.5 : 0.55;
      }
      lean = wind ? -0.1 : 0.3;
      legL = -0.4; legR = 0.35;
      if (big && !wind) squash = 1.05;
    } else if (m === 'upper' || m === 'heavyUp') {
      armR = wind ? 0.6 : -3.0;
      armL = wind ? 0.2 : -0.4;
      lean = wind ? 0.25 : -0.15;
      legL = wind ? -0.3 : 0.4; legR = wind ? 0.3 : -0.2;
      bob = wind ? -0.06 : 0.05;
    } else if (m === 'sweep') {
      legR = wind ? 0.3 : -1.4;
      legL = 0.3;
      lean = -0.25;
      armL = -0.8; armR = 0.5;
      bob = -0.12;
    } else if (m === 'stomp' || m === 'meteor') {
      legL = wind ? -0.9 : 0.1;
      legR = wind ? -0.9 : 0.1;
      armL = wind ? -2.6 : -0.3; armR = wind ? -2.6 : -0.3;
      armLz = 0.6; armRz = -0.6;
      if (armed && !wind) armR = -0.9;
      squash = wind ? 0.92 : 1.06;
    } else if (m === 'heavyDown') {
      armL = wind ? -2.8 : -0.9; armR = wind ? -2.8 : -0.9;
      armLz = wind ? 0.2 : 1.3; armRz = wind ? -0.2 : -1.3;
      legL = -0.5; legR = 0.5;
      bob = wind ? 0.04 : -0.14;
      spin = wind ? 0 : p * Math.PI * 2;
    } else if (m === 'throw') {
      armR = wind ? 0.9 : -2.2;
      twist = wind ? -0.6 : 0.6;
      lean = 0.15;
    }
  } else if (a === 'hurt') {
    armL = -2.6; armR = -2.4;
    armLz = 0.9; armRz = -0.9;
    legL = 0.6; legR = -0.4;
    headX = -0.4;
    lean = -0.35;
    spin = st.hurtSpin || 0;
  } else if (a === 'dodge') {
    legL = -0.6; legR = 0.5;
    armL = -1.2; armR = -1.2;
    lean = 0.4;
    bob = -0.1;
    spin = st.dodgeSpin || 0;
  } else if (a === 'dance') {
    const p = t * 6;
    armL = -2.6 + Math.sin(p) * 0.5;
    armR = -2.6 - Math.sin(p) * 0.5;
    armLz = 0.4 + Math.sin(p) * 0.3;
    armRz = -0.4 + Math.sin(p) * 0.3;
    legL = Math.sin(p) * 0.3; legR = -legL;
    twist = Math.sin(p * 0.5) * 0.5;
    bob = Math.abs(Math.sin(p)) * 0.12;
  } else if (a === 'sad') {
    armL = 0.1; armR = 0.1; headX = 0.45; lean = 0.1;
  }

  setRot(rig, 'aL', rig.arms[0], 'x', armL, k);
  setRot(rig, 'aR', rig.arms[1], 'x', armR, k);
  setRot(rig, 'aL', rig.arms[0], 'z', -armLz, k);
  setRot(rig, 'aR', rig.arms[1], 'z', -armRz, k);
  setRot(rig, 'lL', rig.legs[0], 'x', -legL, k);
  setRot(rig, 'lR', rig.legs[1], 'x', -legR, k);
  setRot(rig, 'to', rig.torso, 'x', lean, k);
  setRot(rig, 'to', rig.torso, 'y', twist, k);
  setRot(rig, 'he', rig.head, 'x', headX, k);
  setRot(rig, 'he', rig.head, 'z', rig.tilt, k);
  rig.hips.position.y = lerp(rig.hips.position.y, 0.56 + bob, k);
  rig.hips.scale.y = lerp(rig.hips.scale.y, squash, k);
  // لفّة (وقت الطيران أو التفادي)
  rig.hips.rotation.x = spin ? spin : lerp(rig.hips.rotation.x, 0, k);
  rig.marker.position.y = 0.56 + 0.66 + R * 2 + 0.45 + Math.sin(t * 4) * 0.04;
  rig.marker.rotation.y = t * 2;
}

// شفافية (وقت الحماية بعد ما ترجع)
export function setAlpha(rig, a) {
  if (rig.alpha === a) return;
  rig.alpha = a;
  rig.root.traverse((o) => {
    if (!o.isMesh || o === rig.marker) return;
    if (!o.userData.ownMat) {
      o.material = o.material.clone();
      o.userData.ownMat = true;
    }
    o.material.transparent = a < 1 || !!o.material.map;
    o.material.opacity = a;
    o.material.depthWrite = a >= 1;
  });
}

// صورة صغيرة للشخصية (للقوايم)
export function renderPortraits(defs, size = 160) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  } catch (e) {
    return {};
  }
  renderer.setPixelRatio(1);
  renderer.setSize(size, size, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xfff4e0, 0x6b5a4a, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(2, 3, 4);
  scene.add(sun);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
  cam.position.set(0, 1.55, 3.4);
  cam.lookAt(0, 1.45, 0);
  const out = {};
  for (const def of defs) {
    const rig = buildCharacter(def);
    rig.marker.visible = false;
    rig.body.rotation.y = 0.35;
    poseCharacter(rig, { anim: 'idle', t: 0.4, facing: 1 }, 1);
    rig.body.rotation.y = 0.32;
    scene.add(rig.root);
    renderer.render(scene, cam);
    out[def.id] = canvas.toDataURL('image/png');
    scene.remove(rig.root);
  }
  renderer.dispose();
  renderer.forceContextLoss?.();
  return out;
}
