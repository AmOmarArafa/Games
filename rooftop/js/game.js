// منطق الخناقة: الفيزياء، الضرب، الأسلحة، الأرواح، الكاميرا، والمؤثرات
import * as THREE from '../vendor/three.min.js';
import {
  CHAR_BY_ID, CHARACTERS, PHYS, BLAST, MOVES, WEAPONS, WEAPON_IDS, THROWN, PLATFORMS, SPAWNS, PLAYER_COLORS,
} from './config.js';
import { buildCharacter, poseCharacter, setWeapon, setAlpha, buildWeapon, toon } from './char3d.js';
import { buildStage } from './stage.js';
import { sfx } from './audio.js';

const DT = 1 / 60;
const D2R = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const STATES = ['idle', 'run', 'air', 'attack', 'hitstun', 'dodge', 'dead', 'out'];
const MOVE_IDS = [...Object.keys(MOVES), 'throw'];
const EMPTY_INPUT = { left: false, right: false, up: false, down: false, jump: false, light: false, heavy: false, dodge: false, throw: false };

export function dmgColor(d) {
  const stops = [[0, [255, 255, 255]], [50, [255, 238, 88]], [100, [255, 152, 0]], [150, [229, 57, 53]], [210, [120, 10, 20]]];
  for (let i = 1; i < stops.length; i++) {
    if (d <= stops[i][0]) {
      const [a, ca] = stops[i - 1], [b, cb] = stops[i];
      const k = (d - a) / (b - a);
      return `rgb(${ca.map((c, j) => Math.round(lerp(c, cb[j], k))).join(',')})`;
    }
  }
  return 'rgb(120,10,20)';
}

function seeded(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

// المسافة من نقطة لخط (علشان جسم الشخصية كبسولة)
function distToSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}

// ===================== المقاتل =====================
class Fighter {
  constructor(game, o) {
    this.game = game;
    this.id = o.id;
    this.name = o.name;
    this.def = CHAR_BY_ID[o.charId] || CHARACTERS[0];
    this.slot = o.slot;
    this.color = PLAYER_COLORS[o.slot % PLAYER_COLORS.length];
    this.local = !!o.local;
    this.isBot = !!o.bot;
    this.bot = null;
    this.stocks = PHYS.STOCKS;
    this.kos = 0;
    this.dmgDealt = 0;
    this.input = { ...EMPTY_INPUT };
    this.prev = { ...EMPTY_INPUT };
    this.attackSeq = 0;
    this.rig = buildCharacter(this.def);
    this.rig.marker.material = this.rig.marker.material.clone();
    this.rig.marker.material.color.set(this.color);
    game.scene.add(this.rig.root);
    const sh = new THREE.Mesh(new THREE.CircleGeometry(0.45, 20), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2;
    game.scene.add(sh);
    this.shadow = sh;
    const sp = SPAWNS[o.slot % SPAWNS.length];
    this.spawn(sp[0], sp[1] + 0.01, false);
    this.facing = sp[0] < 0 ? 1 : -1;
    // للاعبين اللي على أجهزة تانية
    this.net = null;
  }

  spawn(x, y, invuln = true) {
    this.x = x; this.y = y; this.vx = 0; this.vy = 0;
    this.state = 'air';
    this.stateT = 0;
    this.onGround = false;
    this.airJumps = PHYS.AIR_JUMPS;
    this.airDodge = false;
    this.damage = 0;
    this.weapon = null;
    this.weaponColor = null;
    this.invuln = invuln ? PHYS.SPAWN_INVULN : 0;
    this.dodgeCD = 0;
    this.hitstun = 0;
    this.hitpause = 0;
    this.move = null;
    this.moveT = 0;
    this.hitSet = new Set();
    this.dropT = 0;
    this.pickCD = 0;
    this.flipT = 1;
    this.lastHitBy = null;
    this.lastHitT = 0;
  }

  pressed(k) { return this.input[k] && !this.prev[k]; }
  get alive() { return this.state !== 'dead' && this.state !== 'out'; }

  moveTiming() {
    const m = this.move === 'throw' ? { t: [0.1, 0.06, 0.16] } : MOVES[this.move];
    const sp = this.weapon ? WEAPONS[this.weapon].speed : 1;
    return m.t.map((v) => v / sp);
  }

  startMove(name) {
    this.state = 'attack';
    this.move = name;
    this.moveT = 0;
    this.hitSet = new Set();
    this.attackSeq++;
    if (name === 'heavyUp' && !this.onGround) this.vy = Math.max(this.vy, 6);
    sfx.whoosh(name.startsWith('heavy') || name === 'meteor' ? 1 : 0.4);
  }

  // ===== تحديث المقاتل اللي بيتحكم فيه الجهاز ده =====
  step(dt) {
    const g = this.game;
    if (this.state === 'out') return;
    if (this.state === 'dead') {
      this.respawnT -= dt;
      if (this.respawnT <= 0) {
        this.spawn(0, 9.5);
        g.onRespawn(this);
      }
      return;
    }
    this.invuln = Math.max(0, this.invuln - dt);
    this.dodgeCD = Math.max(0, this.dodgeCD - dt);
    this.dropT = Math.max(0, this.dropT - dt);
    this.pickCD = Math.max(0, this.pickCD - dt);
    this.flipT += dt;
    if (this.hitpause > 0) { this.hitpause -= dt; return; }
    this.stateT += dt;
    const inp = this.input;
    const dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    let grav = PHYS.GRAV, maxFall = inp.down && !this.onGround && this.state !== 'hitstun' ? PHYS.FAST_FALL : PHYS.MAX_FALL;

    if (this.state === 'hitstun') {
      this.hitstun -= dt;
      this.vx *= PHYS.KB_DECAY;
      // تحكم بسيط وإنت طاير
      this.vx += dir * 6 * dt;
      if (this.hitstun <= 0) this.setFree();
    } else if (this.state === 'dodge') {
      grav = this.onGround ? PHYS.GRAV : PHYS.GRAV * 0.15;
      if (this.stateT > PHYS.DODGE_TIME) {
        this.vx *= 0.4;
        if (!this.onGround) this.vy = Math.min(this.vy, 0);
        this.setFree();
      }
    } else if (this.state === 'attack') {
      const [a, b, c] = this.moveTiming();
      const air = !this.onGround;
      // حركة خفيفة وإنت بتضرب
      if (air) this.vx = lerp(this.vx, dir * PHYS.AIR_MAX * 0.6, dt * 4);
      else this.vx = lerp(this.vx, 0, dt * 10);
      if (this.move === 'meteor' || this.move === 'stomp') { if (this.moveT > a) this.vy = Math.min(this.vy, -9); }
      if (this.moveT >= a && this.moveT < a + b) {
        if (this.move === 'throw') { if (this.weapon) g.throwWeapon(this); }
        else g.checkHits(this);
      }
      this.moveT += dt;
      if (this.moveT >= a + b + c) this.setFree();
    } else {
      // حرية حركة
      if (this.onGround) {
        const target = dir * PHYS.RUN;
        const acc = dir ? PHYS.GROUND_ACC : PHYS.GROUND_FRIC;
        this.vx += clamp(target - this.vx, -acc * dt, acc * dt);
        if (dir) this.facing = dir;
        this.state = Math.abs(this.vx) > 0.6 ? 'run' : 'idle';
      } else {
        const target = dir * PHYS.AIR_MAX;
        if (dir) this.vx += clamp(target - this.vx, -PHYS.AIR_ACC * dt, PHYS.AIR_ACC * dt);
        if (dir) this.facing = dir;
        this.state = 'air';
      }
      // نط
      if (this.pressed('jump') || (this.pressed('up') && !inp.light && !inp.heavy && g.upJumps)) {
        if (this.onGround) {
          this.vy = PHYS.JUMP_V; this.onGround = false; sfx.step();
        } else if (this.airJumps > 0) {
          this.airJumps--; this.vy = PHYS.AIR_JUMP_V; this.flipT = 0; sfx.step();
        }
      }
      // نزول من المنصة الصغيرة
      if (this.onGround && this.pressed('down') && !PLATFORMS[this.platform]?.solid) {
        this.dropT = 0.25; this.onGround = false; this.y -= 0.05; this.vy = -2;
      }
      // ضرب
      if (this.pressed('light')) {
        const m = this.onGround ? (inp.up ? 'upper' : inp.down ? 'sweep' : 'jab') : (inp.down ? 'stomp' : inp.up ? 'upper' : 'jab');
        this.startMove(m);
      } else if (this.pressed('heavy')) {
        const m = this.onGround ? (inp.up ? 'heavyUp' : inp.down ? 'heavyDown' : 'heavy') : (inp.down ? 'meteor' : inp.up ? 'heavyUp' : 'heavy');
        this.startMove(m);
      } else if (this.pressed('throw') && this.weapon) {
        this.startMove('throw');
      } else if (this.pressed('dodge') && this.dodgeCD <= 0 && (this.onGround || !this.airDodge)) {
        this.state = 'dodge';
        this.stateT = 0;
        this.invuln = Math.max(this.invuln, PHYS.DODGE_TIME);
        this.dodgeCD = PHYS.DODGE_CD;
        const dy = (inp.up ? 1 : 0) - (inp.down ? 1 : 0);
        if (dir || (!this.onGround && dy)) {
          const len = Math.hypot(dir, this.onGround ? 0 : dy) || 1;
          this.vx = (dir / len) * PHYS.DODGE_SPEED;
          if (!this.onGround) this.vy = (dy / len) * PHYS.DODGE_SPEED * 0.8;
        } else { this.vx *= 0.2; if (!this.onGround) this.vy = 0; }
        if (!this.onGround) this.airDodge = true;
        sfx.whoosh(0.3);
      }
    }

    // ===== الفيزيا =====
    const py = this.y;
    this.vy = Math.max(this.vy - grav * dt, -maxFall);
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.collide(py);
    g.checkPickups(this);
    // خرج برا الخريطة؟
    if (this.x < BLAST.left || this.x > BLAST.right || this.y < BLAST.bottom || this.y > BLAST.top) g.ko(this);
  }

  setFree() {
    this.move = null;
    this.state = this.onGround ? 'idle' : 'air';
    this.stateT = 0;
  }

  collide(prevY) {
    const r = PHYS.RADIUS;
    const wasGround = this.onGround;
    this.onGround = false;
    if (this.vy <= 0) {
      for (let i = 0; i < PLATFORMS.length; i++) {
        const p = PLATFORMS[i];
        if (!p.solid && this.dropT > 0) continue;
        if (this.x < p.x1 - 0.12 || this.x > p.x2 + 0.12) continue;
        if (prevY >= p.y - 0.02 && this.y <= p.y) {
          this.y = p.y;
          if (this.state === 'hitstun' && this.vy < -14) {
            // خبطة جامدة في الأرض: بيتنطّط
            this.vy = -this.vy * 0.45;
            this.game.dust(this.x, p.y, 1.2);
            sfx.thud();
            this.y = p.y + 0.01;
            continue;
          }
          this.vy = 0;
          this.onGround = true;
          this.platform = i;
          if (!wasGround) {
            this.airJumps = PHYS.AIR_JUMPS;
            this.airDodge = false;
            if (prevY - p.y > 0.05 || this.vy < -6) this.game.dust(this.x, p.y, 0.6);
            if (this.state === 'attack' && (this.move === 'stomp' || this.move === 'meteor' || this.move === 'jab' || this.move === 'heavy' || this.move === 'upper' || this.move === 'heavyUp')) {
              // الضربة في الهوا بتخلص لما تلمس الأرض
              this.setFree();
            }
          }
          break;
        }
      }
    }
    // حيطة العمارة (ماحدش يدخل جوه السطوح من تحت)
    const roof = PLATFORMS[0];
    if (this.y < roof.y - 0.02 && this.x > roof.x1 - r && this.x < roof.x2 + r) {
      if (this.x < 0) this.x = roof.x1 - r; else this.x = roof.x2 + r;
      this.vx = this.state === 'hitstun' ? -this.vx * 0.4 : 0;
    }
  }

  receiveHit(h) {
    if (!this.alive || this.invuln > 0) return false;
    this.damage = Math.min(999, this.damage + h.dmg);
    this.vx = h.vx;
    this.vy = h.vy;
    this.state = 'hitstun';
    this.stateT = 0;
    this.hitstun = h.stun;
    this.hitpause = h.hp;
    this.move = null;
    this.onGround = false;
    if (this.vy > 0) this.y += 0.05;
    this.lastHitBy = h.by;
    this.lastHitT = this.game.time;
    this.airJumps = Math.max(this.airJumps, 1);
    this.airDodge = false;
    this.hurtSpinOn = Math.hypot(h.vx, h.vy) > 15;
    return true;
  }

  // ===== حالة جاية من جهاز تاني =====
  applyNet(s, now) {
    this.net = { ...s, at: now };
    this.damage = s.d;
    this.stocks = s.k;
    this.facing = s.f;
    const st = STATES[s.s] || 'idle';
    if (st !== this.state) { this.stateT = 0; if (st === 'air' && this.state !== 'attack') this.flipT = 1; }
    if ((this.state === 'dead' || this.state === 'out') && st !== 'dead' && st !== 'out') { this.x = s.x; this.y = s.y; }
    this.state = st;
    this.move = s.m >= 0 ? MOVE_IDS[s.m] : null;
    this.moveT = s.mt;
    this.invuln = s.i ? 0.2 : 0;
    const w = s.w >= 0 ? WEAPON_IDS[s.w] : null;
    this.weapon = w;
    this.weaponColor = s.wc || null;
    if (s.fl) this.flipT = 0;
  }

  netState() {
    const s = {
      x: +this.x.toFixed(3), y: +this.y.toFixed(3), vx: +this.vx.toFixed(2), vy: +this.vy.toFixed(2),
      f: this.facing, s: STATES.indexOf(this.state), m: this.move ? MOVE_IDS.indexOf(this.move) : -1,
      mt: +this.moveT.toFixed(3), d: Math.round(this.damage), k: this.stocks,
      w: this.weapon ? WEAPON_IDS.indexOf(this.weapon) : -1, i: this.invuln > 0 ? 1 : 0, g: this.onGround ? 1 : 0,
    };
    if (this.weaponColor) s.wc = this.weaponColor;
    if (this.flipT < 0.1) s.fl = 1;
    return s;
  }

  // الجهاز التاني: بنقرّب المكان بالسرعة لحد ما توصل الحالة الجاية
  netStep(dt, now) {
    const n = this.net;
    if (!n) return;
    this.stateT += dt;
    this.flipT += dt;
    if (this.state === 'attack') this.moveT += dt;
    const age = Math.min(0.15, (now - n.at) / 1000);
    let tx = n.x + n.vx * age, ty = n.y + (n.g ? 0 : n.vy * age - 0.5 * PHYS.GRAV * age * age);
    if (n.g) ty = n.y;
    const k = Math.min(1, dt * 16);
    if (Math.hypot(tx - this.x, ty - this.y) > 4) { this.x = tx; this.y = ty; }
    this.x = lerp(this.x, tx, k);
    this.y = lerp(this.y, ty, k);
    this.vx = n.vx; this.vy = n.vy;
    this.onGround = !!n.g;
  }

  // ===== الرسم =====
  render(dt, t) {
    const rig = this.rig;
    const show = this.alive;
    rig.root.visible = show;
    this.shadow.visible = show;
    if (!show) return;
    rig.root.position.set(this.x, this.y, 0);
    let anim = 'idle', prog = 0, windup = false;
    if (this.game.over) anim = this.game.winnerId === this.id ? 'dance' : 'sad';
    else if (this.state === 'attack' && this.move) {
      anim = 'attack';
      const [a, b, c] = this.moveTiming();
      windup = this.moveT < a;
      prog = clamp((this.moveT - a) / (b + c), 0, 1);
    } else if (this.state === 'hitstun') anim = 'hurt';
    else if (this.state === 'dodge') anim = 'dodge';
    else if (this.state === 'run') anim = 'run';
    else if (this.state === 'air') anim = 'air';
    setWeapon(rig, this.weapon, this.weapon === 'slipper' ? (this.weaponColor || '#1e88e5') : null);
    poseCharacter(rig, {
      anim, move: this.move, prog, windup, facing: this.facing, t, vy: this.vy,
      flip: this.flipT < 0.42 ? (this.flipT / 0.42) * Math.PI * 2 : 0,
      hurtSpin: this.state === 'hitstun' && this.hurtSpinOn ? this.stateT * 14 : 0,
      dodgeSpin: this.state === 'dodge' && !this.onGround ? this.stateT * 16 : 0,
    }, dt);
    // شفاف وقت التفادي والحماية
    const blink = this.invuln > 0 && this.state !== 'dodge' ? (Math.sin(t * 30) > 0 ? 0.45 : 0.85) : 1;
    setAlpha(rig, this.state === 'dodge' ? 0.5 : blink);
    // الضل على أقرب منصة تحت
    let gy = null;
    for (const p of PLATFORMS) {
      if (this.x >= p.x1 - 0.1 && this.x <= p.x2 + 0.1 && p.y <= this.y + 0.01 && (gy === null || p.y > gy)) gy = p.y;
    }
    if (gy === null) this.shadow.visible = false;
    else {
      const h = this.y - gy;
      this.shadow.position.set(this.x, gy + 0.02, 0.1);
      const s = clamp(1 - h / 8, 0.25, 1);
      this.shadow.scale.setScalar(s);
      this.shadow.material.opacity = 0.3 * s;
    }
  }

  dispose() {
    this.game.scene.remove(this.rig.root);
    this.game.scene.remove(this.shadow);
  }
}

// ===================== اللعبة =====================
export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, 16 / 9, 0.5, 900);
    this.camera.position.set(0, 4, 24);
    this.stage = buildStage(this.scene);
    this.fighters = [];
    this.pickups = [];
    this.projectiles = [];
    this.fx = [];
    this.time = 0;
    this.acc = 0;
    this.running = false;
    this.paused = false;
    this.over = false;
    this.hooks = {};
    this.net = null;
    this.upJumps = false;
    this.camTarget = new THREE.Vector3(0, 3, 0);
    this.camDist = 22;
    this.shake = 0;
    this.sparkGeo = new THREE.OctahedronGeometry(0.16, 0);
    this.resize();
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth, h = this.canvas.clientHeight || window.innerHeight;
    const pr = Math.min(window.devicePixelRatio || 1, w > 1200 ? 1.5 : 1.75);
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  // players = [{ id, name, charId, local, bot }]
  start({ players, seed = Date.now(), net = null, myId = null }) {
    this.clear();
    this.rng = seeded(seed);
    this.net = net;
    this.myId = myId;
    this.over = false;
    this.winnerId = null;
    this.time = 0;
    this.spawnT = 4;
    this.pickSeq = 0;
    this.projSeq = 0;
    this.sendT = 0;
    this.fighters = players.map((p, i) => new Fighter(this, { ...p, slot: i }));
    this.running = true;
    this.paused = false;
    this.hooks.onStart?.(this);
  }

  clear() {
    for (const f of this.fighters) f.dispose();
    for (const p of this.pickups) this.scene.remove(p.mesh);
    for (const p of this.projectiles) this.scene.remove(p.mesh);
    for (const e of this.fx) this.scene.remove(e.obj);
    this.fighters = []; this.pickups = []; this.projectiles = []; this.fx = [];
    this.running = false;
  }

  fighter(id) { return this.fighters.find((f) => f.id === id); }
  get me() { return this.fighters.find((f) => f.id === this.myId) || this.fighters.find((f) => f.local && !f.isBot); }
  isHost() { return !this.net || this.net.isHost; }

  // ===== الحلقة =====
  update(dt) {
    if (!this.running) { this.render(dt); return; }
    if (!this.paused) {
      this.acc = Math.min(this.acc + dt, 0.1);
      while (this.acc >= DT) {
        this.tick(DT);
        this.acc -= DT;
      }
    }
    this.render(dt);
  }

  tick(dt) {
    this.time += dt;
    const now = performance.now();
    for (const f of this.fighters) {
      if (f.local) {
        if (f.bot) f.bot.think(dt);
        else if (f.id === this.myId && this.inputSource) f.input = this.inputSource();
        f.step(dt);
        f.prev = { ...f.input };
      } else f.netStep(dt, now);
    }
    this.stepPickups(dt);
    this.stepProjectiles(dt);
    // سلاح جديد من السما
    if (this.isHost() && !this.over) {
      this.spawnT -= dt;
      if (this.spawnT <= 0) {
        this.spawnT = 6 + this.rng() * 5;
        if (this.pickups.length < 3) {
          const p = PLATFORMS[Math.floor(this.rng() * PLATFORMS.length)];
          const x = lerp(p.x1 + 0.6, p.x2 - 0.6, this.rng());
          const type = WEAPON_IDS[Math.floor(this.rng() * WEAPON_IDS.length)];
          const id = 'w' + (++this.pickSeq);
          const color = ['#1e88e5', '#e53935', '#43a047', '#fdd835', '#ec407a'][Math.floor(this.rng() * 5)];
          this.addPickup({ id, type, x, color });
          this.net?.send('wsp', { id, type, x, color });
        }
      }
    }
    // إرسال حالتي
    if (this.net) {
      this.sendT -= dt;
      if (this.sendT <= 0) {
        this.sendT = 1 / 12;
        const me = this.me;
        if (me) this.net.send('st', me.netState());
      }
    }
    if (this.isHost() && !this.over) this.checkOver();
  }

  // ===== الضرب =====
  checkHits(a) {
    const m = MOVES[a.move];
    if (!m) return;
    const w = a.weapon ? WEAPONS[a.weapon] : null;
    const reach = w ? w.reach : 1;
    const hx = a.x + a.facing * m.off[0] * (m.both ? 0 : reach);
    const hy = a.y + m.off[1];
    const hr = m.r * (w ? 1 + (reach - 1) * 0.55 : 1);
    for (const v of this.fighters) {
      if (v === a || !v.alive || v.invuln > 0 || a.hitSet.has(v.id)) continue;
      const d = distToSeg(hx, hy, v.x, v.y + 0.4, v.x, v.y + 1.55);
      if (d > hr + 0.4) continue;
      a.hitSet.add(v.id);
      const dmg = Math.round(m.dmg * (w ? w.dmg : 1));
      const after = v.damage + dmg;
      const speed = (m.base + after * m.grow) * (w ? w.kb : 1);
      let ang = m.ang;
      let fx = a.facing;
      if (m.both) fx = v.x >= a.x ? 1 : -1;
      if (ang < 0 && v.onGround) ang = 50; // الضربة لتحت على واحد واقف بتطيّره لفوق شوية
      const vx = Math.cos(ang * D2R) * fx * speed;
      const vy = Math.sin(ang * D2R) * speed;
      const hit = {
        by: a.id, to: v.id, dmg, vx, vy,
        stun: 0.12 + speed * 0.02, hp: 0.045 + dmg * 0.0035,
        x: (hx + v.x) / 2, y: (hy + v.y + 1) / 2, heavy: speed > 12 || !!w,
      };
      a.hitpause = hit.hp;
      a.dmgDealt += dmg;
      this.deliverHit(v, hit);
    }
  }

  deliverHit(v, hit) {
    this.hitFx(hit);
    if (v.local) {
      v.receiveHit(hit);
    } else if (this.net) {
      this.net.send('hit', hit);
    }
  }

  // ضربة جاية من الشبكة
  remoteHit(hit, from) {
    const v = this.fighter(hit.to);
    if (!v) return;
    if (v.local) {
      if (v.receiveHit(hit)) this.hitFx(hit);
    } else if (from !== this.myId) this.hitFx(hit);
    const a = this.fighter(hit.by);
    if (a && !a.local) a.dmgDealt += hit.dmg;
  }

  hitFx(hit) {
    const n = hit.heavy ? 14 : 8;
    const col = hit.heavy ? '#ffcf3a' : '#ffffff';
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
      const sp = 4 + Math.random() * (hit.heavy ? 9 : 5);
      this.particle(hit.x, hit.y, Math.cos(a) * sp, Math.sin(a) * sp, col, 0.35 + Math.random() * 0.2, hit.heavy ? 1.3 : 0.9);
    }
    this.ring(hit.x, hit.y, hit.heavy ? 1.15 : 0.8, hit.heavy ? '#ffe082' : '#ffffff');
    this.shake = Math.max(this.shake, hit.heavy ? 0.35 : 0.15);
    if (hit.heavy) sfx.thud(); else sfx.slap();
  }

  // ===== خرج برا =====
  ko(f) {
    if (!f.local || !f.alive) return;
    const by = f.lastHitBy && this.time - f.lastHitT < 6 ? f.lastHitBy : null;
    f.stocks--;
    const ex = clamp(f.x, BLAST.left + 1, BLAST.right - 1), ey = clamp(f.y, BLAST.bottom + 1, BLAST.top - 1);
    this.koFx(f, ex, ey);
    if (by) { const k = this.fighter(by); if (k) k.kos++; }
    f.state = f.stocks > 0 ? 'dead' : 'out';
    f.respawnT = PHYS.RESPAWN;
    f.weapon = null;
    this.net?.send('ko', { id: f.id, by, x: ex, y: ey, k: f.stocks });
    this.hooks.onKO?.(f, by);
  }

  remoteKO(d) {
    const f = this.fighter(d.id);
    if (!f) return;
    f.stocks = d.k;
    f.state = d.k > 0 ? 'dead' : 'out';
    if (d.by) { const k = this.fighter(d.by); if (k) k.kos++; }
    this.koFx(f, d.x, d.y);
    this.hooks.onKO?.(f, d.by);
  }

  koFx(f, x, y) {
    sfx.boom();
    this.shake = 0.8;
    const cx = clamp(x, -14, 14), cy = clamp(y, -6, 12);
    for (let i = 0; i < 26; i++) {
      const a = Math.atan2(-cy + 3, -cx) + (Math.random() - 0.5) * 1.6;
      const sp = 8 + Math.random() * 14;
      this.particle(cx, cy, Math.cos(a) * sp, Math.sin(a) * sp, i % 2 ? f.color : '#ffffff', 0.7, 1.6);
    }
    this.ring(cx, cy, 3.2, f.color);
  }

  onRespawn(f) {
    this.ring(f.x, f.y + 1, 1.5, f.color);
  }

  checkOver() {
    if (this.fighters.length < 2) return;
    const left = this.fighters.filter((f) => f.stocks > 0);
    if (left.length <= 1) this.finish(left[0]?.id || null);
  }

  finish(winnerId) {
    if (this.over) return;
    this.over = true;
    this.winnerId = winnerId;
    sfx.win();
    this.net?.send('over', { winner: winnerId, stats: this.fighters.map((f) => ({ id: f.id, kos: f.kos, dmg: f.dmgDealt })) });
    this.hooks.onOver?.(this, winnerId);
  }

  remoteOver(d) {
    if (this.over) return;
    this.over = true;
    this.winnerId = d.winner;
    for (const s of d.stats || []) { const f = this.fighter(s.id); if (f) { f.kos = s.kos; f.dmgDealt = s.dmg; } }
    sfx.win();
    this.hooks.onOver?.(this, d.winner);
  }

  // ===== الأسلحة على الأرض =====
  addPickup({ id, type, x, color }) {
    const mesh = new THREE.Group();
    const w = buildWeapon(type, color);
    w.rotation.z = Math.PI * 0.5;
    w.position.x = type === 'broom' ? 0.7 : 0.35;
    mesh.add(w);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 14, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#fff3c4', transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false }));
    beam.position.y = 7;
    mesh.add(beam);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.05, 6, 24), new THREE.MeshBasicMaterial({ color: '#ffe082' }));
    ring.rotation.x = Math.PI / 2;
    mesh.add(ring);
    this.scene.add(mesh);
    this.pickups.push({ id, type, color, x, y: 15, vy: 0, landed: false, mesh, beam, ring, t: 0 });
  }

  stepPickups(dt) {
    for (const p of this.pickups) {
      p.t += dt;
      if (!p.landed) {
        p.vy = Math.max(p.vy - PHYS.GRAV * 0.35 * dt, -9);
        const py = p.y;
        p.y += p.vy * dt;
        for (const pl of PLATFORMS) {
          if (p.x >= pl.x1 && p.x <= pl.x2 && py >= pl.y && p.y <= pl.y + 0.3) {
            p.y = pl.y + 0.3; p.landed = true; this.dust(p.x, pl.y, 0.5); sfx.clang();
            break;
          }
        }
        if (p.y < BLAST.bottom) p.gone = true;
      }
    }
    const gone = this.pickups.filter((p) => p.gone);
    for (const p of gone) this.scene.remove(p.mesh);
    if (gone.length) this.pickups = this.pickups.filter((p) => !p.gone);
  }

  checkPickups(f) {
    if (f.weapon || f.pickCD > 0 || !f.alive || f.state === 'hitstun') return;
    for (const p of this.pickups) {
      if (p.pending && this.time - p.pending < 1) continue;
      if (Math.abs(p.x - f.x) < 0.75 && p.y > f.y - 0.4 && p.y < f.y + 1.7) {
        if (this.isHost()) {
          this.grantPickup(p.id, f.id);
          this.net?.send('took', { id: p.id, by: f.id });
        } else {
          p.pending = this.time;
          this.net.send('take', { id: p.id, by: f.id });
        }
        return;
      }
    }
  }

  // صاحب الأوضة بيقرر مين خد السلاح الأول
  requestPickup(d) {
    if (!this.isHost()) return;
    const p = this.pickups.find((q) => q.id === d.id);
    if (!p) return;
    this.grantPickup(d.id, d.by);
    this.net.send('took', { id: d.id, by: d.by });
  }

  grantPickup(id, by) {
    const p = this.pickups.find((q) => q.id === id);
    if (!p) return;
    p.gone = true;
    this.scene.remove(p.mesh);
    this.pickups = this.pickups.filter((q) => q !== p);
    const f = this.fighter(by);
    if (f) {
      if (f.local) { f.weapon = p.type; f.weaponColor = p.color; }
      this.ring(p.x, p.y, 0.9, '#ffe082');
      sfx.click();
      this.hooks.onPickup?.(f, p.type);
    }
  }

  // ===== رمي السلاح =====
  throwWeapon(f) {
    const inp = f.input;
    const vy = inp.up ? 9 : inp.down && !f.onGround ? -12 : 2.5;
    const d = {
      pid: f.id + ':' + (++this.projSeq), o: f.id, type: f.weapon, c: f.weaponColor,
      x: f.x + f.facing * 0.5, y: f.y + 1.2, vx: f.facing * THROWN.speed, vy,
    };
    f.weapon = null;
    f.weaponColor = null;
    f.pickCD = 0.6;
    this.addProjectile(d);
    this.net?.send('throw', d);
    sfx.whoosh(1);
  }

  addProjectile(d) {
    const mesh = buildWeapon(d.type, d.c);
    mesh.position.set(d.x, d.y, 0.2);
    this.scene.add(mesh);
    this.projectiles.push({ ...d, mesh, t: 0, rot: 0 });
  }

  stepProjectiles(dt) {
    for (const p of this.projectiles) {
      p.t += dt;
      p.vy -= PHYS.GRAV * 0.45 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += dt * 16 * Math.sign(p.vx || 1);
      const owner = this.fighter(p.o);
      // الضرب بيتحسب عند اللي رمى بس
      if (owner && owner.local) {
        for (const v of this.fighters) {
          if (v === owner || !v.alive || v.invuln > 0) continue;
          if (distToSeg(p.x, p.y, v.x, v.y + 0.4, v.x, v.y + 1.55) < 0.75) {
            const dmg = THROWN.dmg;
            const speed = THROWN.base + (v.damage + dmg) * THROWN.grow;
            const fx = Math.sign(p.vx) || 1;
            const hit = { by: owner.id, to: v.id, dmg, vx: Math.cos(35 * D2R) * fx * speed, vy: Math.sin(35 * D2R) * speed, stun: 0.12 + speed * 0.02, hp: 0.06, x: p.x, y: p.y, heavy: true };
            owner.dmgDealt += dmg;
            this.deliverHit(v, hit);
            p.dead = true;
            this.net?.send('pgone', { pid: p.pid });
            break;
          }
        }
      }
      for (const pl of PLATFORMS) {
        if (p.x >= pl.x1 && p.x <= pl.x2 && p.y <= pl.y + 0.1 && p.y > pl.y - 0.4 && p.vy < 0) { p.dead = true; this.dust(p.x, pl.y, 0.5); sfx.clang(); }
      }
      if (p.t > THROWN.life || p.y < BLAST.bottom || Math.abs(p.x) > BLAST.right) p.dead = true;
    }
    const dead = this.projectiles.filter((p) => p.dead);
    for (const p of dead) this.scene.remove(p.mesh);
    if (dead.length) this.projectiles = this.projectiles.filter((p) => !p.dead);
  }

  removeProjectile(pid) {
    const p = this.projectiles.find((q) => q.pid === pid);
    if (p) p.dead = true;
  }

  // ===== مؤثرات =====
  particle(x, y, vx, vy, color, life, size = 1) {
    const m = new THREE.Mesh(this.sparkGeo, new THREE.MeshBasicMaterial({ color, transparent: true }));
    m.position.set(x, y, 0.6);
    m.scale.setScalar(size);
    this.scene.add(m);
    this.fx.push({ obj: m, vx, vy, life, max: life, kind: 'p' });
  }

  ring(x, y, size, color) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.8, 28), new THREE.MeshBasicMaterial({ color, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    m.position.set(x, y, 0.7);
    this.scene.add(m);
    this.fx.push({ obj: m, life: 0.35, max: 0.35, size, kind: 'r' });
  }

  dust(x, y, s = 1) {
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.18 * s, 6, 5), new THREE.MeshBasicMaterial({ color: '#e8dcc8', transparent: true, opacity: 0.8 }));
      m.position.set(x, y + 0.1, 0.3);
      this.scene.add(m);
      const dir = i % 2 ? 1 : -1;
      this.fx.push({ obj: m, vx: dir * (1 + Math.random() * 2) * s, vy: Math.random() * 1.2, life: 0.45, max: 0.45, kind: 'd' });
    }
  }

  stepFx(dt) {
    for (const e of this.fx) {
      e.life -= dt;
      const k = Math.max(0, e.life / e.max);
      if (e.kind === 'r') {
        e.obj.scale.setScalar(e.size * (1 + (1 - k) * 1.6));
        e.obj.material.opacity = k;
      } else {
        e.obj.position.x += e.vx * dt;
        e.obj.position.y += e.vy * dt;
        e.vx *= 0.9; e.vy = e.vy * 0.9 - (e.kind === 'd' ? 0 : 6 * dt);
        e.obj.material.opacity = k;
        if (e.kind === 'p') { e.obj.rotation.x += dt * 8; e.obj.rotation.y += dt * 6; }
        else e.obj.scale.setScalar(1 + (1 - k) * 1.5);
      }
    }
    const dead = this.fx.filter((e) => e.life <= 0);
    for (const e of dead) { this.scene.remove(e.obj); e.obj.geometry !== this.sparkGeo && e.obj.geometry.dispose(); e.obj.material.dispose(); }
    if (dead.length) this.fx = this.fx.filter((e) => e.life > 0);
  }

  // ===== الكاميرا =====
  updateCamera(dt) {
    const alive = this.fighters.filter((f) => f.alive);
    let x1 = -6, x2 = 6, y1 = 0, y2 = 5;
    if (alive.length) {
      x1 = Math.min(...alive.map((f) => f.x)) - 2.2;
      x2 = Math.max(...alive.map((f) => f.x)) + 2.2;
      y1 = Math.min(...alive.map((f) => f.y)) - 1;
      y2 = Math.max(...alive.map((f) => f.y)) + 3;
      // نخلّي السطوح باين دايمًا شوية
      // السطوح كله باين دايمًا، والكاميرا بتبعد بس لما حد يطير
      x1 = Math.min(x1, -9.6); x2 = Math.max(x2, 9.6); y1 = Math.min(y1, -2.2); y2 = Math.max(y2, 9.4);
    }
    x1 = Math.max(x1, BLAST.left + 2); x2 = Math.min(x2, BLAST.right - 2);
    y1 = Math.max(y1, BLAST.bottom + 1); y2 = Math.min(y2, BLAST.top - 1);
    const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2;
    const vf = this.camera.fov * D2R;
    const hf = 2 * Math.atan(Math.tan(vf / 2) * this.camera.aspect);
    const dist = clamp(Math.max((x2 - x1) / 2 / Math.tan(hf / 2), (y2 - y1) / 2 / Math.tan(vf / 2)) * 1.04, 15, 38);
    const k = Math.min(1, dt * 3);
    this.camTarget.x = lerp(this.camTarget.x, cx, k);
    this.camTarget.y = lerp(this.camTarget.y, cy, k);
    this.camDist = lerp(this.camDist, dist, k);
    this.shake = Math.max(0, this.shake - dt * 1.8);
    const s = this.shake * this.shake;
    const ox = (Math.random() - 0.5) * s * 1.2, oy = (Math.random() - 0.5) * s * 1.2;
    this.camera.position.set(this.camTarget.x * 0.85 + ox, this.camTarget.y + 1.4 + oy, this.camDist);
    this.camera.lookAt(this.camTarget.x * 0.85, this.camTarget.y + 0.2, 0);
  }

  render(dt) {
    const t = performance.now() / 1000;
    for (const f of this.fighters) f.render(dt, t);
    for (const p of this.pickups) {
      p.mesh.position.set(p.x, p.y, 0.2);
      p.mesh.rotation.y = t * 2;
      p.beam.visible = !p.landed;
      p.ring.scale.setScalar(1 + Math.sin(t * 5) * 0.1);
    }
    for (const p of this.projectiles) {
      p.mesh.position.set(p.x, p.y, 0.3);
      p.mesh.rotation.z = p.rot;
    }
    this.stepFx(dt);
    this.stage.update(t, dt);
    this.updateCamera(dt);
    this.renderer.render(this.scene, this.camera);
  }
}
