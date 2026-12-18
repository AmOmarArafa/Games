// الاتصال بين الموبايلات: Supabase Realtime (Broadcast + Presence)
// وفيه وضع محلي للتجربة بين تابات نفس المتصفح: ‎?net=local
import { SUPABASE_URL, SUPABASE_KEY } from './online-config.js';

let configPromise = null;

export function localMode() {
  return new URLSearchParams(location.search).get('net') === 'local';
}

// بيجيب إعدادات Supabase (من الملف أو من Vercel)
export function getConfig() {
  if (localMode()) return Promise.resolve({ ok: true, local: true });
  if (SUPABASE_URL && SUPABASE_KEY) return Promise.resolve({ ok: true, url: SUPABASE_URL, key: SUPABASE_KEY });
  if (!configPromise) {
    configPromise = fetch('/api/config', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : { ok: false }))
      .catch(() => ({ ok: false }));
  }
  return configPromise;
}

let sbLoad = null;
function loadSupabase() {
  if (window.supabase?.createClient) return Promise.resolve(window.supabase);
  if (!sbLoad) {
    sbLoad = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'vendor/supabase.js';
      s.onload = () => resolve(window.supabase);
      s.onerror = () => reject(new Error('load'));
      document.head.appendChild(s);
    });
  }
  return sbLoad;
}

let client = null;

/**
 * أوضة واحدة. onMessage(type, data, from) و onPresence(members)
 * members = [{ id, name, host, at }]
 */
export class RoomNet {
  constructor(code, me, { onMessage, onPresence, onStatus }) {
    this.code = code;
    this.me = me;
    this.onMessage = onMessage || (() => {});
    this.onPresence = onPresence || (() => {});
    this.onStatus = onStatus || (() => {});
    this.closed = false;
  }

  async connect() {
    const cfg = await getConfig();
    if (!cfg.ok) throw new Error('no-config');
    if (cfg.local) return this.connectLocal();
    const sb = await loadSupabase();
    if (!client) {
      client = sb.createClient(cfg.url, cfg.key, {
        auth: { persistSession: false, autoRefreshToken: false },
        realtime: { params: { eventsPerSecond: 30 } },
      });
    }
    const ch = client.channel(`balcony-${this.code}`, {
      config: { broadcast: { self: false }, presence: { key: this.me.id } },
    });
    this.ch = ch;
    ch.on('broadcast', { event: 'm' }, ({ payload }) => this.receive(payload));
    ch.on('presence', { event: 'sync' }, () => {
      const st = ch.presenceState();
      const members = Object.values(st).map((arr) => arr[0]).filter(Boolean);
      this.onPresence(members);
    });
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('timeout')), 12000);
      ch.subscribe(async (status) => {
        this.onStatus(status);
        if (status === 'SUBSCRIBED') {
          clearTimeout(timer);
          try { await ch.track(this.me); } catch (e) { /* تجاهل */ }
          resolve();
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          clearTimeout(timer);
          reject(new Error(status));
        }
      });
    });
  }

  // ===== وضع محلي للتجربة (BroadcastChannel) =====
  connectLocal() {
    const bc = new BroadcastChannel(`balcony-${this.code}`);
    this.bc = bc;
    this.peers = new Map();
    const emit = () => {
      const now = Date.now();
      for (const [id, p] of this.peers) if (now - p.last > 5000) this.peers.delete(id);
      this.onPresence([this.me, ...[...this.peers.values()].map((p) => p.meta)]);
    };
    bc.onmessage = (ev) => {
      const m = ev.data;
      if (!m || m.from === this.me.id) return;
      if (m.kind === 'hello' || m.kind === 'beat') {
        const known = this.peers.has(m.from);
        this.peers.set(m.from, { meta: m.meta, last: Date.now() });
        if (m.kind === 'hello') bc.postMessage({ kind: 'beat', from: this.me.id, meta: this.me });
        if (!known) emit();
      } else if (m.kind === 'bye') {
        this.peers.delete(m.from);
        emit();
      } else if (m.kind === 'msg') {
        this.receive(m.payload);
      }
    };
    bc.postMessage({ kind: 'hello', from: this.me.id, meta: this.me });
    this.beat = setInterval(() => {
      bc.postMessage({ kind: 'beat', from: this.me.id, meta: this.me });
      emit();
    }, 1500);
    emit();
    return Promise.resolve();
  }

  receive(payload) {
    if (!payload || payload.from === this.me.id) return;
    if (payload.to && payload.to !== this.me.id) return;
    this.onMessage(payload.t, payload.d, payload.from);
  }

  send(t, d, to) {
    if (this.closed) return;
    const payload = { t, d, from: this.me.id, to };
    if (this.bc) { this.bc.postMessage({ kind: 'msg', from: this.me.id, payload }); return; }
    this.ch?.send({ type: 'broadcast', event: 'm', payload });
  }

  async updateMe(meta) {
    this.me = { ...this.me, ...meta };
    if (this.bc) { this.bc.postMessage({ kind: 'beat', from: this.me.id, meta: this.me }); return; }
    try { await this.ch?.track(this.me); } catch (e) { /* تجاهل */ }
  }

  async leave() {
    this.closed = true;
    if (this.bc) {
      this.bc.postMessage({ kind: 'bye', from: this.me.id });
      clearInterval(this.beat);
      this.bc.close();
      return;
    }
    try {
      await this.ch?.untrack();
      await client?.removeChannel(this.ch);
    } catch (e) { /* تجاهل */ }
  }
}

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function makeCode() {
  let s = '';
  for (let i = 0; i < 4; i++) s += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  return s;
}
export function cleanCode(s) {
  return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
}
