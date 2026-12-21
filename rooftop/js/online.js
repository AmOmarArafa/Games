// الأونلاين: أوضة بكود، لوبي، واختيار الشخصيات
import { RoomNet, makeCode, cleanCode, getConfig, localMode } from './net.js';
import { CHARACTERS, CHAR_BY_ID } from './config.js';
import { esc } from './ui.js';
import { sfx } from './audio.js';

const $ = (id) => document.getElementById(id);
const MAX = 4;

export function createOnline(game, ui) {
  const o = {};
  let myId = sessionStorage.getItem('rb_id');
  if (!myId) { myId = 'p' + Math.random().toString(36).slice(2, 9); sessionStorage.setItem('rb_id', myId); }
  let net = null, code = null, isHost = false, members = [], inGame = false, joinedAt = 0, hostSeen = false;
  let myChar = localStorage.getItem('rb_char');
  if (!CHAR_BY_ID[myChar]) myChar = CHARACTERS[Math.floor(Math.random() * CHARACTERS.length)].id;

  const savedName = () => localStorage.getItem('rb_name') || '';
  const msg = (t) => { $('onMsg').textContent = t || ''; };

  o.open = () => {
    $('onName').value = savedName();
    msg('');
    ui.show('online');
  };

  function roomUrl(c) {
    const u = new URL(location.href);
    u.search = '';
    if (localMode()) u.searchParams.set('net', 'local');
    if (c) u.searchParams.set('room', c);
    return u.toString();
  }

  async function connect(c, host) {
    const name = ($('onName').value || '').trim().slice(0, 14) || savedName() || 'لاعب';
    localStorage.setItem('rb_name', name);
    const cfg = await getConfig();
    if (!cfg.ok) { msg('الأونلاين مش شغال دلوقتي (مفيش إعدادات Supabase).'); return; }
    code = c;
    isHost = host;
    joinedAt = Date.now();
    hostSeen = host;
    net = new RoomNet(code, { id: myId, name, char: myChar, host, at: joinedAt }, {
      onMessage, onPresence,
    });
    msg('بنوصل…');
    try {
      await net.connect();
    } catch (e) {
      msg('معرفناش نوصل للأوضة، جرّب تاني.');
      net = null;
      return;
    }
    history.replaceState(null, '', roomUrl(code));
    msg('');
    showLobby();
    // لو مفيش صاحب أوضة بعد شوية: الكود غلط
    if (!host) {
      setTimeout(() => {
        if (net && !hostSeen) { ui.toast('مفيش أوضة بالكود ده'); o.leave(); }
      }, 6000);
    }
  }

  $('onCreate').onclick = () => { sfx.click(); connect(makeCode(), true); };
  $('onJoin').onclick = () => {
    sfx.click();
    const c = cleanCode($('onCode').value);
    if (c.length !== 4) { msg('الكود ٤ حروف'); return; }
    connect(c, false);
  };
  $('onBack').onclick = () => ui.show('menu');

  // ===== اللوبي =====
  function roster() {
    return members.slice().sort((a, b) => (b.host - a.host) || (a.at - b.at)).slice(0, MAX);
  }

  function showLobby() {
    ui.mode = 'lobby';
    if (!game.demo) ui.demo();
    ui.show('lobby');
    $('lbCode').textContent = code;
    renderGrid();
    renderLobby();
  }

  // شبكة الشخصيات بتترسم مرة واحدة (مش مع كل تحديث للاعبين) علشان الضغطة ما تضيعش
  function renderGrid() {
    ui.grid($('lbGrid'), myChar, (id) => {
      myChar = id;
      localStorage.setItem('rb_char', id);
      net?.updateMe({ char: id });
      $('lbGrid').querySelectorAll('.slot').forEach((b) => b.classList.toggle('on', b.dataset.id === id));
      renderLobby();
    });
  }

  function renderLobby() {
    if (!net) return;
    const list = roster();
    const slots = [];
    for (let i = 0; i < MAX; i++) {
      const p = list[i];
      if (!p) { slots.push('<div class="pl empty">مستني حد…</div>'); continue; }
      const c = CHAR_BY_ID[p.char] || CHARACTERS[0];
      const colors = ['#e53935', '#1e88e5', '#43a047', '#f9a825'];
      slots.push(`<div class="pl"><span class="dot" style="background:${colors[i]}"></span><img alt="" src="${ui.portraits[c.id] || ''}">
        <div><div class="n">${esc(p.name)}${p.id === myId ? ' (إنت)' : ''}</div><div class="t">${c.name}${p.host ? ' • صاحب الأوضة' : ''}</div></div></div>`);
    }
    const html = slots.join('');
    if ($('lbPlayers').innerHTML !== html) $('lbPlayers').innerHTML = html;
    const enough = list.length >= 2;
    $('lbStart').classList.toggle('hidden', !isHost);
    $('lbStart').disabled = !enough;
    $('lbNote').textContent = !isHost ? (inGame ? '' : 'مستنيين صاحب الأوضة يبدأ') : enough ? '' : 'ابعت الكود أو اللينك لصحابك';
  }

  $('lbCopy').onclick = async () => {
    const url = roomUrl(code);
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: 'خناقة السطوح', text: `تعالى اتخانق معايا! الكود ${code}`, url });
      else { await navigator.clipboard.writeText(url); ui.toast('اتنسخ اللينك'); }
    } catch (e) { /* تجاهل */ }
  };
  $('lbLeave').onclick = () => o.leave();
  $('lbStart').onclick = () => {
    if (!isHost) return;
    const list = roster();
    if (list.length < 2) return;
    const d = { seed: Math.floor(Math.random() * 1e9), players: list.map((p) => ({ id: p.id, name: p.name, charId: p.char })) };
    net.send('start', d);
    begin(d);
  };

  function onPresence(m) {
    members = m;
    const host = m.find((p) => p.host);
    if (host) hostSeen = true;
    if (!isHost && hostSeen && !host && net) { ui.toast('صاحب الأوضة خرج'); o.leave(); return; }
    // الأوضة مليانة؟
    const list = roster();
    if (!list.find((p) => p.id === myId) && !inGame && net && ui.mode === 'lobby' && m.length > MAX) {
      ui.toast('الأوضة مليانة (٤ بالكتير)');
      o.leave();
      return;
    }
    if (inGame) {
      // حد خرج في نص الخناقة
      for (const f of game.fighters) {
        if (f.id !== myId && !m.find((p) => p.id === f.id) && f.stocks > 0) {
          f.stocks = 0; f.state = 'out';
          ui.toast(`${f.name} خرج`);
        }
      }
    }
    if (ui.mode === 'lobby') renderLobby();
  }

  function begin(d) {
    if (!d.players.find((p) => p.id === myId)) { $('lbNote').textContent = 'الخناقة بدأت من غيرك، استنى الجاية'; return; }
    inGame = true;
    ui.mode = 'online';
    game.start({
      players: d.players.map((p) => ({ ...p, local: p.id === myId })),
      seed: d.seed,
      net: { send: (t, x) => net?.send(t, x), isHost },
      myId,
    });
    ui.showMatchUI();
  }

  function onMessage(t, d, from) {
    switch (t) {
      case 'start': if (!isHost) begin(d); return;
      case 'back': if (!isHost) o.backToLobby(false); return;
      case 'closed': if (!isHost) { ui.toast('صاحب الأوضة قفل الأوضة'); o.leave(); } return;
    }
    if (!inGame) return;
    switch (t) {
      case 'st': game.fighter(from)?.applyNet(d, performance.now()); break;
      case 'hit': game.remoteHit(d, from); break;
      case 'ko': game.remoteKO(d); break;
      case 'wsp': if (!isHost) game.addPickup(d); break;
      case 'take': if (isHost) game.requestPickup(d); break;
      case 'took': if (!isHost) game.grantPickup(d.id, d.by); break;
      case 'throw': game.addProjectile(d); break;
      case 'pgone': game.removeProjectile(d.pid); break;
      case 'over': if (!isHost) game.remoteOver(d); break;
    }
  }

  o.backToLobby = (send) => {
    if (send && isHost) net?.send('back', {});
    inGame = false;
    game.net = null;
    showLobby();
  };

  o.leave = async () => {
    const n = net;
    net = null;
    inGame = false;
    if (n) {
      if (isHost) n.send('closed', {});
      await n.leave();
    }
    game.net = null;
    history.replaceState(null, '', roomUrl(null));
    ui.toMenu();
  };

  // لينك فيه كود: ندخل على طول
  o.autoJoin = () => {
    const c = cleanCode(new URLSearchParams(location.search).get('room'));
    if (c.length !== 4) return false;
    $('onCode').value = c;
    o.open();
    if (savedName()) connect(c, false);
    else msg('اكتب اسمك ودوس ادخل');
    return true;
  };

  return o;
}
