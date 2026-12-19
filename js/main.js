// تشغيل اللعبة: اللوب، المقاس، اللمس، والكيبورد
import { Game } from './game.js';
import { createUI } from './ui.js';
import { createOnline } from './online.js';
import { unlockAudio } from './audio.js';
import { WEAPON_ORDER } from './config.js';

const canvas = document.getElementById('game');
const rotateEl = document.getElementById('rotate');
const game = new Game(canvas, {});
const ui = createUI(game);
const online = createOnline(game, ui);
ui.setOnline(online);
window.__game = game; // للتجربة من الكونسول

// ===== المقاس والاتجاه =====
const coarse = matchMedia('(pointer: coarse)').matches;
function checkOrientation() {
  const portrait = window.innerHeight > window.innerWidth;
  const need = portrait && (coarse || window.innerWidth < 600);
  rotateEl.classList.toggle('hidden', !need);
  if (need && game.aim) game.cancelAim();
}

let resizeQueued = false;
function onResize() {
  if (resizeQueued) return;
  resizeQueued = true;
  requestAnimationFrame(() => {
    resizeQueued = false;
    game.resize();
    checkOrientation();
  });
}
window.addEventListener('resize', onResize);
window.addEventListener('orientationchange', () => setTimeout(onResize, 200));
if ('ResizeObserver' in window) new ResizeObserver(onResize).observe(canvas);
checkOrientation();

// تحميل الخطوط اللي بتترسم على الكانفاس، وبعدين إعادة رسم الخلفية (يافطات المحلات)
if (document.fonts?.load) {
  Promise.all(['700 22px "Aref Ruqaa"', '24px "Rakkas"', '700 14px "Marhey"'].map((f) => document.fonts.load(f).catch(() => {})))
    .then(() => game.buildLayers());
}

// ===== اللمس والماوس =====
let activePointer = null;
function local(e) {
  const r = canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}
canvas.addEventListener('pointerdown', (e) => {
  unlockAudio();
  if (activePointer !== null) return;
  const p = local(e);
  if (game.pointerDown(p.x, p.y)) {
    activePointer = e.pointerId;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* تجاهل */ }
  }
  e.preventDefault();
});
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerId !== activePointer) return;
  const p = local(e);
  game.pointerMove(p.x, p.y);
  e.preventDefault();
});
function endPointer(e, cancel) {
  if (e.pointerId !== activePointer) return;
  activePointer = null;
  if (cancel) game.cancelAim(); else game.pointerUp();
}
canvas.addEventListener('pointerup', (e) => endPointer(e, false));
canvas.addEventListener('pointercancel', (e) => endPointer(e, true));
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('gesturestart', (e) => e.preventDefault());

// ===== الكيبورد (للكمبيوتر) =====
window.addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLInputElement) return;
  if (e.key === 'Escape') { ui.pause(); return; }
  if (e.key === 'ArrowLeft') { game.stepMove(-1); return; }
  if (e.key === 'ArrowRight') { game.stepMove(1); return; }
  if (e.key === 'ArrowUp') { e.preventDefault(); game.floorMove(1); return; }
  if (e.key === 'ArrowDown') { e.preventDefault(); game.floorMove(-1); return; }
  const n = parseInt(e.key, 10);
  if (n >= 1 && n <= WEAPON_ORDER.length) game.selectWeapon(WEAPON_ORDER[n - 1]);
});

// إيقاف تلقائي لما الصفحة تستخبى
document.addEventListener('visibilitychange', () => {
  if (document.hidden && !game.demo && !game.net && game.phase !== 'over') ui.pause();
});

// ===== اللوب =====
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.update(dt);
  game.render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
