// رسم الأسلحة 2D
import { ellipse, circle, rr, shade } from './util.js';

// o: { lit, t, half: 'top'|'bottom' للبطيخة المكسورة, noWater }
export function drawWeapon(ctx, type, x, y, rot = 0, scale = 1, o = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  switch (type) {
    case 'slipper': slipper(ctx, o.color); break;
    case 'egg': egg(ctx); break;
    case 'bucket': bucket(ctx, o); break;
    case 'watermelon': watermelon(ctx); break;
    case 'melonHalf': melonHalf(ctx); break;
    case 'tnt': tnt(ctx, o); break;
    case 'shell': shell(ctx); break;
    case 'pan': pan(ctx); break;
    case 'toilet': toilet(ctx); break;
    case 'waterBag': waterBag(ctx); break;
    case 'ladle': ladle(ctx); break;
    case 'vase': vase(ctx); break;
    case 'cup': cup(ctx); break;
    case 'brush': brush(ctx); break;
    case 'broom': broom(ctx); break;
  }
  ctx.restore();
}

function slipper(ctx, color = '#1e88e5') {
  const dark = shade(color, -0.5);
  // نعل الشبشب
  ctx.fillStyle = color;
  ctx.strokeStyle = dark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-17, 0);
  ctx.bezierCurveTo(-17, -7, -8, -7.5, 0, -7.5);
  ctx.bezierCurveTo(10, -8.5, 17, -7, 17, 0);
  ctx.bezierCurveTo(17, 7, 10, 8.5, 0, 7.5);
  ctx.bezierCurveTo(-8, 7.5, -17, 7, -17, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // طبقة النعل الداخلية
  ctx.fillStyle = shade(color, 0.3);
  ellipse(ctx, 1, 0, 13, 4.6);
  ctx.fill();
  // السير
  ctx.fillStyle = '#f5f5f5';
  ctx.strokeStyle = dark;
  ctx.lineWidth = 1.6;
  rr(ctx, 1, -9, 8, 18, 3);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.moveTo(5, -8); ctx.lineTo(5, 8);
  ctx.stroke();
}

function egg(ctx) {
  ctx.fillStyle = '#fff6e3';
  ctx.strokeStyle = '#cdb68e';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -11);
  ctx.bezierCurveTo(7, -11, 9, 1, 8.5, 4);
  ctx.bezierCurveTo(8, 9, 4, 11, 0, 11);
  ctx.bezierCurveTo(-4, 11, -8, 9, -8.5, 4);
  ctx.bezierCurveTo(-9, 1, -7, -11, 0, -11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ellipse(ctx, -3, -4, 2, 3.5, 0.3);
  ctx.fill();
}

function shell(ctx) {
  ctx.fillStyle = '#fff6e3';
  ctx.strokeStyle = '#cdb68e';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-7, 0);
  ctx.quadraticCurveTo(-7, 7, 0, 7);
  ctx.quadraticCurveTo(7, 7, 7, 0);
  ctx.lineTo(4, -2); ctx.lineTo(1, 1); ctx.lineTo(-2, -2); ctx.lineTo(-5, 1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function bucket(ctx, o) {
  // يد الجردل
  ctx.strokeStyle = '#8d99ae';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, -12, 14, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();
  // الجسم
  ctx.fillStyle = '#ff7b29';
  ctx.strokeStyle = '#b54708';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-15, -12);
  ctx.lineTo(15, -12);
  ctx.lineTo(11, 13);
  ctx.lineTo(-11, 13);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // حلقات
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-13.5, -3); ctx.lineTo(13.5, -3);
  ctx.moveTo(-12.3, 5); ctx.lineTo(12.3, 5);
  ctx.stroke();
  // لمعة
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.moveTo(-11, -10); ctx.lineTo(-7, -10); ctx.lineTo(-8, 10); ctx.lineTo(-10, 10);
  ctx.closePath();
  ctx.fill();
  // الحافة والمية
  ctx.fillStyle = o.noWater ? '#7a3a10' : '#48cae4';
  ctx.strokeStyle = '#b54708';
  ellipse(ctx, 0, -12, 15, 3.6);
  ctx.fill();
  ctx.stroke();
}

function watermelon(ctx) {
  ctx.fillStyle = '#3a8f4f';
  ctx.strokeStyle = '#1b4332';
  ctx.lineWidth = 2;
  ellipse(ctx, 0, 0, 21, 16);
  ctx.fill();
  ctx.save();
  ellipse(ctx, 0, 0, 21, 16);
  ctx.clip();
  ctx.strokeStyle = '#1e5631';
  ctx.lineWidth = 3.2;
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    const x = i * 6.5;
    ctx.moveTo(x, -17);
    ctx.quadraticCurveTo(x + 3, -8, x - 1, 0);
    ctx.quadraticCurveTo(x - 4, 8, x, 17);
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = '#1b4332';
  ctx.lineWidth = 2;
  ellipse(ctx, 0, 0, 21, 16);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ellipse(ctx, -8, -7, 6, 3, -0.4);
  ctx.fill();
}

function melonHalf(ctx) {
  // نص بطيخة: القشرة تحت واللب الأحمر فوق
  ctx.fillStyle = '#3a8f4f';
  ctx.strokeStyle = '#1b4332';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 20, 15, 0, 0, Math.PI);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f1f7e8';
  ctx.beginPath();
  ctx.ellipse(0, 0, 17, 12, 0, 0, Math.PI);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ef476f';
  ctx.beginPath();
  ctx.ellipse(0, 0, 15, 10, 0, 0, Math.PI);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#222';
  for (const [sx, sy] of [[-8, 3], [-3, 6], [3, 4], [8, 2], [0, 2]]) {
    ellipse(ctx, sx, sy, 1.2, 2, 0.3);
    ctx.fill();
  }
}

function tnt(ctx, o) {
  const t = o.t || 0;
  // الفتيل
  ctx.strokeStyle = '#5c4033';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -13);
  ctx.quadraticCurveTo(5, -20, 2, -24);
  ctx.stroke();
  // 3 أصابع
  const sticks = [-9, 0, 9];
  for (const sx of sticks) {
    ctx.fillStyle = '#d62828';
    ctx.strokeStyle = '#7f1010';
    ctx.lineWidth = 1.6;
    rr(ctx, sx - 4.5, -13, 9, 27, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(sx - 3, -11, 2, 22);
  }
  // الشريط
  ctx.fillStyle = '#f4d58d';
  ctx.strokeStyle = '#7f5a10';
  ctx.lineWidth = 1.4;
  ctx.fillRect(-14, -3, 28, 8);
  ctx.strokeRect(-14, -3, 28, 8);
  ctx.fillStyle = '#222';
  ctx.font = 'bold 7px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TNT', 0, 1.3);
  // الشرارة
  if (o.lit) {
    const k = 0.7 + 0.3 * Math.sin(t * 40);
    ctx.fillStyle = '#ffd60a';
    star(ctx, 2, -25, 6 * k, 2.5 * k, 6);
    ctx.fill();
    ctx.fillStyle = '#ff6d00';
    circle(ctx, 2, -25, 2.2);
    ctx.fill();
  }
}

export function star(ctx, x, y, R, r, n = 5, rot = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = rot + (i * Math.PI) / n;
    const rad = i % 2 === 0 ? R : r;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

const INK = '#1d1b22';

function pan(ctx) {
  // طاسة
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.fillStyle = '#2b2b2f';
  rr(ctx, 9, -2.6, 20, 5.2, 2.5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#5a5f66';
  circle(ctx, -3, 0, 13);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#2f3237';
  circle(ctx, -3, 0, 9.5);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ellipse(ctx, -7, -5, 4, 2, -0.6);
  ctx.fill();
}

function toilet(ctx) {
  // تواليت (قاعدة + صندوق)
  ctx.strokeStyle = '#5c6b73';
  ctx.lineWidth = 1.8;
  ctx.fillStyle = '#ffffff';
  rr(ctx, -18, -20, 13, 24, 3);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-7, -4);
  ctx.lineTo(16, -4);
  ctx.quadraticCurveTo(18, 8, 6, 11);
  ctx.lineTo(4, 18);
  ctx.lineTo(-6, 18);
  ctx.lineTo(-7, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#e6edf0';
  rr(ctx, -8, -7.5, 26, 4, 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#c9d3d8';
  rr(ctx, -16, -23, 9, 3, 1.5);
  ctx.fill();
  ctx.fillStyle = 'rgba(160,180,190,0.35)';
  ellipse(ctx, 4, 1, 7, 3);
  ctx.fill();
}

function waterBag(ctx) {
  // كيس مية
  ctx.fillStyle = 'rgba(120,200,240,0.75)';
  ctx.strokeStyle = '#1c6a91';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.bezierCurveTo(10, -6, 13, 6, 6, 11);
  ctx.quadraticCurveTo(0, 14, -6, 11);
  ctx.bezierCurveTo(-13, 6, -10, -6, 0, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#1c6a91';
  ctx.beginPath();
  ctx.moveTo(-2, -10); ctx.lineTo(2, -10); ctx.lineTo(3.5, -15); ctx.lineTo(-3.5, -15);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ellipse(ctx, -4, -2, 2, 4, 0.3);
  ctx.fill();
}

function ladle(ctx) {
  // مغرفة
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.fillStyle = '#b9c1c7';
  rr(ctx, -2, -2, 26, 4, 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#9aa4ab';
  ctx.beginPath();
  ctx.arc(-8, 0, 8, -Math.PI * 0.5, Math.PI * 0.5, true);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#1d1b22';
  circle(ctx, 21, 0, 1.2);
  ctx.fill();
}

function vase(ctx) {
  // فازة فيها ورد
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.2;
  for (const [x, y, c] of [[-5, -18, '#e63946'], [0, -21, '#ffd166'], [5, -17, '#ef476f']]) {
    ctx.strokeStyle = '#2e7d32';
    ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(x, y); ctx.stroke();
    ctx.fillStyle = c;
    circle(ctx, x, y, 3.2);
    ctx.fill();
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.fillStyle = '#2f6fb0';
  ctx.beginPath();
  ctx.moveTo(-4, -10);
  ctx.lineTo(4, -10);
  ctx.quadraticCurveTo(3, -6, 9, 0);
  ctx.quadraticCurveTo(12, 9, 5, 13);
  ctx.lineTo(-5, 13);
  ctx.quadraticCurveTo(-12, 9, -9, 0);
  ctx.quadraticCurveTo(-3, -6, -4, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#f3efe6';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-8, 3); ctx.quadraticCurveTo(0, 7, 8, 3);
  ctx.stroke();
  ctx.fillStyle = '#f3efe6';
  circle(ctx, 0, 8.5, 1.6);
  ctx.fill();
}

function cup(ctx) {
  // كوباية شاي
  ctx.strokeStyle = '#4b6470';
  ctx.lineWidth = 1.4;
  ctx.fillStyle = 'rgba(200,230,240,0.55)';
  ctx.beginPath();
  ctx.moveTo(-6, -10); ctx.lineTo(6, -10); ctx.lineTo(4.5, 10); ctx.lineTo(-4.5, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(181,101,29,0.85)';
  ctx.beginPath();
  ctx.moveTo(-5.4, -4); ctx.lineTo(5.4, -4); ctx.lineTo(4.4, 9); ctx.lineTo(-4.4, 9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.fillRect(-4, -8, 1.4, 15);
}

function brush(ctx) {
  // فرشة شعر
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.fillStyle = '#a0522d';
  rr(ctx, 4, -2.6, 18, 5.2, 2.6);
  ctx.fill();
  ctx.stroke();
  ellipse(ctx, -5, 0, 10, 7.5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#2b2b2b';
  ellipse(ctx, -5, 0, 7.5, 5.2);
  ctx.fill();
  ctx.fillStyle = '#f1e6d0';
  for (let i = -2; i <= 2; i++) {
    for (let j = -1; j <= 1; j++) {
      circle(ctx, -5 + i * 2.8, j * 2.8, 0.8);
      ctx.fill();
    }
  }
}

function broom(ctx) {
  // مقشة بلدي
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.fillStyle = '#8d5a2b';
  rr(ctx, -6, -2, 42, 4, 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#d4a84b';
  ctx.beginPath();
  ctx.moveTo(-4, -4);
  ctx.lineTo(-24, -11);
  ctx.quadraticCurveTo(-28, 0, -24, 11);
  ctx.lineTo(-4, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(120,80,20,0.6)';
  ctx.lineWidth = 0.9;
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-5, i * 0.9);
    ctx.lineTo(-25, i * 3.2);
    ctx.stroke();
  }
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(-8, -4.5, 3, 9);
}
