// خريطة إسكندرية: سما، بحر، قلعة، كورنيش، عمارتين بالبلكونات، تاكسي
import { WORLD, BUILD, slabTop, ROOF_Y } from '../config.js';
import { shade, rr, circle, ellipse, seeded } from './util.js';

const G = WORLD.GROUND;
const HORIZON = 590;
const SEA_BOTTOM = 712;
const CORNICHE_BOTTOM = 738;

const PAL = {
  L: { wall: '#e8c07a', trim: '#f7e4b8', dark: '#b88a45', inside: '#7a5a3a', shutter: '#3f7d5a' },
  R: { wall: '#e3a69c', trim: '#f8d9d2', dark: '#a8675f', inside: '#6e4743', shutter: '#2f6f8f' },
};

export function openingTop(k) {
  return slabTop(k) - BUILD.FH + BUILD.SLAB;
}

// ===== التصادمات =====
export function getColliders() {
  const rects = [];
  for (const side of ['L', 'R']) {
    const A = (x, y, w, h, kind) => {
      const rx = side === 'L' ? x : BUILD.MIRROR - x - w;
      rects.push({ x: rx, y, w, h, side, kind });
    };
    A(-800, ROOF_Y, BUILD.WALL + 800, G + 300 - ROOF_Y, 'wall');
    A(-800, ROOF_Y - 20, BUILD.EDGE + 800 - 6, 20, 'roof');
    A(BUILD.WALL, ROOF_Y, BUILD.EDGE - BUILD.WALL, BUILD.SLAB, 'slab');
    for (let k = 1; k <= BUILD.FLOORS; k++) {
      const st = slabTop(k);
      const h = k === 1 ? G + 300 - st : BUILD.SLAB;
      A(BUILD.WALL, st, BUILD.EDGE - BUILD.WALL, h, k === 1 ? 'ground' : 'slab');
      A(BUILD.EDGE - 7, st - BUILD.RAIL, 7, BUILD.RAIL, 'rail');
    }
  }
  // التاكسي
  rects.push({ x: 745, y: 800, w: 130, h: 30, side: 'N', kind: 'taxi' });
  rects.push({ x: 774, y: 781, w: 74, h: 20, side: 'N', kind: 'taxi' });
  return rects;
}

// ===== الطبقة البعيدة (ثابتة) =====
export function drawFar(ctx, vr) {
  const { x0, y0, x1, y1 } = vr;
  // سما
  const sky = ctx.createLinearGradient(0, Math.min(y0, 0), 0, HORIZON);
  sky.addColorStop(0, '#4eaef0');
  sky.addColorStop(0.55, '#9fd5f6');
  sky.addColorStop(1, '#ffe2b5');
  ctx.fillStyle = sky;
  ctx.fillRect(x0, y0, x1 - x0, HORIZON - y0 + 1);

  // شمس
  const sun = ctx.createRadialGradient(1010, 470, 10, 1010, 470, 150);
  sun.addColorStop(0, 'rgba(255,246,200,1)');
  sun.addColorStop(0.25, 'rgba(255,230,160,0.8)');
  sun.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(850, 320, 320, 270);
  ctx.fillStyle = '#fff4cc';
  circle(ctx, 1010, 470, 36);
  ctx.fill();

  // مدينة بعيدة على الأفق
  const rnd = seeded(7);
  ctx.fillStyle = 'rgba(120,150,180,0.45)';
  for (let x = x0 - 40; x < x1 + 40; x += 22 + rnd() * 30) {
    const h = 8 + rnd() * 26;
    ctx.fillRect(x, HORIZON - h, 18 + rnd() * 20, h);
  }

  // قلعة قايتباي (رسم كرتوني مبسّط)
  drawFort(ctx, 640, HORIZON);

  // البحر
  const sea = ctx.createLinearGradient(0, HORIZON, 0, SEA_BOTTOM);
  sea.addColorStop(0, '#47a9dc');
  sea.addColorStop(1, '#1a6aa3');
  ctx.fillStyle = sea;
  ctx.fillRect(x0, HORIZON, x1 - x0, SEA_BOTTOM - HORIZON);
  // انعكاس الشمس
  ctx.fillStyle = 'rgba(255,240,190,0.35)';
  for (let i = 0; i < 9; i++) {
    const w = 60 - i * 5;
    ctx.fillRect(1010 - w / 2 + (i % 2) * 6, HORIZON + 4 + i * 11, w, 3);
  }

  // الكورنيش
  ctx.fillStyle = '#dccfb4';
  ctx.fillRect(x0, SEA_BOTTOM, x1 - x0, CORNICHE_BOTTOM - SEA_BOTTOM);
  ctx.fillStyle = '#efe6d2';
  ctx.fillRect(x0, SEA_BOTTOM, x1 - x0, 5);
  ctx.strokeStyle = 'rgba(120,100,70,0.35)';
  ctx.lineWidth = 1.5;
  for (let x = Math.floor(x0 / 46) * 46; x < x1; x += 46) {
    ctx.beginPath();
    ctx.moveTo(x, SEA_BOTTOM + 5); ctx.lineTo(x, CORNICHE_BOTTOM);
    ctx.stroke();
  }
  // عواميد نور الكورنيش
  for (let x = 560; x < 1100; x += 135) {
    ctx.strokeStyle = '#3a4250';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, SEA_BOTTOM + 2); ctx.lineTo(x, SEA_BOTTOM - 46);
    ctx.quadraticCurveTo(x, SEA_BOTTOM - 54, x + 9, SEA_BOTTOM - 52);
    ctx.stroke();
    ctx.fillStyle = '#fff3b0';
    ellipse(ctx, x + 11, SEA_BOTTOM - 50, 5, 3);
    ctx.fill();
  }

  // الشارع
  const road = ctx.createLinearGradient(0, CORNICHE_BOTTOM, 0, Math.max(y1, 900));
  road.addColorStop(0, '#6a6f77');
  road.addColorStop(1, '#3f434a');
  ctx.fillStyle = road;
  ctx.fillRect(x0, CORNICHE_BOTTOM, x1 - x0, Math.max(y1, 900) - CORNICHE_BOTTOM + 2);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let x = Math.floor(x0 / 90) * 90; x < x1; x += 90) {
    ctx.fillRect(x, 784, 46, 4);
  }
  // رصيف أبيض وإسود
  for (let x = Math.floor(x0 / 40) * 40; x < x1; x += 40) {
    ctx.fillStyle = (Math.round(x / 40) % 2 === 0) ? '#f2f2f2' : '#222';
    ctx.fillRect(x, G - 2, 40, 12);
  }
  ctx.fillStyle = '#8a8478';
  ctx.fillRect(x0, G + 10, x1 - x0, Math.max(y1, 900) - G);
  ctx.strokeStyle = 'rgba(0,0,0,0.15)';
  ctx.lineWidth = 1;
  for (let x = Math.floor(x0 / 30) * 30; x < x1; x += 30) {
    ctx.beginPath();
    ctx.moveTo(x, G + 10); ctx.lineTo(x - 12, Math.max(y1, 900));
    ctx.stroke();
  }
}

function drawFort(ctx, cx, base) {
  const c = '#d9b98a', d = '#b8966a';
  ctx.fillStyle = '#8fb3a0';
  ctx.beginPath();
  ctx.moveTo(cx - 120, base);
  ctx.quadraticCurveTo(cx, base - 12, cx + 120, base);
  ctx.fill();
  // السور
  ctx.fillStyle = c;
  ctx.fillRect(cx - 95, base - 26, 190, 22);
  for (let x = cx - 95; x < cx + 95; x += 10) ctx.fillRect(x, base - 31, 6, 6);
  // أبراج السور
  for (const tx of [cx - 95, cx + 85]) {
    ctx.fillRect(tx - 4, base - 40, 18, 36);
    ctx.fillStyle = d;
    ctx.fillRect(tx - 6, base - 44, 22, 5);
    ctx.fillStyle = c;
  }
  // البرج الرئيسي
  ctx.fillRect(cx - 34, base - 62, 68, 40);
  ctx.fillStyle = d;
  ctx.fillRect(cx - 38, base - 66, 76, 6);
  for (const tx of [cx - 38, cx + 28]) {
    ctx.fillStyle = c;
    ctx.fillRect(tx, base - 78, 10, 16);
    ctx.fillStyle = d;
    ctx.fillRect(tx - 1, base - 80, 12, 3);
  }
  // المئذنة
  ctx.fillStyle = c;
  ctx.fillRect(cx - 4, base - 92, 8, 30);
  ctx.beginPath();
  ctx.moveTo(cx - 5, base - 92); ctx.lineTo(cx, base - 104); ctx.lineTo(cx + 5, base - 92);
  ctx.fill();
  // شبابيك
  ctx.fillStyle = 'rgba(80,60,40,0.5)';
  for (const wx of [-20, -6, 8]) ctx.fillRect(cx + wx, base - 52, 5, 9);
  ctx.fillRect(cx - 4, base - 18, 8, 14);
}

// ===== حاجات بتتحرك (سحاب، نوارس، موج، مركب) =====
const CLOUDS = [
  { x: 120, y: 190, s: 1.1, v: 9 }, { x: 520, y: 260, s: 0.8, v: 12 },
  { x: 860, y: 175, s: 1.3, v: 7 }, { x: 1250, y: 240, s: 0.9, v: 10 },
  { x: 1500, y: 330, s: 0.7, v: 14 }, { x: 300, y: 380, s: 0.6, v: 16 },
];

export function drawAnimated(ctx, vr, t) {
  const span = vr.x1 - vr.x0 + 400;
  for (const c of CLOUDS) {
    let x = ((c.x + t * c.v - vr.x0 + 200) % span + span) % span + vr.x0 - 200;
    cloud(ctx, x, c.y, c.s);
  }
  // موج
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  const rnd = seeded(31);
  for (let i = 0; i < 26; i++) {
    const bx = 480 + rnd() * 640;
    const by = HORIZON + 10 + rnd() * (SEA_BOTTOM - HORIZON - 20);
    const off = Math.sin(t * 1.2 + i) * 6;
    const w = 8 + rnd() * 14;
    ctx.globalAlpha = 0.4 + 0.4 * Math.sin(t * 2 + i * 1.7) ** 2;
    ctx.beginPath();
    ctx.moveTo(bx + off, by);
    ctx.quadraticCurveTo(bx + off + w / 2, by - 3, bx + off + w, by);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // مركب صيد
  const bx = 900 + Math.sin(t * 0.15) * 60;
  const by = 650 + Math.sin(t * 1.6) * 1.5;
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
  // نوارس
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

function cloud(ctx, x, y, s) {
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  for (const [dx, dy, r] of [[0, 0, 26], [28, -10, 30], [58, 0, 24], [30, 8, 24], [-22, 6, 18], [80, 8, 16]]) {
    circle(ctx, x + dx * s, y + dy * s, r * s);
    ctx.fill();
  }
}

// ===== العمارات (ثابتة) =====
export function drawBuildings(ctx, vr) {
  for (const side of ['L', 'R']) {
    ctx.save();
    if (side === 'R') {
      ctx.translate(BUILD.MIRROR, 0);
      ctx.scale(-1, 1);
    }
    building(ctx, side, PAL[side], side === 'L' ? 11 : 23);
    ctx.restore();
  }
  // يافطات المحلات (من غير عكس)
  shopSign(ctx, 215, 'عصير قصب', '#c0392b');
  shopSign(ctx, BUILD.MIRROR - 215 - 270, 'فول وطعمية', '#1e6f5c');
  drawTaxi(ctx);
}

function building(ctx, side, p, seed) {
  const rnd = seeded(seed);
  const left = -800;
  const W = BUILD.WALL, E = BUILD.EDGE;

  // الكتلة
  ctx.fillStyle = p.wall;
  ctx.fillRect(left, ROOF_Y, E - left, G + 300 - ROOF_Y);
  // ضل خفيف ناحية الشارع
  const sh = ctx.createLinearGradient(W - 80, 0, E, 0);
  sh.addColorStop(0, 'rgba(0,0,0,0)');
  sh.addColorStop(1, 'rgba(0,0,0,0.08)');
  ctx.fillStyle = sh;
  ctx.fillRect(W - 80, ROOF_Y, E - W + 80, G - ROOF_Y);

  // السطح
  ctx.fillStyle = p.trim;
  ctx.fillRect(left, ROOF_Y - 20, E - left - 6, 20);
  ctx.fillStyle = p.dark;
  ctx.fillRect(left, ROOF_Y - 22, E - left - 6, 4);
  ctx.fillRect(left, ROOF_Y - 2, E - left - 6, 4);
  // خزان مية ودش
  ctx.fillStyle = '#2d2d2d';
  rr(ctx, 110, ROOF_Y - 70, 44, 50, 6);
  ctx.fill();
  ctx.fillStyle = '#444';
  ctx.fillRect(110, ROOF_Y - 58, 44, 4);
  ctx.strokeStyle = '#777';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(262, ROOF_Y - 20); ctx.lineTo(262, ROOF_Y - 42);
  ctx.stroke();
  ctx.fillStyle = '#f1f1f1';
  ctx.save();
  ctx.translate(262, ROOF_Y - 52);
  ctx.rotate(-0.5);
  ellipse(ctx, 0, 0, 16, 9);
  ctx.fill();
  ctx.strokeStyle = '#bbb';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  // كرانيش الأدوار
  for (let k = 1; k <= BUILD.FLOORS + 1; k++) {
    const y = k <= BUILD.FLOORS ? slabTop(k) : ROOF_Y;
    ctx.fillStyle = p.trim;
    ctx.fillRect(left, y, W - left, 7);
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(left, y + 7, W - left, 3);
  }

  // شبابيك الواجهة
  for (let k = 1; k <= BUILD.FLOORS; k++) {
    const top = openingTop(k) + 16;
    for (let cx = 290; cx > left; cx -= 112) {
      windowUnit(ctx, cx, top, p, rnd);
    }
  }

  // البلكونات (من جوه)
  for (let k = 1; k <= BUILD.FLOORS; k++) {
    const top = openingTop(k), bot = slabTop(k);
    // جوه البلكونة
    ctx.fillStyle = p.inside;
    ctx.beginPath();
    ctx.moveTo(W, bot);
    ctx.lineTo(W, top + 18);
    ctx.quadraticCurveTo(W, top, W + 18, top);
    ctx.lineTo(E - 18, top);
    ctx.quadraticCurveTo(E, top, E, top + 18);
    ctx.lineTo(E, bot);
    ctx.closePath();
    ctx.fill();
    // نور جوه
    const g = ctx.createLinearGradient(0, top, 0, bot);
    g.addColorStop(0, 'rgba(0,0,0,0.35)');
    g.addColorStop(0.4, 'rgba(255,220,170,0.08)');
    g.addColorStop(1, 'rgba(255,220,170,0.18)');
    ctx.fillStyle = g;
    ctx.fill();
    // باب البلكونة
    ctx.fillStyle = '#6b3f22';
    rr(ctx, W + 12, bot - 90, 46, 90, 4);
    ctx.fill();
    ctx.fillStyle = p.shutter;
    ctx.fillRect(W + 15, bot - 86, 19, 84);
    ctx.fillStyle = 'rgba(20,10,5,0.75)';
    ctx.fillRect(W + 36, bot - 86, 19, 84);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 1;
    for (let y = bot - 82; y < bot - 4; y += 5) {
      ctx.beginPath(); ctx.moveTo(W + 15, y); ctx.lineTo(W + 34, y); ctx.stroke();
    }
    // زرعة
    ctx.fillStyle = '#b5542d';
    ctx.beginPath();
    ctx.moveTo(W + 66, bot - 18); ctx.lineTo(W + 84, bot - 18); ctx.lineTo(W + 81, bot); ctx.lineTo(W + 69, bot);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3c8d40';
    for (const [dx, dy, r] of [[75, -26, 8], [68, -22, 6], [82, -22, 6], [75, -33, 5]]) {
      circle(ctx, W + dx, bot + dy, r); ctx.fill();
    }
    // إطار الفتحة
    ctx.strokeStyle = p.trim;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(W, bot);
    ctx.lineTo(W, top + 18);
    ctx.quadraticCurveTo(W, top, W + 18, top);
    ctx.lineTo(E - 18, top);
    ctx.quadraticCurveTo(E, top, E, top + 18);
    ctx.lineTo(E, bot);
    ctx.stroke();
  }

  // الدور الأرضي
  const gTop = slabTop(1);
  ctx.fillStyle = shade(p.wall, -0.08);
  ctx.fillRect(left, gTop + 7, E - left, G - gTop - 7);
  // مدخل العمارة
  ctx.fillStyle = '#5a3520';
  rr(ctx, 40, G - 92, 70, 92, 30);
  ctx.fill();
  ctx.fillStyle = '#7b4a2a';
  ctx.fillRect(46, G - 80, 28, 78);
  ctx.fillRect(76, G - 80, 28, 78);
  ctx.fillStyle = '#e0b04a';
  circle(ctx, 72, G - 42, 2.5); ctx.fill();
  circle(ctx, 79, G - 42, 2.5); ctx.fill();
  // المحل
  ctx.fillStyle = '#3a2a1e';
  ctx.fillRect(215, G - 72, 270, 72);
  ctx.fillStyle = 'rgba(255,230,160,0.55)';
  ctx.fillRect(225, G - 64, 120, 54);
  // كبايات ورفوف
  ctx.fillStyle = '#8bc34a';
  for (let i = 0; i < 6; i++) {
    rr(ctx, 233 + i * 18, G - 40, 10, 16, 2);
    ctx.fill();
  }
  ctx.fillStyle = '#6d4c41';
  ctx.fillRect(225, G - 24, 120, 4);
  // باب صاج نص مفتوح
  ctx.fillStyle = '#9aa0a6';
  ctx.fillRect(355, G - 72, 125, 40);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  for (let y = G - 70; y < G - 32; y += 5) {
    ctx.beginPath(); ctx.moveTo(355, y); ctx.lineTo(480, y); ctx.stroke();
  }
  // تندة مقلمة
  const aw = { x: 205, y: G - 92, w: 300, h: 24 };
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#e63946' : '#fafafa';
    const x = aw.x + (i * aw.w) / 12;
    ctx.beginPath();
    ctx.moveTo(x, aw.y);
    ctx.lineTo(x + aw.w / 12, aw.y);
    ctx.lineTo(x + aw.w / 12 + 3, aw.y + aw.h);
    ctx.lineTo(x + 3, aw.y + aw.h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.fillRect(aw.x, aw.y + aw.h, aw.w + 3, 4);
}

function windowUnit(ctx, cx, top, p, rnd) {
  const w = 54, h = 76;
  const x = cx - w / 2;
  // إطار
  ctx.fillStyle = p.trim;
  ctx.fillRect(x - 6, top - 6, w + 12, h + 10);
  // جوه
  ctx.fillStyle = '#2a1f1a';
  ctx.fillRect(x, top, w, h);
  const state = rnd();
  ctx.fillStyle = p.shutter;
  if (state < 0.55) {
    // شيش مقفول
    ctx.fillRect(x, top, w / 2 - 1, h);
    ctx.fillRect(x + w / 2 + 1, top, w / 2 - 1, h);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 1.2;
    for (let y = top + 4; y < top + h; y += 5) {
      ctx.beginPath(); ctx.moveTo(x + 2, y); ctx.lineTo(x + w - 2, y); ctx.stroke();
    }
  } else {
    // شيش مفتوح + نور
    ctx.fillStyle = state > 0.8 ? 'rgba(255,214,140,0.7)' : 'rgba(255,214,140,0.25)';
    ctx.fillRect(x + 2, top + 2, w - 4, h - 4);
    ctx.fillStyle = p.shutter;
    ctx.fillRect(x - 12, top, 9, h);
    ctx.fillRect(x + w + 3, top, 9, h);
    // ستارة
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.moveTo(x + 2, top + 2);
    ctx.quadraticCurveTo(x + 18, top + 30, x + 6, top + h - 2);
    ctx.lineTo(x + 2, top + h - 2);
    ctx.closePath();
    ctx.fill();
  }
  // عتبة
  ctx.fillStyle = shade(p.trim, -0.05);
  ctx.fillRect(x - 9, top + h + 3, w + 18, 6);
  const r2 = rnd();
  if (r2 < 0.3) {
    // تكييف
    ctx.fillStyle = '#d9d9d9';
    rr(ctx, x + w - 4, top + h + 12, 36, 22, 3);
    ctx.fill();
    ctx.strokeStyle = '#aaa';
    ctx.lineWidth = 1;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(x + w, top + h + 17 + i * 4); ctx.lineTo(x + w + 28, top + h + 17 + i * 4); ctx.stroke();
    }
  } else if (r2 < 0.6) {
    // حبل غسيل
    const ly = top + h + 14;
    ctx.strokeStyle = '#555';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - 10, ly); ctx.quadraticCurveTo(cx, ly + 5, x + w + 10, ly);
    ctx.stroke();
    const colors = ['#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#ffffff', '#8d6e63'];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = colors[Math.floor(rnd() * colors.length)];
      const px = x - 4 + i * 22;
      rr(ctx, px, ly + 1 + (i === 1 ? 2 : 0), 15, 16 + rnd() * 8, 2);
      ctx.fill();
    }
  }
}

function shopSign(ctx, x, text, color) {
  const y = slabTop(1) + 14, w = 270, h = 26;
  ctx.fillStyle = color;
  rr(ctx, x, y, w, h, 5);
  ctx.fill();
  ctx.strokeStyle = '#fff3';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = '20px Lalezar, "Cairo", Tahoma, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = 'rtl';
  ctx.fillText(text, x + w / 2, y + h / 2 + 2);
  ctx.direction = 'ltr';
}

function drawTaxi(ctx) {
  const x = 745, y = 800;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ellipse(ctx, x + 65, G + 2, 72, 6);
  ctx.fill();
  // الكابينة
  ctx.fillStyle = '#f7c600';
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
  // يافطة تاكسي
  ctx.fillStyle = '#111';
  rr(ctx, x + 52, y - 29, 30, 10, 2);
  ctx.fill();
  ctx.fillStyle = '#f7c600';
  ctx.font = '8px Cairo, Tahoma, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('تاكسي', x + 67, y - 24);
  // الجسم
  ctx.fillStyle = '#f7c600';
  rr(ctx, x, y, 130, 24, 8);
  ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.fillRect(x + 2, y + 11, 126, 6);
  ctx.fillStyle = '#fff7c2';
  ctx.fillRect(x + 122, y + 4, 7, 5);
  ctx.fillStyle = '#e53935';
  ctx.fillRect(x + 1, y + 4, 5, 5);
  // عجل
  for (const wx of [x + 27, x + 103]) {
    ctx.fillStyle = '#1b1b1b';
    circle(ctx, wx, y + 24, 11); ctx.fill();
    ctx.fillStyle = '#bbb';
    circle(ctx, wx, y + 24, 4.5); ctx.fill();
  }
}

// ===== الطبقة الأمامية: أسوار البلكونات =====
export function drawForeground(ctx) {
  for (const side of ['L', 'R']) {
    ctx.save();
    if (side === 'R') {
      ctx.translate(BUILD.MIRROR, 0);
      ctx.scale(-1, 1);
    }
    const p = PAL[side];
    for (let k = 1; k <= BUILD.FLOORS; k++) {
      const st = slabTop(k);
      railing(ctx, BUILD.WALL + 2, BUILD.EDGE - 2, st);
      // حافة الأرضية
      ctx.fillStyle = p.trim;
      ctx.fillRect(BUILD.WALL - 8, st, BUILD.EDGE - BUILD.WALL + 14, 9);
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(BUILD.WALL - 8, st + 9, BUILD.EDGE - BUILD.WALL + 14, 3);
    }
    ctx.restore();
  }
}

function railing(ctx, x0, x1, st) {
  const top = st - BUILD.RAIL;
  ctx.fillStyle = '#262626';
  ctx.strokeStyle = '#262626';
  ctx.fillRect(x0, top, x1 - x0, 5);
  ctx.fillRect(x0, st - 6, x1 - x0, 3);
  ctx.lineWidth = 2.2;
  for (let x = x0 + 4; x < x1; x += 10) {
    ctx.beginPath(); ctx.moveTo(x, top + 4); ctx.lineTo(x, st); ctx.stroke();
  }
  ctx.lineWidth = 1.6;
  for (let x = x0 + 9; x < x1 - 4; x += 20) {
    circle(ctx, x, top + 16, 4); ctx.stroke();
    circle(ctx, x, top + 26, 4); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fillRect(x0, top, x1 - x0, 1.5);
}
