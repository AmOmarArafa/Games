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
