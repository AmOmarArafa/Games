// منطق اللعبة: الماتش، الأدوار، الرمي، الفيزياء، الضرر، والرسم
import {
  WORLD, PHYS, WEAPONS, MAX_HP, CHAR_BY_ID, CHARACTERS, TEAM_COLORS, SIDE_ACCENT, NEIGHBORS,
} from './config.js';
import {
  drawFar, drawAnimated, drawBuildings, drawForeground, getColliders, makeLayout, slotX, floorY,
  doorX, windowRect, balconyBounds, balconyRect,
} from './art/map.js';
import { drawCharacter } from './art/characters.js';
import { drawWeapon, star } from './art/weapons.js';
import { clamp, lerp, circle, ellipse, rr, rgba, seeded } from './art/util.js';
import { sfx } from './audio.js';

const G = WORLD.GROUND;
const PI = Math.PI;
const AIM_MIN = -75 * PI / 180; // أقصى زاوية لفوق
const AIM_MAX = 35 * PI / 180;  // أقصى زاوية لتحت
const KO_TIME = 1.7;      // وقت دخول الشخصية بيتها
const RELOC_IN = 0.55;    // تغيير البلكونة: ماشي لحد الباب
const RELOC_GAP = 0.3;    // جوه البيت
const RELOC_OUT = 0.5;    // طالع من باب البلكونة الجديدة
const PROP_LIFE = 6;      // السلاح اللي وقع بيفضل الثواني دي
const PROP_FADE = 1.2;    // وبعدها بيختفي تدريجي
const SLIPPER_COLORS = ['#1e88e5', '#e53935', '#43a047', '#fdd835', '#ec407a', '#8e24aa', '#fb8c00', '#37474f', '#00acc1'];

function nextSlipperColor(prev, rnd = Math.random) {
  const opts = SLIPPER_COLORS.filter(c => c !== prev);
  return opts[Math.floor(rnd() * opts.length)];
}
const STEP = 1 / 120;      // خطوة الفيزياء ثابتة علشان الأونلاين يطلع نفس النتيجة على كل الأجهزة

export function defaultTeamName(colorIdx, i) {
  const c = TEAM_COLORS[colorIdx];
  if (!c || !c.hex) return i === 0 ? 'الفريق الأول' : 'الفريق التاني';
  return `الفريق ${c.name}`;
}

function shuffle(a, rnd = Math.random) {
  const arr = a.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function circleRect(px, py, r, rc) {
  const cx = clamp(px, rc.x, rc.x + rc.w);
  const cy = clamp(py, rc.y, rc.y + rc.h);
  const dx = px - cx, dy = py - cy;
  const d2 = dx * dx + dy * dy;
  if (d2 > r * r) return null;
  if (d2 > 1e-6) {
    const d = Math.sqrt(d2);
    return { nx: dx / d, ny: dy / d, depth: r - d, cx, cy };
  }
  // المركز جوه المستطيل
  const l = px - rc.x, rt = rc.x + rc.w - px, t = py - rc.y, b = rc.y + rc.h - py;
  const m = Math.min(l, rt, t, b);
  if (m === t) return { nx: 0, ny: -1, depth: t + r, cx: px, cy: rc.y };
  if (m === b) return { nx: 0, ny: 1, depth: b + r, cx: px, cy: rc.y + rc.h };
  if (m === l) return { nx: -1, ny: 0, depth: l + r, cx: rc.x, cy: py };
  return { nx: 1, ny: 0, depth: rt + r, cx: rc.x + rc.w, cy: py };
}

export class Game {
  constructor(canvas, hooks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.hooks = hooks;
    this.layout = makeLayout('alex');
    this.colliders = getColliders(this.layout);
    this.t = 0;
    this.phase = 'demo';
    this.paused = false;
    this.chars = [];
    this.projectiles = [];
    this.particles = [];
    this.decals = [];
    this.props = [];
    this.floaters = [];
    this.shakeT = 0; this.shakeMag = 0;
    this.flashT = 0;
    this.aim = null;
    this.weapon = 'slipper';
    this.slipperColor = SLIPPER_COLORS[0];
    this.layers = {};
    this.turnCount = 0;
    this.resize();
    this.setupDemo();
  }

  // ===== الشاشة والكاميرا =====
  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.cssW = Math.max(1, rect.width);
    this.cssH = Math.max(1, rect.height);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.cssW * this.dpr);
    this.canvas.height = Math.round(this.cssH * this.dpr);
    const V = WORLD.VIEW;
    this.scale = Math.min(this.cssW / V.w, this.cssH / V.h);
    this.camX = V.x + V.w / 2 - this.cssW / (2 * this.scale);
    this.camY = V.y + V.h / 2 - this.cssH / (2 * this.scale);
    this.vr = {
      x0: this.camX, y0: this.camY,
      x1: this.camX + this.cssW / this.scale, y1: this.camY + this.cssH / this.scale,
    };
    this.buildLayers();
  }

  layerCanvas(name) {
    let c = this.layers[name];
    if (!c) { c = document.createElement('canvas'); this.layers[name] = c; }
    c.width = this.canvas.width;
    c.height = this.canvas.height;
    const ctx = c.getContext('2d');
    this.worldTransform(ctx);
    return ctx;
  }

  buildLayers() {
    drawFar(this.layerCanvas('far'), this.vr, this.layout);
    drawBuildings(this.layerCanvas('build'), this.vr, this.layout);
    drawForeground(this.layerCanvas('fore'), this.layout);
  }

  worldTransform(ctx, sx = 0, sy = 0) {
    const k = this.dpr * this.scale;
    ctx.setTransform(k, 0, 0, k, -this.camX * k + sx * this.dpr, -this.camY * k + sy * this.dpr);
  }

  toWorld(cssX, cssY) {
    return { x: this.camX + cssX / this.scale, y: this.camY + cssY / this.scale };
  }

  // حجم بيكسل الشاشة بوحدات العالم
  px(n) { return n / this.scale; }

  // ===== ديمو للقائمة =====
  setupDemo(map = 'alex') {
    const ids = shuffle(CHARACTERS.map(c => c.id));
    this.startMatch({
      size: 3, players: 2, map,
      teams: [{ color: 0, roster: ids.slice(0, 3) }, { color: 0, roster: ids.slice(3, 6) }],
    }, true);
  }

  // ===== بداية ماتش =====
  /**
   * cfg = { size, players, teams: [{ color: index, roster: [charId] }, {...}] }
   */
  startMatch(cfg, demo = false) {
    this.cfg = cfg;
    this.demo = demo;
    const rnd = this.rng = cfg.seed != null ? seeded(cfg.seed) : Math.random;
    this.acc = 0;
    this.remoteAim = null;
    this.waitingTurn = false;
    this.layout = makeLayout(cfg.map || 'alex', rnd);
    this.colliders = getColliders(this.layout);
    if (this.layers.far) this.buildLayers();
    this.projectiles = []; this.particles = []; this.decals = []; this.props = []; this.floaters = [];
    this.aim = null;
    this.turnCount = 0;
    this.teams = cfg.teams.map((t, i) => ({
      idx: i,
      side: i === 0 ? 'L' : 'R',
      outfit: TEAM_COLORS[t.color]?.hex || null,       // null = اللبس الأصلي
      color: TEAM_COLORS[t.color]?.hex || SIDE_ACCENT[i],
      colorName: TEAM_COLORS[t.color]?.name || '',
      name: (t.name || '').trim() || defaultTeamName(t.color, i),
      ptr: -1,
      players: [],
    }));
    for (let p = 0; p < cfg.players; p++) this.teams[p % 2].players.push(p);

    this.chars = [];
    cfg.teams.forEach((tcfg, ti) => {
      const team = this.teams[ti];
      const floors = shuffle([1, 2, 3, 4], rnd).slice(0, 2);
      const n = cfg.size;
      const counts = n === 2 ? [1, 1] : n === 3 ? shuffle([2, 1], rnd) : [2, 2];
      const spots = [];
      counts.forEach((cnt, fi) => {
        if (cnt === 1) spots.push({ floor: floors[fi], slot: rnd() < 0.5 ? 'front' : 'back' });
        else spots.push({ floor: floors[fi], slot: 'back' }, { floor: floors[fi], slot: 'front' });
      });
      const order = shuffle(spots, rnd);
      tcfg.roster.slice(0, n).forEach((id, i) => {
        const def = CHAR_BY_ID[id] || CHARACTERS[0];
        const spot = order[i];
        const x = slotX(this.layout, team.side, spot.floor, spot.slot);
        // عدد كل سلاح عشوائي (والشبشب مالوش آخر)، وعلى الأقل ٣ أسلحة مختلفة
        const ammo = {};
        const specials = [];
        for (const [k, w] of Object.entries(WEAPONS)) {
          if (w.ammo === Infinity) { ammo[k] = Infinity; continue; }
          ammo[k] = Math.floor(rnd() * (w.ammo + 1));
          specials.push(k);
        }
        let guard = 0;
        while (specials.filter(k => ammo[k] > 0).length < 3 && guard++ < 50) {
          const k = specials[Math.floor(rnd() * specials.length)];
          if (ammo[k] === 0) ammo[k] = 1;
        }
        this.chars.push({
          def, team: ti, side: team.side, facing: team.side === 'L' ? 1 : -1,
          floor: spot.floor, slot: spot.slot, x, tx: x, y: floorY(this.layout, team.side, spot.floor),
          hp: MAX_HP, alive: true, koT: 0, gone: false, hitT: 0, throwT: 1,
          stains: { egg: 0, wet: 0 }, ammo,
          player: team.players.length ? team.players[i % team.players.length] : ti,
          dmgDealt: 0, seed: rnd() * 10, order: i,
        });
      });
    });

    // جيران في شبابيك الأدوار الفاضية
    this.neighbors = [];
    this.cheerT = 0;
    const pool = shuffle(NEIGHBORS, rnd);
    for (const side of ['L', 'R']) {
      const used = new Set(this.chars.filter(c => c.side === side).map(c => c.floor));
      const free = shuffle([1, 2, 3, 4].filter(f => !used.has(f)), rnd);
      const count = 1 + Math.floor(rnd() * 2);
      for (let i = 0; i < Math.min(count, free.length) && pool.length; i++) {
        this.neighbors.push({
          side, floor: free[i], n: rnd() < 0.5 ? 0 : 1, def: pool.pop(),
          seed: rnd() * 10, facing: side === 'L' ? 1 : -1,
        });
      }
    }

    if (demo) {
      this.phase = 'demo';
      this.active = null;
      return;
    }
    this.turnTeam = rnd() < 0.5 ? 0 : 1;
    if (this.net && !this.net.isHost) {
      // الضيف بيستنى صاحب الأوضة يقوله الدور على مين
      this.phase = 'wait';
      this.active = null;
      if (this.pendingTurn) { const t = this.pendingTurn; this.pendingTurn = null; this.remoteTurn(t); }
      return;
    }
    this.nextTurn(true);
  }

  teamChars(ti) { return this.chars.filter(c => c.team === ti); }
  teamHP(ti) { return this.teamChars(ti).reduce((s, c) => s + c.hp, 0); }
  aliveCount(ti) { return this.teamChars(ti).filter(c => c.alive).length; }

  nextTurn(first = false) {
    if (this.net && !this.net.isHost) return;
    if (!first) this.turnTeam = 1 - this.turnTeam;
    const team = this.teams[this.turnTeam];
    const members = this.teamChars(this.turnTeam);
    for (let i = 1; i <= members.length; i++) {
      const idx = (team.ptr + i) % members.length;
      if (members[idx].alive) { team.ptr = idx; this.active = members[idx]; break; }
    }
    this.arrangeBalcony(this.active);
    this.slipperColor = nextSlipperColor(this.slipperColor, this.rng || Math.random);
    this.beginTurn();
    if (this.net) this.net.send('turn', this.snapshot());
  }

  beginTurn() {
    this.turnCount++;
    this.weapon = 'slipper';
    this.stepsLeft = 2;
    this.aim = null;
    this.remoteAim = null;
    this.phase = 'banner';
    this.phaseT = 0;
    sfx.turn();
    this.hooks.onTurn?.(this);
  }

  // ===== الأونلاين =====
  myChar(c) {
    if (!this.net || !c) return true;
    return this.net.controllerOf(this.chars.indexOf(c)) === this.net.myId;
  }
  isMyTurn() { return this.myChar(this.active); }

  snapshot() {
    return {
      turnTeam: this.turnTeam,
      ptrs: this.teams.map(t => t.ptr),
      active: this.chars.indexOf(this.active),
      slipperColor: this.slipperColor,
      chars: this.chars.map(c => ({
        hp: c.hp, alive: c.alive, x: Math.round(c.tx * 10) / 10, slot: c.slot, floor: c.floor, ammo: { ...c.ammo, slipper: 0 },
        winN: c.winN ?? null, dmg: c.dmgDealt,
      })),
    };
  }

  applySnapshot(s) {
    s.chars.forEach((d, i) => {
      const c = this.chars[i];
      if (!c) return;
      c.hp = d.hp;
      c.dmgDealt = d.dmg ?? c.dmgDealt;
      if (d.floor && (d.floor !== c.floor || c.reloc)) {
        c.reloc = null;
        c.floor = d.floor;
        c.y = floorY(this.layout, c.side, d.floor);
        c.x = c.tx = d.x;
      }
      for (const k of Object.keys(d.ammo)) if (k !== 'slipper') c.ammo[k] = d.ammo[k];
      if (c.alive && !d.alive) {
        // الشخصية خرجت عند صاحب الأوضة: ندخلها بيتها على طول
        c.alive = false; c.gone = true; c.inside = true; c.koT = KO_TIME;
        c.winN = d.winN ?? 0;
      } else if (!c.alive && d.alive) {
        c.alive = true; c.gone = false; c.inside = false; c.koT = 0; c.winN = undefined;
        c.x = d.x;
      }
      if (d.alive) { c.tx = d.x; c.slot = d.slot; }
      else if (d.winN != null) c.winN = d.winN;
    });
    this.teams.forEach((t, i) => { t.ptr = s.ptrs[i]; });
    this.turnTeam = s.turnTeam;
    this.slipperColor = s.slipperColor;
    this.hooks.onHP?.(this);
  }

  remoteTurn(s) {
    if (!this.chars.length || this.phase === 'demo') { this.pendingTurn = s; return; }
    this.projectiles = this.projectiles.filter(p => p.debris);
    this.applySnapshot(s);
    this.active = this.chars[s.active];
    this.beginTurn();
  }

  remoteOver(winner, s) {
    if (s) this.applySnapshot(s);
    this.projectiles = [];
    this.phase = 'over';
    this.winner = winner;
    sfx.win();
    this.hooks.onGameOver?.(this, winner);
  }

  remoteAimUpdate(d) {
    this.remoteAim = d && !d.cancel ? { angle: d.angle, power: d.power } : null;
  }

  // الشخصية اللي عليها الدور بتقف قدام عند السور
  arrangeBalcony(c) {
    if (!c || c.slot === 'front') return;
    const other = this.chars.find(o => o !== c && o.alive && o.team === c.team && o.floor === c.floor);
    if (other && other.slot === 'front') {
      other.slot = 'back';
      other.tx = slotX(this.layout, other.side, other.floor, 'back');
    }
    c.slot = 'front';
    c.tx = slotX(this.layout, c.side, c.floor, 'front');
  }

  // ===== الحركة: خطوة أو اتنين كل دور =====
  canStep(dir, remote = false) {
    if (this.phase !== 'aim' || this.paused || this.aim || !this.active || this.active.reloc || !(this.stepsLeft > 0)) return false;
    if (!remote && !this.isMyTurn()) return false;
    const c = this.active;
    const b = balconyBounds(this.layout, c.side, c.floor);
    const nx = clamp(c.tx + dir * 26, b.min, b.max);
    return Math.abs(nx - c.tx) > 2;
  }

  stepMove(dir, remote = false) {
    this.remoteReady(remote);
    if (!this.canStep(dir, remote)) return false;
    const c = this.active;
    const b = balconyBounds(this.layout, c.side, c.floor);
    c.tx = clamp(c.tx + dir * 26, b.min, b.max);
    this.stepsLeft--;
    sfx.step();
    this.hooks.onWeapons?.(this);
    if (!remote && this.net) this.net.send('step', { dir });
    return true;
  }

  // حركة جاية من اللاعب التاني وإحنا لسه بنعرض إعلان الدور: نبدأ الدور على طول
  remoteReady(remote) {
    if (remote && this.phase === 'banner') {
      this.phase = 'aim';
      this.hooks.onAimReady?.(this);
    }
  }

  // ===== تغيير البلكونة: تطلع أو تنزل أو تختار أي بلكونة في عمارة فريقك =====
  floorCount(c) { return this.layout.sides[c.side].floors.length; }

  // البلكونة فيها مكان؟ (كل بلكونة تشيل اتنين بالكتير)
  balconyFree(c, floor) {
    if (!c || !(floor >= 1 && floor <= this.floorCount(c)) || floor === c.floor) return false;
    return this.chars.filter(o => o !== c && o.alive && o.side === c.side && o.floor === floor).length < 2;
  }

  canGoto(floor, remote = false) {
    const c = this.active;
    if (this.phase !== 'aim' || this.aim || !c || c.reloc || !c.alive) return false;
    if (!remote && (this.paused || !this.isMyTurn())) return false;
    return this.balconyFree(c, floor);
  }

  // أقرب بلكونة فاضية فوق (1) أو تحت (-1)
  floorTarget(dir) {
    const c = this.active;
    if (!c) return 0;
    for (let f = c.floor + dir; f >= 1 && f <= this.floorCount(c); f += dir) if (this.balconyFree(c, f)) return f;
    return 0;
  }
  canFloorMove(dir) { const f = this.floorTarget(dir); return !!f && this.canGoto(f); }
  floorMove(dir) { const f = this.floorTarget(dir); return f ? this.gotoBalcony(f) : false; }

  gotoBalcony(floor, remote = false) {
    this.remoteReady(remote);
    if (!this.canGoto(floor, remote)) return false;
    const c = this.active;
    c.reloc = {
      t: 0, to: floor, fromX: c.x,
      door1: doorX(this.layout, c.side, c.floor), door2: doorX(this.layout, c.side, floor),
      toX: slotX(this.layout, c.side, floor, 'front'), moved: false, alpha: 1, flip: true,
    };
    c.tx = c.x;
    this.tapFloor = 0;
    if (!remote) sfx.click();
    sfx.step();
    if (!remote && this.net) this.net.send('goto', { floor });
    this.hooks.onWeapons?.(this);
    return true;
  }

  // الشخصية بتوصل البلكونة الجديدة: صاحبها اللي هناك يرجع ورا
  landReloc(c, floor) {
    c.floor = floor;
    c.y = floorY(this.layout, c.side, floor);
    const other = this.chars.find(o => o !== c && o.alive && o.side === c.side && o.floor === floor && o.slot === 'front');
    if (other) {
      other.slot = 'back';
      other.tx = slotX(this.layout, other.side, other.floor, 'back');
    }
    c.slot = 'front';
  }

  stepReloc(c, dt) {
    const r = c.reloc;
    r.t += dt;
    const ease = (k) => k * k * (3 - 2 * k);
    if (r.t < RELOC_IN) {
      const k = r.t / RELOC_IN;
      c.x = lerp(r.fromX, r.door1, ease(k));
      r.alpha = clamp((RELOC_IN - r.t) / 0.18, 0, 1);
      r.flip = true;
    } else if (r.t < RELOC_IN + RELOC_GAP) {
      if (!r.moved) { r.moved = true; this.landReloc(c, r.to); sfx.step(); }
      c.x = r.door2;
      r.alpha = 0;
    } else {
      if (!r.moved) { r.moved = true; this.landReloc(c, r.to); }
      const k = clamp((r.t - RELOC_IN - RELOC_GAP) / RELOC_OUT, 0, 1);
      c.x = lerp(r.door2, r.toX, ease(k));
      r.alpha = clamp((r.t - RELOC_IN - RELOC_GAP) / 0.18, 0, 1);
      r.flip = false;
      if (k >= 1) {
        c.reloc = null;
        c.x = c.tx = r.toX;
        this.hooks.onWeapons?.(this);
        return;
      }
    }
    c.tx = c.x;
  }

  // لو رسالة الرمية وصلت قبل ما الحركة تخلص عند حد تاني
  finishReloc(c, floor) {
    if (c.reloc) {
      const r = c.reloc;
      c.reloc = null;
      if (!r.moved) this.landReloc(c, r.to);
      c.x = c.tx = r.toX;
    }
    if (floor && c.floor !== floor) {
      this.landReloc(c, floor);
      c.x = c.tx = slotX(this.layout, c.side, floor, 'front');
    }
  }

  // أنهي بلكونة في عمارتي تحت الصباع؟
  balconyAt(cssX, cssY) {
    const c = this.active;
    if (!c) return 0;
    const p = this.toWorld(cssX, cssY);
    const pad = 14;
    for (let f = 1; f <= this.floorCount(c); f++) {
      const r = balconyRect(this.layout, c.side, f);
      if (p.x >= r.x - pad && p.x <= r.x + r.w + pad && p.y >= r.y - pad && p.y <= r.y + r.h + pad) return f;
    }
    return 0;
  }

  // ===== الأسلحة =====
  selectWeapon(type, remote = false) {
    this.remoteReady(remote);
    if (this.phase !== 'aim' || !this.active) return false;
    if (!remote && !this.isMyTurn()) return false;
    const a = this.active.ammo[type];
    if (!(a > 0)) return false;
    this.weapon = type;
    if (!remote) sfx.click();
    this.hooks.onWeapons?.(this);
    if (!remote && this.net) this.net.send('weapon', { type });
    return true;
  }

  // ===== التصويب =====
  canAim() { return this.phase === 'aim' && !this.paused && this.active && !this.active.reloc && this.isMyTurn(); }

  pointerDown(cssX, cssY) {
    if (this.phase === 'banner' && this.phaseT > 0.35) {
      this.phase = 'aim';
      this.hooks.onAimReady?.(this);
    }
    if (!this.canAim()) return false;
    const bf = this.balconyAt(cssX, cssY);
    this.tapFloor = bf && this.balconyFree(this.active, bf) ? bf : 0;
    this.aim = { sx: cssX, sy: cssY, cx: cssX, cy: cssY, angle: -0.2, power: 0 };
    this.updateAim();
    this.hooks.onAimStart?.(this);
    return true;
  }

  pointerMove(cssX, cssY) {
    if (!this.aim) return;
    this.aim.cx = cssX;
    this.aim.cy = cssY;
    this.updateAim();
    if (this.net) {
      const now = performance.now();
      if (!this.lastAimSend || now - this.lastAimSend > 90) {
        this.lastAimSend = now;
        this.net.send('aim', { angle: +this.aim.angle.toFixed(3), power: +this.aim.power.toFixed(3) });
      }
    }
  }

  pointerUp() {
    if (!this.aim) return;
    const a = this.aim;
    this.aim = null;
    if (a.power < 0.1) {
      if (this.net) this.net.send('aim', { cancel: true });
      this.hooks.onAimCancel?.(this);
      // لمسة على بلكونة فاضية في عمارتك = روح هناك
      const moved = Math.hypot(a.cx - a.sx, a.cy - a.sy);
      if (this.tapFloor && moved < 12) this.gotoBalcony(this.tapFloor);
      this.tapFloor = 0;
      return;
    }
    this.tapFloor = 0;
    this.throwWeapon(a.angle, a.power);
  }

  cancelAim() { this.aim = null; }

  updateAim() {
    const a = this.aim;
    const f = this.active.facing;
    const dx = (a.sx - a.cx) * f; // الاتجاه عكس السحب
    const dy = a.sy - a.cy;
    const len = Math.hypot(dx, dy);
    const maxDrag = clamp(this.cssH * 0.32, 90, 260);
    a.power = clamp(len / maxDrag, 0, 1);
    let ang = len > 4 ? Math.atan2(dy, dx) : -0.2;
    if (ang < -PI / 2) ang = AIM_MIN;
    else if (ang > PI / 2) ang = AIM_MAX;
    a.angle = clamp(ang, AIM_MIN, AIM_MAX);
  }

  releasePoint(c, a) {
    const f = c.facing;
    return { x: c.x + f * (4 + Math.cos(a) * 14), y: c.y - 58 + Math.sin(a) * 14 };
  }

  launchVelocity(angle, power, type) {
    const w = WEAPONS[type];
    const speed = (PHYS.MIN_SPEED + (PHYS.MAX_SPEED - PHYS.MIN_SPEED) * power) * w.speed;
    const f = this.active.facing;
    return { vx: Math.cos(angle) * f * speed, vy: Math.sin(angle) * speed };
  }

  throwWeapon(angle, power, remote = null) {
    const c = this.active;
    if (!c) return;
    if (remote) {
      this.weapon = remote.weapon;
      this.slipperColor = remote.color || this.slipperColor;
      if (c.reloc || (remote.floor && remote.floor !== c.floor)) this.finishReloc(c, remote.floor);
      if (Number.isFinite(remote.x)) c.x = c.tx = remote.x;
    }
    const type = this.weapon;
    const w = WEAPONS[type];
    if (!(c.ammo[type] > 0)) return;
    if (!remote && this.net) {
      this.net.send('throw', { angle, power, weapon: type, color: this.slipperColor, x: c.x, floor: c.floor });
    }
    this.remoteAim = null;
    const sp = this.releasePoint(c, angle);
    const v = this.launchVelocity(angle, power, type);
    this.projectiles.push({
      type, x: sp.x, y: sp.y, vx: v.vx, vy: v.vy, r: w.r,
      rot: 0, w: w.spin * c.facing * (0.6 + power * 0.6),
      color: type === 'slipper' ? this.slipperColor : undefined,
      team: c.team, owner: c, ownSide: c.side, hit: new Set(), age: 0, restT: 0,
      done: false, debris: false, impacts: 0, fuse: null, sndT: 0,
    });
    if (w.ammo !== Infinity) c.ammo[type]--;
    c.throwT = 0;
    c.aimAngle = angle;
    this.phase = 'flight';
    this.phaseT = 0;
    sfx.whoosh(power);
    this.hooks.onThrow?.(this);
  }

  // مسار تقريبي (جزء من الطيران بس)
  previewPath() {
    if (!this.aim || !this.active) return [];
    const c = this.active;
    const sp = this.releasePoint(c, this.aim.angle);
    const v = this.launchVelocity(this.aim.angle, this.aim.power, this.weapon);
    const r = WEAPONS[this.weapon].r;
    let x = sp.x, y = sp.y, vx = v.vx, vy = v.vy;
    const pts = [];
    const h = 1 / 240;
    const total = 0.42;                 // أقصى وقت للمسار
    const maxDX = 240;                  // أقصى مسافة بالعرض (أقل من نص المسافة للخصم)
    const x0 = x;
    for (let i = 0; i < total / h; i++) {
      vy += PHYS.GRAVITY * h;
      x += vx * h;
      y += vy * h;
      if (Math.abs(x - x0) > maxDX) break;
      if (i % 6 === 0) pts.push({ x, y });
      if (y + r > G) break;
      let hit = false;
      for (const rc of this.colliders) {
        if (rc.side === c.side && rc.kind === 'rail' && i < 60) continue;
        if (circleRect(x, y, r * 0.8, rc)) { hit = true; break; }
      }
      if (hit) { pts.push({ x, y, end: true }); break; }
    }
    return pts;
  }

  // ===== التحديث =====
  update(dt) {
    if (this.paused) return;
    dt = Math.min(dt, 0.1);
    this.acc = (this.acc || 0) + dt;
    let n = 0;
    while (this.acc >= STEP && n < 14) {
      this.tick(STEP);
      this.acc -= STEP;
      n++;
    }
    if (n >= 14) this.acc = 0;
    this.cosmetic(dt);
  }

  // كل حاجة بتأثر على نتيجة اللعب (خطوة ثابتة)
  tick(dt) {
    this.t += dt;
    this.phaseT = (this.phaseT || 0) + dt;

    for (const c of this.chars) {
      if (c.reloc) this.stepReloc(c, dt);
      else if (c.x !== c.tx) {
        const d = c.tx - c.x;
        const step = 110 * dt;
        c.x = Math.abs(d) <= step ? c.tx : c.x + Math.sign(d) * step;
      }
      c.hitT = Math.max(0, c.hitT - dt / 0.6);
      c.throwT = Math.min(1, c.throwT + dt / 0.35);
      c.stains.egg = Math.max(0, c.stains.egg - dt * 0.05);
      c.stains.wet = Math.max(0, c.stains.wet - dt * 0.08);
      if (!c.alive && !c.gone) {
        c.koT += dt;
        const k = clamp((c.koT - 0.35) / 0.9, 0, 1);
        c.x = lerp(c.koFromX, c.doorX, k * k * (3 - 2 * k));
        if (c.koT >= KO_TIME) { c.gone = true; c.inside = true; }
      }
    }

    for (const p of this.projectiles) this.stepProjectile(p, dt);
    this.projectiles = this.projectiles.filter(p => !p.done);
    this.phaseLogic();
  }

  // مؤثرات بس (مش بتأثر على النتيجة)
  cosmetic(dt) {
    this.updateParticles(dt);
    for (const f of this.floaters) { f.life -= dt; f.y += f.vy * dt; f.vy *= 0.96; }
    this.floaters = this.floaters.filter(f => f.life > 0);
    for (const pr of this.props) pr.age += dt;
    this.props = this.props.filter(pr => pr.age < PROP_LIFE + PROP_FADE);
    for (const d of this.decals) if (d.fade) d.life -= dt;
    this.decals = this.decals.filter(d => !d.fade || d.life > 0);
    this.shakeT = Math.max(0, this.shakeT - dt);
    this.cheerT = Math.max(0, (this.cheerT || 0) - dt);
    this.flashT = Math.max(0, this.flashT - dt);
  }

  phaseLogic() {
    switch (this.phase) {
      case 'banner':
        if (this.phaseT > 1.3) { this.phase = 'aim'; this.hooks.onAimReady?.(this); }
        break;
      case 'flight': {
        const live = this.projectiles.some(p => !p.debris);
        if (!live || this.phaseT > 9) {
          this.projectiles.forEach(p => { if (!p.debris) p.done = true; });
          this.phase = 'resolve';
          this.phaseT = 0;
        }
        break;
      }
      case 'resolve':
        if (this.phaseT > 1.0) {
          if (this.net && !this.net.isHost) {
            // الضيف بيستنى رسالة الدور الجاي من صاحب الأوضة
            this.phase = 'wait';
            break;
          }
          const loser = [0, 1].find(ti => this.aliveCount(ti) === 0);
          if (loser !== undefined) {
            this.phase = 'over';
            this.winner = 1 - loser;
            sfx.win();
            if (this.net) this.net.send('over', { winner: this.winner, snap: this.snapshot() });
            this.hooks.onGameOver?.(this, this.winner);
          } else {
            this.nextTurn();
          }
        }
        break;
    }
  }

  stepProjectile(p, dt) {
    p.age += dt;
    p.sndT = Math.max(0, p.sndT - dt);
    if (p.fuse !== null) {
      p.fuse -= dt;
      if (Math.random() < dt * 20) this.spark(p.x, p.y - 20);
      if (p.fuse <= 0) { this.explode(p); return; }
    }
    const sub = PHYS.SUBSTEPS;
    const h = dt / sub;
    p.contact = false;
    for (let i = 0; i < sub; i++) {
      p.vy += PHYS.GRAVITY * h;
      p.x += p.vx * h;
      p.y += p.vy * h;
      p.rot += p.w * h;

      if (!p.debris) {
        for (const c of this.chars) {
          if (!c.alive || c.team === p.team) continue;
          const hit = circleRect(p.x, p.y, p.r, this.hitbox(c));
          if (hit) {
            this.onCharHit(p, c, hit);
            if (p.done) return;
          }
        }
      }
      for (const rc of this.colliders) {
        // أول لحظة: السلاح يعدّي من فوق سور بلكونة اللي رماه
        if (p.ownSide && rc.side === p.ownSide && rc.kind === 'rail' && p.age < 0.25) continue;
        const hit = circleRect(p.x, p.y, p.r, rc);
        if (hit) {
          this.resolve(p, hit, rc.kind);
          if (p.done) return;
        }
      }
      if (p.y + p.r > G) {
        this.resolve(p, { nx: 0, ny: -1, depth: p.y + p.r - G, cx: p.x, cy: G }, 'ground');
        if (p.done) return;
      }
    }
    // سرعة الدوران بتقل
    p.w *= p.contact ? 0.9 : 0.999;
    const speed = Math.hypot(p.vx, p.vy);
    if (speed < 35 && p.contact) p.restT += dt; else p.restT = 0;
    if (p.restT > 0.3) { this.settle(p); return; }
    if (p.x < -700 || p.x > 2300 || p.y > G + 200 || p.y < -2500) { p.done = true; return; }
    if (p.age > 7) {
      if (p.type === 'tnt' && !p.debris) this.explode(p); else this.settle(p);
    }
  }

  hitbox(c) {
    const b = c.def.build || 1;
    const hw = 15 * b + 5;
    return { x: c.x - hw, y: c.y - 88, w: hw * 2, h: 88 };
  }

  onCharHit(p, c, hit) {
    const speed = Math.hypot(p.vx, p.vy);
    if (!p.hit.has(c) && speed > 120) {
      p.hit.add(c);
      const w = WEAPONS[p.type];
      if (p.type === 'tnt') { this.explode(p); return; }
      const dmg = w.dmg;
      this.damage(c, dmg, p.owner);
      this.word(w.word, hit.cx, hit.cy - 10, w.wordColor);
      this.impactStars(hit.cx, hit.cy);
      if (p.type === 'egg') c.stains.egg = 1;
      if (p.type === 'bucket' || p.type === 'waterBag') c.stains.wet = 1;
      if (p.type === 'slipper') sfx.slap();
      else if (w.clang) sfx.clang();
      else sfx.thud();
      this.shake(0.18, 5);
    }
    this.resolve(p, hit, 'char');
  }

  resolve(p, hit, kind) {
    p.x += hit.nx * hit.depth;
    p.y += hit.ny * hit.depth;
    const vn = p.vx * hit.nx + p.vy * hit.ny;
    if (hit.ny < -0.5) p.contact = true;
    if (vn >= 0) return;
    const impact = -vn;
    const w = WEAPONS[p.type] || { rest: 0.35, fric: 0.75 };

    if (!p.debris) {
      p.impacts++;
      if (w.burst === 'egg') { this.breakEgg(p, hit); return; }
      if (w.burst === 'water') { this.burstWater(p, hit); return; }
      if (w.shatter && impact > w.shatter.min) { this.shatter(p, hit, w); return; }
      if (w.clang && impact > 140 && p.sndT <= 0) { sfx.clang(); p.sndT = 0.15; }
      if (p.type === 'watermelon' && impact > 260) { this.splitMelon(p, hit); return; }
      if (p.type === 'bucket' && !p.spilled && impact > 150) this.spill(p, hit);
      if (p.type === 'tnt' && p.fuse === null) { p.fuse = w.fuse; sfx.fuse(); }
    }

    const tx = -hit.ny, ty = hit.nx;
    let vt = p.vx * tx + p.vy * ty;
    vt *= w.fric;
    const rest = impact < 70 ? 0 : kind === 'char' ? 0.25 : w.rest;
    p.vx = tx * vt + hit.nx * impact * rest;
    p.vy = ty * vt + hit.ny * impact * rest;
    p.w = lerp(p.w, vt / p.r, 0.6);

    if (impact > 120 && p.sndT <= 0) {
      sfx.bounce(Math.min(1, impact / 900));
      p.sndT = 0.08;
    }
    if (impact > 260) this.dust(hit.cx, hit.cy, 4);
  }

  settle(p) {
    p.done = true;
    if (p.type === 'shell') return;
    this.props.push({ type: p.type, x: p.x, y: p.y, rot: p.rot, spilled: p.spilled, color: p.color, age: 0 });
    if (this.props.length > 24) this.props.shift();
  }

  // ===== الضرر =====
  damage(c, amount, by) {
    if (!c.alive) return;
    const real = Math.min(c.hp, amount);
    c.hp = Math.max(0, c.hp - amount);
    c.hitT = 1;
    if (by) by.dmgDealt += real;
    // لو فيه أرقام ضرر قريبة، نطلّع الجديد لفوق علشان ميركبوش على بعض
    const near = this.floaters.filter(f => f.dmg && Math.abs(f.x - c.x) < this.px(60) && f.max - f.life < 0.5).length;
    this.floaters.push({
      text: `-${amount}`, x: c.x, y: c.y - 110 - near * this.px(20),
      vy: -70, life: 1.2, max: 1.2, color: '#ff3b3b', size: 19, dmg: true,
    });
    sfx.ouch();
    try { navigator.vibrate?.(35); } catch (e) { /* تجاهل */ }
    this.cheerT = 1.4;
    if (c.hp <= 0) {
      c.alive = false;
      c.koT = 0.0001;
      c.koFromX = c.x;
      c.tx = c.x;
      c.doorX = doorX(this.layout, c.side, c.floor);
      // الشباك اللي هيبان منه جوه البيت
      const used = new Set([
        ...this.chars.filter(o => o !== c && o.side === c.side && o.floor === c.floor && o.winN != null).map(o => o.winN),
        ...(this.neighbors || []).filter(nb => nb.side === c.side && nb.floor === c.floor).map(nb => nb.n),
      ]);
      let wn = 0;
      while (used.has(wn)) wn++;
      c.winN = wn;
      this.floaters.push({ text: 'دخل البيت!', x: c.x, y: c.y - 125, vy: -40, life: 1.6, max: 1.6, color: '#ffffff', size: 22, word: true });
      this.neighborSays(['يا لهوي!', 'يا ساتر!', 'ههههه', 'اجري!'][Math.floor(Math.random() * 4)]);
      sfx.ko();
    }
    this.hooks.onHP?.(this);
  }

  breakEgg(p, hit) {
    p.done = true;
    sfx.splat();
    this.word(WEAPONS.egg.word, hit.cx, hit.cy - 6, WEAPONS.egg.wordColor, true);
    this.addDecal('egg', hit.cx, hit.cy, 16);
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * PI * 2, s = 60 + Math.random() * 180;
      this.particles.push({
        kind: i % 3 === 0 ? 'yolk' : 'white', x: hit.cx, y: hit.cy,
        vx: Math.cos(a) * s + hit.nx * 80, vy: Math.sin(a) * s + hit.ny * 80 - 60,
        life: 0.7, max: 0.7, size: 3 + Math.random() * 3, g: 700,
      });
    }
    for (let i = 0; i < 2; i++) {
      this.projectiles.push({
        type: 'shell', debris: true, x: hit.cx + hit.nx * 6, y: hit.cy + hit.ny * 6,
        vx: hit.nx * 120 + (i ? 70 : -70), vy: hit.ny * 120 - 160, r: 5,
        rot: Math.random() * 6, w: (i ? 8 : -8), age: 0, restT: 0, done: false,
        hit: new Set(), fuse: null, sndT: 0,
      });
    }
  }

  splitMelon(p, hit) {
    p.done = true;
    sfx.crunch();
    this.word(WEAPONS.watermelon.word, hit.cx, hit.cy - 6, WEAPONS.watermelon.wordColor, true);
    this.addDecal('melon', hit.cx, hit.cy, 22);
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * PI * 2, s = 80 + Math.random() * 220;
      this.particles.push({
        kind: i % 3 === 0 ? 'seed' : 'juice', x: hit.cx, y: hit.cy,
        vx: Math.cos(a) * s + hit.nx * 60, vy: Math.sin(a) * s + hit.ny * 60 - 80,
        life: 0.9, max: 0.9, size: 3 + Math.random() * 3, g: 800, rot: Math.random() * 6,
      });
    }
    for (let i = 0; i < 2; i++) {
      const dir = i ? 1 : -1;
      this.projectiles.push({
        type: 'melonHalf', debris: true, x: p.x + dir * 6, y: p.y - 4,
        vx: p.vx * 0.25 + dir * 110, vy: -200 - Math.random() * 80, r: 13,
        rot: dir > 0 ? 0 : PI, w: dir * 6, age: 0, restT: 0, done: false,
        hit: new Set(), fuse: null, sndT: 0,
      });
    }
  }

  burstWater(p, hit) {
    p.done = true;
    const w = WEAPONS[p.type];
    sfx.splash();
    this.word(w.word, hit.cx, hit.cy - 6, w.wordColor, true);
    this.addDecal('water', hit.cx, hit.cy, 26, true);
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * PI * 2;
      const s2 = 100 + Math.random() * 240;
      this.particles.push({
        kind: 'drop', x: hit.cx, y: hit.cy,
        vx: Math.cos(a) * s2 + hit.nx * 60, vy: Math.sin(a) * s2 - 80,
        life: 0.8, max: 0.8, size: 2.5 + Math.random() * 2.5, g: 900,
      });
    }
    for (const c of this.chars) {
      if (!c.alive || c.team === p.team || p.hit.has(c)) continue;
      const d = Math.hypot(c.x - hit.cx, c.y - 50 - hit.cy);
      if (d < w.splash.r) {
        p.hit.add(c);
        c.stains.wet = 1;
        this.damage(c, w.splash.dmg, p.owner);
      }
    }
  }

  shatter(p, hit, w) {
    p.done = true;
    sfx.shatter();
    this.word(w.word, hit.cx, hit.cy - 6, w.wordColor, true);
    const cols = w.shatter.colors;
    for (let i = 0; i < 18; i++) {
      const a = Math.random() * PI * 2;
      const s2 = 90 + Math.random() * 260;
      this.particles.push({
        kind: 'shard', x: hit.cx, y: hit.cy, color: cols[i % cols.length],
        vx: Math.cos(a) * s2 + hit.nx * 60, vy: Math.sin(a) * s2 - 120,
        life: 1.1, max: 1.1, size: 3 + Math.random() * 4, g: 950, rot: Math.random() * 6,
      });
    }
    if (w.shatter.flowers) {
      for (let i = 0; i < 5; i++) {
        this.particles.push({
          kind: 'flower', x: hit.cx, y: hit.cy, color: ['#e63946', '#ffd166', '#ef476f'][i % 3],
          vx: (Math.random() - 0.5) * 200, vy: -150 - Math.random() * 150,
          life: 1.6, max: 1.6, size: 4, g: 500, rot: Math.random() * 6,
        });
      }
    }
    if (p.type === 'cup') this.addDecal('tea', hit.cx, hit.cy, 14, true);
  }

  neighborSays(text) {
    if (!this.neighbors?.length) return;
    const nb = this.neighbors[Math.floor(Math.random() * this.neighbors.length)];
    const r = windowRect(this.layout, nb.side, nb.floor, nb.n);
    this.floaters.push({ text, x: r.cx, y: r.top - 8, vy: -30, life: 1.6, max: 1.6, color: '#211b16', size: 17, word: true });
  }

  spill(p, hit) {
    p.spilled = true;
    sfx.splash();
    this.word(WEAPONS.bucket.word, hit.cx, hit.cy - 6, WEAPONS.bucket.wordColor, true);
    this.addDecal('water', hit.cx, hit.cy, 30, true);
    for (let i = 0; i < 30; i++) {
      const a = -PI / 2 + (Math.random() - 0.5) * PI * 1.4;
      const s = 120 + Math.random() * 260;
      this.particles.push({
        kind: 'drop', x: hit.cx, y: hit.cy - 4,
        vx: Math.cos(a) * s + p.vx * 0.3, vy: Math.sin(a) * s,
        life: 0.9, max: 0.9, size: 2.5 + Math.random() * 2.5, g: 900,
      });
    }
    // رشة المية بتأذي اللي جنبها
    const sp = WEAPONS.bucket.splash;
    for (const c of this.chars) {
      if (!c.alive || c.team === p.team || p.hit.has(c)) continue;
      const d = Math.hypot(c.x - hit.cx, c.y - 50 - hit.cy);
      if (d < sp.r) {
        p.hit.add(c);
        c.stains.wet = 1;
        this.damage(c, sp.dmg, p.owner);
      }
    }
  }

  explode(p) {
    if (p.done) return;
    p.done = true;
    const w = WEAPONS.tnt;
    const x = p.x, y = p.y;
    sfx.boom();
    this.shake(0.55, 16);
    this.flashT = 0.22;
    this.word(w.word, x, y - 40, w.wordColor, true, 40);
    if (Math.random() < 0.6) this.neighborSays(['يا ساتر يا رب!', 'إيه ده!', 'الحقوا!'][Math.floor(Math.random() * 3)]);
    this.addDecal('scorch', x, y, 60);
    for (const c of this.chars) {
      if (!c.alive || c.team === p.team) continue;
      const d = Math.hypot(c.x - x, c.y - 48 - y);
      if (d < w.blast) {
        const dmg = Math.round(lerp(w.dmg, 18, d / w.blast));
        this.damage(c, dmg, p.owner);
      }
    }
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * PI * 2, s = 60 + Math.random() * 380;
      this.particles.push({
        kind: 'fire', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60,
        life: 0.5 + Math.random() * 0.4, max: 0.9, size: 8 + Math.random() * 14, g: -60,
      });
    }
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * PI * 2, s = 30 + Math.random() * 120;
      this.particles.push({
        kind: 'smoke', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40,
        life: 1.2 + Math.random() * 0.8, max: 2, size: 14 + Math.random() * 16, g: -40,
      });
    }
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * PI * 2, s = 200 + Math.random() * 300;
      this.particles.push({
        kind: 'chunk', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 150,
        life: 1.2, max: 1.2, size: 3 + Math.random() * 4, g: 1000, rot: Math.random() * 6,
      });
    }
  }

  // ===== مؤثرات =====
  shake(t, mag) { this.shakeT = Math.max(this.shakeT, t); this.shakeMag = Math.max(mag, this.shakeT > 0 ? this.shakeMag : 0); }

  word(text, x, y, color, big = false, size = 28) {
    this.floaters.push({
      text, x, y, vy: -50, life: 1.1, max: 1.1, color, size: big ? size : 24, word: true,
      rot: (Math.random() - 0.5) * 0.3,
    });
  }

  impactStars(x, y) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * PI * 2;
      this.particles.push({
        kind: 'star', x, y, vx: Math.cos(a) * 160, vy: Math.sin(a) * 160,
        life: 0.35, max: 0.35, size: 6, g: 0,
      });
    }
  }

  dust(x, y, n) {
    for (let i = 0; i < n; i++) {
      this.particles.push({
        kind: 'dust', x, y, vx: (Math.random() - 0.5) * 120, vy: -Math.random() * 80,
        life: 0.5, max: 0.5, size: 3 + Math.random() * 4, g: 100,
      });
    }
  }

  spark(x, y) {
    this.particles.push({
      kind: 'spark', x, y, vx: (Math.random() - 0.5) * 120, vy: -Math.random() * 120,
      life: 0.3, max: 0.3, size: 2, g: 300,
    });
  }

  addDecal(type, x, y, r, fade = false) {
    const pts = [];
    const n = 11;
    for (let i = 0; i < n; i++) pts.push(0.6 + Math.random() * 0.6);
    this.decals.push({ type, x, y, r, pts, rot: Math.random() * PI, fade, life: 8, max: 8 });
    if (this.decals.length > 40) this.decals.shift();
  }

  updateParticles(dt) {
    for (const q of this.particles) {
      q.life -= dt;
      q.vy += (q.g || 0) * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      if (q.rot !== undefined) q.rot += dt * 8;
      if (q.y > G && q.g > 0) {
        q.y = G; q.vy *= -0.3; q.vx *= 0.6;
      }
      if (q.kind === 'smoke' || q.kind === 'fire') { q.vx *= 0.95; q.vy *= 0.95; }
    }
    this.particles = this.particles.filter(q => q.life > 0);
    if (this.particles.length > 500) this.particles.splice(0, this.particles.length - 500);
  }

  // ===== الرسم =====
  render() {
    const ctx = this.ctx;
    let sx = 0, sy = 0;
    if (this.shakeT > 0) {
      const m = this.shakeMag * Math.min(1, this.shakeT / 0.3);
      sx = (Math.random() - 0.5) * m;
      sy = (Math.random() - 0.5) * m;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.drawImage(this.layers.far, sx * this.dpr, sy * this.dpr);
    this.worldTransform(ctx, sx, sy);
    drawAnimated(ctx, this.vr, this.t, this.layout);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(this.layers.build, sx * this.dpr, sy * this.dpr);
    this.worldTransform(ctx, sx, sy);

    this.drawDecals(ctx);
    this.drawWindowScenes(ctx);
    for (const pr of this.props) {
      const fade = clamp(1 - (pr.age - PROP_LIFE) / PROP_FADE, 0, 1);
      if (fade < 1) { ctx.save(); ctx.globalAlpha = fade; }
      drawWeapon(ctx, pr.type, pr.x, pr.y, pr.rot, 1, { noWater: pr.spilled, color: pr.color });
      if (fade < 1) ctx.restore();
    }
    this.drawChars(ctx);
    for (const p of this.projectiles) {
      drawWeapon(ctx, p.type, p.x, p.y, p.rot, 1, { lit: p.type === 'tnt', t: this.t, noWater: p.spilled, color: p.color });
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(this.layers.fore, sx * this.dpr, sy * this.dpr);
    this.worldTransform(ctx, sx, sy);

    this.drawBalconyMarks(ctx);
    this.drawParticles(ctx);
    this.drawLabels(ctx);
    this.drawAim(ctx);
    this.drawFloaters(ctx);
    this.drawOffscreen(ctx);

    if (this.flashT > 0) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = `rgba(255,245,220,${this.flashT * 2.5})`;
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }

  drawDecals(ctx) {
    for (const d of this.decals) {
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(d.rot);
      const a = d.fade ? clamp(d.life / 3, 0, 1) : 1;
      ctx.globalAlpha = a;
      if (d.type === 'scorch') {
        const g = ctx.createRadialGradient(0, 0, 4, 0, 0, d.r);
        g.addColorStop(0, 'rgba(20,15,10,0.75)');
        g.addColorStop(1, 'rgba(20,15,10,0)');
        ctx.fillStyle = g;
        circle(ctx, 0, 0, d.r);
        ctx.fill();
      } else {
        const color = d.type === 'egg' ? '#fff6dc' : d.type === 'melon' ? '#e8405e'
          : d.type === 'tea' ? 'rgba(150,80,20,0.45)' : 'rgba(10,40,70,0.35)';
        ctx.fillStyle = color;
        blob(ctx, d.r, d.pts);
        ctx.fill();
        if (d.type === 'egg') {
          ctx.fillStyle = '#ffc300';
          circle(ctx, 1, 1, d.r * 0.38);
          ctx.fill();
        } else if (d.type === 'melon') {
          ctx.fillStyle = '#222';
          for (let i = 0; i < 5; i++) {
            ellipse(ctx, Math.cos(i * 1.3) * d.r * 0.5, Math.sin(i * 1.3) * d.r * 0.5, 1.4, 2.4, i);
            ctx.fill();
          }
        }
      }
      ctx.restore();
    }
  }

  // علامة على البلكونات الفاضية اللي تقدر تروحلها في دورك
  drawBalconyMarks(ctx) {
    const c = this.active;
    if (!c || this.phase !== 'aim' || this.aim || c.reloc || !this.isMyTurn() || this.paused) return;
    const col = SIDE_ACCENT[c.side === 'L' ? 0 : 1];
    const pulse = 0.55 + 0.45 * Math.sin(this.t * 4);
    for (let f = 1; f <= this.floorCount(c); f++) {
      if (!this.balconyFree(c, f)) continue;
      const r = balconyRect(this.layout, c.side, f);
      // العلامة برا البلكونة ناحية الشارع، علشان ما تغطيش على اللي واقف هناك
      const cx = c.side === 'L' ? r.x + r.w + 20 : r.x - 20, cy = r.y + r.h * 0.55;
      const up = f > c.floor;
      ctx.save();
      ctx.globalAlpha = 0.35 + 0.4 * pulse;
      ctx.setLineDash([7, 6]);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#fffaf0';
      rr(ctx, r.x + 6, r.y + 6, r.w - 12, r.h - 10, 8);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 0.85;
      circle(ctx, cx, cy, 14);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#fffaf0';
      ctx.stroke();
      const d = up ? -1 : 1; // سهم لفوق أو لتحت
      const tip = cy + d * 7, tail = cy - d * 7;
      ctx.beginPath();
      ctx.moveTo(cx, tail);
      ctx.lineTo(cx, tip);
      ctx.moveTo(cx - 6, cy + d * 1);
      ctx.lineTo(cx, tip);
      ctx.lineTo(cx + 6, cy + d * 1);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();
    }
  }

  // جيران بيتفرجوا + الشخصيات اللي دخلت بيوتها
  drawWindowScenes(ctx) {
    const scenes = [];
    for (const nb of this.neighbors || []) {
      const cheer = this.cheerT > 0 || this.phase === 'over';
      scenes.push({ side: nb.side, rect: windowRect(this.layout, nb.side, nb.floor, nb.n), def: nb.def, color: nb.def.outfitColor,
        facing: nb.facing, seed: nb.seed, pose: cheer ? 'dance' : 'idle', hp: 100, lamp: '#ffd98a' });
    }
    for (const c of this.chars) {
      if (!c.inside) continue;
      const sad = !(this.phase === 'over' && c.team === this.winner);
      scenes.push({ side: c.side, rect: windowRect(this.layout, c.side, c.floor, c.winN || 0), def: c.def,
        color: this.teams[c.team].outfit || c.def.outfitColor, facing: c.facing, seed: c.seed,
        pose: sad ? 'idle' : 'dance', hp: sad ? 10 : 100, lamp: '#ffe2b0', stains: c.stains, tag: this.teams[c.team].color });
    }
    for (const sc of scenes) this.drawWindowScene(ctx, sc);
  }

  drawWindowScene(ctx, sc) {
    const { cx, top, w, h } = sc.rect;
    const x = cx - w / 2;
    const pal = this.layout.theme.pal[sc.side];
    ctx.save();
    // جوه الأوضة منوّرة
    const g = ctx.createRadialGradient(cx, top + 18, 4, cx, top + 30, 60);
    g.addColorStop(0, sc.lamp);
    g.addColorStop(1, '#5e4126');
    ctx.fillStyle = g;
    ctx.fillRect(x, top, w, h);
    ctx.beginPath();
    ctx.rect(x, top, w, h);
    ctx.clip();
    drawCharacter(ctx, sc.def, {
      x: cx - sc.facing * 2, y: top + h + 20, color: sc.color, facing: sc.facing, t: this.t, seed: sc.seed,
      pose: sc.pose, hp: sc.hp, stains: sc.stains, scale: 1,
    });
    // انعكاس الإزاز
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath();
    ctx.moveTo(x, top + h * 0.6); ctx.lineTo(x + w * 0.5, top); ctx.lineTo(x + w * 0.7, top); ctx.lineTo(x, top + h * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // شيش مفتوح وبرواز
    ctx.fillStyle = pal.shutter;
    ctx.fillRect(x - 12, top, 9, h);
    ctx.fillRect(x + w + 3, top, 9, h);
    ctx.strokeStyle = pal.trim;
    ctx.lineWidth = 3;
    ctx.strokeRect(x - 1.5, top - 1.5, w + 3, h + 3);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(cx, top); ctx.lineTo(cx, top + h * 0.18); ctx.stroke();
    if (sc.tag) {
      // علامة صغيرة بلون الفريق على العتبة
      ctx.fillStyle = sc.tag;
      ctx.fillRect(x + 4, top + h + 3, w - 8, 4);
    }
  }

  charPose(c) {
    if (c === this.active && (this.phase === 'aim' || this.phase === 'banner')) {
      const aim = this.aim || this.remoteAim;
      return {
        pose: this.phase === 'aim' ? 'aim' : 'idle',
        aimAngle: aim ? aim.angle : -0.25,
        pull: aim ? aim.power : 0,
        weapon: this.phase === 'aim' ? this.weapon : null,
        weaponColor: this.weapon === 'slipper' ? this.slipperColor : undefined,
      };
    }
    if (this.phase === 'over' && c.team === this.winner && c.alive) return { pose: 'dance' };
    if (c.throwT < 1) return { pose: 'throw', aimAngle: c.aimAngle || 0 };
    return { pose: 'idle' };
  }

  drawChars(ctx) {
    const list = this.chars.filter(c => !c.gone).sort((a, b) => (a === this.active) - (b === this.active));
    for (const c of list) {
      const pose = this.charPose(c);
      ctx.save();
      const x = c.x, y = c.y;
      let facing = c.facing;
      if (c.reloc) {
        // داخل من باب البلكونة وطالع من باب البلكونة التانية
        if (c.reloc.flip) facing = -c.facing;
        ctx.globalAlpha = c.reloc.alpha;
      }
      if (!c.alive) {
        // ماشي ناحية باب البلكونة وبيختفي جوه
        if (c.koT > 0.35) facing = -c.facing;
        ctx.globalAlpha = clamp(1 - (c.koT - 1.25) / 0.45, 0, 1);
      }
      drawCharacter(ctx, c.def, {
        x, y, color: this.teams[c.team].outfit || c.def.outfitColor, facing, t: this.t, seed: c.seed,
        hp: c.hp, hitT: c.hitT, throwT: c.throwT, stains: c.stains, ...pose,
        ...(c.alive ? {} : { pose: 'idle', hp: 5, hitT: c.koT < 0.35 ? 1 - c.koT / 0.35 : 0 }),
      });
      ctx.restore();
    }
  }

  drawLabels(ctx) {
    if (this.phase === 'demo') return;
    const barW = Math.max(46, this.px(30));
    const barH = Math.max(6, this.px(5));
    for (const c of this.chars) {
      if (!c.alive) continue;
      const x = c.x, y = c.y - 98;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      rr(ctx, x - barW / 2 - 1.5, y - 1.5, barW + 3, barH + 3, 3);
      ctx.fill();
      const k = c.hp / MAX_HP;
      ctx.fillStyle = k > 0.6 ? '#4caf50' : k > 0.3 ? '#ffb300' : '#e53935';
      rr(ctx, x - barW / 2, y, barW * k, barH, 2);
      ctx.fill();
      ctx.fillStyle = this.teams[c.team].color;
      circle(ctx, x - barW / 2 - this.px(5), y + barH / 2, Math.max(3.5, this.px(3)));
      ctx.fill();
    }
    // سهم + اسم الشخصية اللي عليها الدور
    const a = this.active;
    if (a && a.alive && (this.phase === 'aim' || this.phase === 'banner')) {
      const bounce = Math.sin(this.t * 6) * 4;
      const fs = Math.max(14, this.px(11));
      const y = a.y;
      if (!this.aim) {
        ctx.font = `700 ${fs}px "Marhey", sans-serif`;
        ctx.direction = 'ltr';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.lineWidth = Math.max(3, this.px(3));
        ctx.strokeStyle = 'rgba(0,0,0,0.75)';
        ctx.strokeText(a.def.name, a.x, y - 102);
        ctx.fillStyle = '#fff';
        ctx.fillText(a.def.name, a.x, y - 102);
      }
      // سهم ناحية الشارع
      const ax = a.x + a.facing * Math.max(34, this.px(22));
      const ay = y - 62 + bounce;
      const s = Math.max(9, this.px(7));
      ctx.fillStyle = this.teams[a.team].color;
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = Math.max(2, this.px(1.5));
      ctx.beginPath();
      ctx.moveTo(ax + a.facing * s, ay);
      ctx.lineTo(ax - a.facing * s * 0.4, ay - s * 0.8);
      ctx.lineTo(ax - a.facing * s * 0.4, ay + s * 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  drawAim(ctx) {
    if (!this.aim || !this.active) return;
    const pts = this.previewPath();
    const n = pts.length;
    const r0 = Math.max(4, this.px(3.2));
    pts.forEach((p, i) => {
      // النقط بتبهت وتصغر لحد ما تختفي
      const k = Math.pow(1 - i / Math.max(1, n), 1.4);
      if (k < 0.04) return;
      ctx.fillStyle = `rgba(255,255,255,${0.95 * k})`;
      ctx.strokeStyle = `rgba(0,0,0,${0.35 * k})`;
      ctx.lineWidth = 1.5;
      circle(ctx, p.x, p.y, r0 * (0.35 + 0.65 * k));
      ctx.fill();
      ctx.stroke();
    });
    // عداد القوة
    const c = this.active;
    const pw = this.aim.power;
    const cx = c.x, cy = c.y - 52;
    const R = Math.max(54, this.px(34));
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(5, this.px(4));
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.arc(cx, cy, R, PI * 0.75, PI * 2.25);
    ctx.stroke();
    ctx.strokeStyle = pw < 0.5 ? '#7bd389' : pw < 0.8 ? '#ffd166' : '#ef476f';
    ctx.beginPath();
    ctx.arc(cx, cy, R, PI * 0.75, PI * 0.75 + PI * 1.5 * pw);
    ctx.stroke();
    const fs = Math.max(13, this.px(11));
    ctx.font = `700 ${fs}px "Marhey", sans-serif`;
    ctx.direction = 'ltr';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    const txt = `${Math.round(pw * 100)}%`;
    ctx.strokeText(txt, cx, cy + R + fs * 0.2);
    ctx.fillStyle = '#fff';
    ctx.fillText(txt, cx, cy + R + fs * 0.2);
  }

  drawParticles(ctx) {
    for (const q of this.particles) {
      const k = clamp(q.life / q.max, 0, 1);
      switch (q.kind) {
        case 'drop':
          ctx.fillStyle = `rgba(72,202,228,${0.9 * k + 0.1})`;
          ellipse(ctx, q.x, q.y, q.size * 0.7, q.size * 1.4, Math.atan2(q.vy, q.vx) + PI / 2);
          ctx.fill();
          break;
        case 'yolk': ctx.fillStyle = '#ffc300'; circle(ctx, q.x, q.y, q.size * k + 1); ctx.fill(); break;
        case 'white': ctx.fillStyle = '#fffbea'; circle(ctx, q.x, q.y, q.size * k + 1); ctx.fill(); break;
        case 'juice': ctx.fillStyle = '#ef476f'; circle(ctx, q.x, q.y, q.size * k + 1); ctx.fill(); break;
        case 'seed': ctx.fillStyle = '#222'; ellipse(ctx, q.x, q.y, 1.6, 2.8, q.rot); ctx.fill(); break;
        case 'fire': {
          const g = k > 0.6 ? '#fff3b0' : k > 0.35 ? '#ffb703' : '#fb5607';
          ctx.fillStyle = g;
          ctx.globalAlpha = Math.min(1, k * 1.6);
          circle(ctx, q.x, q.y, q.size * (0.5 + k * 0.6));
          ctx.fill();
          ctx.globalAlpha = 1;
          break;
        }
        case 'smoke':
          ctx.fillStyle = `rgba(70,70,75,${0.45 * k})`;
          circle(ctx, q.x, q.y, q.size * (1.6 - k * 0.6));
          ctx.fill();
          break;
        case 'shard':
          ctx.fillStyle = q.color;
          ctx.strokeStyle = 'rgba(0,0,0,0.3)';
          ctx.lineWidth = 0.8;
          ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.rot);
          ctx.beginPath();
          ctx.moveTo(-q.size, -q.size * 0.4); ctx.lineTo(q.size * 0.8, -q.size * 0.6); ctx.lineTo(q.size * 0.2, q.size * 0.7);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.restore();
          break;
        case 'flower':
          ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.rot);
          ctx.fillStyle = q.color;
          for (let i = 0; i < 5; i++) {
            const a = (i / 5) * PI * 2;
            circle(ctx, Math.cos(a) * 2.6, Math.sin(a) * 2.6, 2.1);
            ctx.fill();
          }
          ctx.fillStyle = '#ffd166';
          circle(ctx, 0, 0, 1.6);
          ctx.fill();
          ctx.restore();
          break;
        case 'chunk':
          ctx.fillStyle = '#5d4e41';
          ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.rot);
          ctx.fillRect(-q.size / 2, -q.size / 2, q.size, q.size);
          ctx.restore();
          break;
        case 'star':
          ctx.fillStyle = `rgba(255,255,255,${k})`;
          star(ctx, q.x, q.y, q.size * (0.5 + k), q.size * 0.4, 4);
          ctx.fill();
          break;
        case 'dust':
          ctx.fillStyle = `rgba(210,195,170,${0.7 * k})`;
          circle(ctx, q.x, q.y, q.size * (1.4 - k * 0.4));
          ctx.fill();
          break;
        case 'spark':
          ctx.strokeStyle = `rgba(255,214,10,${k})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(q.x, q.y); ctx.lineTo(q.x - q.vx * 0.03, q.y - q.vy * 0.03);
          ctx.stroke();
          break;
      }
    }
  }

  drawFloaters(ctx) {
    for (const f of this.floaters) {
      const k = clamp(f.life / f.max, 0, 1);
      const age = f.max - f.life;
      const pop = age < 0.15 ? 0.6 + (age / 0.15) * 0.6 : 1.2 - Math.min(0.2, (age - 0.15));
      const fs = this.px(f.size) * pop;
      ctx.save();
      ctx.translate(f.x, f.y);
      if (f.rot) ctx.rotate(f.rot);
      ctx.globalAlpha = Math.min(1, k * 2);
      ctx.font = `${fs}px "Rakkas", "Marhey", sans-serif`;
      ctx.direction = f.dmg ? 'ltr' : 'rtl';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(4, fs * 0.18);
      ctx.strokeStyle = f.word ? '#fff' : 'rgba(0,0,0,0.8)';
      ctx.strokeText(f.text, 0, 0);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, 0, 0);
      ctx.restore();
    }
  }

  // سهم لو السلاح طلع برا الشاشة من فوق
  drawOffscreen(ctx) {
    for (const p of this.projectiles) {
      if (p.debris || p.y > this.vr.y0 - 5) continue;
      const x = clamp(p.x, this.vr.x0 + 20, this.vr.x1 - 20);
      const y = this.vr.y0 + this.px(14);
      const s = this.px(9);
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.moveTo(x, y - s); ctx.lineTo(x - s * 0.8, y + s * 0.4); ctx.lineTo(x + s * 0.8, y + s * 0.4);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function blob(ctx, r, pts) {
  const n = pts.length;
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * PI * 2;
    const rad = r * pts[i % n];
    const x = Math.cos(a) * rad, y = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else {
      const pa = ((i - 0.5) / n) * PI * 2;
      const pr = r * (pts[(i - 1) % n] + pts[i % n]) / 2 * 1.15;
      ctx.quadraticCurveTo(Math.cos(pa) * pr, Math.sin(pa) * pr, x, y);
    }
  }
  ctx.closePath();
}

export { rgba };
