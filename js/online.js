// الأونلاين: إنشاء أوضة بكود، الدخول بالكود أو اللينك، اللوبي، ومزامنة الماتش
import { RoomNet, getConfig, makeCode, cleanCode, localMode } from './net.js';
import { CHARACTERS, CHAR_BY_ID, TEAM_COLORS, SIDE_ACCENT } from './config.js';
import { defaultTeamName } from './game.js';
import { drawPortrait } from './art/characters.js';
import { sfx, unlockAudio } from './audio.js';

const $ = (id) => document.getElementById(id);
const show = (el) => el.classList.remove('hidden');
const hide = (el) => el.classList.add('hidden');
const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const esc = (str) => String(str).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}
function loadName() {
  try { return localStorage.getItem('bb_name') || ''; } catch (e) { return ''; }
}
function saveName(n) {
  try { localStorage.setItem('bb_name', n); } catch (e) { /* تجاهل */ }
}

// مين بيتحكم في كل شخصية: لو لاعب لوحده في الفريق بياخد الكل، ولو أكتر كل واحد شخصية
export function controllersFor(room) {
  const res = [];
  for (const ti of [0, 1]) {
    const ps = room.players.filter((p) => p.team === ti).sort((a, b) => a.at - b.at);
    for (let i = 0; i < room.size; i++) res.push(ps.length ? ps[i % ps.length].id : room.hostId);
  }
  return res;
}

export function createOnline(game, ui) {
  const me = { id: uid(), name: loadName() };
  let net = null;
  let room = null;
  let isHost = false;
  let inGame = false;
  let controllers = [];
  let members = [];
  let joinTimer = null;
  let hostLostTimer = null;
  let configOk = false;

  // ===== شاشة الأونلاين =====
  function setStatus(txt, bad = false) {
    const el = $('onStatus');
    el.textContent = txt || '';
    el.classList.toggle('bad', !!bad);
  }

  async function open(prefillCode = '') {
    unlockAudio();
    show($('online'));
    $('onName').value = me.name;
    if (prefillCode) $('onCode').value = prefillCode;
    setStatus('');
    const cfg = await getConfig();
    configOk = !!cfg.ok;
    $('onCreate').disabled = !configOk;
    $('onJoin').disabled = !configOk;
    if (!configOk) setStatus('الأونلاين لسه مش متوصّل بالسيرفر.', true);
  }

  function readName() {
    const n = $('onName').value.trim().slice(0, 14);
    if (!n) { setStatus('اكتب اسمك الأول', true); $('onName').focus(); return null; }
    me.name = n;
    saveName(n);
    return n;
  }

  $('onBack').onclick = () => { sfx.click(); hide($('online')); };
  $('onCode').oninput = () => { $('onCode').value = cleanCode($('onCode').value); };
  $('onCode').onkeydown = (e) => { if (e.key === 'Enter') $('onJoin').click(); };
  $('onCreate').onclick = () => { sfx.click(); if (readName()) create(); };
  $('onJoin').onclick = () => {
    sfx.click();
    if (!readName()) return;
    const code = cleanCode($('onCode').value);
    if (code.length !== 4) { setStatus('الكود ٤ حروف وأرقام', true); return; }
    join(code);
  };

  function handlers() {
    return { onMessage, onPresence };
  }

  function setUrl(code) {
    const q = new URLSearchParams(location.search);
    if (code) q.set('room', code); else q.delete('room');
    const qs = q.toString();
    history.replaceState(null, '', location.pathname + (qs ? `?${qs}` : ''));
  }

  function roomLink() {
    const q = new URLSearchParams();
    q.set('room', room.code);
    if (localMode()) q.set('net', 'local');
    return `${location.origin}${location.pathname}?${q.toString()}`;
  }

  async function create(attempt = 0) {
    setStatus('بنعمل الأوضة…');
    isHost = true;
    const code = makeCode();
    const base = ui.getSetup();
    room = {
      code, hostId: me.id, phase: 'lobby', map: base.map, size: base.size,
      teams: base.teams.map((t) => ({ color: t.color, name: t.name || '', roster: t.roster.slice(0, 4) })),
      players: [{ id: me.id, name: me.name, team: 0, at: Date.now() }],
    };
    net = new RoomNet(code, { id: me.id, name: me.name, host: true, at: Date.now() }, handlers());
    try {
      await net.connect();
    } catch (e) {
      failConnect(e);
      return;
    }
    // لو الكود مستخدم قبل كده، نجرّب كود تاني
    await new Promise((r) => setTimeout(r, 600));
    if (members.some((m) => m.host && m.id !== me.id) && attempt < 3) {
      await net.leave();
      net = null;
      create(attempt + 1);
      return;
    }
    setUrl(code);
    hide($('online'));
    showLobby();
    broadcastLobby();
  }

  async function join(code) {
    setStatus('بندخل الأوضة…');
    isHost = false;
    room = null;
    net = new RoomNet(code, { id: me.id, name: me.name, host: false, at: Date.now() }, handlers());
    try {
      await net.connect();
    } catch (e) {
      failConnect(e);
      return;
    }
    net.send('hi', { name: me.name });
    clearTimeout(joinTimer);
    joinTimer = setTimeout(async () => {
      if (!room) {
        setStatus('الأوضة دي مش موجودة، أو صاحبها خرج.', true);
        await net?.leave();
        net = null;
      }
    }, 8000);
  }

  function failConnect(e) {
    console.warn('online connect failed', e);
    setStatus(e?.message === 'no-config' ? 'الأونلاين لسه مش متوصّل بالسيرفر.' : 'مش قادرين نوصل للسيرفر، جرّب تاني.', true);
    net = null;
    room = null;
    isHost = false;
  }

  // ===== الرسايل =====
  function onPresence(list) {
    members = list;
    if (!room) return;
    if (isHost) {
      let changed = false;
      for (const m of list) {
        if (!room.players.find((p) => p.id === m.id)) {
          const counts = [0, 1].map((ti) => room.players.filter((p) => p.team === ti).length);
          const team = counts[0] <= counts[1] ? 0 : 1;
          room.players.push({ id: m.id, name: m.name || 'ضيف', team: counts[team] < room.size ? team : null, at: m.at || Date.now() });
          changed = true;
        }
      }
      const ids = new Set(list.map((m) => m.id));
      const before = room.players.length;
      room.players = room.players.filter((p) => p.id === me.id || ids.has(p.id));
      if (room.players.length !== before) changed = true;
      if (changed) {
        if (inGame) {
          controllers = controllersFor(room);
          net.send('ctrl', { controllers });
          ui.refresh();
        }
        broadcastLobby();
        if (!inGame) renderLobby();
      }
    } else {
      const hostHere = list.some((m) => m.id === room.hostId);
      clearTimeout(hostLostTimer);
      if (!hostHere) hostLostTimer = setTimeout(() => hostGone(), 6000);
    }
  }

  function onMessage(t, d, from) {
    if (t === 'hi' && isHost) { broadcastLobby(); return; }
    if (t === 'req' && isHost) { handleReq(d, from); return; }
    if (t === 'lobby') {
      if (isHost) return;
      clearTimeout(joinTimer);
      const first = !room;
      room = d;
      if (first) {
        hide($('online'));
        setUrl(room.code);
        if (room.phase === 'game') {
          showLobby();
          note('فيه ماتش شغال دلوقتي، هتدخلوا الماتش الجاي.');
        } else showLobby();
      } else if (!inGame) renderLobby();
      return;
    }
    if (t === 'closed') { if (!isHost) hostGone(); return; }
    if (t === 'start' && !isHost) {
      if (!room?.players.find((p) => p.id === me.id && p.team !== null)) return;
      controllers = d.controllers;
      enterGame(d.cfg);
      return;
    }
    if (t === 'back' && !isHost) { backToLobby(false); return; }
    if (t === 'ctrl') { controllers = d.controllers; ui.refresh(); return; }
    if (!inGame) return;
    // حركات اللعب: من اللي بيتحكم في الشخصية اللي عليها الدور بس
    const ai = game.chars.indexOf(game.active);
    const allowed = from === controllers[ai] || from === room?.hostId;
    switch (t) {
      case 'turn': game.remoteTurn(d); break;
      case 'over': game.remoteOver(d.winner, d.snap); break;
      case 'step': if (allowed) game.stepMove(d.dir, true); break;
      case 'goto': if (allowed) game.gotoBalcony(d.floor, true); break;
      case 'weapon': if (allowed) game.selectWeapon(d.type, true); break;
      case 'aim': if (allowed) game.remoteAimUpdate(d); break;
      case 'throw': if (allowed) game.throwWeapon(d.angle, d.power, d); break;
    }
  }

  function handleReq(d, from) {
    const p = room.players.find((x) => x.id === from);
    if (!p || inGame) return;
    if (d.kind === 'team') {
      const count = room.players.filter((x) => x.team === d.team && x.id !== from).length;
      if ((d.team === 0 || d.team === 1) && count < room.size) p.team = d.team;
    } else if (d.kind === 'pick') {
      const ctrl = controllersFor(room);
      const idx = d.team * room.size + d.slot;
      if (ctrl[idx] === from && CHAR_BY_ID[d.id]) room.teams[d.team].roster[d.slot] = d.id;
    } else if (d.kind === 'name') {
      p.name = String(d.name || '').slice(0, 14) || p.name;
    }
    broadcastLobby();
    renderLobby();
  }

  function request(d) {
    if (isHost) { handleReq(d, me.id); return; }
    net?.send('req', d);
  }

  function broadcastLobby() {
    if (isHost && net) net.send('lobby', room);
  }

  // ===== اللوبي =====
  function note(txt) { $('lbNote').textContent = txt || ''; }

  function showLobby() {
    ui.hideAllForLobby();
    show($('lobby'));
    renderLobby();
  }

  function renderLobby() {
    if (!room) return;
    $('lbCode').textContent = room.code;
    const host = isHost;
    $('lobby').classList.toggle('guest', !host);
    $('lbMap').querySelectorAll('button').forEach((b) => {
      b.classList.toggle('on', b.dataset.map === room.map);
      b.disabled = !host;
    });
    $('lbMode').querySelectorAll('button').forEach((b) => {
      b.classList.toggle('on', +b.dataset.size === room.size);
      b.disabled = !host;
    });
    const ctrl = controllersFor(room);
    const nameOf = (id) => room.players.find((p) => p.id === id)?.name || '';
    [0, 1].forEach((ti) => renderTeam(ti, ctrl, nameOf));
    const ready = [0, 1].every((ti) => room.players.some((p) => p.team === ti));
    $('lbStart').classList.toggle('hidden', !host);
    $('lbStart').disabled = !ready;
    if (room.phase === 'game' && !inGame) note('فيه ماتش شغال دلوقتي، هتدخلوا الماتش الجاي.');
    else if (host) note(ready ? '' : 'محتاجين لاعب واحد على الأقل في كل فريق.');
    else note('مستنيين صاحب الأوضة يبدأ…');
    if (game.layout?.theme?.id !== room.map && !inGame) game.setupDemo(room.map);
  }

  function renderTeam(ti, ctrl, nameOf) {
    const el = $(ti === 0 ? 'lbA' : 'lbB');
    const t = room.teams[ti];
    const col = TEAM_COLORS[t.color];
    const accent = col?.hex || SIDE_ACCENT[ti];
    el.style.setProperty('--c', accent);
    el.innerHTML = '';
    const head = document.createElement('div');
    head.className = 'team-head';
    const title = document.createElement('span');
    title.className = 'team-title';
    title.textContent = (t.name || '').trim() || defaultTeamName(t.color, ti);
    head.appendChild(title);
    const mine = room.players.find((p) => p.id === me.id);
    const teamPlayers = room.players.filter((p) => p.team === ti);
    if (mine && mine.team !== ti && teamPlayers.length < room.size && room.phase !== 'game') {
      const jb = document.createElement('button');
      jb.className = 'mini';
      jb.textContent = 'انضم للفريق ده';
      jb.onclick = () => { sfx.click(); request({ kind: 'team', team: ti }); };
      head.appendChild(jb);
    }
    el.appendChild(head);

    const chips = document.createElement('div');
    chips.className = 'chips';
    chips.innerHTML = teamPlayers.length
      ? teamPlayers.map((p) => `<span class="chip${p.id === me.id ? ' me' : ''}${p.id === room.hostId ? ' host' : ''}">${esc(p.name)}</span>`).join('')
      : '<span class="chip empty">لسه مفيش حد</span>';
    el.appendChild(chips);

    if (isHost) {
      const sw = document.createElement('div');
      sw.className = 'swatches';
      const other = room.teams[1 - ti];
      TEAM_COLORS.forEach((c, ci) => {
        const b = document.createElement('button');
        const isOrig = !c.hex;
        b.className = 'swatch' + (isOrig ? ' orig' : '') + (ci === t.color ? ' on' : '') + (!isOrig && ci === other.color ? ' taken' : '');
        if (isOrig) b.textContent = 'لبسهم الأصلي'; else b.style.background = c.hex;
        b.onclick = () => {
          sfx.click();
          if (!isOrig && ci === other.color) other.color = t.color;
          t.color = ci;
          broadcastLobby();
          renderLobby();
        };
        sw.appendChild(b);
      });
      el.appendChild(sw);
    }

    const slots = document.createElement('div');
    slots.className = 'slots';
    for (let i = 0; i < room.size; i++) {
      const def = CHAR_BY_ID[t.roster[i]] || CHARACTERS[0];
      const owner = ctrl[ti * room.size + i];
      const canPick = room.phase !== 'game' && (owner === me.id || isHost);
      const b = document.createElement('button');
      b.className = 'slot' + (owner === me.id ? ' mine' : '');
      b.disabled = !canPick;
      const cv = document.createElement('canvas');
      const nm = document.createElement('div');
      nm.className = 'nm';
      nm.textContent = def.name;
      const by = document.createElement('div');
      by.className = 'pl';
      by.textContent = teamPlayers.length ? nameOf(owner) : '';
      b.append(cv, nm, by);
      b.onclick = () => {
        sfx.click();
        ui.pickCharacter(`اختار شخصية لـ${title.textContent}`, (d) => col?.hex || d.outfitColor, (id) => {
          if (isHost) { t.roster[i] = id; broadcastLobby(); renderLobby(); } else request({ kind: 'pick', team: ti, slot: i, id });
        });
      };
      slots.appendChild(b);
      requestAnimationFrame(() => drawPortrait(cv, def, col?.hex || def.outfitColor));
    }
    el.appendChild(slots);
  }

  $('lbMap').querySelectorAll('button').forEach((b) => {
    b.onclick = () => {
      if (!isHost) return;
      sfx.click();
      room.map = b.dataset.map;
      broadcastLobby();
      renderLobby();
    };
  });
  $('lbMode').querySelectorAll('button').forEach((b) => {
    b.onclick = () => {
      if (!isHost) return;
      sfx.click();
      room.size = +b.dataset.size;
      // لو فيه لاعبين أكتر من المسموح في فريق، الزيادة تستنى برا
      for (const ti of [0, 1]) {
        const ps = room.players.filter((p) => p.team === ti).sort((a, c) => a.at - c.at);
        ps.slice(room.size).forEach((p) => { p.team = null; });
      }
      broadcastLobby();
      renderLobby();
    };
  });
  $('lbCopy').onclick = async () => {
    sfx.click();
    try {
      await navigator.clipboard.writeText(roomLink());
      note('اتنسخ اللينك، ابعته لصحابك.');
    } catch (e) {
      note(roomLink());
    }
  };
  $('lbShare').onclick = async () => {
    sfx.click();
    const link = roomLink();
    if (navigator.share) {
      try { await navigator.share({ title: 'حرب البلكونات', text: `تعالى العب معايا، كود الأوضة ${room.code}`, url: link }); } catch (e) { /* تجاهل */ }
    } else {
      try { await navigator.clipboard.writeText(link); note('اتنسخ اللينك، ابعته لصحابك.'); } catch (e) { note(link); }
    }
  };
  $('lbLeave').onclick = () => { sfx.click(); leave(); };
  $('lbStart').onclick = () => {
    if (!isHost) return;
    unlockAudio();
    sfx.click();
    const ready = [0, 1].every((ti) => room.players.some((p) => p.team === ti));
    if (!ready) return;
    room.phase = 'game';
    controllers = controllersFor(room);
    const cfg = {
      size: room.size, map: room.map, players: 2, seed: Math.floor(Math.random() * 1e9),
      teams: room.teams.map((t) => ({ color: t.color, name: t.name, roster: t.roster.slice(0, room.size) })),
    };
    broadcastLobby();
    net.send('start', { cfg, controllers });
    enterGame(cfg);
  };

  // ===== الماتش =====
  function enterGame(cfg) {
    inGame = true;
    hide($('lobby'));
    game.net = {
      myId: me.id,
      isHost,
      send: (t, d) => net?.send(t, d),
      controllerOf: (i) => controllers[i],
      nameOf: (id) => room?.players.find((p) => p.id === id)?.name || '',
    };
    ui.showMatchUI();
    game.paused = false;
    game.startMatch(cfg);
  }

  function backToLobby(announce = true) {
    inGame = false;
    game.net = null;
    if (isHost && announce) {
      room.phase = 'lobby';
      net.send('back', {});
      broadcastLobby();
    }
    if (room) room.phase = 'lobby';
    ui.hideMatchUI();
    showLobby();
  }

  async function leave() {
    clearTimeout(joinTimer);
    clearTimeout(hostLostTimer);
    if (isHost) net?.send('closed', {});
    await net?.leave();
    net = null;
    room = null;
    inGame = false;
    isHost = false;
    game.net = null;
    setUrl('');
    hide($('lobby'));
    ui.toMenu();
  }

  function hostGone() {
    if (!room) return;
    leave().then(() => ui.toast('صاحب الأوضة خرج، الأوضة اتقفلت.'));
  }

  // لينك فيه كود أوضة
  const linkCode = cleanCode(new URLSearchParams(location.search).get('room'));
  if (linkCode.length === 4) {
    setTimeout(() => {
      hide($('menu'));
      open(linkCode).then(() => {
        if (configOk && me.name) {
          setStatus('');
          join(linkCode);
        } else if (configOk) setStatus('اكتب اسمك ودوس "ادخل"');
      });
    }, 200);
  }

  return {
    open,
    leave,
    active: () => !!net,
    inGame: () => inGame,
    isHost: () => isHost,
    backToLobby: () => backToLobby(true),
  };
}
