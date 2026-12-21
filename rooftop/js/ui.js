// الشاشات والقوايم والـ HUD
import { CHARACTERS, CHAR_BY_ID, WEAPONS } from './config.js';
import { dmgColor } from './game.js';
import { Bot } from './bot.js';
import { sfx, isMuted, setMuted, setQuiet } from './audio.js';

const $ = (id) => document.getElementById(id);
const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SCREENS = ['menu', 'pick', 'online', 'lobby', 'how', 'pause', 'over'];
const SND_ON = '<svg viewBox="0 0 24 24"><path d="M4 10v4h4l5 4V6L8 10z"/><path d="M17 9c1.5 1.5 1.5 4.5 0 6"/></svg>';
const SND_OFF = '<svg viewBox="0 0 24 24"><path d="M4 10v4h4l5 4V6L8 10z"/><path d="M17 9l4 6M21 9l-4 6"/></svg>';

export function createUI(game, input, portraits) {
  const ui = { online: null, mode: 'menu', portraits };
  const pic = (id) => portraits[id] || '';
  let practice = { me: 'nadara', bot: 'shanta', level: 0.65 };
  try { Object.assign(practice, JSON.parse(localStorage.getItem('rb_practice') || '{}')); } catch (e) { /* تجاهل */ }
  if (!CHAR_BY_ID[practice.me]) practice.me = 'nadara';
  if (!CHAR_BY_ID[practice.bot] || practice.bot === practice.me) practice.bot = CHARACTERS.find((c) => c.id !== practice.me).id;

  function show(id) {
    for (const s of SCREENS) $(s).classList.toggle('hidden', s !== id);
  }
  ui.show = show;
  ui.hideScreens = () => SCREENS.forEach((s) => $(s).classList.add('hidden'));

  let toastT = null;
  ui.toast = (msg, ms = 2600) => {
    const t = $('toast');
    t.textContent = msg;
    t.classList.remove('hidden');
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.add('hidden'), ms);
  };

  // ===== خلفية القائمة: بوتين بيتخانقوا =====
  ui.demo = () => {
    const ids = CHARACTERS.map((c) => c.id).sort(() => Math.random() - 0.5);
    game.start({
      players: [
        { id: 'd1', name: '', charId: ids[0], local: true, bot: true },
        { id: 'd2', name: '', charId: ids[1], local: true, bot: true },
      ],
      myId: null,
    });
    game.demo = true;
    setQuiet(true);
    for (const f of game.fighters) f.bot = new Bot(game, f, 0.5);
    $('hud').classList.add('hidden');
    $('touch').classList.add('hidden');
    input.enable(false);
  };

  ui.toMenu = () => {
    ui.mode = 'menu';
    ui.demo();
    show('menu');
  };

  // ===== أثناء الماتش =====
  ui.showMatchUI = () => {
    game.demo = false;
    setQuiet(false);
    ui.hideScreens();
    $('hud').classList.remove('hidden');
    const coarse = matchMedia('(pointer: coarse)').matches;
    $('touch').classList.toggle('hidden', !coarse);
    input.enable(true);
    buildCards();
  };

  function buildCards() {
    $('cards').innerHTML = game.fighters.map((f) => `
      <div class="card" data-id="${esc(f.id)}" style="--c:${f.color}">
        <img alt="" src="${pic(f.def.id)}">
        <div class="info">
          <span class="nm">${esc(f.name || f.def.name)}</span>
          <span class="pct">0%</span>
          <span class="lives">${'<i></i>'.repeat(f.stocks)}</span>
        </div>
      </div>`).join('');
  }

  let hudT = 0;
  ui.tick = (dt) => {
    if (game.demo || !game.running) return;
    hudT -= dt;
    if (hudT > 0) return;
    hudT = 0.1;
    for (const f of game.fighters) {
      const el = $('cards').querySelector(`[data-id="${CSS.escape(f.id)}"]`);
      if (!el) continue;
      const pct = el.querySelector('.pct');
      const d = Math.round(f.damage);
      pct.textContent = `${AR(d)}%`;
      pct.style.color = dmgColor(d);
      el.querySelectorAll('.lives i').forEach((i, k) => i.classList.toggle('lost', k >= f.stocks));
      el.classList.toggle('out', f.stocks <= 0);
    }
    input.showThrow(!!game.me?.weapon);
  };

  // ===== طار! =====
  let koT = null;
  game.hooks.onKO = (f, by) => {
    if (game.demo) return;
    const k = by ? game.fighter(by) : null;
    const who = f.name || f.def.name;
    const el = $('koBanner');
    el.textContent = k ? `${k.name || k.def.name} طيّر ${who}!` : `${who} وقع من السطوح!`;
    if (f.stocks <= 0) el.textContent = `${who} خرج من الخناقة!`;
    el.classList.remove('hidden');
    el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
    clearTimeout(koT);
    koT = setTimeout(() => el.classList.add('hidden'), 1500);
  };
  game.hooks.onPickup = (f, type) => {
    if (game.demo || f !== game.me) return;
    ui.toast(`مسكت ${WEAPONS[type].name}! اضغط ارمي علشان ترميها`, 1800);
  };

  // ===== النهاية =====
  game.hooks.onOver = (g, winnerId) => {
    if (g.demo) {
      setTimeout(() => { if (game.demo && ui.mode === 'menu') ui.demo(); }, 2500);
      return;
    }
    input.enable(false);
    setTimeout(() => {
      const w = g.fighter(winnerId);
      $('overTitle').textContent = !w ? 'خلصت الخناقة' : w === g.me ? 'إنت كسبت الخناقة!' : `${w.name || w.def.name} كسب الخناقة!`;
      $('touch').classList.add('hidden');
      $('overStats').innerHTML = g.fighters.slice().sort((a, b) => (b.id === winnerId) - (a.id === winnerId) || b.kos - a.kos).map((f) => `
        <div class="st ${f.id === winnerId ? 'win' : ''}"><img alt="" src="${pic(f.def.id)}"><span class="n">${esc(f.name || f.def.name)}</span>
        <span class="v">طيّر ${AR(f.kos)} • ضرب ${AR(Math.round(f.dmgDealt))}</span></div>`).join('');
      const on = !!g.net;
      const host = on && g.net.isHost;
      $('ovAgain').classList.toggle('hidden', on && !host);
      $('ovAgain').textContent = on ? 'ارجعوا للأوضة' : 'ماتش تاني';
      $('ovMenu').textContent = on ? 'اخرج من الأوضة' : 'القائمة';
      $('overWait').classList.toggle('hidden', !on || host);
      show('over');
    }, 2600);
  };
  $('ovAgain').onclick = () => {
    sfx.click();
    if (game.net) ui.online.backToLobby(true);
    else startPractice();
  };
  $('ovMenu').onclick = () => {
    sfx.click();
    if (game.net) ui.online.leave();
    else ui.toMenu();
  };

  // ===== الاستراحة =====
  ui.pause = () => {
    if (game.demo || !game.running || game.over) return;
    const on = !!game.net;
    if (!on) game.paused = true;
    $('pauseTitle').textContent = on ? 'الخناقة شغالة' : 'استراحة';
    $('psRestart').classList.toggle('hidden', on);
    $('psMenu').textContent = on ? 'اخرج من الأوضة' : 'القائمة';
    input.enable(false);
    show('pause');
  };
  $('btnPause').onclick = () => { sfx.click(); ui.pause(); };
  $('psResume').onclick = () => { game.paused = false; ui.hideScreens(); input.enable(true); };
  $('psRestart').onclick = () => startPractice();
  $('psMenu').onclick = () => { game.paused = false; if (game.net) ui.online.leave(); else ui.toMenu(); };

  // ===== التمرين =====
  function grid(el, selected, onPick, extra = () => '') {
    el.innerHTML = CHARACTERS.map((c) => `
      <button class="slot ${c.id === selected ? 'on' : ''}" data-id="${c.id}">${extra(c.id)}<img alt="" src="${pic(c.id)}"><span class="nm">${c.name}</span></button>`).join('');
    el.querySelectorAll('.slot').forEach((b) => { b.onclick = () => { sfx.click(); onPick(b.dataset.id); }; });
  }
  ui.grid = grid;

  function renderPick() {
    grid($('pickGrid'), practice.me, (id) => {
      practice.me = id;
      if (practice.bot === id) practice.bot = CHARACTERS.find((c) => c.id !== id).id;
      renderPick();
    });
    const b = CHAR_BY_ID[practice.bot];
    $('botPick').innerHTML = `<img alt="" src="${pic(b.id)}"><span>${b.name}</span>`;
    $('lvlSeg').querySelectorAll('button').forEach((x) => x.classList.toggle('on', +x.dataset.lvl === practice.level));
  }
  $('btnPractice').onclick = () => { sfx.click(); renderPick(); show('pick'); };
  $('btnBotNext').onclick = () => {
    const ids = CHARACTERS.map((c) => c.id).filter((id) => id !== practice.me);
    practice.bot = ids[(ids.indexOf(practice.bot) + 1) % ids.length];
    renderPick();
  };
  $('lvlSeg').querySelectorAll('button').forEach((x) => { x.onclick = () => { practice.level = +x.dataset.lvl; renderPick(); }; });
  $('pickBack').onclick = () => show('menu');
  $('pickGo').onclick = () => startPractice();

  function startPractice() {
    try { localStorage.setItem('rb_practice', JSON.stringify(practice)); } catch (e) { /* تجاهل */ }
    ui.mode = 'practice';
    game.start({
      players: [
        { id: 'me', name: 'إنت', charId: practice.me, local: true },
        { id: 'bot', name: CHAR_BY_ID[practice.bot].name, charId: practice.bot, local: true, bot: true },
      ],
      myId: 'me',
    });
    game.fighter('bot').bot = new Bot(game, game.fighter('bot'), practice.level);
    ui.showMatchUI();
    let seen = false;
    try { seen = localStorage.getItem('rb_tip') === '1'; localStorage.setItem('rb_tip', '1'); } catch (e) { /* تجاهل */ }
    if (!seen) ui.toast(matchMedia('(pointer: coarse)').matches ? 'اسحب في الشمال علشان تتحرك، والزراير في اليمين' : 'A D للحركة، Space نط، J ضربة، K تقيلة، L تفادي', 3500);
  }
  ui.startPractice = startPractice;

  // ===== باقي القايمة =====
  $('btnHow').onclick = () => { sfx.click(); show('how'); };
  $('howBack').onclick = () => show('menu');
  $('btnOnline').onclick = () => { sfx.click(); ui.online.open(); };
  const snd = () => { $('btnSound').innerHTML = isMuted() ? SND_OFF : SND_ON; };
  $('btnSound').onclick = () => { setMuted(!isMuted()); snd(); };
  snd();

  return ui;
}
