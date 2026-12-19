// تشغيل اللعبة
import { Game } from './game.js';
import { createInput } from './input.js';
import { createUI } from './ui.js';
import { createOnline } from './online.js';
import { renderPortraits } from './char3d.js';
import { CHARACTERS } from './config.js';
import { unlockAudio } from './audio.js';

const $ = (id) => document.getElementById(id);
const canvas = $('game');
let game;
try {
  game = new Game(canvas);
} catch (e) {
  $('loading').textContent = 'الجهاز ده مش بيدعم الـ 3D (WebGL)';
  throw e;
}
window.__game = game;
const portraits = renderPortraits(CHARACTERS);
const input = createInput($('touch'));
game.inputSource = () => input.read();
const ui = createUI(game, input, portraits);
const online = createOnline(game, ui);
ui.online = online;
window.__ui = ui;

window.addEventListener('pointerdown', () => unlockAudio(), { once: false });
window.addEventListener('keydown', (e) => {
  unlockAudio();
  if (e.code === 'Escape' || e.code === 'KeyP') ui.pause();
});

// اللف بالعرض على الموبايل
function checkOrientation() {
  const coarse = matchMedia('(pointer: coarse)').matches;
  $('rotate').classList.toggle('hidden', !(coarse && innerHeight > innerWidth));
}
let rq = false;
window.addEventListener('resize', () => {
  if (rq) return;
  rq = true;
  requestAnimationFrame(() => { rq = false; game.resize(); checkOrientation(); });
});
checkOrientation();

document.addEventListener('visibilitychange', () => {
  if (document.hidden && !game.demo && !game.net && game.running && !game.over) ui.pause();
});

const start = () => {
  $('loading').classList.add('hidden');
  if (!online.autoJoin()) ui.toMenu();
  else ui.demo();
};
if (document.fonts?.ready) document.fonts.ready.then(start); else start();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (input.padPause()) ui.pause();
  game.update(dt);
  ui.tick(dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
