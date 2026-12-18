// رسم الشخصيات الكرتونية (ستايل كوميك: راس كبيرة وجسم قصير)
// نقطة الأصل = بين الرجلين على الأرض، والشخصية باصّة يمين (facing = 1)
// الراس بتترسم في إحداثيات محلية نصف قطرها 15 وبعدين بتتكبر
import { shade, rr, circle, ellipse, clamp } from './util.js';
import { drawWeapon, star } from './weapons.js';

const PI = Math.PI;
const INK = '#1d1b22';

// أبعاد الجسم
export const BODY = { hipY: -21, shoulderY: -43, headY: -62, height: 86 };

/**
 * o = {
 *   x, y, color, facing, pose: 'idle'|'aim'|'throw', t, seed,
 *   aimAngle (سالب = لفوق), pull (0..1), weapon,
 *   hp, hitT (0..1), throwT (0..1), stains: {egg, wet}, ko, scale
 * }
 */
export function drawCharacter(ctx, def, o) {
  const f = o.facing || 1;
  const s = o.scale || 1;
  const b = def.build || 1;
  const t = o.t || 0;
  const color = o.color || '#e63946';
  const hs = def.headScale || 1.2;

  ctx.save();
  ctx.translate(o.x || 0, o.y || 0);
  ctx.scale(f * s, s);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ellipse(ctx, 1, 0, 17 * b, 3.5);
  ctx.fill();

  let bob = 0, lean = 0, shakeX = 0;
  if (!o.ko) {
    bob = Math.sin(t * 2.4 + (o.seed || 0)) * 1.1;
    if (o.hitT > 0) {
      shakeX = Math.sin(t * 70) * 3 * o.hitT;
      lean = -0.22 * o.hitT;
    } else if (o.pose === 'throw') {
      lean = 0.14 * Math.sin(clamp(o.throwT, 0, 1) * PI);
    } else if (o.pose === 'aim') {
      lean = -0.07 * (o.pull || 0);
    } else if (o.pose === 'dance') {
      lean = Math.sin(t * 4.5 + (o.seed || 0)) * 0.16;
    }
  }
  const jump = o.pose === 'dance' && !o.ko ? -Math.abs(Math.sin(t * 8 + (o.seed || 0))) * 6 : 0;
  ctx.translate(shakeX, jump);
  ctx.rotate(lean);

  const shY = BODY.shoulderY + bob * 0.5;
  const hipY = BODY.hipY;
  const headX = 1.5, headY = BODY.headY + bob;
  const expr = o.ko ? 'ko' : o.hitT > 0 ? 'hurt' : o.pose === 'aim' ? 'aim'
    : (o.hp ?? 100) < 35 ? 'worried' : 'happy';
  const idleStyle = o.pose === 'idle' && !(o.hitT > 0) && !o.ko ? (def.idle || 'swing') : 'swing';
  const swing = Math.sin(t * 2.4 + (o.seed || 0)) * 2;
  const outfit = def.outfit || (def.body === 'f' ? 'dress' : 'tshirt');
  const top = outfit === 'puffer' ? color : color;
  const longSleeve = outfit !== 'tshirt';

  // كابيشون الجاكيت (ورا الرقبة)
  if (def.extras?.hood) {
    ctx.fillStyle = shade(color, -0.12);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    rr(ctx, -17, shY - 11, 18, 14, 7);
    ctx.fill();
    ctx.stroke();
  }

  // ===== الإيد الخلفية =====
  let back;
  if (o.pose === 'dance') back = { x: -15, y: shY - 20 + Math.sin(t * 8) * 4 };
  else if (o.pose === 'aim') back = { x: -1, y: -27 };
  else if (idleStyle === 'pockets') back = { x: -6 * b, y: hipY + 2 };
  else if (idleStyle === 'shy') back = { x: 5, y: hipY + 1 };
  else if (idleStyle === 'folded') back = { x: 11, y: hipY - 7 };
  else if (idleStyle === 'phone') back = { x: -25, y: shY - 6 + Math.sin(t * 1.5) * 1.5 };
  else back = { x: -9 + swing, y: -22 + bob * 0.4 };
  drawArm(ctx, -6 * b, shY + 2, back.x, back.y, shade(top, -0.25), shade(def.skin, -0.12), longSleeve, idleStyle === 'pockets');

  // شنطة (ورا)
  if (def.extras?.bag) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-8, shY + 4); ctx.lineTo(-12, hipY + 3);
    ctx.stroke();
    ctx.fillStyle = '#26232b';
    rr(ctx, -19, hipY + 1, 12, 10, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    for (let i = 0; i < 3; i++) ctx.fillRect(-17 + i * 3.5, hipY + 4, 1.5, 1.5);
  }

  // ===== الرجلين والجسم =====
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  if (outfit === 'dress') {
    shoes(ctx, def, -4, 7);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-10 * b, shY - 2);
    ctx.quadraticCurveTo(0, shY - 5, 11 * b, shY - 2);
    ctx.quadraticCurveTo(13 * b, -22, 16 * b, -4);
    ctx.quadraticCurveTo(0, -1, -15 * b, -4);
    ctx.quadraticCurveTo(-13 * b, -22, -10 * b, shY - 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = shade(color, -0.22);
    rr(ctx, -11 * b, hipY - 6 + bob * 0.3, 22 * b, 4, 2);
    ctx.fill();
    // ضل كوميك
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.beginPath();
    ctx.moveTo(-10 * b, shY - 1);
    ctx.quadraticCurveTo(-13 * b, -22, -15 * b, -5);
    ctx.lineTo(-8 * b, -4);
    ctx.quadraticCurveTo(-7 * b, -22, -5 * b, shY - 2);
    ctx.closePath();
    ctx.fill();
  } else if (outfit === 'sweater') {
    // جيبة طويلة
    shoes(ctx, def, -4, 7);
    ctx.fillStyle = def.skirt || '#3b3a44';
    ctx.beginPath();
    ctx.moveTo(-12 * b, hipY - 3);
    ctx.lineTo(12 * b, hipY - 3);
    ctx.quadraticCurveTo(14 * b, -12, 16 * b, -4);
    ctx.quadraticCurveTo(0, -1, -15 * b, -4);
    ctx.quadraticCurveTo(-13 * b, -12, -12 * b, hipY - 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // بلوفر تريكو بلون الفريق
    ctx.fillStyle = color;
    rr(ctx, -13.5 * b, shY - 3, 27 * b, hipY - shY + 6, 8 * b);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.13)';
    rr(ctx, -13.5 * b, shY - 3, 8 * b, hipY - shY + 6, 7 * b);
    ctx.fill();
    ctx.strokeStyle = shade(color, -0.3);
    ctx.lineWidth = 1;
    for (let x = -9; x <= 11; x += 5) {
      ctx.beginPath();
      for (let y = shY + 1, i = 0; y < hipY + 1; y += 3, i++) {
        const xx = x + (i % 2 ? 1.2 : -1.2);
        if (i === 0) ctx.moveTo(xx, y); else ctx.lineTo(xx, y);
      }
      ctx.stroke();
    }
    ctx.fillStyle = shade(color, -0.2);
    rr(ctx, -13 * b, hipY - 1, 26 * b, 4, 2);
    ctx.fill();
  } else {
    // بنطلون
    const pw = def.body === 'f' ? 11 : 10;
    if (def.shorts) {
      // رجلين ببشرة + شورت لحد الركبة
      ctx.fillStyle = def.skin;
      rr(ctx, -8.5, hipY + 4, 7.5, 16, 3); ctx.fill(); ctx.stroke();
      rr(ctx, 2.5, hipY + 4, 7.5, 16, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = def.pants;
      rr(ctx, -10.5, hipY - 2, pw + 1, 13, 3); ctx.fill(); ctx.stroke();
      rr(ctx, 0.5, hipY - 2, pw + 1, 13, 3); ctx.fill(); ctx.stroke();
      if (def.extras?.shortsMark) {
        ctx.fillStyle = def.extras.shortsMark;
        ctx.fillRect(4, hipY + 5, 5, 3);
      }
    } else {
      ctx.fillStyle = def.pants;
      rr(ctx, -10, hipY - 2, pw, 21, 4); ctx.fill(); ctx.stroke();
      rr(ctx, 1, hipY - 2, pw, 21, 4); ctx.fill(); ctx.stroke();
      if (def.extras?.ripped) {
        ctx.fillStyle = shade(def.pants, 0.3);
        ctx.fillRect(-8, -11, 6, 1.6);
        ctx.fillRect(3, -9, 6, 1.6);
        ctx.fillStyle = shade(def.skin, -0.2);
        ctx.fillRect(-7, -10, 4, 1);
        ctx.fillRect(4, -8, 4, 1);
      }
    }
    if (def.extras?.cuffs) {
      ctx.fillStyle = shade(def.pants, 0.25);
      rr(ctx, -10.5, -6, pw + 1, 4, 1.5); ctx.fill(); ctx.stroke();
      rr(ctx, 0.5, -6, pw + 1, 4, 1.5); ctx.fill(); ctx.stroke();
    }
    if (!def.shorts) {
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-5, hipY + 4); ctx.lineTo(-5, -4);
      ctx.moveTo(6, hipY + 4); ctx.lineTo(6, -4);
      ctx.stroke();
    }
    shoes(ctx, def, -3, 8);

    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    if (outfit === 'puffer') {
      // جاكيت منفوخ بلون الفريق
      ctx.fillStyle = color;
      rr(ctx, -14 * b, shY - 4, 29 * b, hipY - shY + 9, 9 * b);
      ctx.fill();
      ctx.stroke();
      // ضل
      ctx.fillStyle = 'rgba(0,0,0,0.13)';
      rr(ctx, -14 * b, shY - 4, 9 * b, hipY - shY + 9, 8 * b);
      ctx.fill();
      // خطوط التبطين
      ctx.strokeStyle = shade(color, -0.3);
      ctx.lineWidth = 1.3;
      for (let i = 1; i <= 2; i++) {
        const yy = shY - 4 + (hipY - shY + 9) * (i / 3);
        ctx.beginPath();
        ctx.moveTo(-13 * b, yy); ctx.quadraticCurveTo(0, yy + 2, 14 * b, yy);
        ctx.stroke();
      }
      if (def.extras?.openJacket) {
        // جاكيت مفتوح: السويتشيرت باين في النص
        ctx.fillStyle = def.inner || '#999';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(-1, shY - 4);
        ctx.quadraticCurveTo(4, shY - 1, 9, shY - 4);
        ctx.lineTo(10, hipY + 4);
        ctx.lineTo(-2, hipY + 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = 'rgba(40,40,40,0.8)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(0, shY + 9);
        ctx.quadraticCurveTo(2, shY + 6, 3, shY + 9);
        ctx.quadraticCurveTo(4.5, shY + 5, 5.5, shY + 9);
        ctx.quadraticCurveTo(7, shY + 5, 8, shY + 9);
        ctx.stroke();
      } else {
        // سوستة
        ctx.strokeStyle = shade(color, -0.45);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(4, shY); ctx.lineTo(4, hipY + 4);
        ctx.stroke();
        // اللي تحت الجاكيت
        ctx.fillStyle = def.inner || '#222';
        ctx.beginPath();
        ctx.moveTo(-1, shY - 4); ctx.lineTo(4, shY + 4); ctx.lineTo(9, shY - 4);
        ctx.closePath();
        ctx.fill();
      }
      // جيب
      ctx.strokeStyle = shade(color, -0.35);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(10, hipY - 3); ctx.lineTo(13 * b, hipY - 3);
      ctx.stroke();
      if (def.extras?.necklace) {
        ctx.strokeStyle = '#3b2a22';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(0, shY - 4); ctx.quadraticCurveTo(4, shY + 3, 8, shY - 4);
        ctx.stroke();
        ctx.fillStyle = '#d4a017';
        circle(ctx, 4, shY + 2, 1.2); ctx.fill();
      }
      // ياقة عالية
      if (def.extras?.highCollar) {
        ctx.fillStyle = shade(color, 0.08);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-6, shY - 2);
        ctx.lineTo(-5, shY - 9);
        ctx.lineTo(3, shY - 7);
        ctx.lineTo(4, shY + 1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(12, shY - 2);
        ctx.lineTo(11, shY - 9);
        ctx.lineTo(5, shY - 7);
        ctx.lineTo(4, shY + 1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else if (outfit === 'suit') {
      // بدلة بلون الفريق + قميص أبيض وكرافتة
      ctx.fillStyle = color;
      rr(ctx, -13.5 * b, shY - 3, 27 * b, hipY - shY + 8, 7 * b);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(0,0,0,0.14)';
      rr(ctx, -13.5 * b, shY - 3, 8 * b, hipY - shY + 8, 6 * b);
      ctx.fill();
      ctx.fillStyle = '#f7f7f2';
      ctx.beginPath();
      ctx.moveTo(-1.5, shY - 4); ctx.lineTo(4, shY + 12); ctx.lineTo(9.5, shY - 4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.1;
      ctx.stroke();
      // كرافتة
      ctx.fillStyle = def.extras?.tie || '#5aa9e6';
      ctx.beginPath();
      ctx.moveTo(2.6, shY - 2); ctx.lineTo(5.4, shY - 2); ctx.lineTo(6, shY + 9);
      ctx.lineTo(4, shY + 12); ctx.lineTo(2, shY + 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // ياقة البدلة
      ctx.fillStyle = shade(color, -0.25);
      ctx.beginPath();
      ctx.moveTo(-2.5, shY - 4); ctx.lineTo(2.5, shY + 11); ctx.lineTo(-1, shY + 2);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(10.5, shY - 4); ctx.lineTo(5.5, shY + 11); ctx.lineTo(9, shY + 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = INK;
      circle(ctx, 4, hipY - 1, 1.2);
      ctx.fill();
    } else {
      // تيشيرت
      ctx.fillStyle = color;
      rr(ctx, -13 * b, shY - 3, 26 * b, hipY - shY + 6, 7 * b);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      rr(ctx, -13 * b, shY - 3, 8 * b, hipY - shY + 6, 6 * b);
      ctx.fill();
      ctx.fillStyle = shade(color, -0.28);
      ctx.beginPath();
      if (def.extras?.print) {
        // ياقة مدوّرة
        ctx.ellipse(3.5, shY - 2.5, 6, 2.6, 0, 0, PI);
      } else {
        ctx.moveTo(-2, shY - 3); ctx.lineTo(4, shY + 3); ctx.lineTo(9, shY - 3);
        ctx.closePath();
      }
      ctx.fill();
      drawPrint(ctx, def.extras?.print, color, shY);
      if (def.extras?.chain) {
        ctx.strokeStyle = '#d9d9d9';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(-1, shY - 3); ctx.quadraticCurveTo(4, shY + 2.5, 9, shY - 3);
        ctx.stroke();
      }
    }
  }

  const wet = o.stains?.wet || 0;
  if (wet > 0) {
    ctx.fillStyle = `rgba(0,60,120,${0.22 * wet})`;
    rr(ctx, -14 * b, shY - 4, 29 * b, hipY - shY + 9, 8);
    ctx.fill();
  }

  // سكارف
  if (def.extras?.scarf) {
    const sc = def.extras.scarf;
    ctx.fillStyle = sc;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    rr(ctx, 1, shY - 2, 8, 25, 3.5); ctx.fill(); ctx.stroke();
    rr(ctx, 7.5, shY - 1, 7, 21, 3.5); ctx.fill(); ctx.stroke();
    rr(ctx, -13, shY - 8, 27, 11, 5.5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(120,100,80,0.35)';
    for (let i = 0; i < 14; i++) {
      const px = -10 + ((i * 7.3) % 23);
      const py = shY - 6 + ((i * 3.7) % 8);
      ctx.fillRect(px, py, 1.3, 1.3);
    }
    for (let i = 0; i < 6; i++) ctx.fillRect(3 + (i % 2) * 3, shY + 4 + i * 3, 1.3, 1.3);
  }

  // ===== الراس =====
  ctx.save();
  ctx.translate(headX, headY);
  if (def.headTilt && o.pose === 'idle' && !(o.hitT > 0) && !o.ko) {
    ctx.rotate(def.headTilt + Math.sin(t * 1.3 + (o.seed || 0)) * 0.03);
  } else if (o.pose === 'dance' && !o.ko) {
    ctx.rotate(Math.sin(t * 9 + (o.seed || 0)) * 0.12);
  }
  ctx.scale(hs, hs);
  drawHead(ctx, def, expr, o, t);
  ctx.restore();

  // ===== الإيد الأمامية =====
  const sx = 6 * b, sy = shY + 2;
  const a = o.aimAngle || 0;
  let hand, showWeapon = false, peace = false, pocket = false;
  if (o.pose === 'dance') {
    hand = { x: sx + 11, y: sy - 22 + Math.cos(t * 8) * 4 };
  } else if (o.pose === 'aim') {
    const len = 12 + 7 * (o.pull || 0);
    hand = { x: sx - Math.cos(a) * len, y: sy - Math.sin(a) * len - 5 };
    showWeapon = !!o.weapon;
  } else if (o.pose === 'throw') {
    const k = clamp(o.throwT, 0, 1);
    const sweep = k < 0.4 ? k / 0.4 : 1;
    const ang = a + PI * (1 - sweep);
    hand = { x: sx + Math.cos(ang) * 18, y: sy + Math.sin(ang) * 18 };
  } else if (o.hitT > 0) {
    hand = { x: sx + 10, y: sy - 12 };
  } else if (idleStyle === 'peace') {
    hand = { x: sx + 17, y: sy - 12 + Math.sin(t * 2) * 1 };
    peace = true;
  } else if (idleStyle === 'pockets') {
    hand = { x: 9 * b, y: hipY + 1 };
    pocket = true;
  } else if (idleStyle === 'shy') {
    hand = { x: 9, y: hipY };
  } else if (idleStyle === 'folded') {
    hand = { x: 2, y: hipY - 6 };
  } else if (idleStyle === 'phone') {
    hand = { x: 12, y: shY + 9 };
  } else {
    hand = { x: 10 - swing, y: -22 + bob * 0.4 };
  }
  drawArm(ctx, sx, sy, hand.x, hand.y, top, def.skin, longSleeve, pocket);
  if (def.extras?.watch && !pocket) {
    const dx = hand.x - sx, dy = hand.y - sy, l = Math.hypot(dx, dy) || 1;
    ctx.fillStyle = '#111';
    circle(ctx, hand.x - dx / l * 4.5, hand.y - dy / l * 4.5, 2.6);
    ctx.fill();
    if (typeof def.extras.watch === 'string') {
      ctx.fillStyle = def.extras.watch;
      circle(ctx, hand.x - dx / l * 4.5, hand.y - dy / l * 4.5, 1.5);
      ctx.fill();
    }
  }
  if (idleStyle === 'phone' && o.pose === 'idle' && !(o.hitT > 0)) {
    // موبايل في الإيد
    ctx.fillStyle = '#5b5148';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.save();
    ctx.translate(hand.x + 1, hand.y - 4);
    ctx.rotate(0.15);
    rr(ctx, -3, -5, 6.5, 10, 1.6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#222';
    ctx.fillRect(-1.6, -3.6, 2.4, 2.4);
    ctx.restore();
    ctx.fillStyle = def.skin;
    circle(ctx, hand.x, hand.y, 3.6);
    ctx.fill();
    ctx.stroke();
  }
  if (peace) {
    ctx.strokeStyle = def.skin;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(hand.x, hand.y - 1); ctx.lineTo(hand.x - 1.5, hand.y - 9);
    ctx.moveTo(hand.x + 1, hand.y - 1); ctx.lineTo(hand.x + 4, hand.y - 8.5);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
  if (showWeapon) {
    drawWeapon(ctx, o.weapon, hand.x - Math.cos(a) * 5, hand.y - Math.sin(a) * 5, a + 0.4, 0.8, { lit: o.weapon === 'tnt', t, color: o.weaponColor });
    ctx.fillStyle = def.skin;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    circle(ctx, hand.x, hand.y, 4.2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawPrint(ctx, type, color, shY) {
  if (!type) return;
  const light = color.toLowerCase() === '#f1f1f1' || color.toLowerCase() === '#f2c230';
  const ink = light ? 'rgba(30,30,30,0.85)' : 'rgba(255,255,255,0.85)';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1;
  ctx.beginPath();
  const y = shY + 5;
  ctx.moveTo(-3, y);
  ctx.quadraticCurveTo(-1.5, y - 3, 0, y);
  ctx.quadraticCurveTo(1.5, y - 3, 3, y);
  ctx.quadraticCurveTo(4.5, y - 3, 6, y);
  ctx.quadraticCurveTo(7.5, y - 3, 9, y);
  ctx.stroke();
  if (type === 'bow') {
    ctx.fillStyle = '#f2a7d0';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(3, y + 6);
    ctx.lineTo(-2, y + 3); ctx.lineTo(-2, y + 9);
    ctx.closePath();
    ctx.moveTo(3, y + 6);
    ctx.lineTo(8, y + 3); ctx.lineTo(8, y + 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d96fae';
    circle(ctx, 3, y + 6, 1.4);
    ctx.fill();
  }
}

function shoes(ctx, def, x1, x2) {
  ctx.fillStyle = def.shoes;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  if (def.extras?.slides) {
    for (const x of [x1, x2]) {
      rr(ctx, x - 6, -5, 15, 5, 2.5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = shade(def.shoes, 0.15);
      rr(ctx, x - 3, -7, 9, 4, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = def.shoes;
    }
    return;
  }
  for (const x of [x1, x2]) {
    ctx.beginPath();
    ctx.moveTo(x - 6, -1);
    ctx.quadraticCurveTo(x - 6, -7, x, -7);
    ctx.quadraticCurveTo(x + 8, -6, x + 8, -1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (def.extras?.sneakers) {
      ctx.strokeStyle = '#222';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x - 1, -6); ctx.lineTo(x + 1, -2);
      ctx.moveTo(x + 2, -6); ctx.lineTo(x + 4, -2);
      ctx.moveTo(x + 5, -5.5); ctx.lineTo(x + 6.5, -2);
      ctx.stroke();
      ctx.fillStyle = '#ddd';
      ctx.fillRect(x - 6, -2, 14, 1.4);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
    }
  }
}

function drawArm(ctx, sx, sy, hx, hy, sleeve, skin, longSleeve, hideHand = false) {
  const mx = (sx + hx) / 2, my = (sy + hy) / 2;
  const dx = hx - sx, dy = hy - sy;
  const len = Math.hypot(dx, dy) || 1;
  const ex = mx - (dy / len) * 3, ey = my + (dx / len) * 3;
  ctx.lineCap = 'round';
  // حدود الكوميك
  ctx.strokeStyle = INK;
  ctx.lineWidth = 10.5;
  ctx.beginPath();
  ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.lineTo(hx, hy);
  ctx.stroke();
  ctx.strokeStyle = sleeve;
  ctx.lineWidth = 7.5;
  ctx.beginPath();
  ctx.moveTo(sx, sy); ctx.lineTo(ex, ey);
  ctx.stroke();
  ctx.strokeStyle = longSleeve ? sleeve : skin;
  ctx.beginPath();
  ctx.moveTo(ex, ey); ctx.lineTo(hx, hy);
  ctx.stroke();
  if (!hideHand) {
    ctx.fillStyle = skin;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    circle(ctx, hx, hy, 4.2);
    ctx.fill();
    ctx.stroke();
  }
}

// ===== الراس (إحداثيات محلية: المركز 0,0 ونص القطر 15) =====
function drawHead(ctx, def, expr, o, t) {
  const R = 15;
  const h = def.hair;
  const hijab = h.style === 'hijab';

  hairBack(ctx, def, R, t);

  if (hijab) {
    // الطرحة
    ctx.fillStyle = h.color;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(-0.5, -0.5, R + 3.2, PI * 0.62, PI * 2.12);
    ctx.quadraticCurveTo(15, 16, 9, 19);
    ctx.lineTo(-14, 19);
    ctx.quadraticCurveTo(-20, 12, -17, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // الوش
    ctx.fillStyle = def.skin;
    ellipse(ctx, 3.5, 1.5, 11.2, 13.4);
    ctx.fill();
    ctx.strokeStyle = shade(h.color, 0.25);
    ctx.lineWidth = 1.6;
    ellipse(ctx, 3.5, 1.5, 11.6, 13.8);
    ctx.stroke();
    // طيّة
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(-1, 0, R, PI * 0.8, PI * 1.25);
    ctx.stroke();
    // خصلة شعر
    ctx.strokeStyle = '#2a1a12';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-3, -10); ctx.quadraticCurveTo(-5, -5, -3, -1);
    ctx.stroke();
    // حلق لولي
    if (def.extras?.pearl) {
      ctx.fillStyle = '#f7f3ea';
      ctx.strokeStyle = '#b9b2a2';
      ctx.lineWidth = 0.8;
      circle(ctx, -6.5, 6.5, 1.8);
      ctx.fill();
      ctx.stroke();
    }
  } else {
    // ودن
    ctx.fillStyle = shade(def.skin, -0.06);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    circle(ctx, -9, 1, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = def.skin;
    ctx.lineWidth = 1.8;
    ellipse(ctx, 0, 0.6, R - 0.3, R + 0.9);
    ctx.fill();
    ctx.stroke();

  }

  // مناخير
  ctx.fillStyle = shade(def.skin, -0.05);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(R - 1.6, 2.5, 3.2, -PI * 0.55, PI * 0.6);
  ctx.fill();
  ctx.stroke();
  if (def.extras?.blush) {
    ctx.fillStyle = 'rgba(255,95,95,0.38)';
    ellipse(ctx, 9, 5.5, 4.2, 2.6);
    ctx.fill();
    ellipse(ctx, -1.5, 5.5, 2.6, 2.2);
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(255,95,95,0.24)';
    ellipse(ctx, 9, 5.5, 3.8, 2.3);
    ctx.fill();
  }

  if (def.extras?.stubble) {
    ctx.strokeStyle = 'rgba(40,20,10,0.13)';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(2, 1, R - 3, PI * 0.12, PI * 0.82);
    ctx.stroke();
  }

  if (def.extras?.beard) {
    // دقن قصيرة كاملة
    const bc = def.extras.beard;
    ctx.fillStyle = bc;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    if (def.extras.beardThin) {
      ctx.moveTo(-8, 3);
      ctx.quadraticCurveTo(-7, 12, 0, 15.5);
      ctx.quadraticCurveTo(6, 18, 12, 13);
      ctx.quadraticCurveTo(14.8, 10, 14.6, 7);
      ctx.quadraticCurveTo(13.5, 10, 11.5, 11.8);
      ctx.quadraticCurveTo(7, 14.5, 2, 13);
      ctx.quadraticCurveTo(-3.5, 10.5, -8, 3);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(9.2, 4.4, 4.8, 1.3, -0.08, 0, PI * 2);
      ctx.fill();
      ctx.beginPath();
    } else {
    ctx.moveTo(-8, 3);
    ctx.quadraticCurveTo(-7, 12, 0, 16);
    ctx.quadraticCurveTo(6, 19, 12, 13.5);
    ctx.quadraticCurveTo(15, 10.5, 14.8, 6.5);
    ctx.quadraticCurveTo(13, 8, 12.5, 9.5);
    ctx.quadraticCurveTo(9.5, 12.5, 5, 11.5);
    ctx.quadraticCurveTo(1, 10.5, -1, 8.5);
    ctx.quadraticCurveTo(-4, 6, -8, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // شنب
    ctx.beginPath();
    ctx.ellipse(9, 4.6, 5.4, 1.9, -0.08, 0, PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    for (let i = 0; i < 6; i++) ctx.fillRect(-3 + i * 2.6, 11 + (i % 2) * 2, 0.9, 0.9);
    }
  }

  face(ctx, def, expr);
  hairFront(ctx, def, R, t);

  if (def.extras?.glasses) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.7;
    circle(ctx, 3.5, -2, 4.6); ctx.stroke();
    circle(ctx, 11.8, -2, 4.1); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(8, -2.5); ctx.lineTo(7.8, -2.5);
    ctx.moveTo(-1.1, -2.5); ctx.lineTo(-8, -1);
    ctx.stroke();
  }
  if (def.extras?.clearGlasses) {
    // نضارة شفافة كبيرة
    const gc = def.extras.clearGlasses;
    ctx.fillStyle = 'rgba(255,228,222,0.22)';
    ctx.strokeStyle = gc;
    ctx.lineWidth = 1.7;
    circle(ctx, 4, -2, 5.6); ctx.fill(); ctx.stroke();
    circle(ctx, 12.6, -2, 5); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = shade(gc, -0.25);
    ctx.lineWidth = 0.7;
    circle(ctx, 4, -2, 6.4); ctx.stroke();
    ctx.strokeStyle = gc;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(9.5, -3); ctx.lineTo(7.7, -3);
    ctx.moveTo(-1.6, -2.5); ctx.lineTo(-8.5, -0.5);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ellipse(ctx, 2, -5, 1.6, 0.8, -0.5);
    ctx.fill();
  }
  if (def.extras?.sunglassesTop) {
    // نضارة شمس فوق الراس
    const y0 = hijab ? -15.5 : -14.5;
    ctx.fillStyle = '#17171c';
    ctx.strokeStyle = def.extras.sunglassesTop;
    ctx.lineWidth = 1.2;
    rr(ctx, -1, y0 - 3.2, 7.5, 5, 2.2); ctx.fill(); ctx.stroke();
    rr(ctx, 8, y0 - 2.6, 7, 4.6, 2.2); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(6.5, y0 - 1); ctx.lineTo(8, y0 - 0.6);
    ctx.moveTo(-1, y0 - 1); ctx.lineTo(-9, y0 + 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(0.5, y0 - 2.2, 2, 1.2);
    ctx.fillRect(9.5, y0 - 1.6, 2, 1.2);
  }

  // إصابات
  const hp = o.hp ?? 100;
  if (!o.ko && hp < 60) {
    ctx.save();
    ctx.translate(6, 6);
    ctx.rotate(0.5);
    ctx.fillStyle = '#f1c27d';
    rr(ctx, -5, -2, 10, 4, 1.5); ctx.fill();
    ctx.fillStyle = '#d9a35c';
    ctx.fillRect(-1.5, -2, 3, 4);
    ctx.restore();
  }
  if (!o.ko && hp < 30) {
    if (!hijab) {
      ctx.strokeStyle = '#fafafa';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.arc(0, 0, R + 0.5, PI * 1.12, PI * 1.9);
      ctx.stroke();
      ctx.fillStyle = '#e63946';
      circle(ctx, 7, -R + 1.5, 1.7);
      ctx.fill();
    }
    for (let i = 0; i < 3; i++) {
      const a = t * 3 + (i * PI * 2) / 3;
      ctx.fillStyle = '#ffd60a';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.8;
      star(ctx, Math.cos(a) * 14, -R - 7 + Math.sin(a) * 3, 3.2, 1.4);
      ctx.fill();
      ctx.stroke();
    }
  }

  const egg = o.stains?.egg || 0;
  if (egg > 0) {
    ctx.save();
    ctx.globalAlpha *= Math.min(1, egg * 1.5);
    ctx.fillStyle = '#fffbe6';
    ellipse(ctx, 1, -R + 0.5, 10, 4.2); ctx.fill();
    ctx.fillStyle = '#ffc300';
    circle(ctx, 2, -R - 0.5, 4); ctx.fill();
    ctx.fillStyle = 'rgba(255,251,230,0.9)';
    ctx.beginPath();
    ctx.moveTo(8, -R + 2);
    ctx.quadraticCurveTo(12, -6, 10, -2);
    ctx.quadraticCurveTo(8, -6, 6, -R + 2);
    ctx.fill();
    ctx.restore();
  }
  const wet = o.stains?.wet || 0;
  if (wet > 0) {
    ctx.fillStyle = `rgba(72,202,228,${0.9 * wet})`;
    for (let i = 0; i < 4; i++) {
      const ph = (t * 1.4 + i * 0.27) % 1;
      ellipse(ctx, -10 + i * 7, -4 + ph * 40, 1.3, 2.3);
      ctx.fill();
    }
  }
}

function face(ctx, def, expr) {
  const ex1 = 3.8, ex2 = 11.6, ey = -2;
  const heavy = def.extras?.mustache || def.extras?.boldBrows;
  ctx.strokeStyle = INK;
  ctx.fillStyle = INK;
  ctx.lineWidth = 1.6;

  if (expr === 'ko') {
    for (const ex of [ex1, ex2]) {
      ctx.beginPath();
      ctx.moveTo(ex - 2.5, ey - 2.5); ctx.lineTo(ex + 2.5, ey + 2.5);
      ctx.moveTo(ex + 2.5, ey - 2.5); ctx.lineTo(ex - 2.5, ey + 2.5);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(3, 8);
    ctx.quadraticCurveTo(5, 6, 7, 8);
    ctx.quadraticCurveTo(9, 10, 11, 8);
    ctx.stroke();
    return;
  }

  if (expr === 'hurt') {
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(ex1 - 2.5, ey - 2.5); ctx.lineTo(ex1 + 1.5, ey); ctx.lineTo(ex1 - 2.5, ey + 2.5);
    ctx.moveTo(ex2 + 2, ey - 2.5); ctx.lineTo(ex2 - 2, ey); ctx.lineTo(ex2 + 2, ey + 2.5);
    ctx.stroke();
    ctx.fillStyle = '#7a1f1f';
    ellipse(ctx, 8, 8, 3.6, 3);
    ctx.fill();
    ctx.stroke();
  } else {
    // عيون لوزية طبيعية زي الرسم الأصلي
    const look = expr === 'aim' ? 1.2 : 0.7;
    const sq = expr === 'aim' ? 0.62 : def.extras?.grin ? 0.8 : 1;
    const iris = def.eyes || '#3a2414';
    const lashes = !!def.extras?.lashes;
    almondEye(ctx, ex1, ey, 4.0, 3.0 * sq, iris, look, lashes);
    almondEye(ctx, ex2, ey, 3.4, 2.7 * sq, iris, look * 0.9, lashes);

    const browC = ['bald', 'hijab', 'shaved'].includes(def.hair?.style) ? (def.extras?.beard || '#2b1d14') : def.hair.color;
    ctx.strokeStyle = browC;
    ctx.lineWidth = heavy ? 2.3 : 1.7;
    ctx.beginPath();
    if (expr === 'aim') {
      ctx.moveTo(ex1 - 3, ey - 7.6); ctx.lineTo(ex1 + 2.5, ey - 5.8);
      ctx.moveTo(ex2 - 2, ey - 5.8); ctx.lineTo(ex2 + 3, ey - 7.2);
    } else if (expr === 'worried') {
      ctx.moveTo(ex1 - 3, ey - 5.8); ctx.lineTo(ex1 + 2.5, ey - 8.0);
      ctx.moveTo(ex2 - 2, ey - 8.0); ctx.lineTo(ex2 + 3, ey - 5.8);
    } else if (def.extras?.pout) {
      // حاجب مرفوع بثقة
      ctx.moveTo(ex1 - 3, ey - 6.8); ctx.quadraticCurveTo(ex1, ey - 8.2, ex1 + 3, ey - 7.0);
      ctx.moveTo(ex2 - 2.5, ey - 7.8); ctx.quadraticCurveTo(ex2, ey - 9.6, ex2 + 3, ey - 8.0);
    } else {
      ctx.moveTo(ex1 - 3, ey - 7.0); ctx.quadraticCurveTo(ex1, ey - 8.6, ex1 + 3, ey - 7.0);
      ctx.moveTo(ex2 - 2.5, ey - 7.0); ctx.quadraticCurveTo(ex2, ey - 8.4, ex2 + 2.8, ey - 7.0);
    }
    ctx.stroke();

    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    if (expr === 'aim') {
      ctx.fillStyle = '#fff';
      rr(ctx, 4.5, 6.5, 7, 3.2, 1.2);
      ctx.fill();
      ctx.stroke();
    } else if (expr === 'worried') {
      ctx.fillStyle = '#7a1f1f';
      ellipse(ctx, 8, 8, 2, 2.4);
      ctx.fill();
    } else if (def.extras?.pout) {
      // بوز
      ctx.fillStyle = def.extras.lips || '#9b2f42';
      ctx.beginPath();
      ctx.ellipse(11.5, 7.5, 3.3, 2.6, -0.2, 0, PI * 2);
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.moveTo(8.6, 7.6); ctx.lineTo(14.2, 7.2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ellipse(ctx, 12, 6.2, 1.2, 0.6);
      ctx.fill();
    } else if (def.extras?.softSmile) {
      // ابتسامة هادية
      ctx.strokeStyle = def.extras.lips || '#c0605f';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(4, 5.8);
      ctx.quadraticCurveTo(8.5, 9.6, 13, 5);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(4, 5.8);
      ctx.quadraticCurveTo(8.5, 8.4, 13, 5);
      ctx.stroke();
    } else if (def.extras?.grin) {
      // ضحكة كبيرة بالسنان
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.moveTo(2.5, 5);
      ctx.quadraticCurveTo(8, 6.2, 13.5, 4.5);
      ctx.quadraticCurveTo(12.5, 11.5, 7.5, 11.5);
      ctx.quadraticCurveTo(3, 11, 2.5, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(3, 7.4); ctx.quadraticCurveTo(8, 8.4, 13, 7);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(8, 4.5, 4.4, PI * 0.18, PI * 0.82);
      ctx.stroke();
    }
  }

  if (def.extras?.mustache) {
    ctx.fillStyle = def.hair.color;
    ctx.beginPath();
    ctx.ellipse(10, 5.4, 6.2, 2.5, -0.05, 0, PI * 2);
    ctx.fill();
  }
}

function almondEye(ctx, cx, cy, w, h, iris, look, lashes) {
  const lid = () => {
    ctx.beginPath();
    ctx.moveTo(cx - w, cy + 0.3);
    ctx.quadraticCurveTo(cx - 0.2, cy - h * 2.1, cx + w, cy - 0.4);
  };
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - w, cy + 0.3);
  ctx.quadraticCurveTo(cx - 0.2, cy - h * 2.1, cx + w, cy - 0.4);
  ctx.quadraticCurveTo(cx + 0.3, cy + h * 1.6, cx - w, cy + 0.3);
  ctx.closePath();
  ctx.fillStyle = '#fbf7f1';
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = iris;
  circle(ctx, cx + look, cy - 0.4, 2.25);
  ctx.fill();
  ctx.fillStyle = '#120c08';
  circle(ctx, cx + look, cy - 0.3, 1.05);
  ctx.fill();
  ctx.fillStyle = '#fff';
  circle(ctx, cx + look + 0.8, cy - 1.1, 0.65);
  ctx.fill();
  ctx.restore();
  // جفن فوق
  ctx.strokeStyle = INK;
  ctx.lineWidth = lashes ? 1.35 : 1.05;
  lid();
  ctx.stroke();
  if (lashes) {
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cx + w - 0.2, cy - 0.5); ctx.lineTo(cx + w + 1.8, cy - 1.9);
    ctx.stroke();
  }
  // جفن تحت خفيف
  ctx.strokeStyle = 'rgba(60,30,20,0.3)';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.7, cy + 1);
  ctx.quadraticCurveTo(cx, cy + h * 1.3, cx + w * 0.8, cy + 0.4);
  ctx.stroke();
}

function capShape(ctx, R) {
  ctx.beginPath();
  ctx.moveTo(-R - 0.5, 4);
  ctx.arc(0, 0, R + 1.5, PI * 1.02, PI * 1.93);
  ctx.quadraticCurveTo(8, -9.5, -1, -8.5);
  ctx.quadraticCurveTo(-8, -7, -10.5, 3);
  ctx.closePath();
}

function hairBack(ctx, def, R, t) {
  const h = def.hair;
  ctx.fillStyle = h.color;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  if (h.style === 'long') {
    ctx.beginPath();
    ctx.moveTo(0, -R - 2);
    ctx.quadraticCurveTo(-R - 12, -8, -R - 7, 24);
    ctx.lineTo(-3, 22);
    ctx.quadraticCurveTo(-2, 6, R * 0.6, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (h.style === 'ponytail') {
    ctx.save();
    ctx.translate(-R + 1, -7);
    ctx.rotate(0.35 + Math.sin(t * 3) * 0.12);
    ellipse(ctx, -3, 12, 5.5, 13);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (h.style === 'puffy') {
    for (let i = 0; i <= 12; i++) {
      const a = PI * 0.55 + (i / 12) * PI * 1.5;
      circle(ctx, -1 + Math.cos(a) * (R + 3), -1 + Math.sin(a) * (R + 3), 7.5);
      ctx.fill();
      ctx.stroke();
    }
    for (let i = 0; i <= 12; i++) {
      const a = PI * 0.55 + (i / 12) * PI * 1.5;
      circle(ctx, -1 + Math.cos(a) * (R + 3), -1 + Math.sin(a) * (R + 3), 6.3);
      ctx.fill();
    }
  } else if (h.style === 'bun') {
    circle(ctx, -6, -R - 5, 7.5);
    ctx.fill();
    ctx.stroke();
  } else if (h.style === 'wavyBob') {
    // شعر مموّج لحد الكتف
    ctx.beginPath();
    ctx.moveTo(2, -R - 3);
    ctx.quadraticCurveTo(-R - 8, -R - 2, -R - 6, 2);
    ctx.quadraticCurveTo(-R - 10, 8, -R - 5, 12);
    ctx.quadraticCurveTo(-R - 8, 17, -R - 2, 19);
    ctx.quadraticCurveTo(-10, 22, -5, 18);
    ctx.quadraticCurveTo(-2, 21, 2, 17);
    ctx.lineTo(2, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (h.style === 'longStraight') {
    ctx.beginPath();
    ctx.moveTo(-2, -R - 2.5);
    ctx.quadraticCurveTo(-R - 6, -R, -R - 4, 8);
    ctx.lineTo(-R - 2, 27);
    ctx.quadraticCurveTo(-11, 30, -5, 27);
    ctx.lineTo(-3, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (h.style === 'lowPonytail') {
    ctx.save();
    ctx.translate(-R + 2, 6);
    ctx.rotate(0.5 + Math.sin(t * 2.5) * 0.1);
    ellipse(ctx, -2, 8, 5, 9.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1a1210';
    circle(ctx, -0.5, 0, 2.6);
    ctx.fill();
    ctx.restore();
  }
}

function hairFront(ctx, def, R, t) {
  const h = def.hair;
  ctx.fillStyle = h.color;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  switch (h.style) {
    case 'fade': {
      // جوانب قصيرة وفوق تقيل لقدام
      ctx.fillStyle = shade(h.color, 0.25);
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.arc(0, 0, R, PI * 0.95, PI * 1.25);
      ctx.lineTo(-4, -4);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = h.color;
      ctx.beginPath();
      ctx.moveTo(-R + 1, -1);
      ctx.quadraticCurveTo(-R - 1, -R - 2, 0, -R - 4.5);
      ctx.quadraticCurveTo(12, -R - 5, 15.5, -9);
      ctx.quadraticCurveTo(12, -7.5, 8, -9);
      ctx.quadraticCurveTo(2, -10, -4, -8);
      ctx.quadraticCurveTo(-9, -6, -R + 1, -1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-6, -R - 1); ctx.quadraticCurveTo(4, -R - 3, 11, -12);
      ctx.stroke();
      break;
    }
    case 'curlyFade': {
      // جوانب خفيفة وكيرلي فوق
      ctx.fillStyle = shade(h.color, 0.35);
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.arc(0, 0, R, PI * 0.92, PI * 1.3);
      ctx.lineTo(-3, -5);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = h.color;
      ctx.beginPath();
      ctx.moveTo(-R + 3, -5);
      ctx.quadraticCurveTo(-R + 1, -R - 2, 0, -R - 3);
      ctx.quadraticCurveTo(11, -R - 3, 14, -8);
      ctx.quadraticCurveTo(8, -9.5, 2, -9);
      ctx.quadraticCurveTo(-6, -8, -R + 3, -5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      for (let i = 0; i < 7; i++) {
        const a = PI * 1.2 + (i / 6) * PI * 0.62;
        circle(ctx, 1 + Math.cos(a) * (R - 2.5), -3 + Math.sin(a) * (R - 2.5), 3.7);
        ctx.fill();
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(1, -3, R - 5, PI * 1.15, PI * 1.85);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.15)';
      ctx.lineWidth = 0.9;
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(-6 + i * 4.5, -R + 1 + (i % 2) * 2, 1.6, PI, PI * 1.8);
        ctx.stroke();
      }
      break;
    }
    case 'crop': {
      // قصة قصيرة وجوانب خفيفة
      ctx.fillStyle = shade(h.color, 0.35);
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.arc(0, 0, R, PI * 0.92, PI * 1.3);
      ctx.lineTo(-3, -5);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = h.color;
      ctx.beginPath();
      ctx.moveTo(-R + 2, -3);
      ctx.quadraticCurveTo(-R, -R - 1, 0, -R - 3);
      ctx.quadraticCurveTo(11, -R - 3, 14.5, -7);
      ctx.lineTo(12, -8.5); ctx.lineTo(10, -6.5); ctx.lineTo(7.5, -9); ctx.lineTo(4.5, -7.2);
      ctx.lineTo(1.5, -9.5); ctx.lineTo(-3, -7.5);
      ctx.quadraticCurveTo(-8, -6, -R + 2, -3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'wavyBob': {
      ctx.beginPath();
      ctx.moveTo(-R - 0.5, 4);
      ctx.arc(0, 0, R + 2, PI * 1.0, PI * 1.9);
      ctx.quadraticCurveTo(13, -7, 8, -11);
      ctx.quadraticCurveTo(4, -12, 1.5, -13.5);
      ctx.quadraticCurveTo(-4, -8, -7, -2);
      ctx.quadraticCurveTo(-8, 4, -6, 9);
      ctx.lineTo(-R, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // خصلة قدام
      ctx.beginPath();
      ctx.moveTo(14, -6);
      ctx.quadraticCurveTo(18, 2, 15, 9);
      ctx.quadraticCurveTo(17.5, 12, 14, 14);
      ctx.quadraticCurveTo(15, 6, 12.5, -2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-4, -R); ctx.quadraticCurveTo(-10, -8, -9, 2);
      ctx.stroke();
      break;
    }
    case 'longStraight': {
      // فرق من النص وخصلة على الودن
      ctx.beginPath();
      ctx.moveTo(-R - 0.5, 5);
      ctx.arc(0, 0, R + 1.5, PI * 1.0, PI * 1.9);
      ctx.quadraticCurveTo(12, -8, 7, -11);
      ctx.quadraticCurveTo(4, -12.5, 3, -14);
      ctx.quadraticCurveTo(-4, -9, -7, -3);
      ctx.quadraticCurveTo(-9, 3, -8.5, 12);
      ctx.lineTo(-R + 1, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-3, -R); ctx.quadraticCurveTo(-8, -8, -9, 4);
      ctx.stroke();
      break;
    }
    case 'lowPonytail': {
      ctx.beginPath();
      ctx.moveTo(-R + 2, 6);
      ctx.arc(0, 0, R + 1, PI * 0.98, PI * 1.9);
      ctx.quadraticCurveTo(12, -8.5, 6, -11);
      ctx.quadraticCurveTo(3.5, -12, 2.5, -13.5);
      ctx.quadraticCurveTo(-5, -9, -9, -3.5);
      ctx.quadraticCurveTo(-12, 1, -R + 2, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-2, -R); ctx.quadraticCurveTo(-9, -10, -12, -2);
      ctx.stroke();
      break;
    }
    case 'curly': {
      ctx.beginPath();
      ctx.arc(-1, -2, R + 0.5, PI * 1.0, PI * 1.95);
      ctx.closePath();
      ctx.fill();
      for (let i = 0; i <= 9; i++) {
        const a = PI * 0.92 + (i / 9) * PI * 1.0;
        circle(ctx, -1 + Math.cos(a) * (R + 0.5), -2 + Math.sin(a) * (R + 0.5), 5.2);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }
    case 'short':
      capShape(ctx, R);
      ctx.fill();
      ctx.stroke();
      break;
    case 'cap': {
      ctx.beginPath();
      ctx.arc(-4, 1, 8, PI * 0.9, PI * 1.5);
      ctx.fill();
      ctx.fillStyle = h.cap;
      ctx.beginPath();
      ctx.arc(0, -2, R + 1.2, PI * 1.0, PI * 2.0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = shade(h.cap, 0.15);
      ellipse(ctx, -R - 5, -2.5, 9, 3, 0.15);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff';
      circle(ctx, 3, -10, 2.2);
      ctx.fill();
      break;
    }
    case 'shaved': {
      ctx.fillStyle = 'rgba(255,255,255,0.38)';
      ellipse(ctx, 1, -10.5, 5.5, 2.6, -0.2);
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.06)';
      ctx.beginPath();
      ctx.arc(0, 0, R - 0.5, PI * 0.85, PI * 1.2);
      ctx.lineTo(-6, -3);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'bald': {
      ctx.strokeStyle = h.color;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, R - 1.5, PI * 0.72, PI * 1.12);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ellipse(ctx, 1, -10, 5, 2.5, -0.2);
      ctx.fill();
      break;
    }
    case 'long':
      capShape(ctx, R);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-9, -8);
      ctx.quadraticCurveTo(-14, 6, -9, 16);
      ctx.quadraticCurveTo(-6, 4, -4, -7);
      ctx.fill();
      break;
    case 'ponytail':
      capShape(ctx, R);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ff4f9a';
      circle(ctx, -R + 1.5, -6.5, 2.8);
      ctx.fill();
      break;
    case 'bun':
      capShape(ctx, R);
      ctx.fill();
      ctx.stroke();
      break;
    case 'puffy': {
      ctx.beginPath();
      ctx.arc(0, 0, R + 1, PI * 1.02, PI * 1.98);
      ctx.quadraticCurveTo(6, -8, -2, -8);
      ctx.quadraticCurveTo(-9, -6, -R - 1, 1);
      ctx.closePath();
      ctx.fill();
      for (let i = 0; i < 4; i++) {
        circle(ctx, -4 + i * 4.5, -9.5 + (i % 2) * 1.5, 3.4);
        ctx.fill();
      }
      ctx.strokeStyle = h.band;
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.arc(0, 1, R + 1, PI * 1.15, PI * 1.82);
      ctx.stroke();
      break;
    }
  }
}

// صورة مصغّرة للشخصية (لشاشة الاختيار)
export function drawPortrait(canvas, def, color) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth || canvas.width;
  const h = canvas.clientHeight || canvas.height;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const scale = h / 96;
  drawCharacter(ctx, def, {
    x: w / 2 - 2 * scale, y: h - 4 * scale, color, facing: 1, pose: 'idle', t: 0, scale, hp: 100,
  });
}
