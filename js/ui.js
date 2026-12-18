// الواجهة: القائمة، تجهيز الماتش، اختيار الشخصيات، شريط الأسلحة، والنتيجة
import { CHARACTERS, CHAR_BY_ID, TEAM_COLORS, WEAPONS, WEAPON_ORDER, MAX_HP } from './config.js';
import { drawPortrait } from './art/characters.js';
import { drawWeapon } from './art/weapons.js';
import { sfx, setMuted, isMuted, unlockAudio } from './audio.js';

const $ = (id) => document.getElementById(id);
const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const show = (el) => el.classList.remove('hidden');
const hide = (el) => el.classList.add('hidden');

const DEFAULT_SETUP = {
  size: 2,
  players: 2,
  teams: [
    { color: 0, roster: ['omar', 'judy', 'youssef', 'aly'] },
    { color: 1, roster: ['dina', 'alaa', 'hamo', 'sarah'] },
  ],
};

function loadSetup() {
  try {
    const s = JSON.parse(localStorage.getItem('bb_setup'));
    if (s && s.teams?.length === 2 && [2, 3, 4].includes(s.size)) {
      s.teams.forEach((t) => {
        t.roster = t.roster.filter((id) => CHAR_BY_ID[id]);
        while (t.roster.length < 4) t.roster.push(CHARACTERS[t.roster.length].id);
        if (!(t.color >= 0 && t.color < TEAM_COLORS.length)) t.color = 0;
      });
      return s;
    }
  } catch (e) { /* تجاهل */ }
  return JSON.parse(JSON.stringify(DEFAULT_SETUP));
}

function saveSetup(s) {
  try { localStorage.setItem('bb_setup', JSON.stringify(s)); } catch (e) { /* تجاهل */ }
}

// توزيع اللاعبين: لاعب 1 للفريق الأول، لاعب 2 للتاني، وهكذا
function playerFor(setup, ti, i) {
  const ps = [];
  for (let p = 0; p < setup.players; p++) if (p % 2 === ti) ps.push(p);
  return ps.length ? ps[i % ps.length] : ti;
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
  let bannerTimer = null;

  // أيقونات الأسلحة
  const icons = {};
  for (const w of WEAPON_ORDER) {
    const c = document.createElement('canvas');
    c.width = c.height = 96;
    const x = c.getContext('2d');
    const sc = w === 'watermelon' ? 1.9 : w === 'bucket' ? 2.2 : w === 'egg' ? 2.8 : 2.4;
    drawWeapon(x, w, 48, 50, w === 'slipper' ? -0.6 : 0, sc, { lit: true, t: 0.2 });
    icons[w] = c.toDataURL();
  }

  if (!fullscreenSupported()) document.querySelectorAll('.fs-only').forEach((b) => hide(b));

  // ===== الصوت =====
  function muteLabel() {
    const txt = isMuted() ? '🔇 الصوت مقفول' : '🔊 الصوت شغال';
    $('btnMute').textContent = txt;
    $('btnMute2').textContent = txt;
  }
  function toggleMute() {
    setMuted(!isMuted());
    muteLabel();
    sfx.click();
  }
  muteLabel();

  // ===== القائمة =====
  $('btnPlay').onclick = () => { unlockAudio(); sfx.click(); hide($('menu')); openSetup(); };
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

  $('modeSeg').querySelectorAll('button').forEach((b) => {
    b.onclick = () => {
      sfx.click();
      setup.size = +b.dataset.size;
      setup.players = Math.min(setup.players, setup.size * 2);
      renderSetup();
    };
  });
  $('plMinus').onclick = () => { sfx.click(); setup.players = Math.max(2, setup.players - 1); renderSetup(); };
  $('plPlus').onclick = () => { sfx.click(); setup.players = Math.min(setup.size * 2, setup.players + 1); renderSetup(); };

  function renderSetup() {
    $('modeSeg').querySelectorAll('button').forEach((b) => b.classList.toggle('on', +b.dataset.size === setup.size));
    $('plCount').textContent = AR(setup.players);
    [0, 1].forEach((ti) => renderTeamSetup(ti));
    saveSetup(setup);
  }

  function renderTeamSetup(ti) {
    const el = $(ti === 0 ? 'setupA' : 'setupB');
    const t = setup.teams[ti];
    const other = setup.teams[1 - ti];
    const col = TEAM_COLORS[t.color];
    el.style.setProperty('--c', col.hex);
    el.innerHTML = '';

    const head = document.createElement('div');
    head.className = 'team-head';
    head.innerHTML = `<span class="team-name">الفريق ${col.name}</span><span class="team-side">${ti === 0 ? 'العمارة الشمال' : 'العمارة اليمين'}</span>`;
    const rnd = document.createElement('button');
    rnd.className = 'btn small ghost';
    rnd.textContent = '🎲 عشوائي';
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
      b.className = 'swatch' + (ci === t.color ? ' on' : '') + (ci === other.color ? ' taken' : '');
      b.style.background = c.hex;
      b.title = c.name;
      b.setAttribute('aria-label', `لون ${c.name}`);
      b.onclick = () => {
        sfx.click();
        if (ci === other.color) other.color = t.color; // تبديل الألوان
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
      const pl = document.createElement('div');
      pl.className = 'pl';
      pl.textContent = `لاعب ${AR(playerFor(setup, ti, i) + 1)}`;
      b.append(nm, pl);
      b.onclick = () => { sfx.click(); openPicker(ti, i); };
      slots.appendChild(b);
      requestAnimationFrame(() => drawPortrait(cv, def, col.hex));
    }
    el.appendChild(slots);
  }

  function openPicker(ti, i) {
    picking = { ti, i };
    const col = TEAM_COLORS[setup.teams[ti].color];
    $('pickerTitle').textContent = `اختار شخصية — الفريق ${col.name}`;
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
        setup.teams[picking.ti].roster[picking.i] = def.id;
        hide($('picker'));
        renderSetup();
      };
      grid.appendChild(b);
      requestAnimationFrame(() => drawPortrait(cv, def, col.hex));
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
    game.paused = false;
    game.startMatch({
      size: setup.size,
      players: setup.players,
      teams: setup.teams.map((t) => ({ color: t.color, roster: t.roster.slice(0, setup.size) })),
    });
  }

  // ===== إيقاف مؤقت =====
  function pause() {
    if (game.demo || game.phase === 'over') return;
    game.paused = true;
    game.cancelAim();
    show($('pause'));
  }
  $('btnPause').onclick = () => { sfx.click(); pause(); };
  $('btnResume').onclick = () => { sfx.click(); hide($('pause')); game.paused = false; };
  $('btnRestart').onclick = () => { sfx.click(); startMatch(); };
  $('btnQuit').onclick = () => { sfx.click(); toMenu(); };

  function toMenu() {
    hide($('pause'));
    hide($('over'));
    hide($('hud'));
    hide($('banner'));
    game.paused = false;
    game.setupDemo();
    show($('menu'));
  }

  // ===== نهاية الماتش =====
  $('btnAgain').onclick = () => { sfx.click(); startMatch(); };
  $('btnSetup').onclick = () => { sfx.click(); hide($('over')); hide($('hud')); game.setupDemo(); openSetup(); };
  $('btnMenu').onclick = () => { sfx.click(); toMenu(); };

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
      el.innerHTML = `<div class="tt">الفريق ${team.colorName} <small>(${AR(game.aliveCount(ti))})</small></div>${rows}`;
    });
  }

  function renderTurnChip() {
    const a = game.active;
    if (!a) return;
    const team = game.teams[a.team];
    $('turnChip').innerHTML = `<span class="dot" style="background:${team.color}"></span>دور ${a.def.name} <small>لاعب ${AR(a.player + 1)}</small>`;
  }

  function renderWeapons() {
    const bar = $('weaponBar');
    const a = game.active;
    bar.innerHTML = '';
    if (!a) return;
    for (const w of WEAPON_ORDER) {
      const n = a.ammo[w];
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
    bar.classList.toggle('busy', game.phase !== 'aim');
    $('wLabel').textContent = game.phase === 'aim' ? WEAPONS[game.weapon].name : '';
  }

  function showBanner() {
    const a = game.active;
    const team = game.teams[a.team];
    const banner = $('banner');
    banner.style.setProperty('--c', team.color);
    $('bannerTitle').textContent = `دور الفريق ${team.colorName}`;
    $('bannerSub').textContent = `${a.def.name} • لاعب ${AR(a.player + 1)}`;
    show(banner);
    const inner = banner.querySelector('.banner-inner');
    inner.style.animation = 'none';
    void inner.offsetWidth;
    inner.style.animation = '';
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => hide(banner), 1250);
  }

  function updateHint() {
    $('hint').classList.toggle('hidden', hintSeen || game.phase !== 'aim');
  }

  function showGameOver(g, winner) {
    renderTeams();
    $('weaponBar').innerHTML = '';
    $('wLabel').textContent = '';
    const team = g.teams[winner];
    $('overTitle').textContent = `الفريق ${team.colorName} كسب! 🎉`;
    const all = g.chars;
    const mvp = all.reduce((m, c) => (c.dmgDealt > (m?.dmgDealt ?? -1) ? c : m), null);
    $('overStats').innerHTML = [0, 1].map((ti) => {
      const t = g.teams[ti];
      const rows = g.teamChars(ti).map((c) =>
        `<div class="r ${c === mvp ? 'mvp' : ''}"><span class="n">${c === mvp ? '⭐ ' : ''}${c.def.name}</span><span>ضرر ${AR(c.dmgDealt)}</span></div>`).join('');
      return `<div class="col" style="--c:${t.color}"><div class="h">الفريق ${t.colorName}${ti === winner ? ' 🏆' : ''}</div>${rows}</div>`;
    }).join('');
    setTimeout(() => show($('over')), 500);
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
  };
  game.hooks.onAimStart = () => {
    if (!hintSeen) {
      hintSeen = true;
      try { localStorage.setItem('bb_hint', '1'); } catch (e) { /* تجاهل */ }
    }
    updateHint();
  };
  game.hooks.onAimCancel = () => updateHint();
  game.hooks.onThrow = () => { renderWeapons(); updateHint(); };
  game.hooks.onHP = () => renderTeams();
  game.hooks.onWeapons = () => renderWeapons();
  game.hooks.onGameOver = showGameOver;

  return { pause, isModalOpen: () => !$('pause').classList.contains('hidden') };
}
