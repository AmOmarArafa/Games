// الخرايط: إسكندرية والقاهرة
// كل ماتش العمارتين بيتعملوا بشكل مختلف شوية (البلكونات مش على خط واحد)
import { WORLD, BUILD } from '../config.js';
import { shade, rr, circle, ellipse, seeded } from './util.js';

const G = WORLD.GROUND;
const HORIZON = 590;
const WATER_BOTTOM = 712;
const CORNICHE_BOTTOM = 738;
const FH = BUILD.FH, SLAB = BUILD.SLAB, RAIL = BUILD.RAIL;

// ===== الثيمات =====
export const MAPS = {
  alex: {
    id: 'alex',
    name: 'إسكندرية',
    pal: {
      L: { wall: '#e8c07a', trim: '#f7e4b8', dark: '#b88a45', inside: '#7a5a3a', shutter: '#3f7d5a' },
      R: { wall: '#e3a69c', trim: '#f8d9d2', dark: '#a8675f', inside: '#6e4743', shutter: '#2f6f8f' },
    },
    shops: {
      L: [
        { type: 'juice', text: 'عصير قصب', color: '#b8322a', awning: '#d23c2f' },
        { type: 'pharmacy', text: 'صيدلية شروق الخياط', color: '#1b7a3e', awning: '#2e9e5b' },
        { type: 'door' },
      ],
      R: [
        { type: 'foul', text: 'فول وفلافل', color: '#1e6f5c', awning: '#1f7a6a' },
        { type: 'market', text: 'ماركت المحروقي', color: '#c0392b', awning: '#e67e22' },
        { type: 'door' },
      ],
    },
    taxi: 'alex',
  },
  cairo: {
    id: 'cairo',
    name: 'القاهرة',
    pal: {
      L: { wall: '#d9c39c', trim: '#f2e5c9', dark: '#a28657', inside: '#665036', shutter: '#6b4426' },
      R: { wall: '#c6b49c', trim: '#ede2cf', dark: '#8c7b63', inside: '#5a4b3c', shutter: '#2f5d50' },
    },
    shops: {
      L: [
        { type: 'koshary', text: 'كشري', color: '#8a3b12', awning: '#2b6cb0' },
        { type: 'ironing', text: 'مكوجي', color: '#34495e', awning: '#5d6d7e' },
        { type: 'door' },
      ],
      R: [
        { type: 'foul', text: 'فول وطعمية', color: '#255d2f', awning: '#c0392b' },
        { type: 'spice', text: 'عطارة', color: '#7d5a1e', awning: '#b9770e' },
        { type: 'door' },
      ],
    },
    taxi: 'cairo',
  },
};

// ===== شكل العمارتين (إحداثيات العمارة الشمال، واليمين بتتعكس) =====
function genSide(rnd) {
  const gf = 132 + Math.round(rnd() * 20);            // الدور الأرضي (فيه محلات)
  const F = 462 + Math.round((rnd() - 0.5) * 30);      // خط الواجهة
  const rails = ['iron', 'bars', 'stone'];
  const floors = [];
  for (let k = 1; k <= BUILD.FLOORS; k++) {
    const slabTop = G - gf - (k - 1) * FH;
    const protrude = rnd() < 0.55 ? 12 + Math.round(rnd() * 48) : 0; // بلكونة طالعة لبرا
    const edge = F + protrude;
    const depth = 132 + Math.round(rnd() * 44);         // عرض البلكونة
    floors.push({
      k, slabTop, openTop: slabTop - FH + SLAB, edge, wall: edge - depth,
      rail: rails[Math.floor(rnd() * rails.length)],
      arch: rnd() < 0.6,
      plant: rnd() < 0.7,
    });
  }
  const W0 = Math.min(...floors.map(f => f.wall));
  const roofY = floors[BUILD.FLOORS - 1].slabTop - FH;
  return { gf, F, W0, floors, roofY, seed: Math.floor(rnd() * 1e6) };
}

export function makeLayout(mapId = 'alex', rnd = Math.random) {
  const theme = MAPS[mapId] || MAPS.alex;
  return { theme, sides: { L: genSide(rnd), R: genSide(rnd) } };
}

const toWorldX = (side, x) => (side === 'L' ? x : BUILD.MIRROR - x);

// أماكن الوقوف في البلكونة
export function slotX(layout, side, floor, slot) {
  const f = layout.sides[side].floors[floor - 1];
  const x = slot === 'front' ? f.edge - 32 : f.wall + 46;
  return toWorldX(side, x);
}
export function floorY(layout, side, floor) {
  return layout.sides[side].floors[floor - 1].slabTop;
}
// حدود الحركة جوه البلكونة
export function balconyBounds(layout, side, floor) {
  const f = layout.sides[side].floors[floor - 1];
  const a = toWorldX(side, f.wall + 28), b = toWorldX(side, f.edge - 26);
  return { min: Math.min(a, b), max: Math.max(a, b) };
}
// مساحة البلكونة نفسها (علشان اللمس)
export function balconyRect(layout, side, floor) {
  const f = layout.sides[side].floors[floor - 1];
  const a = toWorldX(side, f.wall), b = toWorldX(side, f.edge);
  return { x: Math.min(a, b), y: f.openTop, w: Math.abs(b - a), h: f.slabTop - f.openTop };
}
// باب البلكونة (الشخصية بتدخل منه)
export function doorX(layout, side, floor) {
  return toWorldX(side, layout.sides[side].floors[floor - 1].wall + 33);
}
// شباك الواجهة رقم n جنب البلكونة (0 = الأقرب)
export const WIN = { w: 54, h: 76 };
export function windowRect(layout, side, floor, n) {
  const s = layout.sides[side];
  const f = s.floors[floor - 1];
  return { cx: toWorldX(side, s.W0 - 78 - n * 112), top: f.openTop + 16, w: WIN.w, h: WIN.h };
}

// ===== التصادمات =====
export function getColliders(layout) {
  const rects = [];
  for (const side of ['L', 'R']) {
    const s = layout.sides[side];
    const A = (x, y, w, h, kind) => {
      if (w <= 0 || h <= 0) return;
      const rx = side === 'L' ? x : BUILD.MIRROR - x - w;
      rects.push({ x: rx, y, w, h, side, kind });
    };
    A(-800, s.roofY, s.W0 + 800, G + 300 - s.roofY, 'wall');
    A(-800, s.roofY - 20, s.F + 800 - 4, 20, 'roof');
    const top = s.floors[BUILD.FLOORS - 1];
    A(s.W0, s.roofY, s.F - s.W0, top.openTop - s.roofY, 'slab');
    for (const f of s.floors) {
      A(s.W0, f.openTop, f.wall - s.W0, f.slabTop - f.openTop, 'wall');
      const h = f.k === 1 ? G + 300 - f.slabTop : SLAB;
      A(s.W0, f.slabTop, Math.max(s.F, f.edge) - s.W0, h, f.k === 1 ? 'ground' : 'slab');
      A(f.edge - 7, f.slabTop - RAIL, 7, RAIL, 'rail');
    }
  }
  // التاكسي
  rects.push({ x: 745, y: 800, w: 130, h: 30, side: 'N', kind: 'taxi' });
  rects.push({ x: 774, y: 781, w: 74, h: 20, side: 'N', kind: 'taxi' });
  return rects;
}

// ===== الطبقة البعيدة =====
export function drawFar(ctx, vr, layout) {
  const id = layout.theme.id;
  const { x0, y0, x1, y1 } = vr;
  const bottom = Math.max(y1, 900);

  // سما
  const sky = ctx.createLinearGradient(0, Math.min(y0, 0), 0, HORIZON);
  if (id === 'cairo') {
    sky.addColorStop(0, '#7fb6d9');
    sky.addColorStop(0.55, '#c9dde3');
    sky.addColorStop(1, '#f2d3a0');
  } else {
    sky.addColorStop(0, '#4eaef0');
    sky.addColorStop(0.55, '#9fd5f6');
    sky.addColorStop(1, '#ffe2b5');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(x0, y0, x1 - x0, HORIZON - y0 + 1);

  // شمس
  const sx = id === 'cairo' ? 1045 : 1010, sy = id === 'cairo' ? 455 : 470;
  const sun = ctx.createRadialGradient(sx, sy, 10, sx, sy, 160);
  sun.addColorStop(0, 'rgba(255,246,200,1)');
  sun.addColorStop(0.25, id === 'cairo' ? 'rgba(255,214,150,0.7)' : 'rgba(255,230,160,0.8)');
  sun.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(sx - 170, sy - 160, 340, HORIZON - sy + 160);
  ctx.fillStyle = id === 'cairo' ? '#ffe9c2' : '#fff4cc';
  circle(ctx, sx, sy, 34);
  ctx.fill();

  if (id === 'cairo') cairoSkyline(ctx, vr); else alexSkyline(ctx, vr);

  // مية (بحر أو نيل)
  const water = ctx.createLinearGradient(0, HORIZON, 0, WATER_BOTTOM);
  if (id === 'cairo') { water.addColorStop(0, '#4f9aa3'); water.addColorStop(1, '#215f6b'); }
  else { water.addColorStop(0, '#47a9dc'); water.addColorStop(1, '#1a6aa3'); }
  ctx.fillStyle = water;
  ctx.fillRect(x0, HORIZON, x1 - x0, WATER_BOTTOM - HORIZON);
  ctx.fillStyle = 'rgba(255,240,190,0.32)';
  for (let i = 0; i < 9; i++) {
    const w = 60 - i * 5;
    ctx.fillRect(sx - w / 2 + (i % 2) * 6, HORIZON + 4 + i * 11, w, 3);
  }
  if (id === 'cairo') {
    // الضفة التانية للنيل
    ctx.fillStyle = '#6f8f58';
    ctx.fillRect(x0, HORIZON, x1 - x0, 7);
  }

  // الكورنيش
  ctx.fillStyle = id === 'cairo' ? '#cbbd9f' : '#dccfb4';
  ctx.fillRect(x0, WATER_BOTTOM, x1 - x0, CORNICHE_BOTTOM - WATER_BOTTOM);
  ctx.fillStyle = id === 'cairo' ? '#e0d4b8' : '#efe6d2';
  ctx.fillRect(x0, WATER_BOTTOM, x1 - x0, 5);
  ctx.strokeStyle = 'rgba(120,100,70,0.35)';
  ctx.lineWidth = 1.5;
  for (let x = Math.floor(x0 / 46) * 46; x < x1; x += 46) {
    ctx.beginPath();
    ctx.moveTo(x, WATER_BOTTOM + 5); ctx.lineTo(x, CORNICHE_BOTTOM);
    ctx.stroke();
  }
  if (id === 'cairo') {
    // سور حديد أخضر ونخل
    ctx.strokeStyle = '#2f5d3a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x0, WATER_BOTTOM - 16); ctx.lineTo(x1, WATER_BOTTOM - 16);
    ctx.stroke();
    for (let x = Math.floor(x0 / 14) * 14; x < x1; x += 14) {
      ctx.beginPath();
      ctx.moveTo(x, WATER_BOTTOM); ctx.lineTo(x, WATER_BOTTOM - 16);
      ctx.stroke();
    }
    for (const px of [585, 700, 1020]) palm(ctx, px, WATER_BOTTOM + 2, px % 2 ? 1 : -1);
  } else {
    for (let x = 560; x < 1100; x += 135) lamp(ctx, x);
  }

  // الشارع
  const road = ctx.createLinearGradient(0, CORNICHE_BOTTOM, 0, bottom);
  road.addColorStop(0, '#6a6f77');
  road.addColorStop(1, '#3f434a');
  ctx.fillStyle = road;
  ctx.fillRect(x0, CORNICHE_BOTTOM, x1 - x0, bottom - CORNICHE_BOTTOM + 2);
  ctx.fillStyle = 'rgba(255,255,255,0.78)';
  for (let x = Math.floor(x0 / 90) * 90; x < x1; x += 90) ctx.fillRect(x, 784, 46, 4);
  // رصيف: إسكندرية أصفر وإسود، القاهرة أبيض وإسود
  const curbLight = id === 'cairo' ? '#f2f2f2' : '#f2c230';
  for (let x = Math.floor(x0 / 40) * 40; x < x1; x += 40) {
    ctx.fillStyle = (Math.round(x / 40) % 2 === 0) ? curbLight : '#222';
    ctx.fillRect(x, G - 2, 40, 12);
  }
  ctx.fillStyle = '#8a8478';
  ctx.fillRect(x0, G + 10, x1 - x0, bottom - G);
  ctx.strokeStyle = 'rgba(0,0,0,0.15)';
  ctx.lineWidth = 1;
  for (let x = Math.floor(x0 / 30) * 30; x < x1; x += 30) {
    ctx.beginPath();
    ctx.moveTo(x, G + 10); ctx.lineTo(x - 12, bottom);
    ctx.stroke();
  }
}

function lamp(ctx, x) {
  ctx.strokeStyle = '#3a4250';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, WATER_BOTTOM + 2); ctx.lineTo(x, WATER_BOTTOM - 46);
  ctx.quadraticCurveTo(x, WATER_BOTTOM - 54, x + 9, WATER_BOTTOM - 52);
  ctx.stroke();
  ctx.fillStyle = '#fff3b0';
  ellipse(ctx, x + 11, WATER_BOTTOM - 50, 5, 3);
  ctx.fill();
}

function palm(ctx, x, base, dir) {
  ctx.strokeStyle = '#7a5a36';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x, base);
  ctx.quadraticCurveTo(x + dir * 8, base - 40, x + dir * 4, base - 78);
  ctx.stroke();
  ctx.fillStyle = '#3f7a3a';
  const tx = x + dir * 4, ty = base - 80;
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + (i - 2.5) * 0.55;
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(a);
    ellipse(ctx, 18, 0, 20, 4.5);
    ctx.fill();
    ctx.restore();
  }
}

function alexSkyline(ctx, vr) {
  const rnd = seeded(7);
  ctx.fillStyle = 'rgba(120,150,180,0.45)';
  for (let x = vr.x0 - 40; x < vr.x1 + 40; x += 22 + rnd() * 30) {
    const h = 8 + rnd() * 26;
    ctx.fillRect(x, HORIZON - h, 18 + rnd() * 20, h);
  }
  // قلعة قايتباي (رسم كرتوني مبسّط)
  const cx = 640, base = HORIZON;
  const c = '#d9b98a', d = '#b8966a';
  ctx.fillStyle = '#8fb3a0';
  ctx.beginPath();
  ctx.moveTo(cx - 120, base);
  ctx.quadraticCurveTo(cx, base - 12, cx + 120, base);
  ctx.fill();
  ctx.fillStyle = c;
  ctx.fillRect(cx - 95, base - 26, 190, 22);
  for (let x = cx - 95; x < cx + 95; x += 10) ctx.fillRect(x, base - 31, 6, 6);
  for (const tx of [cx - 95, cx + 85]) {
    ctx.fillRect(tx - 4, base - 40, 18, 36);
    ctx.fillStyle = d;
    ctx.fillRect(tx - 6, base - 44, 22, 5);
    ctx.fillStyle = c;
  }
  ctx.fillRect(cx - 34, base - 62, 68, 40);
  ctx.fillStyle = d;
  ctx.fillRect(cx - 38, base - 66, 76, 6);
  for (const tx of [cx - 38, cx + 28]) {
    ctx.fillStyle = c;
    ctx.fillRect(tx, base - 78, 10, 16);
    ctx.fillStyle = d;
    ctx.fillRect(tx - 1, base - 80, 12, 3);
  }
  ctx.fillStyle = c;
  ctx.fillRect(cx - 4, base - 92, 8, 30);
  ctx.beginPath();
  ctx.moveTo(cx - 5, base - 92); ctx.lineTo(cx, base - 104); ctx.lineTo(cx + 5, base - 92);
  ctx.fill();
  ctx.fillStyle = 'rgba(80,60,40,0.5)';
  for (const wx of [-20, -6, 8]) ctx.fillRect(cx + wx, base - 52, 5, 9);
  ctx.fillRect(cx - 4, base - 18, 8, 14);
}

function cairoSkyline(ctx, vr) {
  const rnd = seeded(19);
  // عمارات بعيدة
  ctx.fillStyle = 'rgba(130,140,150,0.5)';
  for (let x = vr.x0 - 40; x < vr.x1 + 40; x += 18 + rnd() * 26) {
    const h = 16 + rnd() * 44;
    ctx.fillRect(x, HORIZON - h, 14 + rnd() * 22, h);
  }
  // أهرامات بعيدة جدًا
  ctx.fillStyle = 'rgba(214,182,130,0.55)';
  for (const [px, w, h] of [[860, 46, 30], [905, 34, 22]]) {
    ctx.beginPath();
    ctx.moveTo(px - w, HORIZON); ctx.lineTo(px, HORIZON - h); ctx.lineTo(px + w, HORIZON);
    ctx.closePath();
    ctx.fill();
  }
  // برج القاهرة (رسم مبسّط)
  const tx = 655, base = HORIZON;
  ctx.fillStyle = '#b9a98f';
  ctx.beginPath();
  ctx.moveTo(tx - 9, base); ctx.lineTo(tx - 6, base - 150); ctx.lineTo(tx + 6, base - 150); ctx.lineTo(tx + 9, base);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,75,55,0.45)';
  ctx.lineWidth = 1;
  for (let y = base - 145; y < base; y += 8) {
    ctx.beginPath(); ctx.moveTo(tx - 8, y); ctx.lineTo(tx + 8, y + 4); ctx.stroke();
  }
  ctx.fillStyle = '#a89679';
  ctx.beginPath();
  ctx.moveTo(tx - 14, base - 150);
  ctx.quadraticCurveTo(tx, base - 142, tx + 14, base - 150);
  ctx.lineTo(tx + 9, base - 164);
  ctx.lineTo(tx - 9, base - 164);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(tx - 1.5, base - 190, 3, 28);
  // جامع على تل (قباب ومآذن)
  const mx = 990;
  ctx.fillStyle = 'rgba(170,160,145,0.85)';
  ctx.beginPath();
  ctx.moveTo(mx - 110, base);
  ctx.quadraticCurveTo(mx, base - 26, mx + 110, base);
  ctx.fill();
  ctx.fillStyle = 'rgba(150,140,128,0.95)';
  ctx.fillRect(mx - 34, base - 44, 68, 26);
  ctx.beginPath(); ctx.arc(mx, base - 44, 22, Math.PI, 0); ctx.fill();
  for (const dx of [-30, 30]) { ctx.beginPath(); ctx.arc(mx + dx, base - 44, 9, Math.PI, 0); ctx.fill(); }
  for (const dx of [-46, 46]) {
    ctx.fillRect(mx + dx - 2.5, base - 104, 5, 82);
    ctx.beginPath();
    ctx.moveTo(mx + dx - 3, base - 104); ctx.lineTo(mx + dx, base - 118); ctx.lineTo(mx + dx + 3, base - 104);
    ctx.fill();
  }
}

// ===== حاجات بتتحرك =====
const CLOUDS = [
  { x: 120, y: 190, s: 1.1, v: 9 }, { x: 520, y: 260, s: 0.8, v: 12 },
  { x: 860, y: 175, s: 1.3, v: 7 }, { x: 1250, y: 240, s: 0.9, v: 10 },
  { x: 1500, y: 330, s: 0.7, v: 14 }, { x: 300, y: 380, s: 0.6, v: 16 },
];

export function drawAnimated(ctx, vr, t, layout) {
  const cairo = layout.theme.id === 'cairo';
  const span = vr.x1 - vr.x0 + 400;
  CLOUDS.forEach((c, i) => {
    if (cairo && i % 2) return;
    const x = ((c.x + t * c.v - vr.x0 + 200) % span + span) % span + vr.x0 - 200;
    cloud(ctx, x, c.y, c.s, cairo ? 0.7 : 0.92);
  });
  // موج
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  const rnd = seeded(31);
  for (let i = 0; i < (cairo ? 16 : 26); i++) {
    const bx = 480 + rnd() * 640;
    const by = HORIZON + 12 + rnd() * (WATER_BOTTOM - HORIZON - 22);
    const off = Math.sin(t * (cairo ? 0.7 : 1.2) + i) * 6;
    const w = 8 + rnd() * 14;
    ctx.globalAlpha = (cairo ? 0.25 : 0.4) + 0.4 * Math.sin(t * 2 + i * 1.7) ** 2;
    ctx.beginPath();
    ctx.moveTo(bx + off, by);
    ctx.quadraticCurveTo(bx + off + w / 2, by - 3, bx + off + w, by);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // مركب
  const bx = 900 + Math.sin(t * 0.15) * 60;
  const by = 650 + Math.sin(t * 1.6) * 1.5;
  if (cairo) felucca(ctx, bx, by); else fishingBoat(ctx, bx, by);
  // طيور
  ctx.strokeStyle = '#33373d';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const gx = 520 + ((t * (22 + i * 5) + i * 160) % 620);
    const gy = 270 + i * 45 + Math.sin(t * 0.8 + i) * 18;
    const flap = Math.sin(t * 7 + i * 2) * 5;
    ctx.beginPath();
    ctx.moveTo(gx - 9, gy - flap);
    ctx.quadraticCurveTo(gx - 4, gy - 4 - flap * 0.3, gx, gy);
    ctx.quadraticCurveTo(gx + 4, gy - 4 - flap * 0.3, gx + 9, gy - flap);
    ctx.stroke();
  }
}

function fishingBoat(ctx, bx, by) {
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.moveTo(bx - 26, by); ctx.lineTo(bx + 26, by); ctx.lineTo(bx + 18, by + 9); ctx.lineTo(bx - 18, by + 9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f7f1e3';
  ctx.fillRect(bx - 26, by - 2, 52, 3);
  ctx.strokeStyle = '#5d4037';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by - 34); ctx.stroke();
  ctx.fillStyle = '#fdfdfd';
  ctx.beginPath();
  ctx.moveTo(bx + 1, by - 32); ctx.lineTo(bx + 20, by - 4); ctx.lineTo(bx + 1, by - 4);
  ctx.closePath();
  ctx.fill();
}

function felucca(ctx, bx, by) {
  ctx.fillStyle = '#7b4a26';
  ctx.beginPath();
  ctx.moveTo(bx - 28, by - 2); ctx.quadraticCurveTo(bx, by + 14, bx + 28, by - 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#4e2f18';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(bx - 2, by); ctx.lineTo(bx + 2, by - 46); ctx.stroke();
  ctx.fillStyle = '#fbf6ea';
  ctx.beginPath();
  ctx.moveTo(bx + 2, by - 46);
  ctx.lineTo(bx + 30, by - 6);
  ctx.lineTo(bx - 22, by - 6);
  ctx.closePath();
  ctx.fill();
}

function cloud(ctx, x, y, s, a) {
  ctx.fillStyle = `rgba(255,255,255,${a})`;
  for (const [dx, dy, r] of [[0, 0, 26], [28, -10, 30], [58, 0, 24], [30, 8, 24], [-22, 6, 18], [80, 8, 16]]) {
    circle(ctx, x + dx * s, y + dy * s, r * s);
    ctx.fill();
  }
}

// ===== العمارات =====
export function drawBuildings(ctx, vr, layout) {
  const th = layout.theme;
  for (const side of ['L', 'R']) {
    ctx.save();
    if (side === 'R') {
      ctx.translate(BUILD.MIRROR, 0);
      ctx.scale(-1, 1);
    }
    building(ctx, layout.sides[side], th.pal[side], th.shops[side], th.id);
    ctx.restore();
  }
  // يافطات المحلات (من غير عكس)
  for (const side of ['L', 'R']) {
    const s = layout.sides[side];
    th.shops[side].forEach((shop, i) => {
      if (!shop.text) return;
      const { x0, w } = shopSlot(s, i);
      const sw = w - 8;
      const lx = x0 + 4;
      const x = side === 'L' ? lx : BUILD.MIRROR - lx - sw;
      shopSign(ctx, x, G - 113, sw, shop.text, shop.color);
    });
  }
  drawTaxi(ctx, th.taxi);
}

function shopSlot(s, i) {
  const x1 = s.F - 6 - i * 156;
  return { x0: x1 - 144, x1, w: 144 };
}

function building(ctx, s, p, shops, mapId) {
  const rnd = seeded(s.seed);
  const left = -800;
  const { F, W0, roofY } = s;

  // الكتلة
  ctx.fillStyle = p.wall;
  ctx.fillRect(left, roofY, F - left, G + 300 - roofY);
  // ملمس خفيف
  ctx.fillStyle = 'rgba(0,0,0,0.035)';
  for (let i = 0; i < 90; i++) {
    ctx.fillRect(left + rnd() * (F - left), roofY + rnd() * (G - roofY), 3 + rnd() * 10, 2);
  }
  const sh = ctx.createLinearGradient(F - 90, 0, F, 0);
  sh.addColorStop(0, 'rgba(0,0,0,0)');
  sh.addColorStop(1, 'rgba(0,0,0,0.08)');
  ctx.fillStyle = sh;
  ctx.fillRect(F - 90, roofY, 90, G - roofY);

  // السطح
  ctx.fillStyle = p.trim;
  ctx.fillRect(left, roofY - 20, F - left - 4, 20);
  ctx.fillStyle = p.dark;
  ctx.fillRect(left, roofY - 22, F - left - 4, 4);
  ctx.fillRect(left, roofY - 2, F - left - 4, 4);
  if (mapId === 'cairo') {
    // زخارف السطح (عمارات وسط البلد)
    ctx.fillStyle = p.trim;
    for (let x = left + 20; x < F - 30; x += 60) {
      rr(ctx, x, roofY - 30, 14, 12, 3);
      ctx.fill();
    }
  }
  ctx.fillStyle = '#2d2d2d';
  rr(ctx, 110, roofY - 70, 44, 50, 6);
  ctx.fill();
  ctx.fillStyle = '#444';
  ctx.fillRect(110, roofY - 58, 44, 4);
  ctx.strokeStyle = '#777';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(240, roofY - 20); ctx.lineTo(240, roofY - 42);
  ctx.stroke();
  ctx.save();
  ctx.translate(240, roofY - 52);
  ctx.rotate(-0.5);
  ctx.fillStyle = '#f1f1f1';
  ellipse(ctx, 0, 0, 16, 9);
  ctx.fill();
  ctx.strokeStyle = '#bbb';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  // كرانيش الأدوار
  const levels = [...s.floors.map(f => f.slabTop), roofY];
  for (const y of levels) {
    ctx.fillStyle = p.trim;
    ctx.fillRect(left, y, F - left, 7);
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(left, y + 7, F - left, 3);
  }

  // شبابيك الواجهة
  for (const f of s.floors) {
    const top = f.openTop + 16;
    for (let cx = W0 - 78; cx > left; cx -= 112) windowUnit(ctx, cx, top, p, rnd, mapId);
  }

  // البلكونات
  for (const f of s.floors) {
    const top = f.openTop, bot = f.slabTop;
    const Wl = f.wall, Fr = F;
    const r = f.arch ? 18 : 4;
    const path = () => {
      ctx.beginPath();
      ctx.moveTo(Wl, bot);
      ctx.lineTo(Wl, top + r);
      ctx.quadraticCurveTo(Wl, top, Wl + r, top);
      ctx.lineTo(Fr - r, top);
      ctx.quadraticCurveTo(Fr, top, Fr, top + r);
      ctx.lineTo(Fr, bot);
      ctx.closePath();
    };
    // جوه
    ctx.fillStyle = p.inside;
    path();
    ctx.fill();
    const g = ctx.createLinearGradient(0, top, 0, bot);
    g.addColorStop(0, 'rgba(0,0,0,0.35)');
    g.addColorStop(0.4, 'rgba(255,220,170,0.08)');
    g.addColorStop(1, 'rgba(255,220,170,0.18)');
    ctx.fillStyle = g;
    path();
    ctx.fill();
    // الباب
    ctx.fillStyle = '#6b3f22';
    rr(ctx, Wl + 10, bot - 90, 46, 90, 4);
    ctx.fill();
    ctx.fillStyle = p.shutter;
    ctx.fillRect(Wl + 13, bot - 86, 19, 84);
    ctx.fillStyle = 'rgba(20,10,5,0.75)';
    ctx.fillRect(Wl + 34, bot - 86, 19, 84);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 1;
    for (let y = bot - 82; y < bot - 4; y += 5) {
      ctx.beginPath(); ctx.moveTo(Wl + 13, y); ctx.lineTo(Wl + 32, y); ctx.stroke();
    }
    // زرعة
    if (f.plant && Wl + 88 < Fr - 6) {
      const px = Wl + 74;
      ctx.fillStyle = '#b5542d';
      ctx.beginPath();
      ctx.moveTo(px - 9, bot - 18); ctx.lineTo(px + 9, bot - 18); ctx.lineTo(px + 6, bot); ctx.lineTo(px - 6, bot);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#3c8d40';
      for (const [dx, dy, rr2] of [[0, -26, 8], [-7, -22, 6], [7, -22, 6], [0, -33, 5]]) {
        circle(ctx, px + dx, bot + dy, rr2); ctx.fill();
      }
    }
    // إطار
    ctx.strokeStyle = p.trim;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(Wl, bot);
    ctx.lineTo(Wl, top + r);
    ctx.quadraticCurveTo(Wl, top, Wl + r, top);
    ctx.lineTo(Fr - r, top);
    ctx.quadraticCurveTo(Fr, top, Fr, top + r);
    ctx.stroke();
    // أرضية البلكونة اللي طالعة لبرا + كوابيل
    if (f.edge > F) {
      ctx.fillStyle = p.trim;
      ctx.fillRect(F - 2, bot, f.edge - F + 2, SLAB);
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(F - 2, bot + SLAB - 4, f.edge - F + 2, 4);
      ctx.fillStyle = p.dark;
      for (const bx of [F + 4, f.edge - 12]) {
        if (bx < F) continue;
        ctx.beginPath();
        ctx.moveTo(bx, bot + SLAB);
        ctx.lineTo(bx + 8, bot + SLAB);
        ctx.lineTo(bx + 2, bot + SLAB + 16);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  // الدور الأرضي
  const gTop = s.floors[0].slabTop;
  ctx.fillStyle = shade(p.wall, -0.08);
  ctx.fillRect(left, gTop + 7, F - left, G - gTop - 7);
  shops.forEach((shop, i) => shopFront(ctx, shopSlot(s, i), shop, p));
}

function shopFront(ctx, slot, shop, p) {
  const { x0, w } = slot;
  if (shop.type === 'door') {
    // مدخل العمارة
    const dx = x0 + w / 2 - 36;
    ctx.fillStyle = p.trim;
    rr(ctx, dx - 6, G - 100, 84, 100, 34);
    ctx.fill();
    ctx.fillStyle = '#5a3520';
    rr(ctx, dx, G - 94, 72, 94, 30);
    ctx.fill();
    ctx.fillStyle = '#7b4a2a';
    ctx.fillRect(dx + 6, G - 80, 28, 78);
    ctx.fillRect(dx + 38, G - 80, 28, 78);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 1;
    ctx.strokeRect(dx + 10, G - 74, 20, 30);
    ctx.strokeRect(dx + 42, G - 74, 20, 30);
    ctx.fillStyle = '#e0b04a';
    circle(ctx, dx + 32, G - 40, 2.5); ctx.fill();
    circle(ctx, dx + 40, G - 40, 2.5); ctx.fill();
    return;
  }
  // الواجهة
  ctx.fillStyle = '#3a2a1e';
  ctx.fillRect(x0, G - 62, w, 62);
  const ix = x0 + 6, iy = G - 56, iw = w - 12, ih = 50;
  ctx.fillStyle = 'rgba(255,232,170,0.6)';
  ctx.fillRect(ix, iy, iw, ih);
  const shelf = (y) => { ctx.fillStyle = '#6d4c41'; ctx.fillRect(ix, y, iw, 3); };
  switch (shop.type) {
    case 'juice':
    case 'koshary': {
      shelf(iy + 30);
      for (let i = 0; i < 7; i++) {
        ctx.fillStyle = shop.type === 'juice' ? '#8bc34a' : '#d9a44a';
        rr(ctx, ix + 6 + i * 18, iy + 14, 10, 16, 2);
        ctx.fill();
      }
      if (shop.type === 'juice') {
        ctx.strokeStyle = '#7a9a3a';
        ctx.lineWidth = 3;
        for (let i = 0; i < 4; i++) {
          ctx.beginPath(); ctx.moveTo(ix + iw - 8 - i * 6, iy + ih); ctx.lineTo(ix + iw - 14 - i * 6, iy + 2); ctx.stroke();
        }
      }
      break;
    }
    case 'pharmacy': {
      ctx.fillStyle = '#eef6f0';
      ctx.fillRect(ix, iy, iw, ih);
      for (const y of [iy + 14, iy + 30, iy + 46]) {
        shelf(y);
        for (let i = 0; i < 9; i++) {
          ctx.fillStyle = ['#e63946', '#1d7fd1', '#2a9d6f', '#f2c230'][(i + y) % 4];
          ctx.fillRect(ix + 5 + i * 14, y - 9, 9, 9);
        }
      }
      // صليب أخضر
      ctx.fillStyle = '#1b9e4b';
      ctx.fillRect(x0 + w - 26, G - 92, 8, 22);
      ctx.fillRect(x0 + w - 33, G - 85, 22, 8);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x0 + w - 26, G - 92, 8, 22);
      break;
    }
    case 'tailor':
    case 'ironing': {
      // أتواب قماش ومانيكان / هدوم متعلقة
      const cols = ['#c0392b', '#2980b9', '#27ae60', '#f39c12', '#8e44ad', '#ecf0f1'];
      if (shop.type === 'tailor') {
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = cols[i];
          ctx.fillRect(ix + 4 + i * 11, iy + 6, 9, ih - 8);
        }
        ctx.fillStyle = '#d7c4a5';
        ellipse(ctx, ix + iw - 22, iy + 22, 10, 14);
        ctx.fill();
        ctx.fillRect(ix + iw - 23, iy + 36, 2, 14);
        circle(ctx, ix + iw - 22, iy + 6, 4);
        ctx.fill();
      } else {
        ctx.strokeStyle = '#555';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(ix, iy + 6); ctx.lineTo(ix + iw, iy + 6); ctx.stroke();
        for (let i = 0; i < 7; i++) {
          ctx.fillStyle = cols[i % cols.length];
          rr(ctx, ix + 4 + i * 18, iy + 8, 14, 26, 3);
          ctx.fill();
        }
        ctx.fillStyle = '#444';
        ctx.beginPath();
        ctx.moveTo(ix + 20, iy + ih - 4); ctx.lineTo(ix + 40, iy + ih - 4); ctx.lineTo(ix + 34, iy + ih - 12); ctx.lineTo(ix + 24, iy + ih - 12);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'foul': {
      // قِدرة فول
      ctx.fillStyle = '#b87333';
      ctx.strokeStyle = '#6d4520';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(ix + 20, iy + 18);
      ctx.quadraticCurveTo(ix + 10, iy + 46, ix + 36, iy + ih);
      ctx.lineTo(ix + 50, iy + ih);
      ctx.quadraticCurveTo(ix + 76, iy + 46, ix + 66, iy + 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(ix + 36, iy + 10, 14, 9);
      shelf(iy + 30);
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = '#c68642';
        circle(ctx, ix + 92 + i * 12, iy + 24, 5);
        ctx.fill();
      }
      break;
    }
    case 'market':
    case 'spice': {
      for (const y of [iy + 16, iy + 32]) {
        shelf(y);
        for (let i = 0; i < 10; i++) {
          ctx.fillStyle = ['#e74c3c', '#f1c40f', '#3498db', '#2ecc71', '#e67e22'][(i * 3 + y) % 5];
          ctx.fillRect(ix + 4 + i * 12.5, y - 11, 9, 11);
        }
      }
      // صناديق قدام
      ctx.fillStyle = '#8d6e3f';
      ctx.fillRect(x0 + 4, G - 14, 40, 14);
      ctx.fillRect(x0 + w - 44, G - 14, 40, 14);
      ctx.fillStyle = shop.type === 'market' ? '#f39c12' : '#c0392b';
      for (let i = 0; i < 5; i++) {
        circle(ctx, x0 + 10 + i * 7, G - 16, 3.8); ctx.fill();
        circle(ctx, x0 + w - 38 + i * 7, G - 16, 3.8); ctx.fill();
      }
      break;
    }
  }
  // تندة
  const aw = { x: x0 - 4, y: G - 86, w: w + 8, h: 22 };
  const n = 10;
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = i % 2 === 0 ? shop.awning : '#fafafa';
    const x = aw.x + (i * aw.w) / n;
    ctx.beginPath();
    ctx.moveTo(x, aw.y);
    ctx.lineTo(x + aw.w / n, aw.y);
    ctx.lineTo(x + aw.w / n + 3, aw.y + aw.h);
    ctx.lineTo(x + 3, aw.y + aw.h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.fillRect(aw.x, aw.y + aw.h, aw.w + 3, 4);
}

function windowUnit(ctx, cx, top, p, rnd, mapId) {
  const w = 54, h = 76;
  const x = cx - w / 2;
  ctx.fillStyle = p.trim;
  ctx.fillRect(x - 6, top - 6, w + 12, h + 10);
  if (mapId === 'cairo') {
    // تاج فوق الشباك
    ctx.beginPath();
    ctx.moveTo(x - 10, top - 6);
    ctx.lineTo(cx, top - 18);
    ctx.lineTo(x + w + 10, top - 6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#2a1f1a';
  ctx.fillRect(x, top, w, h);
  const state = rnd();
  ctx.fillStyle = p.shutter;
  if (state < 0.55) {
    ctx.fillRect(x, top, w / 2 - 1, h);
    ctx.fillRect(x + w / 2 + 1, top, w / 2 - 1, h);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 1.2;
    for (let y = top + 4; y < top + h; y += 5) {
      ctx.beginPath(); ctx.moveTo(x + 2, y); ctx.lineTo(x + w - 2, y); ctx.stroke();
    }
  } else {
    ctx.fillStyle = state > 0.8 ? 'rgba(255,214,140,0.7)' : 'rgba(255,214,140,0.25)';
    ctx.fillRect(x + 2, top + 2, w - 4, h - 4);
    ctx.fillStyle = p.shutter;
    ctx.fillRect(x - 12, top, 9, h);
    ctx.fillRect(x + w + 3, top, 9, h);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.moveTo(x + 2, top + 2);
    ctx.quadraticCurveTo(x + 18, top + 30, x + 6, top + h - 2);
    ctx.lineTo(x + 2, top + h - 2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = shade(p.trim, -0.05);
  ctx.fillRect(x - 9, top + h + 3, w + 18, 6);
  const r2 = rnd();
  if (r2 < 0.3) {
    ctx.fillStyle = '#d9d9d9';
    rr(ctx, x + w - 4, top + h + 12, 36, 22, 3);
    ctx.fill();
    ctx.strokeStyle = '#aaa';
    ctx.lineWidth = 1;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(x + w, top + h + 17 + i * 4); ctx.lineTo(x + w + 28, top + h + 17 + i * 4); ctx.stroke();
    }
  } else if (r2 < 0.6) {
    const ly = top + h + 14;
    ctx.strokeStyle = '#555';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - 10, ly); ctx.quadraticCurveTo(cx, ly + 5, x + w + 10, ly);
    ctx.stroke();
    const colors = ['#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#ffffff', '#8d6e63'];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = colors[Math.floor(rnd() * colors.length)];
      rr(ctx, x - 4 + i * 22, ly + 1 + (i === 1 ? 2 : 0), 15, 16 + rnd() * 8, 2);
      ctx.fill();
    }
  }
}

// يافطة مكتوبة بخط رقعة كأنها مرسومة بالإيد
function shopSign(ctx, x, y, w, text, color) {
  const h = 24;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(-0.012);
  ctx.fillStyle = color;
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.strokeStyle = '#f6e7c6';
  ctx.lineWidth = 2;
  ctx.strokeRect(-w / 2 + 3, -h / 2 + 3, w - 6, h - 6);
  ctx.fillStyle = '#fff6df';
  let fs = 21;
  ctx.font = `bold ${fs}px "Aref Ruqaa", "Rakkas", serif`;
  while (ctx.measureText(text).width > w - 14 && fs > 11) {
    fs -= 1;
    ctx.font = `bold ${fs}px "Aref Ruqaa", "Rakkas", serif`;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = 'rtl';
  ctx.fillText(text, 0, 1);
  ctx.restore();
}

function drawTaxi(ctx, style) {
  const x = 745, y = 800;
  const cairo = style === 'cairo';
  const body = cairo ? '#f4f4f2' : '#f7c600';
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ellipse(ctx, x + 65, G + 2, 72, 6);
  ctx.fill();
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(x + 28, y + 2);
  ctx.lineTo(x + 42, y - 19);
  ctx.lineTo(x + 92, y - 19);
  ctx.lineTo(x + 108, y + 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#bfe6ff';
  ctx.beginPath();
  ctx.moveTo(x + 36, y); ctx.lineTo(x + 46, y - 15); ctx.lineTo(x + 65, y - 15); ctx.lineTo(x + 65, y);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 70, y); ctx.lineTo(x + 70, y - 15); ctx.lineTo(x + 89, y - 15); ctx.lineTo(x + 100, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#111';
  rr(ctx, x + 52, y - 29, 30, 10, 2);
  ctx.fill();
  ctx.fillStyle = cairo ? '#fff' : '#f7c600';
  ctx.font = 'bold 8px "Marhey", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = 'rtl';
  ctx.fillText('تاكسي', x + 67, y - 24);
  ctx.fillStyle = body;
  rr(ctx, x, y, 130, 24, 8);
  ctx.fill();
  if (cairo) {
    // شريط شطرنج
    for (let i = 0; i < 21; i++) {
      for (let j = 0; j < 2; j++) {
        ctx.fillStyle = (i + j) % 2 ? '#111' : '#f4f4f2';
        ctx.fillRect(x + 3 + i * 6, y + 10 + j * 3.5, 6, 3.5);
      }
    }
  } else {
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(x + 2, y + 11, 126, 6);
  }
  ctx.fillStyle = '#fff7c2';
  ctx.fillRect(x + 122, y + 4, 7, 5);
  ctx.fillStyle = '#e53935';
  ctx.fillRect(x + 1, y + 4, 5, 5);
  for (const wx of [x + 27, x + 103]) {
    ctx.fillStyle = '#1b1b1b';
    circle(ctx, wx, y + 24, 11); ctx.fill();
    ctx.fillStyle = '#bbb';
    circle(ctx, wx, y + 24, 4.5); ctx.fill();
  }
}

// ===== الطبقة الأمامية: أسوار البلكونات =====
export function drawForeground(ctx, layout) {
  for (const side of ['L', 'R']) {
    ctx.save();
    if (side === 'R') {
      ctx.translate(BUILD.MIRROR, 0);
      ctx.scale(-1, 1);
    }
    const p = layout.theme.pal[side];
    for (const f of layout.sides[side].floors) {
      railing(ctx, f.wall + 2, f.edge - 2, f.slabTop, f.rail, p);
      ctx.fillStyle = p.trim;
      ctx.fillRect(f.wall - 8, f.slabTop, f.edge - f.wall + 14, 9);
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(f.wall - 8, f.slabTop + 9, f.edge - f.wall + 14, 3);
    }
    ctx.restore();
  }
}

function railing(ctx, x0, x1, st, style, p) {
  const top = st - RAIL;
  if (style === 'stone') {
    // درابزين حجر
    ctx.fillStyle = p.trim;
    ctx.strokeStyle = shade(p.trim, -0.35);
    ctx.lineWidth = 1.2;
    ctx.fillRect(x0, top, x1 - x0, 7);
    ctx.strokeRect(x0, top, x1 - x0, 7);
    for (let x = x0 + 6; x < x1 - 4; x += 13) {
      ctx.beginPath();
      ctx.moveTo(x - 3, top + 7);
      ctx.quadraticCurveTo(x - 6, top + 20, x - 3, st - 4);
      ctx.lineTo(x + 3, st - 4);
      ctx.quadraticCurveTo(x + 6, top + 20, x + 3, top + 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillRect(x0, st - 5, x1 - x0, 5);
    return;
  }
  ctx.fillStyle = '#262626';
  ctx.strokeStyle = '#262626';
  ctx.fillRect(x0, top, x1 - x0, 5);
  ctx.fillRect(x0, st - 6, x1 - x0, 3);
  if (style === 'bars') {
    ctx.lineWidth = 2.6;
    for (let x = x0 + 5; x < x1; x += 8) {
      ctx.beginPath(); ctx.moveTo(x, top + 4); ctx.lineTo(x, st); ctx.stroke();
    }
    ctx.fillRect(x0, top + 18, x1 - x0, 2);
  } else {
    ctx.lineWidth = 2.2;
    for (let x = x0 + 4; x < x1; x += 10) {
      ctx.beginPath(); ctx.moveTo(x, top + 4); ctx.lineTo(x, st); ctx.stroke();
    }
    ctx.lineWidth = 1.6;
    for (let x = x0 + 9; x < x1 - 4; x += 20) {
      circle(ctx, x, top + 16, 4); ctx.stroke();
      circle(ctx, x, top + 26, 4); ctx.stroke();
    }
  }
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fillRect(x0, top, x1 - x0, 1.5);
}
