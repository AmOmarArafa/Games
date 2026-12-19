// بوت بسيط للتمرين
import { PLATFORMS } from './config.js';

export class Bot {
  constructor(game, fighter, level = 0.6) {
    this.g = game;
    this.f = fighter;
    this.level = level;
    this.cool = 0.8;
    this.react = 0;
    this.hold = {};
  }

  tap(k) { this.hold[k] = 2; }

  think(dt) {
    const f = this.f, g = this.g;
    const inp = { left: false, right: false, up: false, down: false, jump: false, light: false, heavy: false, dodge: false, throw: false };
    for (const k of Object.keys(this.hold)) { if (this.hold[k] > 0) { inp[k] = this.hold[k] === 2; this.hold[k]--; } }
    this.cool -= dt;
    if (!f.alive || g.over) { f.input = inp; return; }
    const roof = PLATFORMS[0];
    const offStage = f.x < roof.x1 - 0.2 || f.x > roof.x2 + 0.2 || f.y < -0.3;

    if (offStage && !f.onGround) {
      // يرجع للسطوح
      const dir = f.x < 0 ? 1 : -1;
      if (dir > 0) inp.right = true; else inp.left = true;
      if (f.state !== 'hitstun' && f.vy < 1.5 && f.y < 2.5) {
        if (f.airJumps > 0) this.tap('jump');
        else if (f.dodgeCD <= 0 && !f.airDodge) { inp.up = true; this.tap('dodge'); }
        else if (f.state !== 'attack') { inp.up = true; this.tap('heavy'); }
      }
      f.input = inp;
      return;
    }

    const foes = g.fighters.filter((o) => o !== f && o.alive);
    if (!foes.length) { f.input = inp; return; }
    const t = foes.reduce((a, b) => (Math.hypot(a.x - f.x, a.y - f.y) < Math.hypot(b.x - f.x, b.y - f.y) ? a : b));
    let tx = t.x, ty = t.y;
    // سلاح قريب؟
    if (!f.weapon) {
      const p = g.pickups.filter((q) => q.landed).sort((a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x))[0];
      if (p && Math.abs(p.x - f.x) < Math.abs(t.x - f.x) && Math.abs(p.x - f.x) < 6) { tx = p.x; ty = p.y - 0.3; }
    }
    const dx = tx - f.x, dy = ty - f.y;
    const near = Math.abs(t.x - f.x) < 1.25 + (f.weapon ? 0.5 : 0) && Math.abs(t.y + 0.6 - (f.y + 0.6)) < 1.3;
    if (!near && Math.abs(dx) > 0.4) {
      const dir = Math.sign(dx);
      // ما يقعش من الحرف لوحده
      const edge = f.onGround && f.platform === 0 && ((dir < 0 && f.x < roof.x1 + 0.7) || (dir > 0 && f.x > roof.x2 - 0.7));
      if (!edge) { if (dir > 0) inp.right = true; else inp.left = true; }
    }
    if (dy > 2 && f.onGround && Math.abs(dx) < 4 && this.cool < 0.3) this.tap('jump');
    if (dy < -1.5 && f.onGround && f.platform !== 0 && Math.abs(dx) < 3) inp.down = true;

    // يتفادى أحيانًا
    if (t.state === 'attack' && Math.abs(t.x - f.x) < 1.8 && f.dodgeCD <= 0 && Math.random() < 0.04 * this.level) {
      this.tap('dodge');
    } else if (near && this.cool <= 0 && f.state !== 'attack' && f.state !== 'hitstun') {
      f.facing = Math.sign(t.x - f.x) || f.facing;
      if (t.x > f.x) inp.right = true; else inp.left = true;
      const up = t.y - f.y > 0.9;
      if (up) inp.up = true;
      if (!f.onGround && t.y < f.y - 0.8) inp.down = true;
      this.tap(t.damage > 70 && Math.random() < 0.55 ? 'heavy' : 'light');
      this.cool = 0.32 + (1 - this.level) * 0.6 + Math.random() * 0.35;
    } else if (f.weapon && !near && Math.abs(t.y - f.y) < 1 && Math.abs(t.x - f.x) > 3 && Math.abs(t.x - f.x) < 8 && this.cool <= 0 && Math.random() < 0.02) {
      f.facing = Math.sign(t.x - f.x);
      this.tap('throw');
      this.cool = 0.8;
    }
    f.input = inp;
  }
}
