// التحكم: كيبورد + دراع (Gamepad) + لمس على الموبايل
const KEYS = {
  left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'],
  jump: ['Space'], light: ['KeyJ', 'KeyZ'], heavy: ['KeyK', 'KeyX'], dodge: ['KeyL', 'KeyC', 'ShiftLeft', 'ShiftRight'], throw: ['KeyH', 'KeyV'],
};
const NAMES = Object.keys(KEYS);

export function createInput(touchRoot) {
  const keys = new Set();
  const touch = { left: false, right: false, up: false, down: false, jump: false, light: false, heavy: false, dodge: false, throw: false };
  let enabled = false;
  const latch = new Set(); // ضغطة سريعة ما تضيعش بين فريمين
  let padPrev = {};

  window.addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLInputElement) return;
    if (NAMES.some((n) => KEYS[n].includes(e.code))) e.preventDefault();
    if (!e.repeat) for (const n of NAMES) if (KEYS[n].includes(e.code)) latch.add(n);
    keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());

  // ===== لمس =====
  const stick = touchRoot.querySelector('.stick');
  const knob = touchRoot.querySelector('.knob');
  let stickId = null, sx = 0, sy = 0;
  const zone = touchRoot.querySelector('.stick-zone');
  function setStick(dx, dy) {
    const max = 46;
    const len = Math.hypot(dx, dy);
    const k = len > max ? max / len : 1;
    knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    const nx = dx / max, ny = dy / max;
    touch.left = nx < -0.35; touch.right = nx > 0.35;
    touch.up = ny < -0.5; touch.down = ny > 0.55;
  }
  zone.addEventListener('pointerdown', (e) => {
    if (stickId !== null) return;
    stickId = e.pointerId;
    const r = zone.getBoundingClientRect();
    sx = e.clientX; sy = e.clientY;
    stick.style.left = `${e.clientX - r.left}px`;
    stick.style.top = `${e.clientY - r.top}px`;
    stick.classList.add('on');
    zone.setPointerCapture?.(e.pointerId);
    setStick(0, 0);
    e.preventDefault();
  });
  zone.addEventListener('pointermove', (e) => { if (e.pointerId === stickId) setStick(e.clientX - sx, e.clientY - sy); });
  const endStick = (e) => {
    if (e.pointerId !== stickId) return;
    stickId = null;
    stick.classList.remove('on');
    setStick(0, 0);
  };
  zone.addEventListener('pointerup', endStick);
  zone.addEventListener('pointercancel', endStick);
  for (const b of touchRoot.querySelectorAll('[data-btn]')) {
    const k = b.dataset.btn;
    const on = (e) => { touch[k] = true; latch.add(k); b.classList.add('down'); e.preventDefault(); };
    const off = () => { touch[k] = false; b.classList.remove('down'); };
    b.addEventListener('pointerdown', on);
    b.addEventListener('pointerup', off);
    b.addEventListener('pointercancel', off);
    b.addEventListener('pointerleave', off);
  }

  function pad() {
    const out = {};
    const pads = navigator.getGamepads?.() || [];
    for (const p of pads) {
      if (!p || !p.connected) continue;
      const ax = p.axes[0] || 0, ay = p.axes[1] || 0;
      const b = (i) => !!p.buttons[i]?.pressed;
      out.left = out.left || ax < -0.4 || b(14);
      out.right = out.right || ax > 0.4 || b(15);
      out.up = out.up || ay < -0.55 || b(12);
      out.down = out.down || ay > 0.55 || b(13);
      out.jump = out.jump || b(0);
      out.light = out.light || b(2);
      out.heavy = out.heavy || b(1);
      out.throw = out.throw || b(3);
      out.dodge = out.dodge || b(4) || b(5) || b(6) || b(7);
      out.pause = out.pause || b(9);
    }
    return out;
  }

  return {
    read() {
      const g = pad();
      const s = {};
      for (const n of NAMES) {
        if (g[n] && !padPrev[n]) latch.add(n);
        s[n] = enabled && (KEYS[n].some((c) => keys.has(c)) || touch[n] || !!g[n] || latch.has(n));
      }
      padPrev = g;
      latch.clear();
      return s;
    },
    padPause() {
      const g = pad();
      const p = !!g.pause && !padPrev.pause;
      padPrev = { ...padPrev, pause: g.pause };
      return p;
    },
    enable(v) { enabled = v; if (!v) { for (const k of Object.keys(touch)) touch[k] = false; } },
    showThrow(v) { touchRoot.querySelector('[data-btn="throw"]').classList.toggle('hidden', !v); },
  };
}
