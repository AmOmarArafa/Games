// الواجهة: القائمة، تجهيز الماتش، اختيار الشخصيات، شريط الأسلحة، والنتيجة
import { CHARACTERS, CHAR_BY_ID, TEAM_COLORS, WEAPONS, WEAPON_ORDER, MAX_HP } from './config.js';
import { drawPortrait } from './art/characters.js';
import { drawWeapon } from './art/weapons.js';
import { sfx, setMuted, isMuted, unlockAudio } from './audio.js';
import { defaultTeamName } from './game.js';

// أيقونات مرسومة (بدل الإيموجي)
const SVG = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" ${extra}>${d}</svg>`;
export const ICON = {
  pause: SVG('<path d="M8 5v14M16 5v14"/>'),
  full: SVG('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
  back: SVG('<path d="M9 5l7 7-7 7"/>'),
  left: SVG('<path d="M15 5l-7 7 7 7"/>'),
  right: SVG('<path d="M9 5l7 7-7 7"/>'),
  up: SVG('<path d="M5 15l7-7 7 7"/>'),
  down: SVG('<path d="M5 9l7 7 7-7"/>'),
  dice: SVG('<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1.2" fill="currentColor"/><circle cx="15" cy="15" r="1.2" fill="currentColor"/><circle cx="15" cy="9" r="1.2" fill="currentColor"/><circle cx="9" cy="15" r="1.2" fill="currentColor"/>'),
  pen: SVG('<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>', 'class="pen"'),
  sound: SVG('<path d="M4 10v4h4l5 4V6L8 10z"/><path d="M17 9c1.5 1.5 1.5 4.5 0 6"/>'),
  mute: SVG('<path d="M4 10v4h4l5 4V6L8 10z"/><path d="M17 9l4 6M21 9l-4 6"/>'),
};


const $ = (id) => document.getElementById(id);
const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const esc = (str) => String(str).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const show = (el) => el.classList.remove('hidden');
const hide = (el) => el.classList.add('hidden');

const STORE = 'bb_setup2';
const DEFAULT_SETUP = {
  size: 2,
  players: 2,
  map: 'alex',
  teams: [
    { color: 0, name: '', roster: ['nadara', 'dahoka', 'shibshib', 'beh'] },
    { color: 0, name: '', roster: ['shanta', 'shal', 'kirli', 'fyonka'] },
  ],
};

function loadSetup() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE));
    // إعدادات قديمة فيها شخصيات مش موجودة: نرجع للأساسي
    if (s && s.teams?.some((t) => (t.roster || []).some((id) => !CHAR_BY_ID[id]))) throw new Error('old');
    if (s && s.teams?.length === 2 && [2, 3, 4].includes(s.size)) {
      s.teams.forEach((t) => {
        t.roster = t.roster.filter((id) => CHAR_BY_ID[id]);
        while (t.roster.length < 4) t.roster.push(CHARACTERS[t.roster.length].id);
        if (!(t.color >= 0 && t.color < TEAM_COLORS.length)) t.color = 0;
        t.name = typeof t.name === 'string' ? t.name.slice(0, 18) : '';
      });
      if (!['alex', 'cairo'].includes(s.map)) s.map = 'alex';
      return s;
    }
  } catch (e) { /* تجاهل */ }
  return JSON.parse(JSON.stringify(DEFAULT_SETUP));
}

function saveSetup(s) {
  try { localStorage.setItem(STORE, JSON.stringify(s)); } catch (e) { /* تجاهل */ }
}

export function fullscreenSupported() {
  return !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
}

export function toggleFullscreen(forceOn = false) {
  const d = document;
  const el = d.documentElement;
  const isFs = d.fullscreenElement || d.webkitFullscreenElement;
  if (!isFs) {
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!req) return;
    try {
      Promise.resolve(req.call(el, { navigationUI: 'hide' }))
        .then(() => screen.orientation?.lock?.('landscape').catch(() => {}))
        .catch(() => {});
    } catch (e) { /* تجاهل */ }
  } else if (!forceOn) {
    (d.exitFullscreen || d.webkitExitFullscreen)?.call(d);
  }
}

export function createUI(game) {
  const setup = loadSetup();
  let hintSeen = false;
  try { hintSeen = localStorage.getItem('bb_hint') === '1'; } catch (e) { /* تجاهل */ }
  let picking = null;
  let pickCb = null;
  let bannerTimer = null;
  let online = null;

  // أيقونات الأسلحة
  const icons = {};
  for (const w of WEAPON_ORDER) {
    const c = document.createElement('canvas');
    c.width = c.height = 96;
    const x = c.getContext('2d');
    const sc = WEAPONS[w].icon || 2;
    const rot = { slipper: -0.6, ladle: -0.7, brush: -0.7, broom: -0.75, pan: -0.5 }[w] || 0;
    drawWeapon(x, w, 48, 50, rot, sc, { lit: true, t: 0.2 });
    icons[w] = c.toDataURL();
  }

  document.querySelectorAll('[data-icon]').forEach((el) => {
    el.insertAdjacentHTML('afterbegin', ICON[el.dataset.icon] || '');
  });
  if (!fullscreenSupported()) document.querySelectorAll('.fs-only').forEach((b) => hide(b));
  game.setupDemo(setup.map);

  // ===== الصوت =====
  function muteLabel() {
    const html = isMuted() ? `${ICON.mute}الصوت مقفول` : `${ICON.sound}الصوت شغال`;
    $('btnMute').innerHTML = html;
    $('btnMute2').innerHTML = html;
  }
  function toggleMute() {
    setMuted(!isMuted());
    muteLabel();
    sfx.click();
  }
  muteLabel();

  // ===== القائمة =====
  $('btnPlay').onclick = () => { unlockAudio(); sfx.click(); hide($('menu')); openSetup(); };
  $('btnOnline').onclick = () => { sfx.click(); online?.open(); };
  $('btnHow').onclick = () => { sfx.click(); show($('how')); };
  $('howClose').onclick = () => { sfx.click(); hide($('how')); };
  $('btnMute').onclick = toggleMute;
  $('btnMute2').onclick = toggleMute;
  $('btnFull').onclick = () => toggleFullscreen();
  $('btnFull2').onclick = () => toggleFullscreen();

  // ===== تجهيز الماتش =====
  function openSetup() {
    show($('setup'));
    renderSetup();
  }

  $('btnBack').onclick = () => { sfx.click(); hide($('setup')); show($('menu')); };

  $('mapSeg').querySelectorAll('button').forEach((b) => {
    b.onclick = () => {
      sfx.click();
      if (setup.map === b.dataset.map) return;
      setup.map = b.dataset.map;
      game.setupDemo(setup.map);
      renderSetup();
    };
  });

  $('modeSeg').querySelectorAll('button').forEach((b) => {
    b.onclick = () => {
      sfx.click();
      setup.size = +b.dataset.size;
      setup.players = Math.min(setup.players, setup.size * 2);
      renderSetup();
    };
  });

  function renderSetup() {
    $('modeSeg').querySelectorAll('button').forEach((b) => b.classList.toggle('on', +b.dataset.size === setup.size));
    $('mapSeg').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.map === setup.map));
    [0, 1].forEach((ti) => renderTeamSetup(ti));
    saveSetup(setup);
  }

  function renderTeamSetup(ti) {
    const el = $(ti === 0 ? 'setupA' : 'setupB');
    const t = setup.teams[ti];
    const other = setup.teams[1 - ti];
    const col = TEAM_COLORS[t.color];
    const accent = col.hex || (ti === 0 ? '#d4432c' : '#16707a');
    el.style.setProperty('--c', accent);
    el.innerHTML = '';

    const head = document.createElement('div');
    head.className = 'team-head';
    // اسم الفريق (ينفع يتغير)
    const nameInput = document.createElement('input');
    nameInput.className = 'team-name-input';
    nameInput.type = 'text';
    nameInput.maxLength = 18;
    nameInput.dir = 'auto';
    nameInput.value = t.name || '';
    nameInput.placeholder = defaultTeamName(t.color, ti);
    nameInput.setAttribute('aria-label', 'اسم الفريق');
    nameInput.oninput = () => { t.name = nameInput.value; saveSetup(setup); };
    nameInput.onkeydown = (e) => { if (e.key === 'Enter') nameInput.blur(); };
    const penWrap = document.createElement('span');
    penWrap.innerHTML = ICON.pen;
    const pen = penWrap.firstChild;
    const side = document.createElement('span');
    side.className = 'team-side';
    side.textContent = ti === 0 ? 'العمارة الشمال' : 'العمارة اليمين';
    head.append(pen, nameInput, side);
    const rnd = document.createElement('button');
    rnd.className = 'mini';
    rnd.innerHTML = `${ICON.dice}عشوائي`;
    rnd.onclick = () => {
      sfx.click();
      const ids = CHARACTERS.map((c) => c.id).sort(() => Math.random() - 0.5);
      t.roster = ids.slice(0, 4);
      renderSetup();
    };
    head.appendChild(rnd);
    el.appendChild(head);

    const sw = document.createElement('div');
    sw.className = 'swatches';
    TEAM_COLORS.forEach((c, ci) => {
      const b = document.createElement('button');
      const isOrig = !c.hex;
      b.className = 'swatch' + (isOrig ? ' orig' : '') + (ci === t.color ? ' on' : '')
        + (!isOrig && ci === other.color ? ' taken' : '');
      if (isOrig) b.textContent = 'لبسهم الأصلي';
      else b.style.background = c.hex;
      b.title = isOrig ? 'كل واحد بلبسه زي الصورة' : c.name;
      b.setAttribute('aria-label', isOrig ? 'لبسهم الأصلي' : `لون ${c.name}`);
      b.onclick = () => {
        sfx.click();
        if (!isOrig && ci === other.color) other.color = t.color; // تبديل الألوان
        t.color = ci;
        renderSetup();
      };
      sw.appendChild(b);
    });
    el.appendChild(sw);

    const slots = document.createElement('div');
    slots.className = 'slots';
    for (let i = 0; i < setup.size; i++) {
      const def = CHAR_BY_ID[t.roster[i]];
      const b = document.createElement('button');
      b.className = 'slot';
      const cv = document.createElement('canvas');
      b.appendChild(cv);
      const nm = document.createElement('div');
      nm.className = 'nm';
      nm.textContent = def.name;
      b.append(nm);
      b.onclick = () => { sfx.click(); openPicker(ti, i); };
      slots.appendChild(b);
      requestAnimationFrame(() => drawPortrait(cv, def, col.hex || def.outfitColor));
    }
    el.appendChild(slots);
  }

  function openPicker(ti, i) {
    picking = { ti, i };
    const col = TEAM_COLORS[setup.teams[ti].color];
    pickCharacter(
      `اختار شخصية لـ${(setup.teams[ti].name || '').trim() || defaultTeamName(setup.teams[ti].color, ti)}`,
      (def) => col.hex || def.outfitColor,
      (id) => { setup.teams[picking.ti].roster[picking.i] = id; renderSetup(); },
    );
  }

  function pickCharacter(title, colorFor, onPick) {
    pickCb = onPick;
    $('pickerTitle').textContent = title;
    const grid = $('pickerGrid');
    grid.innerHTML = '';
    show($('picker'));
    CHARACTERS.forEach((def) => {
      const b = document.createElement('button');
      b.className = 'slot';
      const cv = document.createElement('canvas');
      const nm = document.createElement('div');
      nm.className = 'nm';
      nm.textContent = def.name;
      b.append(cv, nm);
      b.onclick = () => {
        sfx.click();
        hide($('picker'));
        pickCb?.(def.id);
      };
      grid.appendChild(b);
      requestAnimationFrame(() => drawPortrait(cv, def, colorFor(def)));
    });
  }
  $('pickerClose').onclick = () => { sfx.click(); hide($('picker')); };

  $('btnStart').onclick = () => {
    unlockAudio();
    sfx.click();
    saveSetup(setup);
    hide($('setup'));
    if (matchMedia('(pointer: coarse)').matches) toggleFullscreen(true);
    startMatch();
  };

  function startMatch() {
    hide($('over'));
    hide($('pause'));
    show($('hud'));
    show(document.querySelector('.shelf-wrap'));
    game.paused = false;
    game.startMatch({
      size: setup.size,
      players: setup.players,
      map: setup.map,
      teams: setup.teams.map((t) => ({ color: t.color, name: t.name, roster: t.roster.slice(0, setup.size) })),
    });
  }

  // ===== إيقاف مؤقت =====
  function pause() {
    if (game.demo || game.phase === 'over') return;
    const on = !!game.net;
    // في الأونلاين الماتش مبيقفش لأن فيه ناس تانية بتلعب
    if (!on) game.paused = true;
    game.cancelAim();
    $('btnRestart').classList.toggle('hidden', on);
    $('btnQuit').textContent = on ? 'اخرج من الأوضة' : 'القائمة الرئيسية';
    show($('pause'));
  }
  $('btnPause').onclick = () => { sfx.click(); pause(); };
  $('mvLeft').onclick = () => game.stepMove(-1);
  $('mvRight').onclick = () => game.stepMove(1);
  $('mvUp').onclick = () => game.floorMove(1);
  $('mvDown').onclick = () => game.floorMove(-1);
  $('btnResume').onclick = () => { sfx.click(); hide($('pause')); game.paused = false; };
  $('btnRestart').onclick = () => { sfx.click(); startMatch(); };
  $('btnQuit').onclick = () => { sfx.click(); if (game.net) online?.leave(); else toMenu(); };

  function toMenu() {
    hide($('pause'));
    hide($('over'));
    hide($('hud'));
    hide($('banner'));
    hide($('lobby'));
    hide($('online'));
    game.paused = false;
    game.setupDemo(setup.map);
    show($('menu'));
  }

  function hideMatchUI() {
    hide($('pause'));
    hide($('over'));
    hide($('hud'));
    hide($('banner'));
    hide($('picker'));
  }

  function showMatchUI() {
    hide($('menu'));
    hide($('setup'));
    hide($('online'));
    hide($('lobby'));
    hide($('over'));
    hide($('pause'));
    show($('hud'));
    show(document.querySelector('.shelf-wrap'));
  }

  let toastTimer = null;
  function toast(msg) {
    const el = $('toast');
    el.textContent = msg;
    show(el);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => hide(el), 3500);
  }

  // ===== نهاية الماتش =====
  $('btnAgain').onclick = () => {
    sfx.click();
    if (game.net) online?.backToLobby(); else startMatch();
  };
  $('btnSetup').onclick = () => { sfx.click(); hide($('over')); hide($('hud')); game.setupDemo(setup.map); openSetup(); };
  $('btnMenu').onclick = () => { sfx.click(); if (game.net) online?.leave(); else toMenu(); };

  // ===== واجهة اللعب =====
  function renderTeams() {
    if (!game.teams) return;
    [0, 1].forEach((ti) => {
      const el = $(ti === 0 ? 'teamA' : 'teamB');
      const team = game.teams[ti];
      el.style.setProperty('--c', team.color);
      const rows = game.teamChars(ti).map((c) => {
        const k = Math.max(0, c.hp / MAX_HP);
        const color = k > 0.6 ? '#4caf50' : k > 0.3 ? '#ffb300' : '#e53935';
        const cls = ['row', !c.alive ? 'out' : '', c === game.active && game.phase !== 'over' ? 'act' : ''].join(' ');
        return `<div class="${cls}"><span class="n">${c.def.name}</span><div class="bar"><i style="width:${k * 100}%;background:${color}"></i></div></div>`;
      }).join('');
      el.innerHTML = `<div class="tt"><span class="tn"></span> <small>(${AR(game.aliveCount(ti))})</small></div>${rows}`;
      el.querySelector('.tn').textContent = team.name;
    });
  }

  function renderTurnChip() {
    const a = game.active;
    if (!a) return;
    const team = game.teams[a.team];
    let who = '';
    if (game.net) {
      who = game.isMyTurn() ? '<small>دورك</small>'
        : `<small>${esc(game.net.nameOf(game.net.controllerOf(game.chars.indexOf(a))))} بيلعب</small>`;
    }
    $('turnChip').innerHTML = `<span class="dot" style="background:${team.color}"></span>دور ${a.def.name} ${who}`;
  }

  function renderWeapons() {
    const bar = $('weaponBar');
    const a = game.active;
    bar.innerHTML = '';
    if (!a) return;
    for (const w of WEAPON_ORDER) {
      const n = a.ammo[w];
      if (!(n > 0)) continue; // السلاح اللي خلص بيتشال من الرف
      const b = document.createElement('button');
      b.className = 'wbtn' + (game.weapon === w ? ' active' : '');
      b.disabled = !(n > 0);
      b.title = WEAPONS[w].name;
      b.setAttribute('aria-label', WEAPONS[w].name);
      b.innerHTML = `<img alt="" src="${icons[w]}"><span class="cnt">${n === Infinity ? '∞' : AR(n)}</span>`;
      b.onclick = (e) => {
        e.stopPropagation();
        game.selectWeapon(w);
      };
      bar.appendChild(b);
    }
    bar.classList.toggle('busy', game.phase !== 'aim' || !game.isMyTurn());
    $('wLabel').textContent = game.phase === 'aim' ? WEAPONS[game.weapon].name : '';
    bar.querySelector('.wbtn.active')?.scrollIntoView?.({ block: 'nearest', inline: 'center' });
    $('mvLeft').disabled = !game.canStep(-1);
    $('mvRight').disabled = !game.canStep(1);
    $('mvUp').disabled = !game.canFloorMove(1);
    $('mvDown').disabled = !game.canFloorMove(-1);
    const left = game.phase === 'aim' ? game.stepsLeft : 0;
    $('mvLeft').dataset.n = $('mvRight').dataset.n = left > 0 ? AR(left) : '';
  }

  function showBanner() {
    const a = game.active;
    const team = game.teams[a.team];
    const banner = $('banner');
    banner.style.setProperty('--c', team.color);
    $('bannerTitle').textContent = `دور ${team.name}`;
    $('bannerSub').textContent = a.def.name;
    show(banner);
    const inner = banner.querySelector('.banner-strip');
    inner.style.animation = 'none';
    void inner.offsetWidth;
    inner.style.animation = '';
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => hide(banner), 1250);
  }

  function updateHint() {
    $('hint').classList.toggle('hidden', hintSeen || game.phase !== 'aim' || !game.isMyTurn());
  }

  function showGameOver(g, winner) {
    renderTeams();
    hide(document.querySelector('.shelf-wrap'));
    hide($('hint'));
    $('weaponBar').innerHTML = '';
    $('wLabel').textContent = '';
    $('mvLeft').disabled = $('mvRight').disabled = $('mvUp').disabled = $('mvDown').disabled = true;
    const team = g.teams[winner];
    $('overTitle').textContent = `${team.name} كسب!`;
    const on = !!g.net;
    const host = on && g.net.isHost;
    $('btnAgain').classList.toggle('hidden', on && !host);
    $('btnAgain').textContent = on ? 'ارجعوا للأوضة' : 'ماتش تاني';
    $('btnSetup').classList.toggle('hidden', on);
    $('btnMenu').textContent = on ? 'اخرج من الأوضة' : 'القائمة';
    $('overWait').classList.toggle('hidden', !on || host);
    const all = g.chars;
    const mvp = all.reduce((m, c) => (c.dmgDealt > (m?.dmgDealt ?? -1) ? c : m), null);
    $('overStats').innerHTML = [0, 1].map((ti) => {
      const t = g.teams[ti];
      const rows = g.teamChars(ti).map((c) =>
        `<div class="r ${c === mvp ? 'mvp' : ''}"><span class="n">${c.def.name}</span><span>ضرر ${AR(c.dmgDealt)}</span></div>`).join('');
      return `<div class="col" style="--c:${t.color}">${ti === winner ? '<span class="win">كسبانين</span>' : ''}<div class="h">${esc(t.name)}</div>${rows}</div>`;
    }).join('');
    setTimeout(() => show($('over')), 2600);
  }

  // ===== ربط الأحداث باللعبة =====
  game.hooks.onTurn = () => {
    renderTeams();
    renderTurnChip();
    renderWeapons();
    showBanner();
    updateHint();
  };
  game.hooks.onAimReady = () => {
    hide($('banner'));
    renderWeapons();
    updateHint();
    // نصيحة مرة واحدة عن تغيير البلكونة
    if (game.isMyTurn() && !game.demo) {
      let seen = false;
      try { seen = localStorage.getItem('bb_balc_tip') === '1'; } catch (e) { /* تجاهل */ }
      if (!seen) {
        try { localStorage.setItem('bb_balc_tip', '1'); } catch (e) { /* تجاهل */ }
        toast('جديد: اطلع أو انزل دور بالأسهم، أو دوس على أي بلكونة فاضية في عمارتك');
      }
    }
  };
  game.hooks.onAimStart = () => {
    if (!hintSeen) {
      hintSeen = true;
      try { localStorage.setItem('bb_hint', '1'); } catch (e) { /* تجاهل */ }
    }
    updateHint();
  };
  game.hooks.onAimCancel = () => updateHint();
  game.hooks.onThrow = () => {
    if (!hintSeen) {
      hintSeen = true;
      try { localStorage.setItem('bb_hint', '1'); } catch (e) { /* تجاهل */ }
    }
    renderWeapons();
    updateHint();
  };
  game.hooks.onHP = () => renderTeams();
  game.hooks.onWeapons = () => renderWeapons();
  game.hooks.onGameOver = showGameOver;

  return {
    pause,
    isModalOpen: () => !$('pause').classList.contains('hidden'),
    setOnline: (o) => { online = o; },
    getSetup: () => JSON.parse(JSON.stringify(setup)),
    pickCharacter,
    showMatchUI,
    hideMatchUI,
    hideAllForLobby: () => { hideMatchUI(); hide($('menu')); hide($('setup')); hide($('online')); },
    toMenu,
    toast,
    refresh: () => { if (game.active) { renderTeams(); renderTurnChip(); renderWeapons(); updateHint(); } },
  };
}
