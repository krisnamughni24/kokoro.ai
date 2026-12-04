/* Kokoro.AI: AI companion with VRM / VRoid avatars.
   Built by concatenating js/src/*.js into js/app.js (one ES module scope). */

/* ---------- utilities ---------- */
const $ = id => document.getElementById(id);
const qsa = (sel, el = document) => [...el.querySelectorAll(sel)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pad2 = n => String(n).padStart(2, '0');
const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const keyToDate = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (k, n) => { const d = keyToDate(k); d.setDate(d.getDate() + n); return dayKey(d); };
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const fmtTime = ts => { const d = new Date(ts); return `${pad2(d.getHours())}.${pad2(d.getMinutes())}`; };
const fmtDate = (ts, time = false) => { const d = new Date(ts); return `${HARI[d.getDay()].slice(0, 3)}, ${d.getDate()} ${BULAN[d.getMonth()].slice(0, 3)}${time ? ' · ' + fmtTime(ts) : ''}`; };
const nowLong = () => { const d = new Date(); return `${HARI[d.getDay()]}, ${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()} pukul ${fmtTime(d)}`; };
const uid = () => Math.random().toString(36).slice(2, 10);
const pick = a => a[Math.floor(Math.random() * a.length)];
function seeded(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 1000003) / 1000003; };
}
const tpl = s => s.replace(/\{nick\}/g, nick()).replace(/\{name\}/g, S.name);

/* ---------- icons ---------- */
const ICONS = {
  smile: '<circle cx="12" cy="12" r="9"/><path d="M8 14a5 5 0 0 0 8 0M9 9.5h.01M15 9.5h.01"/>',
  hand: '<path d="M7 11V6.5a1.5 1.5 0 0 1 3 0V11M10 10V4.5a1.5 1.5 0 0 1 3 0V10M13 10V5.5a1.5 1.5 0 0 1 3 0V12M16 9.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7h-.5a6 6 0 0 1-5-2.7L4 14.5a1.5 1.5 0 0 1 2.4-1.8L7 13.5"/>',
  frame: '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><circle cx="12" cy="10" r="2.5"/><path d="M8 17a4 4 0 0 1 8 0"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/>',
  volume: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>',
  mute: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l5 6M22 9l-5 6"/>',
  full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  send: '<path d="M4 12l16-8-6 16-2-7z"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/>',
  sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  book: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>',
  wand: '<path d="M4 20L15 9M14 4v3M18 6h3M19 10l2 1M11 3l1 2"/><path d="M13 7l4 4"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.5-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.5 4.5L20 16M20 20v-4h-4"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  up: '<path d="m6 15 6-6 6 6"/>',
  face: '<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><path d="M9 10h.01M15 10h.01M9.5 15a3.5 3.5 0 0 0 5 0"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  play: '<path d="M7 5l12 7-12 7z"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  download: '<path d="M12 4v12M6 10l6 6 6-6M4 20h16"/>',
  upload: '<path d="M12 16V4M6 10l6-6 6 6M4 20h16"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>',
  brain: '<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 1V5a3 3 0 0 0-3-1zM15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 1"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',
  wind: '<path d="M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h7"/>',
  puzzle: '<path d="M10 4h4v2a2 2 0 0 0 4 0V4h2v6h-2a2 2 0 0 0 0 4h2v6h-6v-2a2 2 0 0 0-4 0v2H4v-6h2a2 2 0 0 0 0-4H4V4z"/>',
  heart: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',
  star: '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6.1L12 16.6l-5.4 3 1.2-6.1-4.5-4.2 6.1-.7z"/>',
  lock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  coin: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5h4a2 2 0 0 1 0 4h-3a2 2 0 0 0 0 4h4M12 7v2.5M12 17.5V20"/>',
  flame: '<path d="M12 22c4 0 7-2.7 7-6.6 0-3-1.8-5.2-3.5-6.9-.4 1.6-1.3 2.7-2.4 3.1.4-3.2-.9-6.4-3.6-8.6-.2 3.2-1.8 5-3.3 6.8C4.9 11.2 5 12.6 5 14.6 5 19 8 22 12 22z"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
  moon: '<path d="M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z"/>',
  trophy: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 21h8"/>',
  cloud: '<path d="M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 9a4.5 4.5 0 0 1-.5 9z"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  cube: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/>',
  cc: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10.5 10.2a2.2 2.2 0 1 0 0 3.6M16.5 10.2a2.2 2.2 0 1 0 0 3.6"/>'
};
const ic = (n, s = 20) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;
const fillIcons = (root = document) => qsa('[data-i]', root).forEach(e => { if (!e.firstChild) e.innerHTML = ic(e.dataset.i, +(e.dataset.s || 20)); });

/* ---------- storage ---------- */
const LS = {
  get(k, d) {
    try {
      const v = localStorage.getItem('kokoro.v1.' + k);
      if (v != null) return JSON.parse(v);
      const old = localStorage.getItem('kawan.v1.' + k); // earlier prototype
      return old != null ? JSON.parse(old) : d;
    } catch { return d; }
  },
  set(k, v) { try { localStorage.setItem('kokoro.v1.' + k, JSON.stringify(v)); } catch {} }
};
function idbOpen(name) { return new Promise((res, rej) => { const r = indexedDB.open(name, 1); r.onupgradeneeded = () => r.result.createObjectStore('m'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
async function idbDo(name, mode, fn) { const db = await idbOpen(name); return new Promise((res, rej) => { const tx = db.transaction('m', mode); const rq = fn(tx.objectStore('m')); tx.oncomplete = () => res(rq && rq.result); tx.onerror = () => rej(tx.error); }); }
const idbPut = (k, v) => idbDo('kokoro', 'readwrite', s => s.put(v, k)).catch(() => {});
const idbGet = (k, db = 'kokoro') => idbDo(db, 'readonly', s => s.get(k)).catch(() => null);
const idbDel = k => idbDo('kokoro', 'readwrite', s => s.delete(k)).catch(() => {});

/* ---------- settings & state ---------- */
const DEF = {
  name: 'Irelin', nick: '', preset: 'ceria', ceria: 80, santai: 80, humor: 65, semangat: 75,
  lang: 'id', mode: 'santai', voiceOn: true, voice: 'airy', rate: 1,
  bg: 'malam', fx: 'none', frame: 'upper', light: 1, arm: 1.22, motion: 1, follow: true,
  breakMin: 45, hair: 0, eye: 0, style: 'long', acc: 'phones', mark: true, onboarded: false,
  gender: 'perempuan', engine: 'claude', devVoice: '', pitch: 1, mouth: 0.7, subs: 'kalimat', transcript: false,
  avatar: 'bawaan' // 'bawaan' = built-in VRM per gender, 'custom' = user's uploaded VRM, '2d' = drawn avatar
};
const S = Object.assign({}, DEF, LS.get('settings', {}));
if (typeof S.bg === 'number') S.bg = ['malam', 'senja', 'langit', 'hutan', 'hijau'][S.bg] || 'malam';
if (S.gender !== 'laki') S.gender = 'perempuan';
const DEFAULT_NAMES = { perempuan: 'Irelin', laki: 'Krisna' };
// Migrate the old default names to the built-in models' names.
if (S.name === 'Nara') S.name = 'Irelin';
if (S.name === 'Raka') S.name = 'Krisna';
if (!['bawaan', 'custom', '2d'].includes(S.avatar)) S.avatar = 'bawaan';
// Built-in 3D models, one per character gender. Sources are tried in order:
// the Claude artifact's asset blob first, then the repo path for self-hosted copies.
const BUILTIN = {
  perempuan: { name: 'Irelin', files: ['/_blob/23831bbdda735bcae6235af0d5850867', 'assets/models/irelin.vrm'] },
  laki: { name: 'Krisna', files: ['/_blob/622e3ebe4726879e49b73c1b611793d3', 'assets/models/krisna.vrm'] }
};
const nick = () => (S.nick || '').trim() || 'kamu';

const FREE_BG = ['malam', 'senja', 'langit', 'hutan', 'hijau', 'custom'];
const FREE_FX = ['none', 'sakura', 'bintang'];
const freshState = () => ({
  xp: 0, level: 1, coins: 60, streak: 0, lastDay: null,
  owned: { bg: FREE_BG.slice(), fx: FREE_FX.slice() },
  day: null, moods: [], journal: [], reminders: [], memory: [],
  totals: { msg: 0, quiz: 0, focus: 0, focusMin: 0, breath: 0, breathMin: 0, guess: 0, journal: 0, checkin: 0 },
  updatedAt: 0
});
function normalizeState(x) {
  const b = freshState();
  const s = Object.assign(b, x || {});
  s.owned = { bg: [...new Set([...(s.owned?.bg || []), ...FREE_BG])], fx: [...new Set([...(s.owned?.fx || []), ...FREE_FX])] };
  s.totals = Object.assign(freshState().totals, s.totals || {});
  for (const k of ['moods', 'journal', 'reminders', 'memory']) if (!Array.isArray(s[k])) s[k] = [];
  return s;
}
let ST = normalizeState(LS.get('state', null));
if (!ST.memory.length) { const oldMem = LS.get('memory', []); if (Array.isArray(oldMem)) ST.memory = oldMem.filter(m => typeof m === 'string'); }

/* ---------- persistence: local first, synced to the viewer's private db doc when available ---------- */
const Sync = { ref: null, timer: 0, writing: false, again: false, status: 'local' };
function saveSettings() { LS.set('settings', S); persist(); }
function persist() {
  ST.updatedAt = Date.now();
  LS.set('state', ST); LS.set('settings', S);
  if (Sync.ref) { clearTimeout(Sync.timer); Sync.timer = setTimeout(pushRemote, 2500); }
}
async function pushRemote() {
  if (!Sync.ref) return;
  if (Sync.writing) { Sync.again = true; return; }
  Sync.writing = true;
  try {
    await Sync.ref.set({ v: 1, updatedAt: ST.updatedAt, settings: JSON.parse(JSON.stringify(S)), state: JSON.parse(JSON.stringify(ST)) });
    setSync('ok');
  } catch (e) {
    const c = e && e.code;
    if (c === 'invalid_argument' || c === 'revoked' || c === 'not_granted' || c === 'capability_disabled' || c === 'capability_removed') { Sync.ref = null; setSync('local'); }
    else setSync('err');
  } finally {
    Sync.writing = false;
    if (Sync.again) { Sync.again = false; clearTimeout(Sync.timer); Sync.timer = setTimeout(pushRemote, 1500); }
  }
}
function setSync(s) { Sync.status = s; const el = $('syncLine'); if (el) renderSyncLine(el); }
function renderSyncLine(el) {
  const map = {
    ok: ['ok', 'Tersinkron ke akunmu. Data ini pribadi: pengguna lain, termasuk pemilik artifact, tidak bisa membacanya.'],
    local: ['', 'Tersimpan di browser ini saja.'],
    slow: ['', 'Menghubungi penyimpanan akun… sementara tersimpan di browser ini.'],
    err: ['err', 'Sinkron ke akun gagal; perubahan tetap tersimpan di browser ini.']
  };
  const [cls, txt] = map[Sync.status] || map.local;
  el.className = 'sync ' + cls; el.innerHTML = '<i></i><span></span>'; el.lastChild.textContent = txt;
}
async function initSync(db, user) {
  if (!db || !user) return;
  let id = null;
  try { id = await user.id(); } catch {}
  if (!id) return;
  try { Sync.ref = db.collection('data/users/' + id).doc('kokoro'); } catch { return; }
  setSync('slow');
  const timer = setTimeout(() => { if (Sync.status === 'slow') setSync('slow'); }, 10000);
  try {
    const snap = await Sync.ref.get();
    clearTimeout(timer);
    if (snap.exists) {
      const d = JSON.parse(JSON.stringify(snap.data() || {}));
      if ((d.updatedAt || 0) > (ST.updatedAt || 0) && d.state) {
        ST = normalizeState(d.state);
        if (d.settings) Object.assign(S, d.settings);
        LS.set('state', ST); LS.set('settings', S);
        setSync('ok'); renderAll(); toast('Data dimuat dari akunmu', 'cloud');
      } else if ((ST.updatedAt || 0) > (d.updatedAt || 0)) { setSync('ok'); pushRemote(); }
      else setSync('ok');
    } else { setSync('ok'); if (ST.updatedAt) pushRemote(); }
  } catch (e) {
    clearTimeout(timer);
    if (e && (e.code === 'invalid_argument' || e.code === 'revoked' || e.code === 'not_granted')) { Sync.ref = null; setSync('local'); }
    else setSync('err');
  }
}

/* ---------- toasts ---------- */
function toast(text, icon = 'sparkle', tone = '') {
  const box = $('toasts'); if (!box) return;
  const el = document.createElement('div');
  el.className = 'toast ' + tone;
  el.innerHTML = ic(icon, 18) + '<span></span>';
  el.lastChild.textContent = text;
  box.appendChild(el);
  while (box.children.length > 3) box.firstChild.remove();
  setTimeout(() => el.classList.add('out'), 2800);
  setTimeout(() => el.remove(), 3300);
}

/* ---------- progression: bond level, coins, streak, daily missions ---------- */
const TITLES = [[1, 'Kenalan'], [3, 'Teman'], [5, 'Teman Akrab'], [8, 'Sahabat'], [12, 'Sahabat Sejati']];
const titleFor = l => TITLES.reduce((t, [lv, n]) => (l >= lv ? n : t), 'Kenalan');
const needFor = l => 60 + 30 * l;
const MISSIONS = {
  checkin: { target: 1, text: () => 'Check-in mood hari ini' },
  msg: { target: 5, text: () => `Kirim 5 pesan ke ${S.name}` },
  quiz: { target: 1, text: () => 'Selesaikan 1 kuis belajar' },
  focus: { target: 1, text: () => 'Selesaikan 1 sesi fokus' },
  breath: { target: 1, text: () => 'Latihan napas sekali' },
  guess: { target: 1, text: () => 'Menangkan 1 tebak kata' },
  journal: { target: 1, text: () => 'Tulis jurnal hari ini' }
};
function ensureDay() {
  const k = dayKey();
  if (ST.day && ST.day.key === k) return;
  const rnd = seeded('misi' + k);
  const pool = ['msg', 'quiz', 'focus', 'breath', 'guess', 'journal'];
  const picks = [];
  while (picks.length < 2) { const p = pool[Math.floor(rnd() * pool.length)]; if (!picks.includes(p)) picks.push(p); }
  ST.day = { key: k, checkin: null, xpMsgs: 0, journalXp: false, bonus: false, log: [], missions: ['checkin', ...picks].map(kind => ({ kind, prog: 0, done: false })) };
  persist();
}
function touchStreak() {
  const k = dayKey();
  if (ST.lastDay === k) return;
  ST.streak = ST.lastDay === addDays(k, -1) ? ST.streak + 1 : 1;
  ST.lastDay = k;
  if (ST.streak > 1) toast(`${ST.streak} hari beruntun bersama ${S.name}!`, 'flame', 'gold');
}
function addXP(n) {
  ST.xp += n;
  let up = false;
  while (ST.xp >= needFor(ST.level)) { ST.xp -= needFor(ST.level); ST.level++; ST.coins += 50; up = true; }
  renderHeader();
  if (up) onLevelUp();
  persist();
}
function addCoins(n) { ST.coins = Math.max(0, ST.coins + n); renderHeader(); persist(); }
function logDay(text) { ensureDay(); ST.day.log.push(fmtTime(Date.now()) + ' ' + text); ST.day.log = ST.day.log.slice(-24); }
function track(kind, n = 1) {
  ensureDay(); touchStreak();
  ST.totals[kind] = (ST.totals[kind] || 0) + n;
  for (const m of ST.day.missions) {
    if (m.kind !== kind || m.done) continue;
    m.prog = Math.min(MISSIONS[kind].target, m.prog + n);
    if (m.prog >= MISSIONS[kind].target) {
      m.done = true; ST.coins += 40; addXP(20);
      toast('Misi selesai: ' + MISSIONS[kind].text() + ' · +40 koin', 'trophy', 'gold');
      fxConfetti(60);
    }
  }
  if (!ST.day.bonus && ST.day.missions.every(m => m.done)) {
    ST.day.bonus = true; ST.coins += 30;
    setTimeout(() => toast('Semua misi hari ini selesai! Bonus +30 koin', 'star', 'gold'), 900);
  }
  renderHeader(); renderActHome(); persist();
}
function onLevelUp() {
  toast(`Naik ke level ${ST.level} · ${titleFor(ST.level)}! +50 koin`, 'heart', 'gold');
  fxConfetti(120);
  setEmotion('senang', 5000); playGesture('semangat');
  addNote(`Kedekatan naik ke level ${ST.level} (${titleFor(ST.level)}).`, 'heart');
}
function renderHeader() {
  $('hdrName').textContent = S.name;
  $('pillAv').textContent = (S.name || 'N').trim().charAt(0).toUpperCase() || 'N';
  $('hdrLvl').textContent = `Lv ${ST.level} · ${titleFor(ST.level)}`;
  $('hdrXp').style.width = Math.round(ST.xp / needFor(ST.level) * 100) + '%';
  $('hdrStreak').textContent = ST.streak;
  $('hdrCoins').textContent = ST.coins;
  $('pName').textContent = S.name;
  $('pill').title = `Kedekatan: ${titleFor(ST.level)} · ${ST.xp}/${needFor(ST.level)} XP ke level ${ST.level + 1}`;
}
/* ---------- 2D fallback avatar (original designs: a girl and a boy) ---------- */
const HAIRS = [['#ff7aa8', '#c2477a'], ['#7a8cff', '#3d4bb8'], ['#ffd166', '#d18b1f'], ['#3b3b4f', '#1c1c2b'], ['#f2efff', '#a9a3d6'], ['#4fd1c5', '#23877e'], ['#ff8f6b', '#c0532f'], ['#8a5a3b', '#4e2f1c']];
const EYES = ['#2cc6c0', '#9b6bff', '#e0a800', '#4f8cff', '#e8557c', '#3a9d5d', '#8a5a3b'];
const GIRL_STYLES = { long: 'Panjang', twin: 'Kuncir dua', short: 'Bob pendek' };
const BOY_STYLES = { spiky: 'Acak berjigrak', rapi: 'Rapi menyamping' };
const isBoy = () => S.gender === 'laki';
const styleFor = (g, st) => g === 'laki' ? (BOY_STYLES[st] ? st : 'spiky') : (GIRL_STYLES[st] ? st : 'long');
function talkMouth(t) {
  const k = clamp(t.k, 0, 1), f = v => v.toFixed(1);
  if (t.s === 'a') return `<ellipse cx="200" cy="304" rx="${f(6.5 + 3.5 * k)}" ry="${f(2 + 6 * k)}" fill="#c2415b"/>` + (k > 0.45 ? `<ellipse cx="200" cy="${f(306 + 2 * k)}" rx="${f(4 + 2 * k)}" ry="${f(1.5 + 1.5 * k)}" fill="#ff8a9e"/>` : '');
  if (t.s === 'o') return `<ellipse cx="200" cy="305" rx="${f(4 + 2.2 * k)}" ry="${f(3 + 4.5 * k)}" fill="#c2415b"/>`;
  if (t.s === 'e') return `<ellipse cx="200" cy="303" rx="${f(8.5 + 3 * k)}" ry="${f(1.6 + 3 * k)}" fill="#c2415b"/>`;
  return `<path d="M190 303 Q200 306 210 303" stroke="#c2415b" stroke-width="4" fill="none" stroke-linecap="round"/>`;
}
function avatar(o) {
  const c = Object.assign({ gender: 'perempuan', hair: '#ff7aa8', hairDark: '#c2477a', eye: '#2cc6c0', skin: '#ffe3d1', outfit: '#2b2f6b', outfit2: '#ffffff', tie: '#ffd166', expr: 'smile', acc: 'phones', style: 'long', blink: false, talk: null, id: 'a' }, o);
  const boy = c.gender === 'laki', st = styleFor(c.gender, c.style);
  const L = '#3a2340', hg = 'hg' + c.id, ir = 'ir' + c.id, bw = boy ? 6 : 4;
  const eyeOpen = cx => boy
    ? `<ellipse cx="${cx}" cy="250" rx="19" ry="21" fill="#fff"/><ellipse cx="${cx}" cy="253" rx="14" ry="17" fill="url(#${ir})"/><ellipse cx="${cx}" cy="255" rx="6" ry="8.5" fill="#1d1430"/><circle cx="${cx - 5}" cy="245" r="5" fill="#fff"/><path d="M${cx - 23} 240 Q${cx} 228 ${cx + 23} 238" stroke="${L}" stroke-width="5.5" fill="none" stroke-linecap="round"/>`
    : `<ellipse cx="${cx}" cy="248" rx="21" ry="25" fill="#fff"/><ellipse cx="${cx}" cy="251" rx="16" ry="20" fill="url(#${ir})"/><ellipse cx="${cx}" cy="254" rx="7" ry="10" fill="#1d1430"/><circle cx="${cx - 6}" cy="241" r="6" fill="#fff"/><circle cx="${cx + 6}" cy="262" r="3" fill="#fff" opacity=".85"/><path d="M${cx - 24} 236 Q${cx} 214 ${cx + 24} 233" stroke="${L}" stroke-width="5.5" fill="none" stroke-linecap="round"/>`;
  const eyeClosed = cx => `<path d="M${cx - 20} 254 Q${cx} 236 ${cx + 20} 254" stroke="${L}" stroke-width="5.5" fill="none" stroke-linecap="round"/>`;
  const eyeLine = cx => `<path d="M${cx - 20} 251 L${cx + 20} 251" stroke="${L}" stroke-width="5" stroke-linecap="round"/>`;
  const brow = (a, b) => boy
    ? `<path d="M142 ${a + 2} Q164 ${a - 4} 186 ${a - 1}" stroke="${c.hairDark}" stroke-width="${bw}" fill="none" stroke-linecap="round"/><path d="M214 ${b - 1} Q236 ${b - 4} 258 ${b + 2}" stroke="${c.hairDark}" stroke-width="${bw}" fill="none" stroke-linecap="round"/>`
    : `<path d="M146 ${a} Q165 ${a - 8} 182 ${a - 2}" stroke="${c.hairDark}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M218 ${b - 2} Q235 ${b - 8} 254 ${b}" stroke="${c.hairDark}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  let eyes = eyeOpen(165) + eyeOpen(235), brows = brow(212, 212), extra = '';
  let mouth = boy ? `<path d="M188 302 Q200 311 212 302" stroke="#c2415b" stroke-width="4.5" fill="none" stroke-linecap="round"/>` : `<path d="M186 300 Q200 314 214 300" stroke="#c2415b" stroke-width="4.5" fill="none" stroke-linecap="round"/>`;
  switch (c.expr) {
    case 'happy': eyes = eyeClosed(165) + eyeClosed(235); mouth = boy ? `<path d="M187 299 Q200 316 213 299 Z" fill="#c2415b"/>` : `<path d="M184 298 Q200 322 216 298 Z" fill="#c2415b"/>`; break;
    case 'surprised': brows = brow(202, 202); mouth = `<ellipse cx="200" cy="306" rx="6" ry="8" fill="#c2415b"/>`; break;
    case 'sad': brows = `<path d="M148 204 Q166 206 182 214" stroke="${c.hairDark}" stroke-width="${bw}" fill="none" stroke-linecap="round"/><path d="M218 214 Q234 206 252 204" stroke="${c.hairDark}" stroke-width="${bw}" fill="none" stroke-linecap="round"/>`; mouth = `<path d="M188 308 Q200 299 212 308" stroke="#c2415b" stroke-width="4" fill="none" stroke-linecap="round"/>`; if (!boy) extra = `<path d="M182 268 q4 10 0 14 q-4 -4 0 -14z" fill="#8fdcff"/>`; break;
    case 'angry': brows = `<path d="M148 206 Q166 210 182 217" stroke="${c.hairDark}" stroke-width="${bw + 1}" fill="none" stroke-linecap="round"/><path d="M218 217 Q234 210 252 206" stroke="${c.hairDark}" stroke-width="${bw + 1}" fill="none" stroke-linecap="round"/>`; mouth = `<path d="M188 306 Q200 300 212 306" stroke="#c2415b" stroke-width="4.5" fill="none" stroke-linecap="round"/>`; break;
    case 'think': brows = brow(210, 202); mouth = `<path d="M190 304 L211 300" stroke="#c2415b" stroke-width="4" stroke-linecap="round"/>`; break;
    case 'relaxed': eyes = eyeLine(165) + eyeLine(235); mouth = `<path d="M187 300 Q200 311 213 300" stroke="#c2415b" stroke-width="4.5" fill="none" stroke-linecap="round"/>`; break;
  }
  if (c.talk) mouth = talkMouth(c.talk);
  if (c.blink && c.expr !== 'happy' && c.expr !== 'relaxed') eyes = eyeClosed(165) + eyeClosed(235);
  let back, bangs, locks;
  if (boy) {
    back = `<path d="M102 214 C94 150 132 102 200 98 C268 102 306 150 298 214 L300 240 C294 256 286 266 276 272 L124 272 C114 266 106 256 100 240 Z" fill="${c.hairDark}"/>`;
    bangs = st === 'rapi'
      ? `<path d="M106 230 C100 148 148 98 206 96 C266 96 302 142 294 228 C284 198 264 174 234 164 C228 184 212 198 190 206 C194 188 188 174 178 168 C158 182 132 204 106 230 Z" fill="url(#${hg})"/>`
      : `<path d="M150 116 L132 70 L180 104 Z M190 104 L198 54 L222 102 Z M236 106 L270 76 L262 124 Z" fill="url(#${hg})"/><path d="M104 232 C98 150 146 100 204 98 C262 98 304 148 296 234 L284 206 L278 228 L264 192 L254 220 L238 184 L226 216 L210 180 L198 214 L184 184 L172 216 L158 190 L148 222 L134 198 L122 230 Z" fill="url(#${hg})"/>`;
    locks = `<path d="M110 220 C104 250 108 276 118 294 C122 272 124 250 130 230 Z" fill="url(#${hg})"/><path d="M290 220 C296 250 292 276 282 294 C278 272 276 250 270 230 Z" fill="url(#${hg})"/>`;
  } else {
    back = st === 'short' ? `<path d="M104 205 C96 280 112 330 130 352 L270 352 C288 330 304 280 296 205 Z" fill="${c.hairDark}"/>`
      : st === 'twin' ? `<path d="M104 205 C96 280 112 330 130 352 L270 352 C288 330 304 280 296 205 Z" fill="${c.hairDark}"/><path d="M96 170 C40 220 40 360 70 440 C95 400 110 330 112 250 Z" fill="url(#${hg})"/><path d="M304 170 C360 220 360 360 330 440 C305 400 290 330 288 250 Z" fill="url(#${hg})"/>`
        : `<path d="M98 200 C82 320 88 430 118 480 L282 480 C312 430 318 320 302 200 Z" fill="${c.hairDark}"/>`;
    bangs = `<path d="M110 226 C100 140 148 92 205 92 C266 92 304 140 292 228 C280 194 266 178 252 170 C252 196 240 208 226 214 C230 188 222 172 210 160 C200 190 180 206 158 212 C166 192 164 176 158 168 C138 182 122 202 110 226 Z" fill="url(#${hg})"/>`;
    locks = `<path d="M116 214 C104 270 108 326 128 356 C136 304 136 262 142 226 Z" fill="url(#${hg})"/><path d="M284 214 C296 270 292 326 272 356 C264 304 264 262 258 226 Z" fill="url(#${hg})"/>`;
  }
  const body = boy
    ? `<rect x="179" y="318" width="42" height="66" fill="#efc2aa"/><path d="M72 480 C78 400 132 368 200 368 C268 368 322 400 328 480 Z" fill="${c.outfit}"/><path d="M134 386 C144 352 256 352 266 386 C246 372 154 372 134 386 Z" fill="#00000030"/><path d="M178 370 L200 398 L222 370 Z" fill="${c.outfit2}"/><path d="M186 398 L183 446 M214 398 L217 446" stroke="${c.outfit2}" stroke-width="4" stroke-linecap="round"/><circle cx="183" cy="449" r="4" fill="${c.tie}"/><circle cx="217" cy="449" r="4" fill="${c.tie}"/>`
    : `<rect x="182" y="320" width="36" height="64" fill="#f4c9b3"/><path d="M80 480 C86 404 136 374 200 374 C264 374 314 404 320 480 Z" fill="${c.outfit}"/><path d="M168 374 L200 414 L232 374 Z" fill="${c.outfit2}"/><path d="M192 404 L200 416 L208 404 L204 446 L200 452 L196 446 Z" fill="${c.tie}"/>`;
  const face = boy
    ? `<ellipse cx="127" cy="256" rx="10" ry="17" fill="${c.skin}"/><ellipse cx="273" cy="256" rx="10" ry="17" fill="${c.skin}"/><path d="M124 212 C124 292 162 346 200 350 C238 346 276 292 276 212 C276 152 243 118 200 118 C157 118 124 152 124 212 Z" fill="${c.skin}"/>`
    : `<path d="M120 212 C120 300 160 352 200 352 C240 352 280 300 280 212 C280 152 245 116 200 116 C155 116 120 152 120 212 Z" fill="${c.skin}"/>`;
  const A = {
    phones: `<path d="M104 210 C96 92 304 92 296 210" stroke="#1f2350" stroke-width="11" fill="none" stroke-linecap="round"/><rect x="88" y="196" width="30" height="58" rx="14" fill="#1f2350"/><rect x="94" y="206" width="18" height="38" rx="9" fill="${c.tie}"/><rect x="282" y="196" width="30" height="58" rx="14" fill="#1f2350"/><rect x="288" y="206" width="18" height="38" rx="9" fill="${c.tie}"/>`,
    ears: `<path d="M122 140 L112 62 L178 112 Z" fill="${c.hair}"/><path d="M130 128 L124 84 L160 112 Z" fill="#ffd0dd"/><path d="M278 140 L288 62 L222 112 Z" fill="${c.hair}"/><path d="M270 128 L276 84 L240 112 Z" fill="#ffd0dd"/>`,
    star: `<path d="M262 150 l7 14 15 2 -11 10 3 15 -14 -8 -14 8 3 -15 -11 -10 15 -2z" fill="${c.tie}" stroke="#e0a800" stroke-width="2"/>`,
    ribbon: `<path d="M200 102 L160 80 L162 122 Z M200 102 L240 80 L238 122 Z" fill="${c.tie}"/><circle cx="200" cy="102" r="10" fill="${c.tie}" stroke="#e0a800" stroke-width="2"/>`,
    glasses: `<g fill="none" stroke="#1f2350" stroke-width="4"><circle cx="165" cy="251" r="29"/><circle cx="235" cy="251" r="29"/><path d="M194 249 Q200 243 206 249"/></g>`
  };
  return `<svg viewBox="40 50 320 430" preserveAspectRatio="xMidYMax meet" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="${hg}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.hair}"/><stop offset="1" stop-color="${c.hairDark}"/></linearGradient><radialGradient id="${ir}" cx=".5" cy=".7" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".35" stop-color="${c.eye}"/><stop offset="1" stop-color="#16203f"/></radialGradient></defs>
  ${back}${body}${face}${eyes}${brows}
  <ellipse cx="148" cy="288" rx="15" ry="8" fill="#ff8fab" opacity="${boy ? '.2' : '.45'}"/><ellipse cx="252" cy="288" rx="15" ry="8" fill="#ff8fab" opacity="${boy ? '.2' : '.45'}"/><path d="M198 281 l4 0" stroke="#e0a48c" stroke-width="3" stroke-linecap="round"/>${mouth}${extra}
  ${bangs}${locks}
  <path d="M168 120 C186 108 212 106 232 116" stroke="#fff" stroke-opacity=".4" stroke-width="6" fill="none" stroke-linecap="round"/>${A[c.acc] || ''}</svg>`;
}
const avatar2dOpts = extra => { const h = HAIRS[S.hair] || HAIRS[0]; return Object.assign({ gender: S.gender, hair: h[0], hairDark: h[1], eye: EYES[S.eye] || EYES[0], style: S.style, acc: S.acc }, extra); };

/* ---------- emotion & speaking state ---------- */
const EMO = { senang: 'happy', sedih: 'sad', kaget: 'surprised', marah: 'angry', santai: 'relaxed', netral: '', berpikir: 'relaxed' };
const EMO2D = { senang: 'happy', sedih: 'sad', kaget: 'surprised', marah: 'angry', santai: 'relaxed', netral: 'smile', berpikir: 'think' };
let emotion = 'netral', speaking = false, blink2d = false, emoTimer = 0, busyAI = false;
const breath = { on: false, amt: 0 }; // shared with the breathing activity
function updateChip() {
  const parts = [emotion];
  if (gestureCur && GEST[gestureCur.name].label !== emotion) parts.push(GEST[gestureCur.name].label);
  if (speaking) parts.push('bicara'); else if (busyAI) parts.push('mengetik');
  $('emoTxt').textContent = parts.join(' · ');
  $('sdot').className = 'sdot' + (speaking ? ' talk' : busyAI ? ' busy' : '');
  const sb = $('plateStop'); if (sb) sb.hidden = !speaking;
}
function setEmotion(e, hold = 9000) {
  if (!(e in EMO)) e = 'netral';
  emotion = e; updateChip(); draw2d();
  clearTimeout(emoTimer);
  if (e !== 'netral' && hold) emoTimer = setTimeout(() => setEmotion('netral', 0), hold);
}
function setSpeaking(v) { if (speaking === v) return; speaking = v; updateChip(); if (!v) draw2d(); }
function draw2d() {
  if (vrm) return;
  const expr = breath.on ? 'relaxed' : EMO2D[emotion];
  const talk = speaking && lip.shape ? { s: lip.shape, k: lip.k } : null;
  $('av2d').innerHTML = avatar(avatar2dOpts({ expr, blink: blink2d, talk }));
}
(function blinkLoop() { setTimeout(() => { if (!vrm) { blink2d = true; draw2d(); setTimeout(() => { blink2d = false; draw2d(); }, 140); } blinkLoop(); }, 2200 + Math.random() * 3000); })();

/* ---------- stage scenes: drawn on canvas so photos can include them ---------- */
const SCENES = [
  { id: 'malam', name: 'Kamar malam', price: 0 }, { id: 'senja', name: 'Senja', price: 0 }, { id: 'langit', name: 'Langit cerah', price: 0 },
  { id: 'hutan', name: 'Hutan kunang', price: 0 }, { id: 'hijau', name: 'Layar hijau', price: 0 }, { id: 'sakura', name: 'Taman sakura', price: 150 },
  { id: 'pantai', name: 'Pantai', price: 200 }, { id: 'neon', name: 'Kota neon', price: 200 }, { id: 'kelas', name: 'Kelas sore', price: 250 },
  { id: 'custom', name: 'Gambar sendiri', price: 0 }
];
let customBg = null;
function drawScene(c, w, h, id) {
  const R = seeded('scene-' + id), m = Math.min(w, h);
  const lg = (x0, y0, x1, y1, st) => { const g = c.createLinearGradient(x0, y0, x1, y1); st.forEach(([o, col]) => g.addColorStop(o, col)); return g; };
  const rg = (x, y, r0, r, st) => { const g = c.createRadialGradient(x, y, r0, x, y, r); st.forEach(([o, col]) => g.addColorStop(o, col)); return g; };
  const ridge = (base, amp, freq, ph, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w + 8; x += 8) { const u = x / w; c.lineTo(x, h * base + Math.sin(u * freq + ph) * h * amp + Math.sin(u * freq * 2.3 + ph * 1.7) * h * amp * 0.35); } c.lineTo(w, h); c.closePath(); c.fill(); };
  const disc = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); };
  const stars = (n, maxY, col = '#fff') => { for (let i = 0; i < n; i++) { c.globalAlpha = 0.25 + R() * 0.75; disc(R() * w, R() * h * maxY, 0.6 + R() * 1.4, col); } c.globalAlpha = 1; };
  c.save(); c.clearRect(0, 0, w, h);
  if (id === 'custom' && !customBg) id = 'malam';
  switch (id) {
    case 'custom': {
      const iw = customBg.naturalWidth || customBg.width, ih = customBg.naturalHeight || customBg.height, s = Math.max(w / iw, h / ih);
      c.drawImage(customBg, (w - iw * s) / 2, (h - ih * s) / 2, iw * s, ih * s); break;
    }
    case 'senja': {
      c.fillStyle = lg(0, 0, 0, h, [[0, '#4b2f86'], [0.42, '#ff8a8a'], [0.72, '#ffc39b'], [1, '#ffe2c2']]); c.fillRect(0, 0, w, h);
      c.fillStyle = rg(w * 0.5, h * 0.64, 0, m * 0.45, [[0, '#fff3c4'], [0.3, '#ffd58a88'], [1, '#ffd58a00']]); c.fillRect(0, 0, w, h);
      disc(w * 0.5, h * 0.64, m * 0.09, '#ffe9b0'); stars(25, 0.3);
      ridge(0.7, 0.035, 5, 1, '#d9718cdd'); ridge(0.8, 0.03, 7, 2.2, '#a84e74'); ridge(0.9, 0.02, 9, 0.4, '#7a3560'); break;
    }
    case 'langit': {
      c.fillStyle = lg(0, 0, 0, h, [[0, '#4fb0ff'], [0.62, '#a9e1ff'], [1, '#effaff']]); c.fillRect(0, 0, w, h);
      c.fillStyle = rg(w * 0.85, h * 0.12, 0, m * 0.5, [[0, '#fffbe0'], [0.2, '#fff6c899'], [1, '#fff6c800']]); c.fillRect(0, 0, w, h);
      for (let i = 0; i < 7; i++) { const cx = R() * w, cy = h * (0.08 + R() * 0.5), s = m * (0.05 + R() * 0.07); c.globalAlpha = 0.85; for (let k = 0; k < 5; k++) disc(cx + (k - 2) * s * 0.8, cy + Math.sin(k * 1.7) * s * 0.25, s * (0.7 + R() * 0.5), '#fff'); }
      c.globalAlpha = 1; ridge(0.86, 0.02, 4, 1.3, '#9fd9b4'); ridge(0.93, 0.015, 6, 0.2, '#7cc79a'); break;
    }
    case 'hutan': {
      c.fillStyle = rg(w * 0.5, h * 0.32, 0, Math.max(w, h) * 0.8, [[0, '#2f8f80'], [0.5, '#0f3b3f'], [1, '#061619']]); c.fillRect(0, 0, w, h);
      const trees = (base, col, n, sz) => { c.fillStyle = col; for (let i = 0; i < n; i++) { const x = (i + R() * 0.6) * w / n, th = h * sz * (0.7 + R() * 0.6), tw = th * 0.32; c.beginPath(); c.moveTo(x, h * base - th); c.lineTo(x - tw, h * base); c.lineTo(x + tw, h * base); c.closePath(); c.fill(); c.fillRect(x - tw * 0.08, h * base, tw * 0.16, h * 0.05); } };
      trees(0.72, '#13474a', 9, 0.32); trees(0.82, '#0c3134', 7, 0.4); c.fillStyle = '#071d1f'; c.fillRect(0, h * 0.86, w, h);
      for (let i = 0; i < 34; i++) { const x = R() * w, y = h * (0.3 + R() * 0.6); c.fillStyle = rg(x, y, 0, 9, [[0, '#fff6a8'], [1, '#fff6a800']]); c.fillRect(x - 9, y - 9, 18, 18); disc(x, y, 1.6, '#fffbd0'); }
      break;
    }
    case 'hijau': c.fillStyle = '#00b140'; c.fillRect(0, 0, w, h); break;
    case 'sakura': {
      c.fillStyle = lg(0, 0, 0, h, [[0, '#ffd9e8'], [0.6, '#fff0f6'], [1, '#fff8fb']]); c.fillRect(0, 0, w, h);
      ridge(0.78, 0.03, 4, 0.8, '#f8cddd'); ridge(0.88, 0.02, 6, 2, '#f2b8cd');
      c.strokeStyle = '#6b4549'; c.lineCap = 'round';
      const br = (x0, y0, x1, y1, cx, cy, wd) => { c.lineWidth = wd; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(cx, cy, x1, y1); c.stroke(); return [x0, y0, cx, cy, x1, y1]; };
      const segs = [br(-w * 0.05, h * 0.18, w * 0.62, h * 0.06, w * 0.25, h * 0.02, m * 0.035), br(w * 0.2, h * 0.11, w * 0.38, h * 0.3, w * 0.33, h * 0.14, m * 0.018), br(w * 0.45, h * 0.07, w * 0.78, h * 0.2, w * 0.62, h * 0.06, m * 0.016)];
      for (const [x0, y0, cx, cy, x1, y1] of segs) for (let i = 0; i < 26; i++) { const t = R(); const x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x1, y = (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y1; c.globalAlpha = 0.85; disc(x + (R() - 0.5) * m * 0.07, y + (R() - 0.5) * m * 0.06, m * (0.012 + R() * 0.014), R() > 0.5 ? '#ff9ec2' : '#ffc4da'); }
      c.globalAlpha = 1; break;
    }
    case 'pantai': {
      c.fillStyle = lg(0, 0, 0, h * 0.58, [[0, '#3fa9f5'], [1, '#b6e8ff']]); c.fillRect(0, 0, w, h * 0.58);
      disc(w * 0.72, h * 0.2, m * 0.07, '#fff6c8');
      c.fillStyle = lg(0, h * 0.56, 0, h * 0.8, [[0, '#1b8fc0'], [1, '#56d0dc']]); c.fillRect(0, h * 0.56, w, h * 0.26);
      c.strokeStyle = '#ffffff88'; c.lineWidth = 2; for (let i = 0; i < 5; i++) { const y = h * (0.6 + i * 0.04); c.beginPath(); for (let x = 0; x <= w; x += 10) c.lineTo(x, y + Math.sin(x / 30 + i) * 3); c.stroke(); }
      ridge(0.8, 0.012, 3, 0.3, '#f3d9a6'); ridge(0.9, 0.01, 4, 1.7, '#e8c48a');
      c.strokeStyle = '#7a5532'; c.lineWidth = m * 0.024; c.lineCap = 'round'; c.beginPath(); c.moveTo(w * 0.1, h); c.quadraticCurveTo(w * 0.06, h * 0.6, w * 0.15, h * 0.36); c.stroke();
      c.strokeStyle = '#2d8a57'; c.lineWidth = m * 0.022;
      for (const [dx, dy] of [[-0.12, 0.08], [0.1, 0.06], [-0.06, 0.13], [0.06, 0.14], [0.13, 0.0], [-0.13, -0.01]]) { c.beginPath(); c.moveTo(w * 0.15, h * 0.36); c.quadraticCurveTo(w * (0.15 + dx * 0.6), h * (0.33 + dy * 0.2), w * (0.15 + dx), h * (0.36 + dy)); c.stroke(); }
      break;
    }
    case 'neon': {
      c.fillStyle = lg(0, 0, 0, h, [[0, '#120833'], [0.65, '#3a0f5e'], [1, '#5c1a6b']]); c.fillRect(0, 0, w, h); stars(30, 0.45);
      c.fillStyle = rg(w * 0.5, h * 0.9, 0, w * 0.6, [[0, '#ff4fa366'], [1, '#ff4fa300']]); c.fillRect(0, 0, w, h);
      let x = -10;
      while (x < w) { const bw = w * (0.05 + R() * 0.07), bh = h * (0.22 + R() * 0.42), top = h * 0.9 - bh; c.fillStyle = R() > 0.5 ? '#1b0f3a' : '#24124a'; c.fillRect(x, top, bw, bh + h); for (let yy = top + 8; yy < h * 0.88; yy += 12) for (let xx = x + 5; xx < x + bw - 6; xx += 9) if (R() > 0.55) { c.fillStyle = pick(['#ffd16699', '#ff6fb199', '#5ef2ff99']); c.fillRect(xx, yy, 4, 5); } x += bw + 3; }
      c.fillStyle = '#0d0620'; c.fillRect(0, h * 0.9, w, h); break;
    }
    case 'kelas': {
      c.fillStyle = lg(0, 0, 0, h, [[0, '#f8ecd2'], [1, '#ecd3a6']]); c.fillRect(0, 0, w, h);
      const bx = w * 0.08, by = h * 0.12, bw = w * 0.5, bh = h * 0.36;
      c.fillStyle = '#8a5a3b'; c.fillRect(bx - 8, by - 8, bw + 16, bh + 16); c.fillStyle = '#2f5d50'; c.fillRect(bx, by, bw, bh);
      c.strokeStyle = '#ffffffaa'; c.lineWidth = 2.5; c.lineCap = 'round';
      for (let i = 0; i < 4; i++) { const y = by + bh * (0.22 + i * 0.18); c.beginPath(); c.moveTo(bx + bw * 0.08, y); for (let xx = bx + bw * 0.08; xx < bx + bw * (0.5 + R() * 0.35); xx += 14) c.lineTo(xx, y + (R() - 0.5) * 5); c.stroke(); }
      c.fillStyle = '#ffffffcc'; c.font = `700 ${Math.round(bh * 0.12)}px "M PLUS Rounded 1c", sans-serif`; c.fillText('心', bx + bw * 0.82, by + bh * 0.3);
      const wx = w * 0.68, wy = h * 0.1, ww = w * 0.26, wh = h * 0.42;
      c.fillStyle = lg(0, wy, 0, wy + wh, [[0, '#ffc98a'], [1, '#ffe7b8']]); c.fillRect(wx, wy, ww, wh);
      c.strokeStyle = '#fffaf0'; c.lineWidth = 8; c.strokeRect(wx, wy, ww, wh); c.beginPath(); c.moveTo(wx + ww / 2, wy); c.lineTo(wx + ww / 2, wy + wh); c.moveTo(wx, wy + wh / 2); c.lineTo(wx + ww, wy + wh / 2); c.stroke();
      c.fillStyle = '#fff6d81f'; c.beginPath(); c.moveTo(wx, wy + wh); c.lineTo(wx + ww, wy + wh); c.lineTo(w * 0.55, h); c.lineTo(w * 0.2, h); c.closePath(); c.fill();
      c.fillStyle = '#c99a69'; c.fillRect(0, h * 0.8, w, h); c.strokeStyle = '#b5845566'; c.lineWidth = 2; for (let i = 1; i < 4; i++) { const y = h * (0.8 + i * 0.05); c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
      break;
    }
    default: { // malam: cozy room at night
      c.fillStyle = rg(w * 0.72, h * 0.18, 0, Math.max(w, h) * 0.9, [[0, '#3c3f9e'], [0.38, '#24276b'], [0.8, '#14163f'], [1, '#0f1033']]); c.fillRect(0, 0, w, h);
      const wx = w * 0.62, wy = h * 0.07, ww = w * 0.3, wh = h * 0.4;
      c.fillStyle = '#0e1036'; c.fillRect(wx, wy, ww, wh);
      c.save(); c.beginPath(); c.rect(wx, wy, ww, wh); c.clip(); stars(40, 1); c.restore();
      c.fillStyle = rg(wx + ww * 0.62, wy + wh * 0.36, 0, m * 0.2, [[0, '#ffe9a866'], [1, '#ffe9a800']]); c.fillRect(wx, wy, ww, wh);
      disc(wx + ww * 0.62, wy + wh * 0.36, m * 0.055, '#fff1c2');
      c.strokeStyle = '#ffffff2b'; c.lineWidth = 7; c.strokeRect(wx, wy, ww, wh); c.beginPath(); c.moveTo(wx + ww / 2, wy); c.lineTo(wx + ww / 2, wy + wh); c.stroke();
      stars(26, 0.5); c.fillStyle = '#2b2f84'; c.fillRect(w * 0.05, h * 0.34, w * 0.2, h * 0.014);
      c.fillStyle = '#39d5c9'; c.fillRect(w * 0.07, h * 0.27, w * 0.035, h * 0.07);
      [['#ff6f91', 0.05], ['#ffd166', 0.042], ['#8c7bff', 0.048]].forEach(([col, bh], i) => { c.fillStyle = col; c.fillRect(w * (0.125 + i * 0.022), h * (0.34 - bh), w * 0.017, h * bh); });
      c.fillStyle = lg(0, h * 0.82, 0, h, [[0, '#262a72'], [1, '#14163f']]); c.fillRect(0, h * 0.82, w, h);
    }
  }
  c.restore();
}
const thumbCache = {};
function sceneThumb(id) {
  if (thumbCache[id] && id !== 'custom') return thumbCache[id];
  const cv = document.createElement('canvas'); cv.width = 180; cv.height = 120;
  drawScene(cv.getContext('2d'), 180, 120, id);
  return (thumbCache[id] = cv.toDataURL('image/png'));
}
const bgc = { el: null, ctx: null, w: 0, h: 0 };
function drawBg() {
  const el = $('bg'); if (!el) return;
  const r = el.getBoundingClientRect(); if (!r.width) return;
  const dpr = Math.min(2, devicePixelRatio || 1);
  el.width = Math.round(r.width * dpr); el.height = Math.round(r.height * dpr);
  const c = el.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  bgc.w = r.width; bgc.h = r.height;
  drawScene(c, r.width, r.height, S.bg);
}

/* ---------- particle effects over the stage ---------- */
const FXS = [{ id: 'none', name: 'Tanpa efek', price: 0 }, { id: 'sakura', name: 'Kelopak sakura', price: 0 }, { id: 'bintang', name: 'Bintang', price: 0 }, { id: 'gelembung', name: 'Gelembung', price: 100 }, { id: 'salju', name: 'Salju', price: 100 }, { id: 'hati', name: 'Hati melayang', price: 150 }];
const fx = { parts: [], conf: [], w: 0, h: 0, ctx: null, dirty: false };
function fxResize() {
  const el = $('fxc'), r = el.getBoundingClientRect(); if (!r.width) return;
  const dpr = Math.min(2, devicePixelRatio || 1);
  el.width = Math.round(r.width * dpr); el.height = Math.round(r.height * dpr);
  fx.ctx = el.getContext('2d'); fx.ctx.setTransform(dpr, 0, 0, dpr, 0, 0); fx.w = r.width; fx.h = r.height;
  fxReset();
}
function fxReset() {
  fx.parts = [];
  const k = S.fx; if (k === 'none' || !fx.w) return;
  const n = k === 'bintang' ? 46 : k === 'hati' ? 18 : 34;
  for (let i = 0; i < n; i++) fx.parts.push(fxNew(true));
}
function fxNew(init) {
  const up = S.fx === 'gelembung' || S.fx === 'hati';
  return { x: Math.random() * fx.w, y: init ? Math.random() * fx.h : (up ? fx.h + 20 : -20), s: 0.6 + Math.random() * 0.8, a: Math.random() * 6.28, v: 0.5 + Math.random(), r: Math.random() };
}
function fxConfetti(n = 90) {
  if (!fx.w) return;
  const cols = ['#e94a78', '#ffbf33', '#14a597', '#7d6cf5', '#ff8a65', '#ffffff'];
  for (let i = 0; i < n; i++) fx.conf.push({ x: fx.w * (0.3 + Math.random() * 0.4), y: fx.h * 0.25, vx: (Math.random() - 0.5) * 520, vy: -180 - Math.random() * 380, a: Math.random() * 6.28, va: (Math.random() - 0.5) * 12, c: pick(cols), life: 2.4 + Math.random() * 0.8, w: 6 + Math.random() * 6 });
}
function heartPath(c, x, y, s) { c.beginPath(); c.moveTo(x, y + s * 0.3); c.bezierCurveTo(x, y, x - s * 0.5, y - s * 0.1, x - s * 0.5, y + s * 0.25); c.bezierCurveTo(x - s * 0.5, y + s * 0.6, x, y + s * 0.75, x, y + s); c.bezierCurveTo(x, y + s * 0.75, x + s * 0.5, y + s * 0.6, x + s * 0.5, y + s * 0.25); c.bezierCurveTo(x + s * 0.5, y - s * 0.1, x, y, x, y + s * 0.3); c.fill(); }
function fxStep(dt, t) {
  const c = fx.ctx; if (!c) return;
  if (!fx.parts.length && !fx.conf.length) { if (fx.dirty) { c.clearRect(0, 0, fx.w, fx.h); fx.dirty = false; } return; }
  c.clearRect(0, 0, fx.w, fx.h); fx.dirty = true;
  const k = S.fx;
  for (const p of fx.parts) {
    if (k === 'sakura') { p.y += 28 * p.v * dt; p.x += Math.sin(t * 1.4 + p.a) * 22 * dt; p.a += dt * p.v; c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.fillStyle = p.r > 0.5 ? '#ffb7cfd9' : '#ffd3e2d9'; c.beginPath(); c.ellipse(0, 0, 6 * p.s, 3.4 * p.s, 0, 0, 6.28); c.fill(); c.restore(); }
    else if (k === 'salju') { p.y += 30 * p.v * dt; p.x += Math.sin(t + p.a) * 12 * dt; c.globalAlpha = 0.9; c.fillStyle = '#fff'; c.beginPath(); c.arc(p.x, p.y, 1.6 + p.s * 2.2, 0, 6.28); c.fill(); }
    else if (k === 'gelembung') { p.y -= 32 * p.v * dt; p.x += Math.sin(t * 1.2 + p.a) * 14 * dt; c.globalAlpha = 0.55; c.strokeStyle = '#fff'; c.lineWidth = 1.3; c.beginPath(); c.arc(p.x, p.y, 4 + p.s * 8, 0, 6.28); c.stroke(); c.globalAlpha = 0.7; c.fillStyle = '#fff'; c.beginPath(); c.arc(p.x - 2 - p.s * 2, p.y - 2 - p.s * 2, 1.5, 0, 6.28); c.fill(); }
    else if (k === 'hati') { p.y -= 22 * p.v * dt; p.x += Math.sin(t + p.a) * 10 * dt; c.globalAlpha = clamp(p.y / fx.h, 0, 1) * 0.85; c.fillStyle = p.r > 0.5 ? '#ff6f91' : '#ffa3bd'; heartPath(c, p.x, p.y, 10 + p.s * 8); }
    else if (k === 'bintang') { c.globalAlpha = 0.25 + 0.75 * Math.abs(Math.sin(t * p.v * 1.3 + p.a)); c.fillStyle = '#fff6c8'; const s = 1.5 + p.s * 2.5; c.beginPath(); c.moveTo(p.x, p.y - s * 2); c.lineTo(p.x + s * 0.5, p.y - s * 0.5); c.lineTo(p.x + s * 2, p.y); c.lineTo(p.x + s * 0.5, p.y + s * 0.5); c.lineTo(p.x, p.y + s * 2); c.lineTo(p.x - s * 0.5, p.y + s * 0.5); c.lineTo(p.x - s * 2, p.y); c.lineTo(p.x - s * 0.5, p.y - s * 0.5); c.closePath(); c.fill(); }
    c.globalAlpha = 1;
    if (p.y > fx.h + 30 || p.y < -30) Object.assign(p, fxNew(false));
  }
  for (const q of fx.conf) {
    q.vy += 620 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 0.99; q.a += q.va * dt; q.life -= dt;
    c.save(); c.globalAlpha = clamp(q.life, 0, 1); c.translate(q.x, q.y); c.rotate(q.a); c.fillStyle = q.c; c.fillRect(-q.w / 2, -q.w / 4, q.w, q.w / 2); c.restore();
  }
  fx.conf = fx.conf.filter(q => q.life > 0 && q.y < fx.h + 40);
}
/* ---------- 3D: three.js + three-vrm (loaded on demand) ---------- */
let T = null, renderer = null, scene, camera, controls, vrm = null, lookTarget, dirLight, ambLight, tAcc = 0, isV0 = false, vrmName = '';
let vrmKind = '', vrmKey = '', loadSeq = 0; // vrmKind: 'bawaan' | 'custom'; vrmKey identifies what is on stage
let hasCustom = false; // an uploaded VRM exists in IndexedDB
const builtinCache = {}, builtinMissing = {}; // gender -> true when this host does not serve the built-in model // gender -> ArrayBuffer, so switching back does not refetch
const ex = { happy: 0, sad: 0, surprised: 0, angry: 0, relaxed: 0, aa: 0, ih: 0, ou: 0, ee: 0, oh: 0 };
let blinkV = 0, nextBlink = 2, vowel = 'aa', vowelAmp = 0, nextVowel = 0;
const ptr = { x: 0, y: 0 };
async function loadLibs() {
  if (T) return T;
  const [THREE, G, O, V] = await Promise.all([import('three'), import('three/addons/loaders/GLTFLoader.js'), import('three/addons/controls/OrbitControls.js'), import('@pixiv/three-vrm')]);
  T = { THREE, GLTFLoader: G.GLTFLoader, OrbitControls: O.OrbitControls, VRMLoaderPlugin: V.VRMLoaderPlugin, VRMUtils: V.VRMUtils };
  return T;
}
function initScene() {
  const { THREE, OrbitControls } = T;
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  $('gl').appendChild(renderer.domElement);
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(28, 1, 0.05, 60);
  camera.position.set(0, 1.35, 1.6);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 1.3, 0); controls.enableDamping = true; controls.minDistance = 0.3; controls.maxDistance = 8;
  dirLight = new THREE.DirectionalLight(0xffffff, 2.2 * S.light); dirLight.position.set(1, 1.6, 1.4); scene.add(dirLight);
  ambLight = new THREE.AmbientLight(0xffffff, 0.25 * S.light); scene.add(ambLight);
  lookTarget = new THREE.Object3D(); camera.add(lookTarget); scene.add(camera);
  resizeGL();
}
function resizeGL() {
  if (!renderer) return;
  const r = $('gl').getBoundingClientRect(); if (!r.width) return;
  renderer.setSize(r.width, r.height, false); camera.aspect = r.width / r.height;
  applyViewShift(r.width, r.height);
  camera.updateProjectionMatrix();
}
/* On phones the floating chat covers the lower stage, so shift the rendered image up to keep the face clear. */
function applyViewShift(w, h) {
  const k = mobChatView() ? 0.2 : 0;
  if (k) camera.setViewOffset(w, h, 0, h * k, w, h); else camera.clearViewOffset();
}
function bone(n) { return vrm && vrm.humanoid ? vrm.humanoid.getNormalizedBoneNode(n) : null; }
let _e = null, _qq = null;
/* VRM 0.x faces -Z in its own space, so its normalized bone rotations need x and z flipped. */
function setRot(n, x, y, z) {
  const b = bone(n); if (!b) return;
  if (isV0) { _e.set(x, y, z); _qq.setFromEuler(_e); _qq.x = -_qq.x; _qq.z = -_qq.z; b.quaternion.copy(_qq); }
  else b.rotation.set(x, y, z);
}
const FRAMES = { face: 'Wajah', upper: 'Setengah', full: 'Seluruh' };
function frameCamera(mode) {
  if (!vrm) return;
  const { THREE } = T;
  vrm.update(0);
  const box = new THREE.Box3().setFromObject(vrm.scene);
  const top = box.max.y, bot = Math.max(0, box.min.y), h = Math.max(0.3, top - bot);
  const hb = bone('head'), hp = bone('hips');
  const headY = hb ? hb.getWorldPosition(new THREE.Vector3()).y : bot + h * 0.85;
  const hipY = hp ? hp.getWorldPosition(new THREE.Vector3()).y : bot + h * 0.5;
  let lo, hi;
  if (mode === 'face') { lo = headY - (top - headY) * 0.35; hi = top; }
  else if (mode === 'full') { lo = bot; hi = top; }
  else { lo = hipY - (top - hipY) * 0.05; hi = top; }
  const span = (hi - lo) * 1.18 * (typeof mobChatView === 'function' && mobChatView() && mode !== 'face' ? 0.8 : 1), ty = (hi + lo) / 2;
  const vf = THREE.MathUtils.degToRad(camera.fov) / 2;
  const fit = Math.max(span / 2 / Math.tan(vf), span / 2 / (Math.tan(vf) * Math.max(0.6, camera.aspect)));
  controls.target.set(0, ty, 0);
  camera.position.set(0, ty + span * 0.03, Math.max(0.4, fit));
  controls.minDistance = Math.max(0.15, h * 0.15); controls.maxDistance = h * 6;
  controls.update();
}
function metaRows(m) {
  if (!m) return [];
  const r = [];
  if (m.metaVersion === '1' || m.authors) r.push(['Nama', m.name], ['Pembuat', (m.authors || []).join(', ')], ['Versi', 'VRM 1.0'], ['Pemakaian avatar', m.avatarPermission], ['Komersial', m.commercialUsage], ['Distribusi ulang', m.allowRedistribution === undefined ? '' : (m.allowRedistribution ? 'boleh' : 'tidak')], ['Lisensi', m.licenseUrl]);
  else r.push(['Nama', m.title], ['Pembuat', m.author], ['Versi', 'VRM 0.x'], ['Boleh dipakai oleh', m.allowedUserName], ['Komersial', m.commercialUssageName], ['Lisensi', m.licenseName], ['Tautan lisensi', m.otherPermissionUrl || m.otherLicenseUrl]);
  return r.filter(x => x[1]);
}
function metaBox() {
  const box = document.createElement('div'); box.className = 'meta';
  const dl = document.createElement('dl');
  const add = (k, v) => { const dt = document.createElement('dt'); dt.textContent = k; const dd = document.createElement('dd'); const s = String(v); if (/^https:\/\//.test(s)) { const a = document.createElement('a'); a.href = s; a.textContent = s; a.target = '_blank'; a.rel = 'noopener'; dd.appendChild(a); } else dd.textContent = s; dl.append(dt, dd); };
  add('File', vrmName || 'model.vrm');
  metaRows(vrm && vrm.meta).forEach(([k, v]) => add(k, v));
  box.appendChild(dl);
  return box;
}
async function loadVRM(buf, fileName, persistIt, kind = 'custom', key = 'custom', seq = ++loadSeq) {
  $('load').classList.add('on'); $('loadTxt').textContent = 'Memuat mesin 3D…';
  try {
    if (typeof buf === 'function') buf = await buf(); // lazy fetch for built-in models
    if (seq !== loadSeq) return;
    await loadLibs();
    if (!renderer) initScene();
    $('loadTxt').textContent = 'Membaca ' + (fileName || 'model') + '…';
    const loader = new T.GLTFLoader();
    loader.register(p => new T.VRMLoaderPlugin(p));
    const gltf = await loader.parseAsync(buf, '');
    if (seq !== loadSeq) { try { T.VRMUtils.deepDispose(gltf.scene); } catch {} return; }
    const v = gltf.userData.vrm;
    if (!v) throw new Error('File ini bukan model VRM.');
    try { T.VRMUtils.removeUnnecessaryVertices(gltf.scene); } catch {}
    try { if (T.VRMUtils.combineSkeletons) T.VRMUtils.combineSkeletons(gltf.scene); } catch {}
    T.VRMUtils.rotateVRM0(v);
    if (vrm) { scene.remove(vrm.scene); try { T.VRMUtils.deepDispose(vrm.scene); } catch {} }
    vrm = v; vrmName = fileName || 'model.vrm'; vrmKind = kind; vrmKey = key; scene.add(vrm.scene);
    isV0 = !!(vrm.meta && vrm.meta.metaVersion === '0');
    if (!_e) { _e = new T.THREE.Euler(); _qq = new T.THREE.Quaternion(); _q = null; }
    vrm.scene.traverse(o => { o.frustumCulled = false; });
    if (vrm.lookAt) vrm.lookAt.target = lookTarget;
    poseReady = false;
    $('av2d').innerHTML = ''; $('av2d').hidden = true; $('vrmHint').hidden = true;
    resizeGL(); frameCamera(S.frame);
    renderStudio(); renderHeader();
    const nm = (vrm.meta && (vrm.meta.name || vrm.meta.title)) || fileName;
    if (persistIt) { await idbPut('vrm', { name: fileName, buf }); toast('Model ' + nm + ' siap dan tersimpan di browser ini', 'cube', 'ok'); }
    setTimeout(() => { setEmotion('senang', 4000); playGesture('melambai'); }, 400);
  } catch (err) {
    if (seq !== loadSeq) return;
    if (kind === 'bawaan' && err && err.missing) {
      // Self-hosted copy without the built-in models: fall back quietly instead of showing an error.
      builtinMissing[S.gender] = true;
      $('av2d').hidden = false; $('vrmHint').hidden = false; draw2d(); renderStudio();
      toast('Model 3D bawaan belum tersedia di server ini, memakai avatar 2D', 'cube');
      return;
    }
    toast('Gagal memuat model: ' + (err && err.message ? err.message : 'format tidak dikenali'), 'x');
    addNote('Gagal memuat model. Pastikan file .vrm dari VRoid Studio atau VRM 1.0.', 'x');
    if (!vrm) { $('av2d').hidden = false; $('vrmHint').hidden = false; draw2d(); }
  } finally { if (seq === loadSeq) $('load').classList.remove('on'); }
}
function unloadModel() {
  loadSeq++; $('load').classList.remove('on');
  if (vrm) { scene.remove(vrm.scene); try { T.VRMUtils.deepDispose(vrm.scene); } catch {} vrm = null; }
  vrmName = ''; vrmKind = ''; vrmKey = ''; poseReady = false;
  $('av2d').hidden = false; $('vrmHint').hidden = S.avatar !== '2d';
  draw2d();
}
async function fetchBuiltin(g) {
  if (builtinCache[g]) return builtinCache[g];
  const b = BUILTIN[g];
  $('loadTxt').textContent = 'Mengunduh ' + b.name + '…';
  let res = null;
  for (const url of b.files) { try { const r = await fetch(url); if (r.ok) { res = r; break; } } catch {} }
  if (!res) { const e = new Error('model bawaan ' + b.name + ' tidak ditemukan'); e.missing = true; throw e; }
  const total = +res.headers.get('content-length') || 0;
  if (!res.body || !total) return (builtinCache[g] = await res.arrayBuffer());
  const reader = res.body.getReader(), parts = []; let got = 0;
  for (;;) {
    const { done, value } = await reader.read(); if (done) break;
    parts.push(value); got += value.length;
    $('loadTxt').textContent = 'Mengunduh ' + b.name + '… ' + Math.min(100, Math.round(got / total * 100)) + '%';
  }
  const out = new Uint8Array(got); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
  return (builtinCache[g] = out.buffer);
}
// Show what S.avatar asks for: the built-in model for the current gender, the user's own VRM, or the 2D avatar.
async function syncAvatar() {
  if (S.avatar === 'custom') {
    if (vrmKey === 'custom') return;
    const m = await idbGet('vrm');
    if (m && m.buf) return loadVRM(m.buf, m.name, false, 'custom', 'custom');
    S.avatar = 'bawaan'; saveSettings();
  }
  if (S.avatar === '2d') { if (vrm || $('load').classList.contains('on')) unloadModel(); renderStudio(); return; }
  const g = S.gender, key = 'bawaan:' + g;
  if (vrmKey === key) return;
  if (builtinMissing[g]) { if (vrm) unloadModel(); $('vrmHint').hidden = false; return; }
  $('vrmHint').hidden = true;
  loadVRM(() => fetchBuiltin(g), BUILTIN[g].name + '.vrm', false, 'bawaan', key);
}
function setAvatar(mode) { S.avatar = mode; saveSettings(); syncAvatar(); renderStudio(); }
// Delete the user's uploaded VRM and go back to the built-in model.
async function removeModel() {
  await idbDel('vrm'); hasCustom = false;
  if (vrmKind === 'custom') { vrmKey = ''; }
  setAvatar('bawaan'); toast('Model unggahan dihapus dari browser ini', 'cube');
}
async function handleFile(f) {
  if (!f) return;
  if (!/\.(vrm|glb)$/i.test(f.name)) { toast('Pilih file berekstensi .vrm', 'x'); return; }
  if (f.size > 150 * 1024 * 1024) { toast('File lebih dari 150 MB. Kecilkan tekstur saat ekspor dari VRoid.', 'x'); return; }
  S.avatar = 'custom'; saveSettings(); hasCustom = true;
  loadVRM(await f.arrayBuffer(), f.name, true, 'custom', 'custom');
}

/* ---------- body language: layered procedural pose ----------
   Normalized VRM bones share axes for VRM 0.x (after the flip in setRot) and 1.0: model faces +Z, its left arm points +X in T-pose.
   Arm per side: down, fwd, tw (+ = inward twist), el (elbow flex), hx/hz (wrist), curl (fingers, 1 = relaxed), sh (shoulder). */
const POSE_KEYS = ['hips.y', 'hips.z', 'spine.x', 'spine.y', 'spine.z', 'chest.x', 'chest.y', 'chest.z', 'neck.x', 'neck.y', 'neck.z', 'head.x', 'head.y', 'head.z', 'eyeX', 'eyeY'];
['L', 'R'].forEach(s => ['sh', 'down', 'fwd', 'tw', 'el', 'hx', 'hz', 'curl'].forEach(k => POSE_KEYS.push(s + '.' + k)));
const cur = {}; POSE_KEYS.forEach(k => { cur[k] = 0; });
let poseReady = false, typingAt = -9, gestureCur = null, speakW = 0;
const glance = { y: 0, x: 0, until: 0, next: 4 };
const beat = { L: 0, R: 0, twL: 0, twR: 0, next: 0 };
const mixK = (P, k, v, w) => { P[k] += (v - P[k]) * w; };
const arm = (P, s, o, w) => { for (const k in o) mixK(P, s + '.' + k, o[k], w); };
const both = (P, o, w) => { arm(P, 'L', o, w); arm(P, 'R', o, w); };
function restPose() {
  const P = {}; POSE_KEYS.forEach(k => { P[k] = 0; });
  const open = Number(S.arm) || 1.22;
  for (const s of ['L', 'R']) Object.assign(P, { [s + '.down']: open, [s + '.fwd']: 0.14, [s + '.el']: 0.3, [s + '.hx']: 0.05, [s + '.hz']: 0.12, [s + '.curl']: 1, [s + '.sh']: -0.04 });
  return P;
}
function idleLayer(P, t, dt, A) {
  const br = Math.sin(t * 1.7), ws = Math.sin(t * 0.42);
  P['hips.z'] += ws * 0.018 * A; P['spine.z'] -= ws * 0.03 * A; P['chest.z'] -= ws * 0.012 * A;
  P['hips.y'] += Math.sin(t * 0.23) * 0.03 * A; P['head.z'] += (ws * 0.02 + Math.sin(t * 0.6) * 0.015) * A * (isBoy() ? 0.6 : 1.15);
  P['spine.x'] += br * 0.012; P['chest.x'] += br * 0.018;
  P['L.sh'] += br * 0.012; P['R.sh'] += br * 0.012; P['L.down'] -= br * 0.015; P['R.down'] -= br * 0.015;
  glance.next -= dt;
  if (glance.next <= 0) { glance.y = (Math.random() < 0.5 ? -1 : 1) * (0.15 + Math.random() * 0.2); glance.x = (Math.random() - 0.5) * 0.16; glance.until = t + 0.8 + Math.random() * 1.2; glance.next = (focus.phase === 'work' ? 14 : 5) + Math.random() * 6; }
  if (t < glance.until && !speaking && !gestureCur && !breath.on) { P['head.y'] += glance.y * A; P['neck.y'] += glance.y * 0.4 * A; P['head.x'] += glance.x * A; P.eyeX += glance.y * 1.4; }
  if (S.follow) { P['head.x'] += ptr.y * 0.12; P['head.y'] += ptr.x * 0.18; P['neck.y'] += ptr.x * 0.1; }
}
function listenLayer(P, t) {
  if (speaking || t - typingAt > 1.6) return;
  P['head.z'] += isBoy() ? 0.06 : 0.12; P['head.x'] += 0.05 + Math.sin(t * 2.2) * 0.03; P['spine.x'] += 0.035; P['neck.z'] += 0.03;
}
function talkLayer(P, t, dt, A) {
  speakW += ((speaking ? 1 : 0) - speakW) * Math.min(1, dt * 3);
  const w = speakW * (gestureCur ? 0.25 : 1) * A;
  if (w < 0.01) return;
  beat.next -= dt;
  if (beat.next <= 0) {
    const r = Math.random();
    beat.L = r < 0.4 || r > 0.8 ? 0.4 + Math.random() * 0.7 : 0.05;
    beat.R = r >= 0.4 ? 0.4 + Math.random() * 0.7 : 0.05;
    beat.twL = Math.random() * 0.5; beat.twR = Math.random() * 0.5;
    beat.next = 0.7 + Math.random() * 1.2;
  }
  for (const s of ['L', 'R']) {
    const a = beat[s] * w;
    P[s + '.el'] += a * 1.1; P[s + '.fwd'] += a * 0.35; P[s + '.down'] -= a * 0.12; P[s + '.tw'] -= beat['tw' + s] * w; P[s + '.curl'] -= a * 0.45; P[s + '.hx'] -= a * 0.25;
  }
  P['head.x'] += Math.sin(t * 5.3) * 0.035 * w; P['head.z'] += Math.sin(t * 1.9) * 0.05 * w;
  P['spine.y'] += Math.sin(t * 1.2) * 0.05 * w; P['chest.x'] -= 0.02 * w;
}
function activityLayer(P, t) {
  if (focus.phase === 'work' && !speaking && !gestureCur) { both(P, { down: 1.2, fwd: 0.5, tw: 0.6, el: 1.45, curl: 1.1, hx: 0.1 }, 0.85); P['head.x'] += 0.14; P['spine.x'] += 0.04; }
  if (breath.on) {
    const a = breath.amt;
    P['chest.x'] -= 0.07 * a; P['spine.x'] -= 0.035 * a; P['L.sh'] += 0.09 * a; P['R.sh'] += 0.09 * a; P['head.x'] -= 0.06 * a; P['L.down'] -= 0.05 * a; P['R.down'] -= 0.05 * a;
  }
}
/* Gestures: fn(P, p, w, tt) with p = progress 0..1, w = blend weight, tt = seconds since start */
const GEST = {
  melambai: { dur: 2.6, label: 'melambai', fn(P, p, w, tt) { arm(P, 'R', { down: 0.05, fwd: 0.2, tw: -1.45, el: 1.6, curl: 0.25, hx: 0 }, w); P['R.hz'] += Math.sin(tt * 11) * 0.45 * w; P['R.el'] += Math.sin(tt * 11) * 0.12 * w; P['head.z'] += 0.12 * w; P['spine.z'] += 0.05 * w; } },
  mengangguk: { dur: 1.5, label: 'mengangguk', fn(P, p, w) { const k = Math.abs(Math.sin(p * Math.PI * 3)); P['head.x'] += k * 0.22 * w; P['neck.x'] += k * 0.06 * w; } },
  menggeleng: { dur: 1.5, label: 'menggeleng', fn(P, p, w) { const k = Math.sin(p * Math.PI * 5); P['head.y'] += k * 0.3 * w; P['neck.y'] += k * 0.06 * w; P['head.x'] += 0.05 * w; } },
  miring_kepala: { dur: 2.2, label: 'memiringkan kepala', fn(P, p, w) { P['head.z'] += 0.24 * w; P['neck.z'] += 0.06 * w; P['head.x'] -= 0.04 * w; P['spine.z'] += 0.03 * w; } },
  angkat_bahu: { dur: 2, label: 'angkat bahu', fn(P, p, w) { const k = Math.sin(Math.min(1, p * 2) * Math.PI / 2); both(P, { sh: 0.2 * k, down: 1.05, fwd: 0.35, tw: -1.2, el: 1.4, hx: -0.4, curl: 0.35 }, w); P['head.z'] += 0.14 * w; P['head.x'] -= 0.04 * w; } },
  berpikir: { dur: 3.2, label: 'berpikir', fn(P, p, w, tt) { arm(P, 'R', { down: 1.18, fwd: 0.8, tw: 0.35, el: 2.3, hx: 0.35, hz: -0.2, curl: 1.5 }, w); arm(P, 'L', { down: 1.25, fwd: 0.45, tw: 0.9, el: 1.65, curl: 1.2 }, w); P['head.z'] += 0.12 * w; P['head.x'] -= 0.1 * w; P['head.y'] += 0.08 * w; P.eyeY += 0.6 * w; P.eyeX += 0.4 * w; P['head.x'] += Math.sin(tt * 1.3) * 0.02 * w; } },
  semangat: { dur: 2, label: 'semangat', fn(P, p, w, tt) { const pump = Math.abs(Math.sin(tt * 7)) * 0.35; both(P, { down: 1.2, fwd: 0.5, tw: 0.05, el: 1.5 + pump, curl: 2.1, hx: 0.1 }, w); P['spine.x'] -= 0.03 * w; P['head.x'] -= Math.abs(Math.sin(tt * 7)) * 0.05 * w; P['chest.x'] -= 0.05 * w; } },
  tangan_di_dada: { dur: 2.8, label: 'tangan di dada', fn(P, p, w) { arm(P, 'L', { down: 1.2, fwd: 0.45, tw: 0.6, el: 2.05, hx: 0.2, curl: 0.6 }, w); arm(P, 'R', { down: 1.2, fwd: 0.4, tw: 0.55, el: 1.95, hx: 0.2, curl: 0.6 }, w); P['head.z'] += 0.1 * w; P['head.x'] += 0.08 * w; P['spine.x'] += 0.03 * w; } },
  menyambut: { dur: 2.4, label: 'menyambut', fn(P, p, w) { both(P, { down: 0.75, fwd: 0.4, tw: -0.9, el: 0.35, hx: -0.25, curl: 0.4 }, w); P['chest.x'] -= 0.05 * w; P['head.x'] -= 0.05 * w; } },
  membungkuk: { dur: 2.4, label: 'membungkuk', fn(P, p, w) { const k = Math.sin(Math.min(1, p * 1.6) * Math.PI); P['spine.x'] += 0.35 * k * w; P['chest.x'] += 0.1 * k * w; P['head.x'] += 0.15 * k * w; both(P, { down: 1.25, fwd: 0.35, tw: 0.7, el: 0.7, curl: 0.9 }, w); } },
  malu: { dur: 2.6, label: 'malu', fn(P, p, w, tt) {
    if (isBoy()) { arm(P, 'R', { down: -0.1, fwd: 0.05, tw: -1.6, el: 2.35, hx: 0.25, curl: 0.9 }, w); P['R.el'] += Math.sin(tt * 9) * 0.07 * w; P['head.z'] -= 0.1 * w; P['head.x'] += 0.12 * w; P.eyeX -= 0.5 * w; P.eyeY -= 0.3 * w; return; }
    both(P, { down: 1.3, fwd: 0.35, tw: 0.75, el: 0.95, curl: 1.2, hx: 0.15 }, w); P['head.x'] += 0.2 * w; P['head.z'] += 0.12 * w; P['head.y'] -= 0.2 * w; P.eyeX -= 0.6 * w; P.eyeY -= 0.4 * w; P['L.sh'] += 0.08 * w; P['R.sh'] += 0.08 * w; } },
  kaget: { dur: 1.6, label: 'kaget', fn(P, p, w) { both(P, { down: 1.15, fwd: 0.65, tw: 0.3, el: 1.8, hx: -0.4, curl: 0.3, sh: 0.12 }, w); P['spine.x'] -= 0.08 * w; P['head.x'] -= 0.08 * w; } }
};
const GEST_KEYS = Object.keys(GEST);
function playGesture(name, opt = {}) {
  if (!GEST[name]) return;
  gestureCur = { name, start: tAcc, dur: GEST[name].dur, loop: !!opt.loop };
  updateChip();
}
function stopGesture(name) { if (gestureCur && (!name || gestureCur.name === name)) { gestureCur = null; updateChip(); } }
function gestureLayer(P) {
  if (!gestureCur) return;
  const g = GEST[gestureCur.name], tt = tAcc - gestureCur.start;
  const p = tt / gestureCur.dur;
  if (p >= 1 && !gestureCur.loop) { gestureCur = null; updateChip(); return; }
  const inW = Math.min(1, tt / 0.35);
  const outW = gestureCur.loop ? 1 : Math.min(1, (1 - p) * gestureCur.dur / 0.45);
  g.fn(P, gestureCur.loop ? p % 1 : p, Math.max(0, Math.min(inW, outW)), tt);
}
const RATE = k => k.startsWith('head') || k.startsWith('neck') ? 14 : /\.(hz|hx|curl)$/.test(k) ? 16 : 8;
function bodyTick(dt) {
  const A = clamp(Number(S.motion) || 1, 0.2, 1.6);
  const P = restPose();
  idleLayer(P, tAcc, dt, A); listenLayer(P, tAcc); talkLayer(P, tAcc, dt, A); activityLayer(P, tAcc); gestureLayer(P); faceLayer(P);
  if (emotion === 'sedih') { P['head.x'] += 0.1; P['spine.x'] += 0.04; P['L.sh'] -= 0.04; P['R.sh'] -= 0.04; }
  if (emotion === 'senang') { P['chest.x'] -= 0.03; P['head.x'] -= 0.03; }
  if (emotion === 'marah') { P['head.x'] += 0.06; P['L.curl'] += 0.8; P['R.curl'] += 0.8; }
  if (emotion === 'kaget') { P['spine.x'] -= 0.04; P['head.x'] -= 0.05; }
  for (const k of POSE_KEYS) cur[k] = poseReady ? cur[k] + (P[k] - cur[k]) * (1 - Math.exp(-dt * RATE(k))) : P[k];
  poseReady = true;
  if (vrm) applyBones(); else apply2d();
}
const FINGERS = { Index: 0.8, Middle: 1, Ring: 1.1, Little: 1.25 };
let _q = null;
function applyBones() {
  const { THREE } = T;
  if (!_q) _q = { a: new THREE.Quaternion(), b: new THREE.Quaternion(), c: new THREE.Quaternion(), X: new THREE.Vector3(1, 0, 0), Z: new THREE.Vector3(0, 0, 1) };
  setRot('hips', 0, cur['hips.y'], cur['hips.z']);
  setRot('leftUpperLeg', 0, 0, -cur['hips.z']); setRot('rightUpperLeg', 0, 0, -cur['hips.z']);
  setRot('spine', cur['spine.x'], cur['spine.y'], cur['spine.z']);
  setRot('chest', cur['chest.x'], cur['chest.y'], cur['chest.z']);
  setRot('neck', cur['neck.x'], cur['neck.y'], cur['neck.z']);
  setRot('head', cur['head.x'], cur['head.y'], cur['head.z']);
  for (const s of ['L', 'R']) {
    const side = s === 'L' ? 1 : -1, n = s === 'L' ? 'left' : 'right', g = k => cur[s + '.' + k];
    setRot(n + 'Shoulder', 0, 0, side * g('sh'));
    const up = bone(n + 'UpperArm');
    if (up) {
      _q.a.setFromAxisAngle(_q.X, -g('fwd')); _q.b.setFromAxisAngle(_q.Z, -side * g('down')); _q.c.setFromAxisAngle(_q.X, g('tw'));
      up.quaternion.copy(_q.a).multiply(_q.b).multiply(_q.c);
      if (isV0) { up.quaternion.x = -up.quaternion.x; up.quaternion.z = -up.quaternion.z; }
    }
    setRot(n + 'LowerArm', 0, -side * g('el'), 0);
    setRot(n + 'Hand', g('hx'), -side * 0.05, -side * g('hz'));
    const c = Math.max(0, g('curl'));
    for (const [f, k] of Object.entries(FINGERS)) [0.22, 0.42, 0.32].forEach((a, i) => setRot(n + f + ['Proximal', 'Intermediate', 'Distal'][i], 0, 0, -side * Math.min(1.5, a * k * c)));
    const tc = Math.min(1.6, 0.6 + c * 0.4);
    setRot(n + 'ThumbMetacarpal', 0, side * 0.25 * tc, side * 0.1); setRot(n + 'ThumbProximal', 0, side * 0.2 * tc, 0); setRot(n + 'ThumbDistal', 0, side * 0.25 * tc, 0);
  }
  const fol = S.follow && !faceActive();
  if (lookTarget) lookTarget.position.set((fol ? ptr.x * 0.4 : 0) + cur.eyeX * 0.3, (fol ? -ptr.y * 0.3 : 0) + cur.eyeY * 0.3, 0);
}
function apply2d() {
  const el = $('av2d'); if (!el) return;
  const rot = -(cur['head.z'] * 0.6 + cur['spine.z'] + cur['neck.z']) * 57;
  const ty = (cur['head.x'] * 0.6 + cur['spine.x']) * 90;
  const tx = cur['head.y'] * 30;
  el.style.transform = `translateX(calc(-50% + ${tx.toFixed(1)}px)) translateY(${ty.toFixed(1)}px) rotate(${rot.toFixed(2)}deg)`;
}
const EXW = { happy: 0.7, sad: 0.75, surprised: 0.6, angry: 0.7, relaxed: 0.75 };
function faceTick(dt) {
  const em = vrm && vrm.expressionManager; if (!em) return;
  const want = breath.on ? 'relaxed' : EMO[emotion];
  const tg = { happy: 0, sad: 0, surprised: 0, angry: 0, relaxed: 0 };
  if (want) tg[want] = emotion === 'berpikir' && !breath.on ? 0.35 : EXW[want];
  if (speaking) { // keep the mouth free for speech: a smile instead of an open-mouthed laugh
    if (tg.happy) { tg.relaxed = Math.max(tg.relaxed, tg.happy * 0.55); tg.happy *= 0.4; }
    tg.surprised *= 0.5;
  }
  faceExpr(tg);
  for (const k in tg) { ex[k] += (tg[k] - ex[k]) * Math.min(1, dt * 6); em.setValue(k, ex[k]); }
  if (faceActive()) {
    // Mirror: the user's left eye drives the avatar's right eye.
    em.setValue('blink', 0);
    em.setValue('blinkRight', clamp((FT.v.blinkL - 0.15) * 1.4, 0, 1));
    em.setValue('blinkLeft', clamp((FT.v.blinkR - 0.15) * 1.4, 0, 1));
  } else {
    nextBlink -= dt;
    if (nextBlink <= 0) { blinkV = 1; nextBlink = 2 + Math.random() * 3.5; }
    blinkV = Math.max(0, blinkV - dt * 7);
    em.setValue('blink', ex.happy > 0.5 || ex.relaxed > 0.5 ? 0 : Math.sin(blinkV * Math.PI));
    em.setValue('blinkLeft', 0); em.setValue('blinkRight', 0);
  }
  const mt = faceActive() && !speaking ? faceMouth() : mouthTargets();
  for (const k of ['aa', 'ih', 'ou', 'ee', 'oh']) { const rate = mt[k] > ex[k] ? 24 : 14; ex[k] += (mt[k] - ex[k]) * Math.min(1, dt * rate); em.setValue(k, ex[k]); }
}

/* ---------- master animation loop ---------- */
let lastFrame = performance.now(), secAcc = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000); lastFrame = now; tAcc += dt;
  lipFrame(dt);
  faceFrame(dt);
  bodyTick(dt);
  if (vrm) { faceTick(dt); vrm.update(dt); }
  if (renderer) { controls.update(); renderer.render(scene, camera); }
  fxStep(dt, tAcc);
  activityFrame(dt);
  secAcc += dt; if (secAcc >= 1) { secAcc = 0; everySecond(); }
  requestAnimationFrame(frame);
}
/* ---------- voice: speech-friendly text, two engines, text-driven lip-sync, subtitles ----------
   Engines: Claude voice (tts capability) or the device's own voices (Web Speech), the latter
   offering male/female voices and pitch. Lip-sync follows the vowels of the text being spoken,
   re-synced by tts onLine/onPosition or Web Speech word boundaries. */
const WS = { ok: typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined', voices: [] };
function wsLoad() { if (!WS.ok) return; try { WS.voices = speechSynthesis.getVoices() || []; } catch { WS.voices = []; } }
if (WS.ok) { wsLoad(); try { speechSynthesis.addEventListener('voiceschanged', () => { wsLoad(); if ($('voiceCard')) renderVoiceCard(); }); } catch {} }
let voiceBlocked = false;
const F_RE = /(female|wanita|perempuan|gadis|damayanti|siti|ayu\b|samantha|victoria|karen|moira|tessa|zira|aria\b|jenny|sonia|libby|michelle|emma|ava\b|allison|susan|serena|fiona|kyoko|nanami|hazel|catherine|natasha|google bahasa indonesia|google us english|salma|clara)/i;
const M_RE = /(\bmale\b|pria|laki|ardi\b|andika|daniel|alex\b|fred\b|david|mark\b|guy\b|ryan|christopher|eric\b|brian|andrew|thomas|arthur|rishi|aaron|oliver|george|james|keita|google uk english male)/i;
const vGender = v => { const n = (v && v.name) || ''; if (/female/i.test(n)) return 'f'; if (M_RE.test(n)) return 'm'; if (F_RE.test(n)) return 'f'; return '?'; };
const vNatural = v => /natural|neural|online|premium|enhanced/i.test((v && v.name) || '');
const langCode = () => (S.lang === 'en' ? 'en' : 'id');
const devVoices = () => WS.voices.filter(v => (v.lang || '').toLowerCase().replace('_', '-').startsWith(langCode()));
function pickDevVoice() {
  const list = devVoices();
  if (S.devVoice) { const v = list.find(x => x.voiceURI === S.devVoice); if (v) return v; }
  const want = isBoy() ? 'm' : 'f';
  const sc = v => (vGender(v) === want ? 6 : vGender(v) === '?' ? 2 : 0) + (vNatural(v) ? 3 : 0) + (v.localService ? 0 : 1);
  return list.slice().sort((a, b) => sc(b) - sc(a))[0] || null;
}
const genderMismatch = v => !!v && ((isBoy() && vGender(v) === 'f') || (!isBoy() && vGender(v) === 'm'));
const PROS = { senang: [1.04, 0.04], kaget: [1.07, 0.06], sedih: [0.92, -0.05], santai: [0.97, 0], marah: [1, -0.03], berpikir: [0.95, 0], netral: [1, 0] };
const rateFor = emo => clamp((Number(S.rate) || 1) * (PROS[emo] || PROS.netral)[0], 0.7, 1.5);
function pitchFor(emo, v) { let p = (Number(S.pitch) || 1) + (PROS[emo] || PROS.netral)[1]; if (genderMismatch(v)) p *= isBoy() ? 0.8 : 1.18; return clamp(p, 0.3, 2); }

/* text that sounds natural when read aloud */
const ABBR = { yg: 'yang', dgn: 'dengan', utk: 'untuk', tdk: 'tidak', gk: 'nggak', ga: 'nggak', gak: 'nggak', bgt: 'banget', sy: 'saya', krn: 'karena', jd: 'jadi', tp: 'tapi', dr: 'dari', klo: 'kalau', sm: 'sama', blm: 'belum', sdh: 'sudah', udh: 'udah', btw: 'ngomong-ngomong', dll: 'dan lain-lain', dsb: 'dan sebagainya', org: 'orang', msh: 'masih', bs: 'bisa', trs: 'terus', jg: 'juga', aj: 'aja', gmn: 'gimana', bgmn: 'bagaimana', knp: 'kenapa', sbg: 'sebagai', thx: 'makasih' };
function speechText(t) {
  let s = String(t || '')
    .replace(/https?:\/\/\S+/g, S.lang === 'en' ? 'a link' : 'tautan')
    .replace(/\p{Extended_Pictographic}(️|‍|\p{Extended_Pictographic})*/gu, '')
    .replace(/[*_#`~>|^]/g, '')
    .replace(/\b(?:wk){2,}\w*/gi, 'hehe')
    .replace(/\s+[-–—]\s+/g, ', ')
    .replace(/\s{2,}/g, ' ');
  if (S.lang !== 'en') {
    s = s.replace(/\b([A-Za-z]+)\b/g, (m, w) => { const r = ABBR[w.toLowerCase()]; if (!r) return m; return w[0] !== w[0].toLowerCase() ? r[0].toUpperCase() + r.slice(1) : r; })
      .replace(/(\d+)\s*\/\s*(\d+)/g, '$1 dari $2');
  }
  return s.trim();
}
function splitSentences(t) { const m = t.match(/[^.!?…\n]+[.!?…]*["')\]]*\s*/g) || [t]; return m.map(x => x.trim()).filter(Boolean); }
function groupLines(sents, max = 170) {
  const out = []; let cur = '';
  for (const s of sents) { if (cur && (cur + ' ' + s).length > max) { out.push(cur); cur = s; } else cur = cur ? cur + ' ' + s : s; }
  if (cur) out.push(cur);
  return out.flatMap(l => (l.length > 600 ? l.match(/[\s\S]{1,600}(\s|$)/g).map(x => x.trim()).filter(Boolean) : [l]));
}

/* lip-sync: visemes estimated from the text, kept in step with the audio */
const VOW = { a: 'aa', i: 'ih', u: 'ou', e: 'ee', o: 'oh', é: 'ee', è: 'ee' };
function buildVisemes(line) {
  const list = []; let t = 0; const s = line.toLowerCase();
  const push = (v, d, c) => { list.push({ v, t0: t, d, c }); t += d; };
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (VOW[ch]) push(VOW[ch], VOW[s[i + 1]] ? 80 : 120, i);
    else if (/[bmp]/.test(ch)) push('m', 70, i);
    else if (/[a-z0-9]/.test(ch)) push('c', 42, i);
    else if (/[,;:]/.test(ch)) push(null, 230, i);
    else if (/[.!?…]/.test(ch)) push(null, 360, i);
    else if (/\s/.test(ch)) push(null, 22, i);
  }
  return { list, total: Math.max(300, t) };
}
const lip = { vis: [], li: -1, t: 0, idx: 0, factor: 1, engine: 'none', active: false, lineStart: 0, cur: null, jit: 1, shape: null, k: 0, prevShape: 'a', prevV: 'aa', key: '' };
function lipPrepare(lines, engine, rate) { Object.assign(lip, { vis: lines.map(buildVisemes), li: -1, t: 0, idx: 0, factor: 1 / (rate || 1), engine, active: false, cur: null }); }
function lipLineStart(i) {
  const now = performance.now();
  if (lip.active && lip.engine !== 'fake' && lip.li >= 0 && i > lip.li) { const f = clamp((now - lip.lineStart) / lip.vis[lip.li].total, 0.4, 2.5); lip.factor = lip.factor * 0.5 + f * 0.5; }
  lip.li = clamp(i, 0, Math.max(0, lip.vis.length - 1)); lip.t = 0; lip.idx = 0; lip.lineStart = now; lip.active = lip.vis.length > 0;
  subLine();
}
function lipSyncMs(i, ms) { if (i !== lip.li) lipLineStart(i); lip.t = ms / lip.factor; }
function lipSyncChar(i, c) {
  if (i !== lip.li) lipLineStart(i);
  const v = lip.vis[lip.li]; if (!v) return;
  const k = v.list.findIndex(x => x.c >= c); if (k >= 0) { lip.idx = k; lip.t = v.list[k].t0; }
}
function lipStop() { lip.active = false; lip.cur = null; lip.shape = null; lip.k = 0; draw2dLip(); }
function lipFrame(dt) {
  if (!lip.active) return;
  const v = lip.vis[lip.li]; if (!v) return;
  lip.t += dt * 1000 / lip.factor;
  if (lip.engine === 'fake' && lip.t >= v.total) {
    if (lip.li + 1 < lip.vis.length) lipLineStart(lip.li + 1);
    else { lipStop(); setSpeaking(false); subEnd(); }
    return;
  }
  while (lip.idx < v.list.length - 1 && v.list[lip.idx].t0 + v.list[lip.idx].d <= lip.t) lip.idx++;
  const it = lip.t < v.total ? v.list[lip.idx] : null;
  let s = null, k = 0;
  if (it) {
    if (it !== lip.cur) { lip.cur = it; lip.jit = 0.82 + Math.random() * 0.18; if (VOW_SHAPE[it.v]) { lip.prevShape = VOW_SHAPE[it.v][0]; lip.prevV = it.v; } }
    if (VOW_SHAPE[it.v]) [s, k] = VOW_SHAPE[it.v];
    else if (it.v === 'c') { s = lip.prevShape; k = 0.35; }
    else if (it.v === 'm') { s = 'm'; k = 0; }
  } else if (speaking) { lip.cur = { v: 'c' }; s = lip.prevShape; k = 0.2 + 0.15 * Math.sin(tAcc * 17); }
  lip.shape = s; lip.k = k * lip.jit;
  draw2dLip();
}
const VOW_SHAPE = { aa: ['a', 1], oh: ['o', 0.9], ou: ['o', 0.75], ee: ['e', 0.8], ih: ['e', 0.65] };
function draw2dLip() { if (vrm) return; const key = speaking && lip.shape ? lip.shape + Math.round(lip.k * 4) : '-'; if (key !== lip.key) { lip.key = key; draw2d(); } }
/* VRM mouth weights from the current viseme, capped so the mouth never opens too wide */
const MOUTH_CAP = { aa: 0.75, oh: 0.7, ou: 0.6, ee: 0.55, ih: 0.5 };
function mouthTargets() {
  const out = { aa: 0, ih: 0, ou: 0, ee: 0, oh: 0 };
  if (!speaking || !lip.cur) return out;
  const scale = clamp(Number(S.mouth) || 0.7, 0.2, 1) * (1 - 0.5 * Math.max(ex.happy, ex.surprised)) * lip.jit;
  const v = lip.cur.v;
  if (MOUTH_CAP[v]) out[v] = MOUTH_CAP[v] * scale;
  else if (v === 'c') out[lip.prevV] = MOUTH_CAP[lip.prevV] * scale * 0.35;
  return out;
}

/* speaking */
let speakSeq = 0;
async function speak(text, emo = emotion, opt = {}) {
  stopSpeech(true);
  const seq = ++speakSeq;
  const clean = speechText(text); if (!clean) return;
  const lines = groupLines(splitSentences(clean));
  subStart(lines, clean);
  const allowed = S.voiceOn && !voiceBlocked && !opt.silent;
  const useDevice = allowed && WS.ok && (S.engine === 'device' || !AI.tts);
  const useClaude = allowed && !useDevice && !!AI.tts;
  if (useClaude) {
    lipPrepare(lines, 'claude', rateFor(emo));
    try { await AI.tts.speak(lines.map((t, i) => ({ text: t, id: 'l' + i })), { voice: S.voice, rate: rateFor(emo), language: langCode() }); return; }
    catch (e) {
      if (seq !== speakSeq) return;
      const c = e && e.code;
      if (c === 'stopped') return;
      if (c === 'not_granted') { voiceBlocked = true; S.voiceOn = false; saveSettings(); updateMuteBtn(); toast('Suara dimatikan lewat menu Izin artifact', 'mute'); }
    }
  } else if (useDevice) {
    lipPrepare(lines, 'device', rateFor(emo));
    try { await wsSpeak(lines, emo, seq); return; } catch { if (seq !== speakSeq) return; }
  }
  if (seq !== speakSeq) return;
  lipPrepare(lines, 'fake', rateFor(emo));
  setSpeaking(true); lipLineStart(0);
}
function wsSpeak(lines, emo, seq) {
  return new Promise((resolve, reject) => {
    try { speechSynthesis.cancel(); } catch {}
    const v = pickDevVoice(); let left = lines.length, started = false, settled = false;
    const finish = ok => { if (settled) return; settled = true; ok ? resolve() : reject(new Error('no-start')); };
    lines.forEach((t, i) => {
      const u = new SpeechSynthesisUtterance(t);
      if (v) { u.voice = v; u.lang = v.lang; } else u.lang = S.lang === 'en' ? 'en-US' : 'id-ID';
      u.rate = rateFor(emo); u.pitch = pitchFor(emo, v);
      u.onstart = () => { if (seq !== speakSeq) return; started = true; setSpeaking(true); lipLineStart(i); };
      u.onboundary = e => { if (seq === speakSeq && typeof e.charIndex === 'number') lipSyncChar(i, e.charIndex); };
      u.onend = u.onerror = () => { if (--left > 0) return; if (seq === speakSeq) { setSpeaking(false); lipStop(); subEnd(); } finish(started); };
      speechSynthesis.speak(u);
    });
    setTimeout(() => { if (!started && seq === speakSeq) { try { speechSynthesis.cancel(); } catch {} finish(false); } }, 2500);
  });
}
function stopSpeech(keepSub) {
  speakSeq++;
  if (!keepSub) { try { if (AI.tts && (!AI.tts.active || AI.tts.active())) AI.tts.stop().catch(() => {}); } catch {} }
  try { if (WS.ok) speechSynthesis.cancel(); } catch {}
  lipStop(); setSpeaking(false);
  if (!keepSub) subEnd(true);
}

/* subtitles: per line in step with speech, the whole text, or off */
const sub = { lines: [], full: '', timer: 0 };
function renderSub(text) {
  const s = $('subtitle');
  if (S.subs === 'mati' || !text) { s.style.display = 'none'; return; }
  clearTimeout(sub.timer);
  s.replaceChildren();
  const b = document.createElement('b'); b.textContent = S.name + ': ';
  const sp = document.createElement('span'); sp.textContent = text;
  const x = document.createElement('button'); x.type = 'button'; x.className = 'subx'; x.title = 'Hentikan dan tutup'; x.setAttribute('aria-label', 'Hentikan suara dan tutup subtitle'); x.innerHTML = ic('x', 14);
  x.onclick = () => stopSpeech();
  s.append(b, sp, x); s.style.display = 'block';
}
function subStart(lines, full) { sub.lines = lines; sub.full = full; renderSub(S.subs === 'penuh' ? full : lines[0] || ''); }
function subLine() { if (S.subs === 'kalimat' && sub.lines.length) renderSub(sub.lines[lip.li] || ''); }
function subEnd(now) { clearTimeout(sub.timer); sub.timer = setTimeout(() => { $('subtitle').style.display = 'none'; }, now ? 0 : (S.subs === 'penuh' ? 4000 : 2200)); }

/* transcript of the conversation on the stage */
function renderTranscript() {
  const el = $('tscript'); if (!el) return;
  el.hidden = !S.transcript; if (!S.transcript) return;
  el.replaceChildren(...chat.filter(m => m.r !== 'n').slice(-6).map(m => {
    const p = document.createElement('p'); p.className = m.r;
    const b = document.createElement('b'); b.textContent = (m.r === 'u' ? nick() : S.name) + ': ';
    p.append(b, document.createTextNode(m.t.length > 240 ? m.t.slice(0, 240) + '…' : m.t));
    return p;
  }));
}
/* ---------- AI, voice ---------- */
const AI = { sample: null, tts: null, dict: null, downloads: null };
/* companion says a local line (no AI call) */
function say(text, emo, gest) {
  if (emo) setEmotion(emo);
  if (gest) setTimeout(() => playGesture(gest), 120);
  speak(text, emo || emotion);
}
const LINES = {
  hello: ['Hai {nick}! Senang ketemu lagi.', 'Halo {nick}! Aku {name}. Siap nemenin kamu hari ini.', 'Hai hai {nick}! Mau ngapain kita hari ini?'],
  correct: ['Benar! Keren banget.', 'Tepat sekali!', 'Yes, betul!'],
  wrong: ['Hampir! Coba lihat penjelasannya ya.', 'Belum tepat, tapi nggak apa-apa.', 'Ups, yang ini meleset. Lanjut!'],
  focusStart: ['Oke, fokus dimulai. Aku temani ya.', 'Ayo mulai! Aku ikut fokus di sini.'],
  focusDone: ['Sesi fokus selesai! Kamu hebat. Istirahat dulu sebentar.', 'Mantap, satu sesi beres! Rehat dulu ya.'],
  breakDone: ['Istirahat selesai. Siap lanjut?', 'Waktu rehat habis. Mau satu sesi lagi?'],
  breathDone: ['Bagus sekali. Semoga lebih tenang sekarang.', 'Selesai. Rasakan napasmu yang lebih pelan.'],
  guessWin: ['Yeay, kamu berhasil menebak!', 'Tepat! Kamu jago juga.'],
  guessWrong: ['Bukan itu. Ini petunjuk berikutnya.', 'Belum tepat, coba lagi!'],
  rest: ['Kita sudah ngobrol cukup lama. Istirahatkan mata sebentar yuk, minum air dulu.', 'Sudah lumayan lama nih. Coba berdiri dan regangkan badan sebentar ya.']
};
const line = k => tpl(pick(LINES[k]));

/* ---------- chat model ---------- */
const MODES = {
  santai: { label: 'Santai', prompt: 'Ngobrol santai seperti teman dekat.', sug: ['Ceritakan harimu dong', 'Kasih fakta unik hari ini', 'Rekomendasi lagu buat fokus', 'Aku lagi bosan nih'] },
  curhat: { label: 'Curhat', prompt: 'Mode pendengar: dengarkan dengan empati, validasi perasaan, ajukan satu pertanyaan lanjutan yang lembut, jangan buru-buru memberi solusi atau menghakimi.', sug: ['Aku lagi capek banget', 'Aku butuh didengar', 'Lagi overthinking nih', 'Hari ini berat'] },
  belajar: { label: 'Belajar', prompt: 'Mode belajar: jelaskan konsep dengan bahasa sederhana dan satu contoh konkret, lalu cek pemahaman dengan satu pertanyaan singkat.', sug: ['Jelaskan regresi linear', 'Apa itu SWOT?', 'Tips belajar efektif', 'Buatkan analogi untuk API'] }
};
let chat = LS.get('chat', []);
if (!Array.isArray(chat)) chat = [];
chat = chat.filter(m => m && typeof m.t === 'string').map(m => ({ r: m.r === 'u' ? 'u' : m.r === 'n' ? 'n' : 'a', t: m.t, e: m.e, g: m.g, ts: m.ts || Date.now(), ic: m.ic, rid: m.rid }));
const saveChat = () => LS.set('chat', chat.slice(-80));
function bubbleEl(m) {
  if (m.r === 'n') {
    const d = document.createElement('div'); d.className = 'mnote';
    d.innerHTML = ic(m.ic || 'sparkle', 16) + '<span></span>'; d.children[1].textContent = m.t;
    if (m.rid && ST.reminders.some(r => r.id === m.rid && !r.done)) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Batalkan';
      b.onclick = () => { ST.reminders = ST.reminders.filter(r => r.id !== m.rid); persist(); renderJournal(); b.remove(); d.children[1].textContent = m.t + ' (dibatalkan)'; };
      d.appendChild(b);
    }
    return d;
  }
  const row = document.createElement('div'); row.className = 'mrow ' + m.r;
  if (m.r === 'a') { const av = document.createElement('div'); av.className = 'mav'; av.textContent = (S.name || 'N').charAt(0).toUpperCase(); row.appendChild(av); }
  const b = document.createElement('div'); b.className = 'm';
  if (m.r === 'a') {
    const tag = document.createElement('div'); tag.className = 'mtag';
    const nm = document.createElement('span'); nm.textContent = [S.name, m.e, m.g && GEST[m.g] ? GEST[m.g].label : ''].filter(Boolean).join(' · ');
    const tm = document.createElement('time'); tm.textContent = fmtTime(m.ts);
    tag.append(nm, tm); b.appendChild(tag);
  }
  const body = document.createElement('div'); body.className = 'mbody'; body.textContent = m.t; b.appendChild(body);
  if (m.r === 'a' && m.t) {
    const act = document.createElement('div'); act.className = 'mact';
    const rp = document.createElement('button'); rp.type = 'button'; rp.innerHTML = ic('volume', 14) + 'Putar'; rp.onclick = () => { setEmotion(m.e || 'netral'); if (m.g) playGesture(m.g); speak(m.t, m.e || 'netral'); };
    const cp = document.createElement('button'); cp.type = 'button'; cp.innerHTML = ic('copy', 14) + 'Salin';
    cp.onclick = () => navigator.clipboard.writeText(m.t).then(() => toast('Disalin', 'copy'), () => toast('Tidak bisa menyalin di sini', 'x'));
    act.append(rp, cp); b.appendChild(act);
  }
  row.appendChild(b);
  return row;
}
function scrollChat() { const el = $('msgs'); el.scrollTop = el.scrollHeight; }
function renderChat() {
  const box = $('msgs'); box.replaceChildren();
  if (!chat.length) box.appendChild(bubbleEl({ r: 'a', t: tpl(`Hai {nick}! Aku {name}. Kita bisa ngobrol santai, curhat, atau belajar bareng. Cek juga tab Aktivitas untuk misi harian dan permainan.`), e: 'senang', ts: Date.now() }));
  chat.slice(-60).forEach(m => box.appendChild(bubbleEl(m)));
  scrollChat(); renderTranscript(); histLabel();
}
function addMsg(m) {
  m.ts = m.ts || Date.now();
  const wasEmpty = !chat.length;
  chat.push(m); saveChat();
  if (wasEmpty) renderChat(); else { $('msgs').appendChild(bubbleEl(m)); scrollChat(); renderTranscript(); histLabel(); }
}
function addNote(t, icn = 'sparkle', rid) { addMsg({ r: 'n', t, ic: icn, rid }); }
function renderModes() {
  $('modeTxt').textContent = (MODES[S.mode] || MODES.santai).label;
  $('modeSeg').innerHTML = Object.entries(MODES).map(([k, v]) => `<button type="button" role="radio" data-m="${k}" aria-checked="${S.mode === k}">${v.label}</button>`).join('');
  $('sug').innerHTML = (MODES[S.mode] || MODES.santai).sug.map(s => `<button type="button">${esc(s)}</button>`).join('');
  $('txt').placeholder = `Ketik pesan untuk ${S.name}…`;
  $('liveTxt').placeholder = `Ngobrol dengan ${S.name}…`;
}
function persona() {
  const p = [];
  p.push(S.ceria >= 60 ? 'ceria dan ekspresif' : S.ceria <= 40 ? 'kalem dan tenang' : 'seimbang antara ceria dan tenang');
  p.push(S.santai >= 60 ? 'bahasa santai sehari-hari (aku/kamu)' : S.santai <= 40 ? 'bahasa sopan dan agak formal' : 'bahasa ramah semi-formal');
  p.push(S.humor >= 60 ? 'suka bercanda ringan' : S.humor <= 40 ? 'serius dan fokus' : 'sesekali bercanda');
  p.push(S.semangat >= 60 ? 'aktif menyemangati' : S.semangat <= 40 ? 'lebih banyak mendengarkan dan bertanya' : 'mendengarkan lalu menyemangati');
  return p.join(', ');
}
const moodLabel = id => (MOODS.find(m => m.id === id) || {}).label;
function buildChatPrompt(userText, batch = 1) {
  ensureDay();
  const conv = chat.filter(m => m.r !== 'n');
  const hist = conv.slice(0, Math.max(0, conv.length - batch)).slice(-14).map(m => (m.r === 'u' ? nick() : S.name) + ': ' + m.t).join('\n');
  const mem = ST.memory.length ? ST.memory.map(x => '- ' + x).join('\n') : '(belum ada)';
  const mood = ST.day.checkin ? moodLabel(ST.day.checkin.m) : 'belum check-in';
  const log = ST.day.log.length ? ST.day.log.slice(-8).join('; ') : '(belum ada)';
  return `Kamu adalah ${S.name}, karakter AI companion di aplikasi Kokoro.AI yang tampil sebagai avatar VTuber. Kamu sedang mengobrol dengan "${nick()}".
Kamu karakter ${isBoy() ? 'laki-laki' : 'perempuan'}. Kepribadian: ${persona()}.
Mode obrolan: ${(MODES[S.mode] || MODES.santai).prompt}
Bahasa: ${S.lang === 'en' ? 'balas dalam bahasa Inggris' : 'balas dalam bahasa Indonesia yang wajar'}, kecuali pengguna jelas memakai bahasa lain.
Panjang: ${S.mode === 'belajar' ? '2-6 kalimat yang runtut' : '1-3 kalimat pendek'}. Balasanmu akan dibacakan dengan suara, jadi tulis seperti orang berbicara: kalimat pendek dan alami, tanda baca yang jelas untuk jeda, tanpa emoji, tanpa simbol, tanpa markdown atau daftar berpoin, dan tanpa singkatan chat (tulis \"yang\", bukan \"yg\").
Waktu sekarang: ${nowLong()}.
Mood pengguna hari ini: ${mood}. Aktivitas hari ini: ${log}.
Tingkat kedekatan: ${titleFor(ST.level)}; sesuaikan keakraban secara wajar dan tetap sopan.
Hal yang kamu ingat tentang pengguna:
${mem}
Jujur bahwa kamu AI bila ditanya atau relevan; jangan mengaku manusia. Pedulikan kesejahteraan pengguna: dorong istirahat, tidur cukup, dan hubungan dengan teman serta keluarga, dan jangan membuat pengguna bergantung padamu. Bila ada tanda krisis, bahaya, atau keinginan menyakiti diri, tanggapi dengan hangat dan sarankan segera menghubungi orang terpercaya atau layanan darurat setempat (di Indonesia 112).
Kamu punya tubuh avatar. Gestur yang tersedia: melambai (menyapa/pamit), mengangguk (setuju/paham), menggeleng (tidak), angkat_bahu (tidak tahu), berpikir (menimbang), semangat (menyemangati/merayakan), tangan_di_dada (empati/terharu/terima kasih), menyambut (antusias), membungkuk (minta maaf/hormat), malu (dipuji), miring_kepala (penasaran), kaget (terkejut), tidak_ada.
Percakapan terakhir:
${hist || '(baru mulai)'}
Pesan baru dari ${nick()}: """${userText}"""

Format jawaban: tulis balasanmu sebagai teks biasa. Lalu di baris terakhir tulis persis satu baris:
@@META {"emosi":"senang|sedih|kaget|marah|santai|netral|berpikir","gestur":"<satu nama gestur>","ingat":"<satu fakta baru yang penting dan tahan lama tentang pengguna, atau string kosong>","pengingat":null}
Jika pengguna meminta diingatkan pada waktu tertentu, isi "pengingat" dengan {"teks":"...","waktu":"YYYY-MM-DDTHH:MM"} dalam waktu lokal, dan katakan bahwa pengingat sudah dibuat (pengingat hanya muncul saat Kokoro.AI terbuka).`;
}
function parseMeta(raw) {
  const s = raw.indexOf('{'), e = raw.lastIndexOf('}');
  if (s < 0 || e <= s) return {};
  try { return JSON.parse(raw.slice(s, e + 1)) || {}; } catch { return {}; }
}
function parseLocalTime(v) {
  const m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/.exec(String(v || ''));
  if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  return isNaN(d) ? null : d.getTime();
}
function addReminder(text, at, fromChat) {
  const r = { id: uid(), text: String(text).slice(0, 140), at, done: false };
  ST.reminders.push(r); ST.reminders.sort((a, b) => a.at - b.at); ST.reminders = ST.reminders.slice(-60);
  persist(); renderJournal();
  if (fromChat) addNote(`Pengingat dibuat: ${r.text} · ${fmtDate(at, true)}`, 'bell', r.id);
  return r;
}
function setBusy(v) { busyAI = v; updateChip(); }
let chatQueue = [];
async function sendChat(text) {
  text = String(text || '').trim();
  if (!text) return;
  addMsg({ r: 'u', t: text });
  ensureDay();
  if (ST.day.xpMsgs < 25) { ST.day.xpMsgs++; addXP(4); }
  track('msg');
  if (!AI.sample) {
    const t = 'Otak AI-ku belum tersedia di tampilan ini. Buka Kokoro.AI langsung di Claude agar aku bisa membalas.';
    addMsg({ r: 'a', t, e: 'sedih' }); say(t, 'sedih', 'angkat_bahu'); return;
  }
  if (busyAI) { chatQueue.push(text); return; } // answered together once the current reply is done
  await respond(text, 1);
}
async function respond(text, batch) {
  setBusy(true); setEmotion('berpikir', 0); playGesture('berpikir', { loop: true });
  const row = document.createElement('div'); row.className = 'mrow a';
  row.innerHTML = '<div class="mav"></div><div class="m"><div class="mtag"><span></span></div><div class="mbody"><span class="typing"><i></i><i></i><i></i></span></div></div>';
  row.querySelector('.mav').textContent = (S.name || 'N').charAt(0).toUpperCase();
  row.querySelector('.mtag span').textContent = S.name;
  $('msgs').appendChild(row); scrollChat();
  const bodyEl = row.querySelector('.mbody');
  let shown = '';
  const visible = t => t.split('@@META')[0].replace(/@+\s*$/, '').trim();
  try {
    const res = await AI.sample(buildChatPrompt(text, batch), {
      modelTier: 'quick', cache: false,
      onText: ({ text: t }) => {
        if (!t || /^Thinking/.test(t.trim()) && t.trim().length < 14) return;
        const v = visible(t);
        if (v && v !== shown) { shown = v; bodyEl.textContent = v; scrollChat(); }
      }
    });
    const full = (res && res.text) || shown;
    const idx = full.indexOf('@@META');
    const reply = (idx >= 0 ? full.slice(0, idx) : full).trim() || '…';
    const meta = idx >= 0 ? parseMeta(full.slice(idx)) : {};
    row.remove();
    stopGesture('berpikir');
    const emo = meta.emosi in EMO ? meta.emosi : 'netral';
    const AUTO = { senang: 'mengangguk', sedih: 'tangan_di_dada', kaget: 'kaget', berpikir: 'miring_kepala', marah: 'menggeleng' };
    const g = GEST[meta.gestur] ? meta.gestur : AUTO[emo];
    addMsg({ r: 'a', t: reply, e: emo, g });
    setEmotion(emo); if (g) setTimeout(() => playGesture(g), 150);
    speak(reply, emo);
    const fact = typeof meta.ingat === 'string' ? meta.ingat.trim() : '';
    if (fact && fact.length < 160 && !ST.memory.some(m => m.toLowerCase() === fact.toLowerCase())) {
      ST.memory.push(fact); ST.memory = ST.memory.slice(-40); persist(); renderJournal(); addNote('Diingat: ' + fact, 'brain');
    }
    if (meta.pengingat && meta.pengingat.teks) {
      const at = parseLocalTime(meta.pengingat.waktu);
      if (at && at > Date.now() - 60000 && at < Date.now() + 366 * 864e5) addReminder(meta.pengingat.teks, at, true);
    }
  } catch (err) {
    row.remove(); stopGesture('berpikir');
    const c = err && err.code;
    const msg = c === 'rate_limited' ? 'Aku perlu jeda sebentar. Coba lagi sebentar lagi, ya.' : c === 'not_granted' ? 'Izin untuk bertanya ke Claude belum diberikan, jadi aku belum bisa membalas.' : 'Maaf, ada gangguan. Coba kirim lagi.';
    addMsg({ r: 'a', t: msg, e: 'sedih' }); setEmotion('sedih');
    if (c === 'not_granted') { AI.sample = null; chatQueue = []; }
  } finally {
    setBusy(false);
    if (chatQueue.length && AI.sample) { const n = chatQueue.length, next = chatQueue.splice(0).join('\n'); respond(next, n); }
  }
}
function autosize() { const t = $('txt'); t.style.height = 'auto'; t.style.height = Math.min(140, t.scrollHeight) + 'px'; }
/* ---------- moods & activities ---------- */
const MOODS = [
  { id: 'senang', label: 'Senang', color: '#ffbf33', emo: 'senang', gest: 'semangat', mouth: 'M8 14.5a5 5 0 0 0 8 0' },
  { id: 'biasa', label: 'Biasa', color: '#5cc8b8', emo: 'santai', gest: 'mengangguk', mouth: 'M8.5 15h7' },
  { id: 'capek', label: 'Capek', color: '#9aa0d6', emo: 'sedih', gest: 'tangan_di_dada', mouth: 'M9 15.5q3-1.5 6 0' },
  { id: 'sedih', label: 'Sedih', color: '#6f9cff', emo: 'sedih', gest: 'tangan_di_dada', mouth: 'M8.5 16a4.5 4.5 0 0 1 7 0' },
  { id: 'cemas', label: 'Cemas', color: '#f27aa0', emo: 'kaget', gest: 'miring_kepala', mouth: 'M8.5 15.5l1.7-1 1.8 1 1.8-1 1.7 1' }
];
const moodFace = m => `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="${m.color}"/><circle cx="9" cy="10" r="1.2" fill="#2a2040"/><circle cx="15" cy="10" r="1.2" fill="#2a2040"/><path d="${m.mouth}" fill="none" stroke="#2a2040" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
let actView = null; // 'quiz' | 'focus' | 'breath' | 'guess' | null

function checkin(id) {
  ensureDay();
  if (ST.day.checkin) return;
  const m = MOODS.find(x => x.id === id); if (!m) return;
  ST.day.checkin = { m: id, ts: Date.now() };
  ST.moods = ST.moods.filter(x => x.d !== ST.day.key); ST.moods.push({ d: ST.day.key, m: id }); ST.moods = ST.moods.slice(-90);
  addXP(15); track('checkin'); logDay('check-in mood: ' + m.label);
  setEmotion(m.emo); playGesture(m.gest);
  renderActHome(); renderJournal();
  if (AI.sample) { switchTab('chat'); sendChat(`(Check-in mood) Hari ini aku merasa ${m.label.toLowerCase()}.`); }
  else say(id === 'senang' ? 'Ikut senang! Semoga harimu lancar.' : 'Terima kasih sudah cerita. Aku di sini kalau mau ngobrol.', m.emo, m.gest);
}

/* ---------- activity home ---------- */
const ACTS = [
  { id: 'quiz', name: 'Kuis belajar', icon: 'book', color: '#7d6cf5', desc: '5 soal dari topik atau materimu' },
  { id: 'focus', name: 'Fokus bareng', icon: 'timer', color: '#e94a78', desc: 'Pomodoro ditemani {name}' },
  { id: 'breath', name: 'Latihan napas', icon: 'wind', color: '#14a597', desc: 'Tenangkan diri 1–3 menit' },
  { id: 'guess', name: 'Tebak kata', icon: 'puzzle', color: '#e0a100', desc: 'Tebak dari petunjuk {name}' }
];
function renderActHome() {
  ensureDay();
  const el = $('actHome'); if (!el) return;
  const d = ST.day;
  const ck = d.checkin ? MOODS.find(m => m.id === d.checkin.m) : null;
  const missionsLeft = d.missions.filter(m => !m.done).length;
  $('badgeAct').hidden = !(missionsLeft && (!d.checkin));
  el.innerHTML = `
  <div class="card">
    <h3>${ic('heart', 18)}Check-in mood</h3>
    ${ck ? `<div class="done-line">${moodFace(ck).replace('<svg', '<svg width="34" height="34"')}<div><b>Hari ini: ${ck.label}</b><br><span class="note">Dicatat pukul ${fmtTime(d.checkin.ts)} · lihat riwayat di Jurnal</span></div></div>`
      : `<p class="d">Gimana perasaanmu hari ini, ${esc(nick())}?</p><div class="moods">${MOODS.map(m => `<button type="button" data-mood="${m.id}">${moodFace(m)}${m.label}</button>`).join('')}</div>`}
  </div>
  <div class="card">
    <h3>${ic('trophy', 18)}Misi hari ini <span class="note" style="margin-left:auto;font:500 12.5px Inter">${d.missions.length - missionsLeft}/${d.missions.length} selesai</span></h3>
    <div class="mis">${d.missions.map(m => { const M = MISSIONS[m.kind]; return `<div class="mi ${m.done ? 'done' : ''}"><span class="ck">${m.done ? ic('check', 16) : ''}</span><div><span class="mt">${esc(M.text())}</span><div class="mbar"><i style="width:${Math.round(m.prog / M.target * 100)}%"></i></div></div><span class="rw">+40 koin</span></div>`; }).join('')}</div>
    ${d.bonus ? `<p class="note" style="margin-top:10px">Semua misi selesai. Sampai besok!</p>` : `<p class="note" style="margin-top:10px">Selesaikan semuanya untuk bonus +30 koin. Koin dipakai untuk membuka latar dan efek di Studio.</p>`}
  </div>
  <div class="sec-t">AKTIVITAS BARENG</div>
  <div class="agrid">${ACTS.map(a => `<button type="button" class="acard" data-act="${a.id}"><span class="ai" style="background:${a.color}22;color:${a.color}">${ic(a.icon, 22)}</span><b>${a.name}</b><small>${esc(tpl(a.desc))}</small></button>`).join('')}</div>
  <div class="card"><h3>${ic('star', 18)}Perjalanan kalian</h3><div class="stats">
    <div><b>${ST.totals.msg}</b><span>pesan</span></div><div><b>${ST.totals.quiz}</b><span>kuis</span></div>
    <div><b>${ST.totals.focusMin}</b><span>menit fokus</span></div><div><b>${ST.totals.guess}</b><span>tebakan menang</span></div></div></div>`;
}

/* ---------- activity view shell ---------- */
function openAct(id) {
  actView = id; switchTab('act');
  $('actHome').hidden = true; $('actView').hidden = false;
  ({ quiz: quizView, focus: focusView, breath: breathView, guess: guessView })[id]();
}
function closeAct() {
  if (actView === 'breath') breathStop(false);
  actView = null; $('actView').hidden = true; $('actHome').hidden = false; renderActHome();
}
function viewShell(title, iconName, inner) {
  return `<div class="vhead"><button class="ibtn" type="button" data-back aria-label="Kembali">${ic('back', 20)}</button><h2>${title}</h2>${ic(iconName, 20)}</div>${inner}`;
}
const setView = html => { $('actView').innerHTML = html; $('actView').scrollTop = 0; };

/* ---------- quiz ---------- */
const quiz = { st: 'setup', topic: '', level: 'sedang', material: '', title: '', items: [], i: 0, answers: [], picked: null };
function quizView() {
  const q = quiz;
  if (q.st === 'setup') {
    setView(viewShell('Kuis belajar', 'book', `
      <div class="card"><p class="d">${esc(S.name)} menyusun 5 soal pilihan ganda. Isi topik, atau tempel materi kuliahmu supaya soalnya dari situ.</p>
      <label class="fld">Topik<input type="text" id="qTopic" maxlength="120" placeholder="mis. Statistika deskriptif, sejarah Majapahit" value="${esc(q.topic)}"></label>
      <div class="fld">Tingkat<div class="chips" id="qLevel">${['mudah', 'sedang', 'sulit'].map(l => `<button type="button" data-l="${l}" aria-pressed="${q.level === l}">${l[0].toUpperCase() + l.slice(1)}</button>`).join('')}</div></div>
      <details ${q.material ? 'open' : ''}><summary class="note" style="cursor:pointer;margin-bottom:8px">Tempel materi (opsional)</summary><textarea class="inpt" id="qMat" maxlength="8000" placeholder="Tempel ringkasan atau catatan di sini…">${esc(q.material)}</textarea></details>
      <button class="btn pri block" type="button" id="qGo" style="margin-top:10px">${ic('sparkle', 18)}Buat kuis</button></div>
      <p class="note">Jawaban benar memberi XP; menyelesaikan kuis juga memberi koin.</p>`));
    return;
  }
  if (q.st === 'loading') { setView(viewShell('Kuis belajar', 'book', `<div class="card" style="text-align:center;padding:30px"><div class="spin" style="margin:0 auto 12px;border-color:var(--panel3);border-top-color:var(--pink)"></div><b>${esc(S.name)} sedang menyusun soal…</b><p class="note">${esc(q.topic || 'dari materimu')}</p></div>`)); return; }
  if (q.st === 'play') {
    const it = q.items[q.i], answered = q.picked !== null;
    const prog = q.items.map((_, k) => `<i class="${k < q.answers.length ? (q.answers[k] ? 'ok' : 'no') : k === q.i ? 'cur' : ''}"></i>`).join('');
    setView(viewShell(esc(q.title || 'Kuis'), 'book', `
      <div class="qprog">${prog}</div>
      <div class="note">Soal ${q.i + 1} dari ${q.items.length}</div>
      <div class="qq">${esc(it.q)}</div>
      <div class="opts">${it.a.map((o, k) => `<button type="button" class="opt ${answered ? (k === it.benar ? 'ok' : k === q.picked ? 'no' : '') : ''}" data-o="${k}" ${answered ? 'disabled' : ''}><span class="k">${'ABCD'[k]}</span><span>${esc(o)}</span></button>`).join('')}</div>
      ${answered ? `<div class="expl"><b>${q.picked === it.benar ? 'Benar!' : 'Jawaban: ' + 'ABCD'[it.benar]}</b> ${esc(it.jelas || '')}</div><button class="btn pri block" type="button" id="qNext">${q.i + 1 < q.items.length ? 'Soal berikutnya' : 'Lihat hasil'}</button>` : ''}`));
    return;
  }
  const score = q.answers.filter(Boolean).length;
  setView(viewShell('Hasil kuis', 'trophy', `
    <div class="card" style="text-align:center"><div class="big-score">${score}/${q.items.length}</div><p class="note">${esc(q.title)}</p></div>
    <div class="review">${q.items.map((it, k) => `<div><b>${q.answers[k] ? '✓' : '✗'} ${esc(it.q)}</b>${esc('Jawaban: ' + it.a[it.benar])}</div>`).join('')}</div>
    <div class="row"><button class="btn" type="button" id="qAgain">Topik yang sama lagi</button><button class="btn pri" type="button" id="qNew">Topik baru</button></div>`));
}
const LOCAL_QUIZ = { judul: 'Pengetahuan umum Indonesia', soal: [
  { q: 'Candi Buddha terbesar di dunia yang terletak di Jawa Tengah adalah…', a: ['Prambanan', 'Borobudur', 'Mendut', 'Penataran'], benar: 1, jelas: 'Borobudur dibangun abad ke-8–9 oleh wangsa Syailendra.' },
  { q: 'Alat musik bambu dari Jawa Barat yang diakui UNESCO adalah…', a: ['Sasando', 'Kolintang', 'Angklung', 'Tifa'], benar: 2, jelas: 'Angklung diakui UNESCO sebagai Warisan Budaya Takbenda pada 2010.' },
  { q: 'Hewan endemik yang hidup di Pulau Komodo dan Rinca adalah…', a: ['Anoa', 'Komodo', 'Tarsius', 'Babirusa'], benar: 1, jelas: 'Komodo adalah kadal terbesar di dunia.' },
  { q: 'Dalam statistika, nilai yang paling sering muncul disebut…', a: ['Median', 'Rata-rata', 'Modus', 'Rentang'], benar: 2, jelas: 'Modus adalah nilai dengan frekuensi tertinggi.' },
  { q: 'Hari Sumpah Pemuda diperingati setiap tanggal…', a: ['28 Oktober', '17 Agustus', '2 Mei', '10 November'], benar: 0, jelas: 'Sumpah Pemuda diikrarkan pada 28 Oktober 1928.' }] };
function validQuiz(j) {
  const items = (j && Array.isArray(j.soal) ? j.soal : []).filter(s => s && typeof s.q === 'string' && Array.isArray(s.a) && s.a.length === 4 && s.a.every(x => typeof x === 'string') && Number.isInteger(s.benar) && s.benar >= 0 && s.benar < 4).slice(0, 5);
  return items.length >= 3 ? { title: String(j.judul || '').slice(0, 80), items } : null;
}
async function quizStart() {
  const q = quiz;
  q.st = 'loading'; quizView(); setEmotion('berpikir', 0); playGesture('berpikir', { loop: true });
  let res = null;
  if (AI.sample) {
    const prompt = `Buat kuis pilihan ganda untuk belajar.
Topik: ${q.topic || '(ambil dari materi)'}
Tingkat kesulitan: ${q.level}
${q.material ? 'Materi (buat soal hanya dari isi ini):\n"""' + q.material.slice(0, 6000) + '"""\n' : ''}Bahasa soal: ${S.lang === 'en' ? 'Inggris' : 'Indonesia'}.
Buat tepat 5 soal yang faktual dan tidak ambigu. Setiap soal punya 4 pilihan, tepat satu jawaban benar, dan penjelasan singkat (maks 25 kata). Variasikan posisi jawaban benar.
Balas HANYA dengan JSON tanpa teks lain:
{"judul":"judul singkat kuis","soal":[{"q":"pertanyaan","a":["pilihan A","pilihan B","pilihan C","pilihan D"],"benar":0,"jelas":"penjelasan"}]}`;
    try { const r = await AI.sample(prompt, { modelTier: 'default', cache: false }); const t = r.text || ''; const s = t.indexOf('{'), e = t.lastIndexOf('}'); res = validQuiz(JSON.parse(t.slice(s, e + 1))); } catch (e) { if (e && e.code === 'not_granted') AI.sample = null; }
  }
  stopGesture('berpikir');
  if (!res) { res = validQuiz(LOCAL_QUIZ); toast(AI.sample ? 'Soal AI gagal dibuat; memakai kuis cadangan' : 'AI belum tersedia; memakai kuis cadangan', 'book'); }
  Object.assign(q, { st: 'play', title: res.title || q.topic, items: res.items, i: 0, answers: [], picked: null });
  quizView(); playGesture('miring_kepala'); setEmotion('santai');
}
function quizPick(k) {
  const q = quiz, it = q.items[q.i];
  if (q.picked !== null) return;
  q.picked = k; const ok = k === it.benar; q.answers.push(ok);
  if (ok) { addXP(5); say(line('correct'), 'senang', pick(['semangat', 'mengangguk'])); }
  else say(line('wrong'), 'santai', 'angkat_bahu');
  quizView();
}
function quizNext() {
  const q = quiz;
  if (q.i + 1 < q.items.length) { q.i++; q.picked = null; quizView(); playGesture('miring_kepala'); return; }
  q.st = 'done';
  const score = q.answers.filter(Boolean).length;
  addXP(15); addCoins(10 + score * 4); track('quiz'); logDay(`kuis "${q.title}" skor ${score}/${q.items.length}`);
  if (score >= q.items.length - 1) { fxConfetti(80); say(tpl(`Skor ${score} dari ${q.items.length}! Keren, {nick}!`), 'senang', 'semangat'); }
  else say(`Skor ${score} dari ${q.items.length}. Kita ulangi bagian yang meleset, ya.`, 'santai', 'tangan_di_dada');
  quizView();
}

/* ---------- focus (Pomodoro) ---------- */
const focus = { phase: 'idle', task: '', work: 25, rest: 5, endAt: 0, remain: 0, paused: false, sessions: 0, lastPhase: 'work' };
const fmtMS = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${pad2(Math.floor(s / 60))}:${pad2(s % 60)}`; };
function focusRemain() { return focus.paused ? focus.remain : focus.endAt - Date.now(); }
function ringSVG(frac, col, size = 220, stroke = 14) {
  const r = (size - stroke) / 2, C = 2 * Math.PI * r;
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--panel3)" stroke-width="${stroke}"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${col}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - frac)).toFixed(1)}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg>`;
}
function focusView() {
  const f = focus;
  if (f.phase === 'idle') {
    setView(viewShell('Fokus bareng', 'timer', `
      <div class="card"><p class="d">${esc(S.name)} ikut "bekerja" di panggung selama sesi, lalu mengingatkanmu istirahat.</p>
      <label class="fld">Sedang mengerjakan apa?<input type="text" id="fTask" maxlength="80" placeholder="mis. Rangkum bab 4" value="${esc(f.task)}"></label>
      <div class="fld">Durasi fokus<div class="chips" id="fWork">${[15, 25, 45, 60].map(m => `<button type="button" data-v="${m}" aria-pressed="${f.work === m}">${m} menit</button>`).join('')}</div></div>
      <div class="fld">Istirahat<div class="chips" id="fRest">${[5, 10, 15].map(m => `<button type="button" data-v="${m}" aria-pressed="${f.rest === m}">${m} menit</button>`).join('')}</div></div>
      <button class="btn pri block" type="button" id="fGo">${ic('play', 18)}Mulai fokus</button></div>
      <p class="note">Sesi hari ini: ${f.sessions}. Timer tetap berjalan walau kamu pindah tab di Kokoro.AI.</p>`));
    return;
  }
  const total = (f.phase === 'work' ? f.work : f.rest) * 60000, rem = focusRemain();
  setView(viewShell(f.phase === 'work' ? 'Fokus bareng' : 'Istirahat', 'timer', `
    <div class="timer" id="fRing">${ringSVG(clamp(rem / total, 0, 1), f.phase === 'work' ? 'var(--pink)' : 'var(--aqua)')}<div class="tc"><b id="fTime">${fmtMS(rem)}</b><span>${f.phase === 'work' ? esc(f.task || 'Fokus') : 'Regangkan badan & minum air'}</span></div></div>
    <div class="row" style="justify-content:center"><button class="btn" type="button" id="fPause">${ic(f.paused ? 'play' : 'pause', 18)}${f.paused ? 'Lanjut' : 'Jeda'}</button><button class="btn" type="button" id="fStop">${ic('stop', 18)}Selesai</button>${f.phase === 'rest' ? `<button class="btn pri" type="button" id="fSkip">Lewati istirahat</button>` : ''}</div>
    <p class="note" style="text-align:center">Sesi hari ini: ${f.sessions}</p>`));
}
function focusBegin(phase) {
  const f = focus; f.phase = phase; f.paused = false; f.lastPhase = phase;
  f.endAt = Date.now() + (phase === 'work' ? f.work : f.rest) * 60000;
  if (phase === 'work') say(line('focusStart'), 'santai', 'mengangguk');
  focusView(); renderHud();
}
function focusComplete() {
  const f = focus;
  if (f.phase === 'work') {
    f.sessions++; ST.totals.focusMin += f.work; addXP(30); addCoins(15); track('focus'); logDay(`fokus ${f.work} menit${f.task ? ': ' + f.task : ''}`);
    fxConfetti(70); say(line('focusDone'), 'senang', 'semangat'); toast(`Sesi fokus ${f.work} menit selesai! +30 XP`, 'timer', 'ok');
    focusBegin('rest');
  } else { say(line('breakDone'), 'senang', 'menyambut'); f.phase = 'idle'; focusView(); renderHud(); }
}
function focusStop() { focus.phase = 'idle'; focus.paused = false; renderHud(); focusView(); setEmotion('netral', 0); }

/* ---------- breathing ---------- */
const PATTERNS = {
  kotak: { name: 'Kotak 4-4-4-4', seq: [['Tarik napas', 4, 'in'], ['Tahan', 4, 'hold'], ['Hembuskan', 4, 'out'], ['Tahan', 4, 'hold0']] },
  relaks: { name: 'Relaks 4-7-8', seq: [['Tarik napas', 4, 'in'], ['Tahan', 7, 'hold'], ['Hembuskan pelan', 8, 'out']] },
  tenang: { name: 'Tenang 5-5', seq: [['Tarik napas', 5, 'in'], ['Hembuskan', 5, 'out']] }
};
Object.assign(breath, { pat: 'kotak', min: 2, start: 0, voice: false, lastIdx: -1 });
function breathView() {
  if (!breath.on) {
    setView(viewShell('Latihan napas', 'wind', `
      <div class="card"><p class="d">Ikuti lingkaran di panggung. ${esc(S.name)} akan bernapas bersamamu.</p>
      <div class="fld">Pola<div class="chips" id="bPat">${Object.entries(PATTERNS).map(([k, p]) => `<button type="button" data-v="${k}" aria-pressed="${breath.pat === k}">${p.name}</button>`).join('')}</div></div>
      <div class="fld">Lama<div class="chips" id="bMin">${[1, 2, 3].map(m => `<button type="button" data-v="${m}" aria-pressed="${breath.min === m}">${m} menit</button>`).join('')}</div></div>
      <label class="chk"><input type="checkbox" id="bVoice" ${breath.voice ? 'checked' : ''}> Pandu dengan suara</label>
      <button class="btn aqua block" type="button" id="bGo">${ic('play', 18)}Mulai</button></div>
      <p class="note">Kalau merasa pusing, berhenti dan bernapas normal.</p>`));
    return;
  }
  setView(viewShell('Latihan napas', 'wind', `<div class="card" style="text-align:center"><b id="bPhase" style="font:800 24px var(--fh)">…</b><p class="note" id="bLeft"></p></div><button class="btn block" type="button" id="bStop">${ic('stop', 18)}Berhenti</button>`));
}
function breathStart() {
  Object.assign(breath, { on: true, start: performance.now(), lastIdx: -1, amt: 0 });
  $('breathOv').hidden = false; setEmotion('santai', 0); breathView(); draw2d();
}
function breathStop(done) {
  if (!breath.on) return;
  breath.on = false; breath.amt = 0; $('breathOv').hidden = true; draw2d();
  if (done) {
    ST.totals.breathMin += breath.min; addXP(15); addCoins(10); track('breath'); logDay(`latihan napas ${breath.min} menit`);
    say(line('breathDone'), 'senang', 'tangan_di_dada');
  } else setEmotion('netral', 0);
  if (actView === 'breath') breathView();
}
function breathFrame() {
  if (!breath.on) return;
  const p = PATTERNS[breath.pat], cyc = p.seq.reduce((a, s) => a + s[1], 0);
  const el = (performance.now() - breath.start) / 1000, total = breath.min * 60;
  if (el >= total) { breathStop(true); return; }
  let t = el % cyc, idx = 0;
  while (t >= p.seq[idx][1]) { t -= p.seq[idx][1]; idx++; }
  const [label, dur, kind] = p.seq[idx], f = t / dur;
  const ease = x => 0.5 - Math.cos(Math.PI * x) / 2;
  breath.amt = kind === 'in' ? ease(f) : kind === 'hold' ? 1 : kind === 'out' ? 1 - ease(f) : 0;
  $('bring').style.transform = `scale(${(0.55 + 0.45 * breath.amt).toFixed(3)})`;
  $('breathTxt').textContent = label; $('breathNum').textContent = Math.ceil(dur - t);
  if (idx !== breath.lastIdx) {
    breath.lastIdx = idx;
    const ph = $('bPhase'); if (ph) ph.textContent = label;
    if (breath.voice && S.voiceOn) speak(label, 'santai');
  }
  const lf = $('bLeft'); if (lf) lf.textContent = `Sisa ${fmtMS((total - el) * 1000)}`;
}

/* ---------- guess the word ---------- */
const guess = { st: 'setup', cat: 'Acak', level: 'sedang', ans: '', alts: [], clues: [], shown: 1, tries: [], won: false };
const GUESS_BANK = [
  { jawaban: 'angklung', kategori: 'Budaya Indonesia', petunjuk: ['Aku dibuat dari bahan yang tumbuh beruas-ruas.', 'Aku dimainkan dengan cara digoyangkan.', 'UNESCO mengakuiku pada 2010.', 'Aku berasal dari Jawa Barat.', 'Alat musik dari bambu.'] },
  { jawaban: 'rendang', kategori: 'Makanan', petunjuk: ['Aku dimasak berjam-jam sampai bumbunya kering.', 'Santan dan cabai adalah bagian penting dariku.', 'Aku sering muncul saat Lebaran.', 'Aku berasal dari Sumatera Barat.', 'Masakan daging khas Minang.'] },
  { jawaban: 'komodo', kategori: 'Hewan', petunjuk: ['Lidahku bercabang dan bisa "mencium".', 'Aku hidup di pulau-pulau di Nusa Tenggara Timur.', 'Aku kadal terbesar di dunia.', 'Ada taman nasional yang memakai namaku.', 'Aku disebut naga dari Indonesia.'] },
  { jawaban: 'batik', kategori: 'Budaya Indonesia', petunjuk: ['Aku sering dipakai di hari Jumat oleh pegawai.', 'Lilin malam dipakai saat membuatku.', 'Canting adalah alat utamaku.', 'Hari nasionalku jatuh pada 2 Oktober.', 'Kain bermotif khas Indonesia.'] },
  { jawaban: 'durian', kategori: 'Makanan', petunjuk: ['Banyak orang mencintaiku, banyak juga yang menghindariku.', 'Hotel sering melarangku masuk.', 'Kulitku berduri tajam.', 'Aromaku sangat kuat.', 'Raja buah.'] },
  { jawaban: 'gamelan', kategori: 'Budaya Indonesia', petunjuk: ['Aku dimainkan beramai-ramai.', 'Aku sering mengiringi pertunjukan wayang.', 'Gong dan kenong adalah bagian dariku.', 'Aku berasal dari Jawa dan Bali.', 'Ansambel musik tradisional dari logam.'] },
  { jawaban: 'pinisi', kategori: 'Benda', petunjuk: ['Aku dibuat tanpa gambar rancangan tertulis.', 'Aku punya dua tiang dan tujuh layar.', 'Aku berasal dari Sulawesi Selatan.', 'UNESCO mengakui seni pembuatanku.', 'Kapal layar tradisional Bugis.'] },
  { jawaban: 'monas', kategori: 'Tempat', petunjuk: ['Puncakku berlapis emas.', 'Aku berdiri di tengah lapangan besar.', 'Ada museum sejarah di bawahku.', 'Aku ikon ibu kota lama Indonesia.', 'Monumen Nasional di Jakarta.'] },
  { jawaban: 'stetoskop', kategori: 'Benda', petunjuk: ['Aku sering menggantung di leher seseorang.', 'Aku membantu mendengar suara yang pelan.', 'Ujungku dingin saat menyentuh kulit.', 'Dokter memakaiku memeriksa jantung dan paru.', 'Alat dengar medis.'] },
  { jawaban: 'arsitek', kategori: 'Profesi', petunjuk: ['Aku bekerja dengan skala dan denah.', 'Karyaku bisa bertahan ratusan tahun.', 'Aku merancang sebelum tukang membangun.', 'Aku harus paham struktur dan estetika.', 'Perancang bangunan.'] }
];
const normWord = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');
function lev(a, b) { const m = a.length, n = b.length, d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]); for (let j = 1; j <= n; j++) d[0][j] = j; for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[m][n]; }
function guessMatch(g) {
  const x = normWord(g); if (!x) return false;
  return [guess.ans, ...guess.alts].map(normWord).filter(Boolean).some(a => a === x || (a.length >= 6 && lev(a, x) <= 1));
}
function guessView() {
  const g = guess;
  if (g.st === 'setup') {
    setView(viewShell('Tebak kata', 'puzzle', `
      <div class="card"><p class="d">${esc(S.name)} memikirkan sesuatu dan memberi petunjuk dari yang tersulit. Makin cepat menebak, makin banyak poin.</p>
      <div class="fld">Kategori<div class="chips" id="gCat">${['Acak', 'Hewan', 'Makanan', 'Tempat', 'Benda', 'Profesi', 'Budaya Indonesia', 'Sains'].map(c => `<button type="button" data-v="${c}" aria-pressed="${g.cat === c}">${c}</button>`).join('')}</div></div>
      <div class="fld">Tingkat<div class="chips" id="gLevel">${['mudah', 'sedang', 'sulit'].map(l => `<button type="button" data-v="${l}" aria-pressed="${g.level === l}">${l[0].toUpperCase() + l.slice(1)}</button>`).join('')}</div></div>
      <button class="btn pri block" type="button" id="gGo">${ic('play', 18)}Mulai</button></div>`));
    return;
  }
  if (g.st === 'loading') { setView(viewShell('Tebak kata', 'puzzle', `<div class="card" style="text-align:center;padding:30px"><div class="spin" style="margin:0 auto 12px;border-color:var(--panel3);border-top-color:var(--pink)"></div><b>${esc(S.name)} sedang memikirkan sesuatu…</b></div>`)); return; }
  const pts = Math.max(1, 6 - g.shown);
  setView(viewShell('Tebak kata', 'puzzle', `
    <div class="note">Kategori: <b>${esc(g.kat || g.cat)}</b> · ${g.won ? 'Selesai' : `Poin kalau benar sekarang: ${pts}`}</div>
    <div class="opts">${g.clues.map((c, k) => k < g.shown || g.st === 'done' ? `<div class="clue"><i>${k + 1}</i><span>${esc(c)}</span></div>` : `<div class="clue lock"><i>${k + 1}</i><span>Petunjuk terkunci</span></div>`).join('')}</div>
    ${g.st === 'done' ? `<div class="card" style="text-align:center"><div class="note">${g.won ? 'Kamu menebak dengan benar!' : 'Jawabannya:'}</div><div class="answer">${esc(g.ans)}</div></div>
      <button class="btn pri block" type="button" id="gAgain">Main lagi</button>`
      : `<form class="row" id="gForm"><input class="inpt" style="flex:1" id="gIn" maxlength="40" placeholder="Tebakanmu…" autocomplete="off"><button class="btn pri" type="submit">Tebak</button></form>
      <div class="row"><button class="btn sm" type="button" id="gHint" ${g.shown >= g.clues.length ? 'disabled' : ''}>Minta petunjuk</button><button class="btn sm ghost" type="button" id="gGive">Menyerah</button></div>
      ${g.tries.length ? `<p class="note">Tebakan: ${g.tries.map(esc).join(', ')}</p>` : ''}`}`));
  const inp = $('gIn'); if (inp) inp.focus({ preventScroll: true });
}
async function guessStart() {
  const g = guess;
  g.st = 'loading'; guessView(); setEmotion('berpikir', 0); playGesture('berpikir', { loop: true });
  let w = null;
  if (AI.sample) {
    const prompt = `Pilih satu kata untuk permainan tebak kata. Kategori: ${g.cat === 'Acak' ? 'bebas (hewan, makanan, tempat, benda, profesi, budaya Indonesia, atau sains)' : g.cat}. Tingkat: ${g.level}. Bahasa: Indonesia. Hindari jawaban yang terlalu umum; variasikan pilihan (angka acak: ${Math.floor(Math.random() * 1e6)}).
Tulis tepat 5 petunjuk berurutan dari yang paling sulit sampai paling mudah, jangan menyebut jawabannya atau kata turunannya.
Balas HANYA JSON: {"jawaban":"satu atau dua kata","kategori":"...","petunjuk":["...","...","...","...","..."],"alternatif":["ejaan atau sebutan lain yang juga benar"]}`;
    try {
      const r = await AI.sample(prompt, { modelTier: 'quick', cache: false }); const t = r.text || ''; const j = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
      if (j && typeof j.jawaban === 'string' && Array.isArray(j.petunjuk) && j.petunjuk.length >= 3 && !j.petunjuk.some(p => normWord(p).includes(normWord(j.jawaban)))) w = j;
    } catch (e) { if (e && e.code === 'not_granted') AI.sample = null; }
  }
  stopGesture('berpikir');
  if (!w) { const pool = GUESS_BANK.filter(b => g.cat === 'Acak' || b.kategori === g.cat); w = pick(pool.length ? pool : GUESS_BANK); }
  Object.assign(g, { st: 'play', ans: String(w.jawaban).slice(0, 40), alts: Array.isArray(w.alternatif) ? w.alternatif.filter(a => typeof a === 'string').slice(0, 5) : [], clues: w.petunjuk.slice(0, 5).map(String), kat: w.kategori || g.cat, shown: 1, tries: [], won: false });
  guessView(); say('Aku sudah punya jawabannya. Ini petunjuk pertama!', 'senang', 'miring_kepala');
}
function guessTry(val) {
  const g = guess; val = String(val || '').trim(); if (!val || g.st !== 'play') return;
  if (guessMatch(val)) {
    const pts = Math.max(1, 6 - g.shown);
    g.won = true; g.st = 'done'; addXP(5 * pts); addCoins(4 * pts); track('guess'); logDay(`menang tebak kata "${g.ans}" (${pts} poin)`);
    fxConfetti(90); setEmotion('kaget', 1200); playGesture('kaget'); setTimeout(() => say(line('guessWin'), 'senang', 'semangat'), 900);
  } else {
    g.tries.push(val.slice(0, 30));
    if (g.shown < g.clues.length) g.shown++;
    say(line('guessWrong'), 'santai', 'menggeleng');
  }
  guessView();
}

/* ---------- HUD on stage (focus) and per-frame/per-second work ---------- */
function renderHud() {
  const h = $('hud');
  if (focus.phase === 'idle') { h.hidden = true; return; }
  h.hidden = false;
  const total = (focus.phase === 'work' ? focus.work : focus.rest) * 60000, rem = focusRemain();
  const r = 22, C = 2 * Math.PI * r, col = focus.phase === 'work' ? '#ff7aa0' : '#39d5c9';
  h.innerHTML = `<svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="${r}" fill="none" stroke="#ffffff22" stroke-width="6"/><circle cx="26" cy="26" r="${r}" fill="none" stroke="${col}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - clamp(rem / total, 0, 1))).toFixed(1)}" transform="rotate(-90 26 26)"/></svg><div><b>${fmtMS(rem)}</b><small></small></div>`;
  h.querySelector('small').textContent = (focus.paused ? 'Dijeda · ' : '') + (focus.phase === 'work' ? (focus.task || 'Fokus') : 'Istirahat');
}
function activityFrame() { breathFrame(); }
let activeSec = 0, lastRestNudge = 0;
function everySecond() {
  if (focus.phase !== 'idle') {
    if (!focus.paused && focusRemain() <= 0) focusComplete();
    renderHud();
    if (actView === 'focus') {
      const t = $('fTime'), ring = $('fRing');
      if (t && ring) { const total = (focus.phase === 'work' ? focus.work : focus.rest) * 60000, rem = focusRemain(); t.textContent = fmtMS(rem); ring.querySelector('svg').outerHTML = ringSVG(clamp(rem / total, 0, 1), focus.phase === 'work' ? 'var(--pink)' : 'var(--aqua)'); }
    }
  }
  const now = Date.now();
  for (const r of ST.reminders) {
    if (r.done || r.at > now) continue;
    r.done = true; persist(); renderJournal();
    if (now - r.at < 10 * 60000) { toast('Pengingat: ' + r.text, 'bell', 'gold'); addNote('Pengingat: ' + r.text, 'bell'); say(tpl(`Hei {nick}, pengingat: ${r.text}`), 'kaget', 'melambai'); }
    else addNote(`Pengingat terlewat (${fmtDate(r.at, true)}): ${r.text}`, 'bell');
  }
  if (document.visibilityState === 'visible') activeSec++;
  const lim = Number(S.breakMin) * 60;
  if (lim > 0 && activeSec - lastRestNudge >= lim && focus.phase !== 'work') {
    lastRestNudge = activeSec;
    const t = line('rest'); addNote(t, 'moon'); say(t, 'santai', 'tangan_di_dada');
  }
  if (now % 60000 < 1000 && ST.day && ST.day.key !== dayKey()) { ensureDay(); renderActHome(); renderHeader(); }
}
/* ---------- face tracking: MediaPipe Face Landmarker on the webcam ----------
   Everything runs in the browser; video frames never leave the device.
   The avatar mirrors the user (like a mirror): head turn/nod/tilt, per-eye blinks, mouth and a few brow/smile cues.
   Needs camera permission, so it works on a self-hosted copy served over HTTPS (e.g. Vercel);
   the Claude artifact preview blocks the camera and the feature reports that instead. */
const MP_VER = '1.2.3';
const MP_BASE = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VER}`;
const MP_MODEL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
const FT = {
  on: false, busy: false, lm: null, video: null, stream: null, lastRun: 0, lastVT: -1,
  found: false, lostAt: 0, status: 'off', err: '', preview: true,
  v: { yaw: 0, pitch: 0, roll: 0, blinkL: 0, blinkR: 0, jaw: 0, smile: 0, pucker: 0, funnel: 0, browUp: 0, browDown: 0 }
};
// The neutral pose differs per person and camera height, so pitch is measured relative to a calibrated rest.
let ftRest = { pitch: 0, n: 0 };
const camApi = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) && window.isSecureContext;

async function loadLandmarker() {
  const vision = await import(`${MP_BASE}/vision_bundle.mjs`);
  const files = await vision.FilesetResolver.forVisionTasks(`${MP_BASE}/wasm`);
  const opts = delegate => ({
    baseOptions: { modelAssetPath: MP_MODEL, delegate },
    runningMode: 'VIDEO', numFaces: 1,
    outputFaceBlendshapes: true, outputFacialTransformationMatrixes: true
  });
  try { return await vision.FaceLandmarker.createFromOptions(files, opts('GPU')); }
  catch { return await vision.FaceLandmarker.createFromOptions(files, opts('CPU')); }
}

function faceSetStatus(st, err = '') {
  FT.status = st; FT.err = err;
  const b = $('btnFace'); if (b) b.setAttribute('aria-pressed', String(FT.on));
  const prev = $('camPrev'); if (prev) prev.hidden = !(FT.on && FT.preview);
  renderFaceCard();
}

async function faceStart() {
  if (FT.on || FT.busy) return;
  if (!camApi()) { faceSetStatus('blocked', 'Browser ini tidak mengizinkan kamera di halaman ini.'); toast('Kamera tidak tersedia di tampilan ini', 'x'); return; }
  FT.busy = true; faceSetStatus('loading');
  try {
    FT.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } }, audio: false });
  } catch (e) {
    FT.busy = false;
    const n = e && e.name;
    const msg = n === 'NotAllowedError' ? (window.top !== window.self ? 'Kamera diblokir di tampilan ini. Buka Kokoro.AI versi web (misalnya di Vercel) untuk memakai fitur ini.' : 'Izin kamera ditolak. Izinkan kamera untuk situs ini di pengaturan browser.')
      : n === 'NotFoundError' || n === 'OverconstrainedError' ? 'Kamera depan tidak ditemukan.'
      : n === 'NotReadableError' ? 'Kamera sedang dipakai aplikasi lain.'
      : 'Kamera tidak bisa dibuka di tampilan ini.';
    faceSetStatus('blocked', msg); toast(msg, 'x'); return;
  }
  try {
    const v = $('camVid');
    v.srcObject = FT.stream; v.muted = true; v.playsInline = true;
    await v.play();
    FT.video = v;
    if (!FT.lm) { $('camTxt').textContent = 'Memuat MediaPipe…'; FT.lm = await loadLandmarker(); }
    FT.on = true; FT.found = false; ftRest = { pitch: 0, n: 0 }; FT.lastVT = -1;
    faceSetStatus('search');
    toast('Ikuti wajah aktif · video diproses di perangkatmu saja', 'camera', 'ok');
  } catch (e) {
    stopCamStream();
    faceSetStatus('blocked', 'Gagal memuat MediaPipe. Periksa koneksi lalu coba lagi.');
    toast('Gagal memuat MediaPipe', 'x');
  } finally { FT.busy = false; }
}
function stopCamStream() {
  if (FT.stream) FT.stream.getTracks().forEach(t => t.stop());
  FT.stream = null;
  const v = $('camVid'); if (v) v.srcObject = null;
}
function faceStop() {
  FT.on = false; FT.found = false; stopCamStream();
  faceSetStatus('off');
}
function faceToggle() { if (FT.on) faceStop(); else faceStart(); }

// Euler angles (YXZ) from MediaPipe's column-major 4x4 facial transformation matrix.
function matEuler(d) {
  const r12 = d[9], r02 = d[8], r22 = d[10], r10 = d[1], r11 = d[5];
  return { x: Math.asin(-clamp(r12, -1, 1)), y: Math.atan2(r02, r22), z: Math.atan2(r10, r11) };
}
function faceFrame(dt) {
  if (!FT.on || !FT.lm || !FT.video || FT.video.readyState < 2) return;
  const now = performance.now();
  if (now - FT.lastRun < 33 || FT.video.currentTime === FT.lastVT) return; // about 30 detections per second
  FT.lastRun = now; FT.lastVT = FT.video.currentTime;
  let res; try { res = FT.lm.detectForVideo(FT.video, now); } catch { return; }
  const bs = res && res.faceBlendshapes && res.faceBlendshapes[0];
  const mx = res && res.facialTransformationMatrixes && res.facialTransformationMatrixes[0];
  if (!bs || !mx) {
    if (FT.found && now - FT.lostAt > 600) { FT.found = false; faceSetStatus('search'); }
    if (FT.found) return;
    return;
  }
  FT.lostAt = now;
  if (!FT.found) { FT.found = true; faceSetStatus('track'); }
  const s = {}; bs.categories.forEach(c => { s[c.categoryName] = c.score; });
  const e = matEuler(mx.data);
  if (ftRest.n < 30) { ftRest.pitch += (e.x - ftRest.pitch) / (++ftRest.n); }
  const raw = {
    yaw: e.y, pitch: e.x - ftRest.pitch, roll: e.z,
    blinkL: s.eyeBlinkLeft || 0, blinkR: s.eyeBlinkRight || 0,
    jaw: s.jawOpen || 0,
    smile: ((s.mouthSmileLeft || 0) + (s.mouthSmileRight || 0)) / 2,
    pucker: s.mouthPucker || 0, funnel: s.mouthFunnel || 0,
    browUp: s.browInnerUp || 0, browDown: ((s.browDownLeft || 0) + (s.browDownRight || 0)) / 2
  };
  // Light smoothing: fast enough for blinks, steady enough to hide landmark jitter.
  for (const k in raw) {
    const a = k.startsWith('blink') ? 0.7 : k === 'jaw' ? 0.55 : 0.4;
    FT.v[k] += (raw[k] - FT.v[k]) * a;
  }
}
// Head pose layer: replaces the idle head motion while a face is tracked.
function faceLayer(P) {
  if (!FT.on || !FT.found) return;
  const v = FT.v, c = x => clamp(x, -0.8, 0.8);
  P['head.y'] = c(-v.yaw * 0.7); P['neck.y'] = c(-v.yaw * 0.3);
  P['head.x'] = c(v.pitch * 0.75); P['neck.x'] = c(v.pitch * 0.25);
  P['head.z'] = c(-v.roll * 0.75); P['neck.z'] = c(-v.roll * 0.2);
  P['spine.y'] += c(-v.yaw * 0.12);
  P.eyeX = 0; P.eyeY = 0;
}
// Expression cues from the user's face, merged into the emotion targets.
function faceExpr(tg) {
  if (!FT.on || !FT.found) return;
  const v = FT.v;
  tg.happy = Math.max(tg.happy, clamp((v.smile - 0.25) * 1.3, 0, 0.8));
  tg.surprised = Math.max(tg.surprised, clamp((v.browUp - 0.35) * 1.2, 0, 0.6));
  tg.angry = Math.max(tg.angry, clamp((v.browDown - 0.4) * 1.2, 0, 0.5));
}
// Mouth from the user's face while the character is not speaking.
function faceMouth() {
  const v = FT.v, k = clamp((Number(S.mouth) || 0.7) / 0.7, 0.4, 1.4);
  return { aa: clamp(v.jaw * 1.1, 0, 0.85) * k, ih: 0, ou: clamp(v.pucker * 0.8, 0, 0.6) * k, ee: clamp(v.smile * 0.3, 0, 0.3) * k, oh: clamp(v.funnel * 0.8, 0, 0.6) * k };
}
const faceActive = () => FT.on && FT.found;

function faceCardHTML() {
  const st = FT.status;
  const msg = st === 'loading' ? 'Membuka kamera dan memuat MediaPipe…'
    : st === 'search' ? 'Kamera aktif. Arahkan wajahmu ke kamera.'
    : st === 'track' ? 'Wajah terdeteksi. Avatar mengikuti kepala, kedipan, dan mulutmu.'
    : st === 'blocked' ? FT.err
    : 'Avatar meniru gerak kepala, kedipan, senyum, dan mulutmu lewat webcam.';
  return `<h3>${ic('camera', 18)}Ikuti wajah (webcam)</h3>
    <p class="d" id="camTxt">${esc(msg)}</p>
    <div class="row"><button class="btn sm ${FT.on ? '' : 'pri'}" type="button" id="sFace" ${st === 'loading' ? 'disabled' : ''}>${ic(FT.on ? 'stop' : 'camera', 16)}${FT.on ? 'Matikan kamera' : 'Nyalakan kamera'}</button></div>
    <label class="chk"><input type="checkbox" id="sCamPrev" ${FT.preview ? 'checked' : ''}> Tampilkan pratinjau kamera</label>
    <p class="note">Video diproses langsung di perangkat ini dengan MediaPipe dan tidak dikirim ke mana pun. Di pratinjau artifact Claude, kamera diblokir; pakai versi web (misalnya Vercel).</p>`;
}
function renderFaceCard() { const el = $('faceCard'); if (el) el.innerHTML = faceCardHTML(); }
/* ---------- shared panel helpers ---------- */
function keepFields(ids, fn) {
  const saved = ids.map(id => { const el = $(id); return el ? [id, el.value, document.activeElement === el, el.selectionStart] : null; }).filter(Boolean);
  fn();
  for (const [id, v, focused, pos] of saved) { const el = $(id); if (!el) continue; el.value = v; if (focused) { el.focus({ preventScroll: true }); try { el.setSelectionRange(pos, pos); } catch {} } }
}
function armConfirm(btn, label, fn) {
  if (btn.dataset.armed) { delete btn.dataset.armed; btn.textContent = btn.dataset.orig; fn(); return; }
  btn.dataset.orig = btn.textContent; btn.dataset.armed = '1'; btn.textContent = label;
  setTimeout(() => { if (btn.dataset.armed) { delete btn.dataset.armed; btn.textContent = btn.dataset.orig; } }, 4000);
}
function switchTab(t) {
  qsa('.tabs button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.t === t)));
  qsa('.pane').forEach(p => p.classList.toggle('on', p.id === 'p-' + t));
  if (t === 'chat') scrollChat();
  document.body.dataset.tab = t;
  if (t !== 'chat') document.body.classList.remove('hist');
  mobLayout();
}

/* ---------- journal tab ---------- */
const VALENCE = { senang: 1, biasa: 0.72, capek: 0.45, cemas: 0.4, sedih: 0.3 };
const DAY2 = ['Mg', 'Sn', 'Sl', 'Rb', 'Km', 'Jm', 'Sb'];
function renderJournal() {
  const el = $('jurBody'); if (!el) return;
  ensureDay();
  keepFields(['jText', 'rText', 'rAt', 'memIn'], () => {
    const today = dayKey();
    const days = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13));
    const moodOf = d => (ST.moods.find(x => x.d === d) || {}).m;
    const chart = days.map(d => { const m = moodOf(d), mm = MOODS.find(x => x.id === m); const hgt = mm ? Math.round(18 + VALENCE[m] * 62) : 8; return `<div class="col" title="${esc(fmtDate(keyToDate(d)))}: ${mm ? mm.label : 'belum check-in'}"><div class="bar" style="height:${hgt}px;${mm ? 'background:' + mm.color : ''}${d === today ? ';outline:2px solid var(--ink);outline-offset:1px' : ''}"></div><span>${DAY2[keyToDate(d).getDay()]}</span></div>`; }).join('');
    const counted = days.map(moodOf).filter(Boolean);
    const top = MOODS.map(m => [m, counted.filter(x => x === m.id).length]).sort((a, b) => b[1] - a[1])[0];
    const entryToday = ST.journal.find(j => j.d === today);
    const past = ST.journal.filter(j => j.d !== today).sort((a, b) => b.ts - a.ts).slice(0, 10);
    const upcoming = ST.reminders.filter(r => !r.done).sort((a, b) => a.at - b.at);
    const done = ST.reminders.filter(r => r.done).sort((a, b) => b.at - a.at).slice(0, 4);
    const defAt = new Date(Date.now() + 3600e3); defAt.setMinutes(0, 0, 0);
    const defAtStr = `${dayKey(defAt)}T${pad2(defAt.getHours())}:00`;
    el.innerHTML = `
    <div class="card"><h3>${ic('heart', 18)}Mood 14 hari</h3>
      <p class="d">${counted.length ? `${counted.length} kali check-in. Paling sering: ${top[0].label.toLowerCase()}.` : 'Belum ada check-in. Mulai dari tab Aktivitas.'}</p>
      <div class="mchart" role="img" aria-label="Grafik mood 14 hari terakhir">${chart}</div>
      <div class="mlegend">${MOODS.map(m => `<span><i style="background:${m.color}"></i>${m.label}</span>`).join('')}</div></div>
    <div class="card"><h3>${ic('book', 18)}Jurnal hari ini</h3>
      <p class="d">${esc(fmtDate(Date.now()))}. Tulis sendiri, atau minta ${esc(S.name)} membuat draf dari obrolan dan aktivitas hari ini.</p>
      <textarea class="inpt" id="jText" maxlength="2000" placeholder="Hari ini aku…">${esc(entryToday ? entryToday.text : '')}</textarea>
      <div class="row" style="margin-top:8px"><button class="btn sm" type="button" id="jAI">${ic('sparkle', 16)}Bantu tulis</button><span class="sp"></span><button class="btn sm pri" type="button" id="jSave">Simpan</button></div>
      ${past.length ? `<div class="sec-t" style="margin:14px 2px 8px">CATATAN SEBELUMNYA</div><ul class="list">${past.map(j => `<li><div class="lt"><small>${esc(fmtDate(keyToDate(j.d)))}</small>${esc(j.text.length > 320 ? j.text.slice(0, 320) + '…' : j.text)}</div><button type="button" data-delj="${esc(j.id)}" aria-label="Hapus">${ic('trash', 16)}</button></li>`).join('')}</ul>` : ''}</div>
    <div class="card"><h3>${ic('bell', 18)}Pengingat</h3>
      <p class="d">Bisa juga dibuat dari obrolan, mis. "ingatkan aku rapat jam 7 malam". Pengingat muncul saat Kokoro.AI terbuka.</p>
      <div class="fld"><input type="text" id="rText" maxlength="140" placeholder="Ingatkan untuk…" aria-label="Isi pengingat"></div>
      <div class="row"><input class="inpt" type="datetime-local" id="rAt" value="${defAtStr}" style="flex:1" aria-label="Waktu pengingat"><button class="btn sm pri" type="button" id="rAdd">${ic('plus', 16)}Tambah</button></div>
      <ul class="list" style="margin-top:10px">${upcoming.length ? upcoming.map(r => `<li><div class="lt"><small>${esc(fmtDate(r.at, true))}</small>${esc(r.text)}</div><button type="button" data-delr="${esc(r.id)}" aria-label="Hapus">${ic('trash', 16)}</button></li>`).join('') : '<li class="past"><div class="lt">Belum ada pengingat aktif.</div></li>'}${done.map(r => `<li class="past"><div class="lt"><small>${esc(fmtDate(r.at, true))} · selesai</small>${esc(r.text)}</div><button type="button" data-delr="${esc(r.id)}" aria-label="Hapus">${ic('trash', 16)}</button></li>`).join('')}</ul></div>
    <div class="card"><h3>${ic('brain', 18)}Yang diingat ${esc(S.name)}</h3>
      <p class="d">Dipakai sebagai konteks di setiap obrolan. Hapus kapan saja.</p>
      ${ST.memory.length ? `<ul class="list">${ST.memory.map((m, i) => `<li><div class="lt">${esc(m)}</div><button type="button" data-delm="${i}" aria-label="Hapus">${ic('trash', 16)}</button></li>`).join('')}</ul>` : `<div class="empty">Belum ada. ${esc(S.name)} akan mencatat hal penting dari obrolan.</div>`}
      <form class="row" id="memForm" style="margin-top:10px"><input class="inpt" type="text" id="memIn" maxlength="160" placeholder="Tambah fakta, mis. suka kopi susu" style="flex:1" aria-label="Fakta baru"><button class="btn sm pri" type="submit">Tambah</button></form></div>
    <div class="card"><h3>${ic('shield', 18)}Data & privasi</h3>
      <div class="sync" id="syncLine"></div>
      <p class="note" style="margin:8px 0">Model VRM dan gambar latarmu hanya tersimpan di browser ini dan tidak diunggah.</p>
      <div class="row"><button class="btn sm" type="button" id="dChat">Hapus riwayat obrolan</button><button class="btn sm" type="button" id="dMem">Hapus semua memori</button><button class="btn sm" type="button" id="dReset">Atur ulang progres</button></div></div>`;
  });
  renderSyncLine($('syncLine'));
}
async function journalAI(btn) {
  if (!AI.sample) { toast('AI belum tersedia di tampilan ini', 'x'); return; }
  btn.disabled = true; const old = btn.innerHTML; btn.innerHTML = '<span class="typing"><i></i><i></i><i></i></span>';
  const today = dayKey();
  const talk = chat.filter(m => m.r !== 'n' && dayKey(new Date(m.ts)) === today).slice(-30).map(m => (m.r === 'u' ? 'Aku' : S.name) + ': ' + m.t).join('\n');
  const mood = ST.day.checkin ? moodLabel(ST.day.checkin.m) : 'tidak dicatat';
  const prompt = `Tulis draf jurnal harian singkat (3-5 kalimat) dari sudut pandang pengguna, memakai kata "aku", dalam bahasa ${S.lang === 'en' ? 'Inggris' : 'Indonesia'} yang hangat dan jujur. Gunakan hanya hal yang disebut di bawah dan jangan mengarang kejadian. Jika datanya sedikit, tulis singkat lalu akhiri dengan satu pertanyaan refleksi.
Mood hari ini: ${mood}
Aktivitas hari ini: ${ST.day.log.join('; ') || '(tidak ada)'}
Obrolan hari ini:
${talk || '(tidak ada)'}
Balas hanya dengan isi jurnal, tanpa judul.`;
  try { const r = await AI.sample(prompt, { modelTier: 'quick', cache: false }); const t = (r.text || '').trim(); if (t) { $('jText').value = t.slice(0, 2000); toast('Draf jurnal siap. Sunting lalu simpan.', 'book'); } }
  catch (e) { toast('Gagal membuat draf. Coba lagi.', 'x'); }
  finally { btn.disabled = false; btn.innerHTML = old; }
}
function journalSave() {
  const text = $('jText').value.trim();
  if (!text) { toast('Jurnal masih kosong', 'book'); return; }
  const d = dayKey(), e = ST.journal.find(j => j.d === d);
  if (e) { e.text = text; e.ts = Date.now(); } else ST.journal.push({ id: uid(), d, text, ts: Date.now() });
  ST.journal = ST.journal.slice(-60);
  ensureDay();
  if (!ST.day.journalXp) { ST.day.journalXp = true; addXP(15); track('journal'); logDay('menulis jurnal'); say('Terima kasih sudah menulis jurnal hari ini.', 'senang', 'tangan_di_dada'); }
  persist(); toast('Jurnal tersimpan', 'check', 'ok'); renderJournal();
}

/* ---------- studio tab ---------- */
const PRESETS = {
  ceria: { label: 'Ceria', desc: 'riang, ekspresif', v: { ceria: 80, santai: 80, humor: 65, semangat: 75 } },
  kalem: { label: 'Kalem', desc: 'tenang, pendengar', v: { ceria: 30, santai: 55, humor: 35, semangat: 40 } },
  jahil: { label: 'Jahil', desc: 'santai, suka bercanda', v: { ceria: 75, santai: 90, humor: 90, semangat: 55 } },
  bijak: { label: 'Bijak', desc: 'sopan, menyemangati', v: { ceria: 45, santai: 35, humor: 30, semangat: 70 } }
};
const SLIDERS = [['ceria', 'Kalem', 'Ceria'], ['santai', 'Formal', 'Santai'], ['humor', 'Serius', 'Humoris'], ['semangat', 'Pendengar', 'Penyemangat']];
const FX_LOOK = { none: ['#2b2f6c', 'x'], sakura: ['#ffb7cf', 'heart'], bintang: ['#24276b', 'star'], gelembung: ['#3fa9f5', 'cloud'], salju: ['#9fb6d9', 'sparkle'], hati: ['#ef5a82', 'heart'] };
function galleryHTML(kind) {
  const list = kind === 'bg' ? SCENES : FXS, owned = ST.owned[kind], sel = kind === 'bg' ? S.bg : S.fx;
  return list.map(it => {
    const have = owned.includes(it.id);
    const look = kind === 'bg'
      ? (it.id === 'custom' && !customBg ? `<span class="fxp" style="background:var(--panel3);color:var(--mut)">${ic('upload', 22)}</span>` : `<img alt="" src="${sceneThumb(it.id)}">`)
      : `<span class="fxp" style="background:linear-gradient(135deg,${FX_LOOK[it.id][0]},#14163f)">${ic(FX_LOOK[it.id][1], 26)}</span>`;
    return `<button type="button" class="gi" data-${kind}="${it.id}" aria-pressed="${sel === it.id}" aria-label="${esc(it.name)}${have ? '' : ', ' + it.price + ' koin'}">${look}${have ? '' : `<span class="lock">${ic('lock', 12)}${it.price}</span>`}<span class="gl">${esc(it.name)}</span></button>`;
  }).join('');
}
function renderStudio() {
  const el = $('studioBody'); if (!el) return;
  keepFields(['sName', 'sNick'], () => {
    el.innerHTML = `
    <div class="card"><h3>${ic('cube', 18)}Avatar</h3>
      <div class="chips" id="sAvatar">
        <button type="button" data-av="bawaan" aria-pressed="${S.avatar === 'bawaan'}">3D ${esc(BUILTIN[S.gender].name)}</button>
        ${hasCustom ? `<button type="button" data-av="custom" aria-pressed="${S.avatar === 'custom'}">Model saya</button>` : ''}
        <button type="button" data-av="2d" aria-pressed="${S.avatar === '2d'}">2D</button></div>
      <p class="d" style="margin-top:8px">${S.avatar === 'bawaan' ? (builtinMissing[S.gender] ? `Model 3D ${esc(BUILTIN[S.gender].name)} belum tersedia di server ini, jadi avatar 2D yang tampil. Unggah .vrm sendiri untuk memakai model 3D.` : `Model bawaan ikut jenis karakter: Irelin untuk perempuan, Krisna untuk laki-laki.`) : S.avatar === 'custom' ? 'Model unggahanmu, hanya tersimpan di browser ini.' : 'Avatar gambar ringan, cocok untuk perangkat lambat.'}</p>
      <div id="metaSlot"></div>
      <div class="row" style="margin-top:10px"><button class="btn sm pri" type="button" id="stUp">${ic('upload', 16)}${hasCustom ? 'Ganti model saya' : 'Unggah .vrm sendiri'}</button>${hasCustom ? `<button class="btn sm" type="button" id="stRm">Hapus model saya</button>` : ''}</div>
      <p class="note" style="margin-top:10px">Format .vrm (VRM 0.x atau 1.0), termasuk ekspor VRoid Studio. Turunkan tekstur ke 1024 agar ringan di ponsel.</p></div>
    <div class="card"><h3>${ic('user', 18)}Karakter</h3>
      <div class="fld">Jenis karakter<div class="chips" id="sGender"><button type="button" data-gd="perempuan" aria-pressed="${!isBoy()}">Perempuan</button><button type="button" data-gd="laki" aria-pressed="${isBoy()}">Laki-laki</button></div></div>
      <label class="fld">Nama karakter<input type="text" id="sName" maxlength="24" value="${esc(S.name)}"></label>
      <label class="fld">Karakter memanggilmu<input type="text" id="sNick" maxlength="24" placeholder="mis. Krisna, Kak, Bos" value="${esc(S.nick)}"></label>
      <div class="fld">Kepribadian<div class="presets" id="sPreset">${Object.entries(PRESETS).map(([k, p]) => `<button type="button" data-p="${k}" aria-pressed="${S.preset === k}"><b>${p.label}</b><small>${p.desc}</small></button>`).join('')}</div></div>
      <div id="sliders">${SLIDERS.map(([k, a, b]) => `<div class="rng"><span>${a}</span><input type="range" min="0" max="100" data-k="${k}" value="${S[k]}" aria-label="${a} ke ${b}"><span>${b}</span></div>`).join('')}</div>
      <label class="fld" style="margin-top:8px">Bahasa balasan<select id="sLang"><option value="id">Bahasa Indonesia</option><option value="en">English</option></select></label></div>
    <div class="card" id="voiceCard">${voiceCardHTML()}</div>
    <div class="card"><h3>${ic('image', 18)}Panggung <span class="note" style="margin-left:auto;font:500 12.5px Inter">${ic('coin', 14).replace('class="ic"', 'class="ic" style="display:inline;vertical-align:-2px;color:#e0a100"')} ${ST.coins} koin</span></h3>
      <p class="d">Latar dan efek terkunci bisa dibuka dengan koin dari misi harian.</p>
      <div class="gal" id="galBg">${galleryHTML('bg')}</div>
      <div class="sec-t" style="margin:14px 2px 8px">EFEK</div>
      <div class="gal" id="galFx">${galleryHTML('fx')}</div>
      <div class="rng" style="margin-top:12px"><span>Redup</span><input type="range" id="sLight" min="0.4" max="1.8" step="0.05" value="${S.light}" aria-label="Cahaya"><span>Terang</span></div>
      <label class="fld" style="margin-top:6px">Sudut kamera<select id="sFrame"><option value="face">Wajah</option><option value="upper">Setengah badan</option><option value="full">Seluruh badan</option></select></label></div>
    <div class="card"><h3>${ic('hand', 18)}Gerak tubuh</h3>
      <div class="rng"><span>Tenang</span><input type="range" id="sMotion" min="0.3" max="1.5" step="0.05" value="${S.motion}" aria-label="Ekspresif"><span>Ekspresif</span></div>
      <div class="rng"><span>Mulut kecil</span><input type="range" id="sMouth" min="0.3" max="1" step="0.05" value="${S.mouth}" aria-label="Bukaan mulut saat bicara"><span>Mulut lebar</span></div>
      <div class="rng"><span>Lengan terbuka</span><input type="range" id="sArm" min="0.95" max="1.45" step="0.01" value="${S.arm}" aria-label="Posisi lengan"><span>Lengan rapat</span></div>
      <p class="note">Geser lengan kalau tangan menembus badan atau rok model.</p>
      <label class="chk"><input type="checkbox" id="sFollow" ${S.follow ? 'checked' : ''}> Mata dan kepala mengikuti kursor</label></div>
    ${vrm ? '' : `<div class="card"><h3>${ic('smile', 18)}Avatar 2D bawaan</h3><p class="d">Dipakai saat avatar 2D dipilih atau model 3D belum termuat.</p>
      <div class="fld">Warna rambut<div class="sw" id="swHair">${HAIRS.map((h, i) => `<button type="button" data-i2="${i}" style="background:${h[0]}" aria-pressed="${S.hair === i}" aria-label="Rambut ${i + 1}"></button>`).join('')}</div></div>
      <div class="fld">Warna mata<div class="sw" id="swEye">${EYES.map((c, i) => `<button type="button" data-i2="${i}" style="background:${c}" aria-pressed="${S.eye === i}" aria-label="Mata ${i + 1}"></button>`).join('')}</div></div>
      <label class="fld">Gaya rambut<select id="sStyle">${Object.entries(isBoy() ? BOY_STYLES : GIRL_STYLES).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label>
      <label class="fld">Aksesori<select id="sAcc"><option value="phones">Headphone</option><option value="ears">Telinga kucing</option><option value="ribbon">Pita</option><option value="star">Jepit bintang</option><option value="glasses">Kacamata</option><option value="none">Tanpa</option></select></label></div>`}
    <div class="card"><h3>${ic('moon', 18)}Batas sehat</h3>
      <label class="fld">Ingatkan istirahat setelah<select id="sBreak"><option value="0">Mati</option><option value="30">30 menit</option><option value="45">45 menit</option><option value="60">60 menit</option><option value="90">90 menit</option></select></label>
      <p class="note">${esc(S.name)} adalah AI. Untuk masalah berat, bicarakan juga dengan orang terdekat atau tenaga profesional.</p></div>
    <div class="card" id="faceCard">${faceCardHTML()}</div>`;
  });
  if (vrm) $('metaSlot').appendChild(metaBox());
  S.style = styleFor(S.gender, S.style);
  for (const [id, key] of [['sLang', 'lang'], ['sVoice', 'voice'], ['sFrame', 'frame'], ['sStyle', 'style'], ['sAcc', 'acc'], ['sBreak', 'breakMin']]) { const e = $(id); if (e) e.value = String(S[key]); }
}
function buyOrSelect(kind, id, btn) {
  const list = kind === 'bg' ? SCENES : FXS, it = list.find(x => x.id === id); if (!it) return;
  if (!ST.owned[kind].includes(id)) {
    if (ST.coins < it.price) { toast(`Koinmu kurang ${it.price - ST.coins}. Selesaikan misi harian untuk dapat koin.`, 'coin'); return; }
    if (!btn.dataset.armed) {
      qsa('.gi[data-armed]').forEach(b => { delete b.dataset.armed; b.classList.remove('confirm'); const l = b.querySelector('.gl'); if (l && b.dataset.orig) l.textContent = b.dataset.orig; });
      btn.dataset.armed = '1'; btn.classList.add('confirm'); const l = btn.querySelector('.gl'); btn.dataset.orig = l.textContent; l.textContent = `Beli ${it.price} koin?`;
      setTimeout(() => { if (btn.isConnected && btn.dataset.armed) { delete btn.dataset.armed; btn.classList.remove('confirm'); l.textContent = btn.dataset.orig; } }, 4000);
      return;
    }
    ST.owned[kind].push(id); ST.coins -= it.price; renderHeader(); persist();
    toast(`${it.name} terbuka!`, 'star', 'gold'); fxConfetti(50);
  }
  if (kind === 'bg') {
    if (id === 'custom' && !customBg) { $('bgFile').click(); return; }
    S.bg = id; drawBg();
  } else { S.fx = id; fxReset(); }
  saveSettings();
  $(kind === 'bg' ? 'galBg' : 'galFx').innerHTML = galleryHTML(kind);
}
async function setCustomBg(file) {
  if (!file || !/^image\//.test(file.type)) { toast('Pilih file gambar', 'x'); return; }
  if (file.size > 15 * 1024 * 1024) { toast('Gambar lebih dari 15 MB', 'x'); return; }
  const img = await blobImage(file); if (!img) { toast('Gambar tidak bisa dibaca', 'x'); return; }
  customBg = img; delete thumbCache.custom; await idbPut('bgimg', file);
  S.bg = 'custom'; saveSettings(); drawBg();
  const g = $('galBg'); if (g) g.innerHTML = galleryHTML('bg');
  toast('Latar diganti dengan gambarmu', 'image', 'ok');
}
function blobImage(blob) { return new Promise(res => { const url = URL.createObjectURL(blob); const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = url; }); }

function voiceCardHTML() {
  const dev = S.engine === 'device' || !AI.tts;
  const dv = devVoices(), picked = pickDevVoice();
  const tag = v => [vGender(v) === 'm' ? 'laki-laki' : vGender(v) === 'f' ? 'perempuan' : '', vNatural(v) ? 'natural' : ''].filter(Boolean).join(', ');
  return `<h3>${ic('volume', 18)}Suara</h3>
    <label class="chk"><input type="checkbox" id="sVoiceOn" ${S.voiceOn ? 'checked' : ''}> Bacakan balasan dengan suara</label>
    <div class="fld">Mesin suara<div class="chips" id="sEngine"><button type="button" data-en="claude" aria-pressed="${!dev}" ${AI.tts ? '' : 'disabled'}>Suara Claude</button><button type="button" data-en="device" aria-pressed="${dev}" ${WS.ok ? '' : 'disabled'}>Suara perangkat</button></div></div>
    ${!dev ? `<label class="fld">Karakter suara<select id="sVoice"><option value="airy">Ringan</option><option value="buttery">Hangat</option><option value="glassy">Jernih</option><option value="rounded">Lembut</option></select></label>
      <p class="note">Paling natural. Untuk bahasa Indonesia keempat suara bisa terdengar mirip; pilih Suara perangkat kalau ingin suara laki-laki atau perempuan yang jelas.</p>`
    : `<label class="fld">Suara<select id="sDevVoice">${dv.length ? dv.map(v => `<option value="${esc(v.voiceURI)}" ${picked && v.voiceURI === picked.voiceURI ? 'selected' : ''}>${esc(v.name)}${tag(v) ? ' · ' + tag(v) : ''}</option>`).join('') : '<option value="">Suara bawaan perangkat</option>'}</select></label>
      <div class="rng"><span>Nada rendah</span><input type="range" id="sPitch" min="0.6" max="1.4" step="0.02" value="${S.pitch}" aria-label="Nada suara"><span>Nada tinggi</span></div>
      <p class="note">${genderMismatch(picked) ? `Perangkat ini belum punya suara ${isBoy() ? 'laki-laki' : 'perempuan'} untuk bahasa ini, jadi nadanya disesuaikan otomatis. Microsoft Edge punya suara natural Ardi (laki-laki) dan Gadis (perempuan).` : 'Suara dari browser dan sistem operasimu. Yang bertanda "natural" terdengar paling alami.'}</p>`}
    <div class="rng" style="margin-top:6px"><span>Pelan</span><input type="range" id="sRate" min="0.7" max="1.5" step="0.05" value="${S.rate}" aria-label="Kecepatan bicara"><span>Cepat</span></div>
    <button class="btn sm" type="button" id="sVoiceTest" style="margin-top:6px">${ic('play', 16)}Coba suara</button>
    ${AI.tts ? '' : `<p class="note" style="margin-top:8px">Suara Claude tidak tersedia di tampilan ini (misalnya di Safari, Firefox, aplikasi ponsel, atau untuk pengguna di luar organisasimu), jadi suara perangkat yang dipakai.</p>`}`;
}
function renderVoiceCard() { const el = $('voiceCard'); if (!el) return; el.innerHTML = voiceCardHTML(); const sv = $('sVoice'); if (sv) sv.value = S.voice; }
function applyGender(g) {
  if (g !== 'laki') g = 'perempuan';
  if (S.gender === g) return;
  const old = S.gender; S.gender = g;
  if (!S.name || S.name === DEFAULT_NAMES[old]) S.name = DEFAULT_NAMES[g];
  S.style = styleFor(g, S.style);
  if (g === 'laki' && S.hair === 0) S.hair = 3;
  if (g === 'perempuan' && S.hair === 3) S.hair = 0;
  S.devVoice = '';
  saveSettings();
  if (S.avatar === 'bawaan') syncAvatar();
}
/* ---------- photo mode ---------- */
const photo = { base: null, blob: null, url: '' };
const slug = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'kokoro';
function svgImage(svg, w, h) {
  return new Promise(res => {
    const clone = svg.cloneNode(true); clone.setAttribute('width', w); clone.setAttribute('height', h);
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: 'image/svg+xml' }));
    const im = new Image(); im.onload = () => { res(im); URL.revokeObjectURL(url); }; im.onerror = () => res(null); im.src = url;
  });
}
async function captureStage() {
  const r = $('stage').getBoundingClientRect(), W = Math.round(r.width), H = Math.round(r.height), dpr = Math.min(2, devicePixelRatio || 1);
  const cv = document.createElement('canvas'); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  const c = cv.getContext('2d'); c.scale(dpr, dpr);
  drawScene(c, W, H, S.bg);
  if (vrm && renderer) { renderer.render(scene, camera); c.drawImage(renderer.domElement, 0, 0, W, H); }
  else {
    const a = $('av2d'), svg = a.querySelector('svg');
    if (svg) { const prev = a.style.transform; a.style.transform = 'translateX(-50%)'; const ar = a.getBoundingClientRect(); a.style.transform = prev; const im = await svgImage(svg, ar.width, ar.height); if (im) c.drawImage(im, ar.left - r.left, ar.top - r.top, ar.width, ar.height); }
  }
  if (fx.ctx && (fx.parts.length || fx.conf.length)) c.drawImage($('fxc'), 0, 0, W, H);
  return { cv, W, H, dpr };
}
function composePhoto() {
  const { cv, W, H, dpr } = photo.base;
  const out = document.createElement('canvas'); out.width = cv.width; out.height = cv.height;
  const c = out.getContext('2d'); c.drawImage(cv, 0, 0); c.scale(dpr, dpr);
  if ($('photoMark').checked) {
    const txt = `心 Kokoro.AI · ${S.name} · ${fmtDate(Date.now())}`;
    c.font = '700 15px "M PLUS Rounded 1c", Inter, sans-serif';
    const tw = c.measureText(txt).width, x = W - tw - 30, y = H - 46;
    c.fillStyle = '#0c0d26b8'; c.beginPath(); if (c.roundRect) c.roundRect(x - 12, y, tw + 24, 32, 12); else c.rect(x - 12, y, tw + 24, 32); c.fill();
    c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.fillText(txt, x, y + 16.5);
  }
  return new Promise(res => out.toBlob(b => res(b), 'image/png'));
}
async function showPhoto() {
  const b = await composePhoto();
  if (!b) { toast('Foto gagal dibuat', 'x'); return; }
  if (photo.url) URL.revokeObjectURL(photo.url);
  photo.blob = b; photo.url = URL.createObjectURL(b);
  $('photoImg').src = photo.url;
  $('photoSave').hidden = !AI.downloads;
  $('photoNote').hidden = !!AI.downloads;
  $('photoNote').textContent = 'Unduhan tidak tersedia di tampilan ini. Tekan lama atau klik kanan gambar untuk menyimpannya.';
  $('mPhoto').hidden = false;
}
function takePhoto() {
  closePops(); $('mPhoto').hidden = true;
  const pose = pick(['menyambut', 'semangat', 'melambai', 'miring_kepala', 'malu']);
  setEmotion(pose === 'malu' ? 'santai' : 'senang', 4000); playGesture(pose);
  toast('Siap-siap… cekrek!', 'camera');
  setTimeout(async () => { photo.base = await captureStage(); await showPhoto(); }, 1100);
}
async function savePhoto() {
  if (!AI.downloads || !photo.blob) return;
  try { await AI.downloads.save({ filename: `kokoro-${slug(S.name)}-${dayKey()}.png`, data: photo.blob }); toast('Foto tersimpan', 'download', 'ok'); }
  catch (e) {
    const c = e && e.code;
    if (c === 'declined') return;
    if (c === 'rate_limited') toast('Tunggu sebentar lalu coba lagi', 'x');
    else { $('photoSave').hidden = true; $('photoNote').hidden = false; toast('Unduhan tidak tersedia di sini', 'x'); }
  }
}

/* ---------- phone layout: one screen, floating chat, bottom sheets ---------- */
const MOB = matchMedia('(max-width: 760px)');
const isMob = () => MOB.matches;
// True when the stage is full height behind the floating chat (phone, chat tab, history closed, not live).
const mobChatView = () => isMob() && (document.body.dataset.tab || 'chat') === 'chat' && !document.body.classList.contains('hist') && !document.body.classList.contains('live') && !document.body.classList.contains('typing');
let mobLast = '';
function mobLayout() {
  const b = document.body;
  b.classList.toggle('mob', isMob());
  b.classList.toggle('sheet', isMob() && ((b.dataset.tab || 'chat') !== 'chat' || b.classList.contains('hist')));
  // Reframe the model when the visible stage changes shape (full, sheet, typing).
  const key = [isMob(), b.className, b.dataset.tab].join('|');
  if (key === mobLast) return; mobLast = key;
  const reframe = () => { resizeGL(); if (vrm && isMob()) frameCamera(b.classList.contains('sheet') || b.classList.contains('typing') ? 'face' : S.frame); };
  requestAnimationFrame(reframe);
  clearTimeout(mobLayout.t); mobLayout.t = setTimeout(reframe, 320); // again after the stage's height transition
}
function histLabel() {
  const n = chat.filter(m => m.r !== 'n').length;
  $('histTxt').textContent = n ? 'Riwayat · ' + n + ' pesan' : 'Riwayat';
}
function setHist(on) {
  document.body.classList.toggle('hist', on); mobLayout();
  if (on) requestAnimationFrame(scrollChat);
}
function cycleMode() {
  const keys = Object.keys(MODES), i = keys.indexOf(S.mode);
  S.mode = keys[(i + 1) % keys.length]; saveSettings(); renderModes();
  toast('Mode ' + MODES[S.mode].label, 'chat');
}

/* ---------- live mode & fullscreen ---------- */
let liveFs = false;
function setLive(on) {
  document.body.classList.toggle('live', on); closePops(); mobLayout();
  if (on) {
    const st = $('stage');
    if (st.requestFullscreen) st.requestFullscreen().then(() => { liveFs = true; }).catch(() => {});
    setTimeout(() => $('liveTxt').focus(), 60);
    toast('Mode live aktif · tekan Esc untuk keluar', 'sparkle');
  } else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
}
function toggleFull() {
  if (document.fullscreenElement) { document.exitFullscreen().catch(() => {}); return; }
  const st = $('stage');
  if (!st.requestFullscreen) { toast('Layar penuh tidak didukung di sini', 'x'); return; }
  st.requestFullscreen().catch(() => toast('Layar penuh tidak diizinkan di tampilan ini. Coba Mode live.', 'x'));
}
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && liveFs) { liveFs = false; if (document.body.classList.contains('live')) setLive(false); } });

/* ---------- stage dock ---------- */
function closePops() { ['popE', 'popG', 'popT'].forEach(id => { $(id).hidden = true; }); qsa('[data-pop]').forEach(b => b.setAttribute('aria-expanded', 'false')); }
const SUB_MODES = { kalimat: 'Per kalimat', penuh: 'Penuh', mati: 'Sembunyikan' };
function renderTextPop() {
  $('popTList').innerHTML = `<div class="poprow"><span>Subtitle</span>${Object.entries(SUB_MODES).map(([k, l]) => `<button type="button" data-subs="${k}" class="${S.subs === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    <div class="poprow"><span>Transkrip</span><button type="button" data-ts="1" class="${S.transcript ? 'on' : ''}">${S.transcript ? 'Tampil di panggung' : 'Tampilkan di panggung'}</button></div>`;
}
function updateMuteBtn() { $('btnMute').setAttribute('aria-pressed', String(!!S.voiceOn)); $('muteIc').innerHTML = ic(S.voiceOn ? 'volume' : 'mute'); }
const EXPR_BTNS = [['senang', 'Senang'], ['sedih', 'Sedih'], ['kaget', 'Kaget'], ['marah', 'Marah'], ['santai', 'Santai'], ['berpikir', 'Berpikir'], ['netral', 'Netral']];

/* ---------- onboarding ---------- */
let onb = 0;
function openOnboarding() { onb = 0; $('mOnb').hidden = false; onbRender(); }
function onbRender() {
  const steps = `<div class="steps">${[0, 1, 2].map(i => `<i class="${i <= onb ? 'on' : ''}"></i>`).join('')}</div>`;
  let body = '';
  if (onb === 0) body = `<div class="hero"><div class="oav">${avatar(avatar2dOpts({ expr: 'happy', id: 'o' }))}</div><div><h2 id="onbTitle">Selamat datang di Kokoro.AI</h2><p style="margin-top:8px">Teman AI yang bisa kamu ajak ngobrol, curhat, belajar, fokus, dan bermain, dengan wujud VTuber pilihanmu sendiri.</p></div></div>
    <label class="fld">Kamu mau dipanggil apa?<input type="text" id="oNick" maxlength="24" placeholder="mis. Krisna" value="${esc(S.nick)}"></label>`;
  else if (onb === 1) body = `<div><h2 id="onbTitle">Kenalan dengan karaktermu</h2><p style="margin-top:6px">Pilih jenis karakter, beri nama, lalu pilih kepribadiannya. Semua bisa diubah nanti di Studio.</p></div>
    <div class="gpick" id="oGender">${['perempuan', 'laki'].map(g => `<button type="button" data-gd="${g}" aria-pressed="${S.gender === g}"><span class="gav">${avatar({ gender: g, hair: HAIRS[g === 'laki' ? 3 : 0][0], hairDark: HAIRS[g === 'laki' ? 3 : 0][1], eye: EYES[0], style: g === 'laki' ? 'spiky' : 'long', acc: 'phones', expr: 'happy', id: 'g' + g })}</span><b>${g === 'laki' ? 'Laki-laki' : 'Perempuan'}</b></button>`).join('')}</div>
    <label class="fld">Nama karakter<input type="text" id="oName" maxlength="24" value="${esc(S.name)}"></label>
    <div class="presets" id="oPreset">${Object.entries(PRESETS).map(([k, p]) => `<button type="button" data-p="${k}" aria-pressed="${S.preset === k}"><b>${p.label}</b><small>${p.desc}</small></button>`).join('')}</div>`;
  else body = `<div><h2 id="onbTitle">Wujud 3D (opsional)</h2><p style="margin-top:6px">Punya model dari VRoid Studio? Unggah file .vrm dan karaktermu akan bergerak, berekspresi, dan bicara dengan wujud itu. Kalau belum, avatar 2D bawaan dipakai dulu.</p></div>
    <div class="card"><div class="mis">
      <div class="mi"><span class="ck" style="background:var(--pink);border-color:var(--pink)">${ic('chat', 14)}</span><span>Ngobrol santai, curhat, atau belajar, dengan suara dan bahasa tubuh</span><span></span></div>
      <div class="mi"><span class="ck" style="background:#e0a100;border-color:#e0a100">${ic('trophy', 14)}</span><span>Misi harian, level kedekatan, dan koin untuk membuka latar</span><span></span></div>
      <div class="mi"><span class="ck" style="background:var(--aqua);border-color:var(--aqua)">${ic('sparkle', 14)}</span><span>Kuis, fokus Pomodoro, latihan napas, tebak kata, dan jurnal</span><span></span></div></div></div>
    <button class="btn block" type="button" id="oUp">${ic('upload', 18)}${vrm ? 'Model sudah dimuat · ganti' : 'Unggah .vrm sekarang'}</button>`;
  const nav = `<div class="row end">${onb > 0 ? '<button class="btn ghost" type="button" id="oBack">Kembali</button>' : '<button class="btn ghost" type="button" id="oSkip">Lewati</button>'}<button class="btn pri" type="button" id="oNext">${onb < 2 ? 'Lanjut' : 'Mulai'}</button></div>`;
  $('onbBox').innerHTML = steps + body + nav;
  const f = $('onbBox').querySelector('input'); if (f) f.focus();
}
function onbCollect() {
  const n = $('oNick'); if (n) S.nick = n.value.trim().slice(0, 24);
  const m = $('oName'); if (m && m.value.trim()) S.name = m.value.trim().slice(0, 24);
}
function applyPreset(k) { const p = PRESETS[k]; if (!p) return; S.preset = k; Object.assign(S, p.v); }
function onbFinish() {
  onbCollect(); S.onboarded = true; saveSettings();
  $('mOnb').hidden = true; renderAll();
  const t = tpl('Hai {nick}! Aku {name}. Senang berkenalan. Mau mulai dengan check-in mood, atau langsung ngobrol?');
  addMsg({ r: 'a', t, e: 'senang', g: 'melambai' });
  setTimeout(() => say(t, 'senang', 'melambai'), 300);
}

/* ---------- wiring ---------- */
function wire() {
  // header & upload
  $('btnUpload').onclick = $('btnUpload2').onclick = () => $('file').click();
  $('file').addEventListener('change', e => { handleFile(e.target.files[0]); e.target.value = ''; });
  $('bgFile').addEventListener('change', e => { setCustomBg(e.target.files[0]); e.target.value = ''; });
  $('btnLive').onclick = () => setLive(true);
  $('liveExit').onclick = () => setLive(false);
  $('liveBar').addEventListener('submit', e => { e.preventDefault(); const v = $('liveTxt').value; $('liveTxt').value = ''; sendChat(v); });
  $('pill').onclick = () => { switchTab('act'); toast(`${titleFor(ST.level)} · ${ST.xp}/${needFor(ST.level)} XP ke level ${ST.level + 1}`, 'heart'); };

  // tabs
  qsa('.tabs button').forEach(b => b.addEventListener('click', () => switchTab(isMob() && b.dataset.t !== 'chat' && b.getAttribute('aria-selected') === 'true' ? 'chat' : b.dataset.t)));
  // phone layout controls
  MOB.addEventListener('change', mobLayout);
  $('histBtn').onclick = () => setHist(true);
  $('histClose').onclick = () => setHist(false);
  $('modeBtn').onclick = cycleMode;
  $('btnFace').onclick = faceToggle;
  $('camClose').onclick = faceStop;
  document.addEventListener('visibilitychange', () => { if (document.hidden && FT.on) faceStop(); });
  qsa('[data-closesheet]').forEach(b => { b.onclick = () => switchTab('chat'); });
  $('txt').addEventListener('focus', () => { if (isMob()) { document.body.classList.add('typing'); mobLayout(); } });
  $('txt').addEventListener('blur', () => { setTimeout(() => { if (document.activeElement !== $('txt')) { document.body.classList.remove('typing'); mobLayout(); } }, 120); });

  // stage
  const st = $('stage');
  st.addEventListener('pointermove', e => { const r = st.getBoundingClientRect(); ptr.x = (e.clientX - r.left) / r.width * 2 - 1; ptr.y = (e.clientY - r.top) / r.height * 2 - 1; });
  st.addEventListener('pointerleave', () => { ptr.x = 0; ptr.y = 0; });
  ['dragenter', 'dragover'].forEach(ev => st.addEventListener(ev, e => { e.preventDefault(); st.classList.add('over'); }));
  st.addEventListener('dragleave', e => { if (!st.contains(e.relatedTarget)) st.classList.remove('over'); });
  st.addEventListener('drop', e => { e.preventDefault(); st.classList.remove('over'); const f = e.dataTransfer.files[0]; if (!f) return; if (/^image\//.test(f.type)) setCustomBg(f); else handleFile(f); });
  $('popEList').innerHTML = EXPR_BTNS.map(([k, l]) => `<button type="button" data-e="${k}">${l}</button>`).join('') + `<button type="button" id="testTalk">Uji bicara</button>`;
  $('popGList').innerHTML = GEST_KEYS.map(k => `<button type="button" data-g="${k}">${GEST[k].label[0].toUpperCase() + GEST[k].label.slice(1)}</button>`).join('');
  renderTextPop();
  $('popT').addEventListener('click', e => {
    e.stopPropagation(); // the list is re-rendered below, so the outside-click check must not see this click
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.subs) { S.subs = b.dataset.subs; if (S.subs === 'mati') $('subtitle').style.display = 'none'; else if (speaking) renderSub(S.subs === 'penuh' ? sub.full : sub.lines[lip.li] || ''); }
    if (b.dataset.ts) { S.transcript = !S.transcript; renderTranscript(); }
    saveSettings(); renderTextPop();
  });
  $('plateStop').onclick = () => stopSpeech();
  $('dock').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.pop) { const p = $(b.dataset.pop), open = p.hidden; closePops(); if (open) { p.hidden = false; b.setAttribute('aria-expanded', 'true'); } return; }
    if (b.id === 'btnFrame') { const order = ['upper', 'full', 'face'], n = order[(order.indexOf(S.frame) + 1) % 3]; S.frame = n; saveSettings(); $('frameLbl').textContent = FRAMES[n]; frameCamera(n); const sf = $('sFrame'); if (sf) sf.value = n; if (!vrm) toast('Sudut kamera berlaku untuk model 3D', 'cube'); }
    if (b.id === 'btnPhoto') takePhoto();
    if (b.id === 'btnMute') { S.voiceOn = !S.voiceOn; saveSettings(); updateMuteBtn(); if (!S.voiceOn) stopSpeech(); const sv = $('sVoiceOn'); if (sv) sv.checked = S.voiceOn; toast(S.voiceOn ? 'Suara aktif' : 'Suara dimatikan', S.voiceOn ? 'volume' : 'mute'); }
    if (b.id === 'btnFull') toggleFull();
  });
  ['popE', 'popG'].forEach(id => $(id).addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.e) setEmotion(b.dataset.e);
    if (b.dataset.g) playGesture(b.dataset.g);
    if (b.id === 'testTalk') { const t = tpl('Halo {nick}! Aku {name}. Begini gerak bibir dan tanganku waktu bicara.'); say(t, 'senang', 'melambai'); }
  }));
  document.addEventListener('click', e => { if (!e.target.closest('.pop') && !e.target.closest('[data-pop]')) closePops(); });

  // chat
  $('modeSeg').addEventListener('click', e => { const b = e.target.closest('button[data-m]'); if (!b) return; S.mode = b.dataset.m; saveSettings(); renderModes(); toast('Mode ' + MODES[S.mode].label, 'chat'); });
  $('sug').addEventListener('click', e => { const b = e.target.closest('button'); if (b) sendChat(b.textContent); });
  $('form').addEventListener('submit', e => { e.preventDefault(); const v = $('txt').value; $('txt').value = ''; autosize(); sendChat(v); });
  $('txt').addEventListener('input', () => { autosize(); typingAt = tAcc; });
  $('txt').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('form').requestSubmit(); } });
  let newArmed = 0;
  $('btnNewChat').onclick = () => {
    if (Date.now() - newArmed < 4000) { chat = []; saveChat(); renderChat(); newArmed = 0; toast('Obrolan baru dimulai. Memori tetap tersimpan.', 'refresh'); return; }
    newArmed = Date.now(); toast('Klik sekali lagi untuk mengosongkan riwayat obrolan', 'refresh');
  };

  // activities
  $('actHome').addEventListener('click', e => {
    const m = e.target.closest('[data-mood]'); if (m) return checkin(m.dataset.mood);
    const a = e.target.closest('[data-act]'); if (a) openAct(a.dataset.act);
  });
  const av = $('actView');
  av.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-back')) return closeAct();
    const grp = b.parentElement && b.parentElement.id;
    if (grp === 'qLevel') { quiz.level = b.dataset.l; qsa('#qLevel button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); return; }
    if (b.id === 'qGo') { quiz.topic = $('qTopic').value.trim(); const mt = $('qMat'); quiz.material = mt ? mt.value.trim() : ''; if (!quiz.topic && !quiz.material) { toast('Isi topik atau tempel materi dulu', 'book'); $('qTopic').focus(); return; } return quizStart(); }
    if (b.dataset.o !== undefined) return quizPick(+b.dataset.o);
    if (b.id === 'qNext') return quizNext();
    if (b.id === 'qAgain') return quizStart();
    if (b.id === 'qNew') { quiz.st = 'setup'; quiz.topic = ''; quiz.material = ''; return quizView(); }
    if (grp === 'fWork' || grp === 'fRest') { focus[grp === 'fWork' ? 'work' : 'rest'] = +b.dataset.v; qsa('#' + grp + ' button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); return; }
    if (b.id === 'fGo') { focus.task = $('fTask').value.trim(); return focusBegin('work'); }
    if (b.id === 'fPause') { if (focus.paused) { focus.endAt = Date.now() + focus.remain; focus.paused = false; } else { focus.remain = focus.endAt - Date.now(); focus.paused = true; } focusView(); renderHud(); return; }
    if (b.id === 'fStop') return focusStop();
    if (b.id === 'fSkip') return focusBegin('work');
    if (grp === 'bPat') { breath.pat = b.dataset.v; qsa('#bPat button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); return; }
    if (grp === 'bMin') { breath.min = +b.dataset.v; qsa('#bMin button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); return; }
    if (b.id === 'bGo') { breath.voice = $('bVoice').checked; return breathStart(); }
    if (b.id === 'bStop') return breathStop(false);
    if (grp === 'gCat' || grp === 'gLevel') { guess[grp === 'gCat' ? 'cat' : 'level'] = b.dataset.v; qsa('#' + grp + ' button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); return; }
    if (b.id === 'gGo' || b.id === 'gAgain') return guessStart();
    if (b.id === 'gHint') { if (guess.shown < guess.clues.length) guess.shown++; playGesture('berpikir'); return guessView(); }
    if (b.id === 'gGive') { guess.st = 'done'; guess.won = false; say(`Jawabannya ${guess.ans}. Lain kali pasti bisa!`, 'santai', 'angkat_bahu'); return guessView(); }
  });
  av.addEventListener('submit', e => { if (e.target.id === 'gForm') { e.preventDefault(); guessTry($('gIn').value); } });

  // journal
  const jb = $('jurBody');
  jb.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'jAI') return journalAI(b);
    if (b.id === 'jSave') return journalSave();
    if (b.dataset.delj) { ST.journal = ST.journal.filter(j => j.id !== b.dataset.delj); persist(); return renderJournal(); }
    if (b.dataset.delr) { ST.reminders = ST.reminders.filter(r => r.id !== b.dataset.delr); persist(); return renderJournal(); }
    if (b.dataset.delm !== undefined) { ST.memory.splice(+b.dataset.delm, 1); persist(); return renderJournal(); }
    if (b.id === 'rAdd') {
      const text = $('rText').value.trim(), at = parseLocalTime($('rAt').value);
      if (!text) { toast('Tulis isi pengingat dulu', 'bell'); return $('rText').focus(); }
      if (!at || at <= Date.now()) { toast('Pilih waktu di masa depan', 'bell'); return; }
      $('rText').value = ''; addReminder(text, at, false); toast('Pengingat dibuat · ' + fmtDate(at, true), 'bell', 'ok'); return;
    }
    if (b.id === 'dChat') return armConfirm(b, 'Yakin? Klik lagi', () => { chat = []; saveChat(); renderChat(); toast('Riwayat obrolan dihapus', 'trash'); });
    if (b.id === 'dMem') return armConfirm(b, 'Yakin? Klik lagi', () => { ST.memory = []; persist(); renderJournal(); toast('Memori dihapus', 'trash'); });
    if (b.id === 'dReset') return armConfirm(b, 'Yakin? Klik lagi', () => {
      Object.assign(ST, { xp: 0, level: 1, coins: 60, streak: 0, lastDay: null, owned: { bg: FREE_BG.slice(), fx: FREE_FX.slice() }, day: null, totals: freshState().totals });
      if (!FREE_BG.includes(S.bg)) S.bg = 'malam'; if (!FREE_FX.includes(S.fx)) S.fx = 'none';
      ensureDay(); saveSettings(); renderAll(); toast('Progres diatur ulang', 'refresh');
    });
  });
  jb.addEventListener('submit', e => {
    if (e.target.id !== 'memForm') return;
    e.preventDefault(); const v = $('memIn').value.trim(); if (!v) return;
    ST.memory.push(v.slice(0, 160)); ST.memory = ST.memory.slice(-40); $('memIn').value = ''; persist(); renderJournal();
  });

  // studio
  const sb = $('studioBody');
  sb.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'stUp') return $('file').click();
    if (b.dataset.gd) { applyGender(b.dataset.gd); renderHeader(); renderModes(); renderChat(); renderStudio(); draw2d(); toast(isBoy() ? 'Karakter laki-laki' : 'Karakter perempuan', 'user'); return; }
    if (b.dataset.en) { S.engine = b.dataset.en; saveSettings(); renderVoiceCard(); return; }
    if (b.id === 'stRm') return removeModel();
    if (b.id === 'sFace') return faceToggle();
    if (b.dataset.av) return setAvatar(b.dataset.av);
    if (b.dataset.p) { applyPreset(b.dataset.p); saveSettings(); qsa('#sPreset button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); qsa('#sliders input').forEach(i => { i.value = S[i.dataset.k]; }); return; }
    if (b.id === 'sVoiceTest') { const t = tpl('Halo {nick}, ini suaraku. Enak didengar?'); say(t, 'senang', 'miring_kepala'); return; }
    if (b.dataset.bg) return buyOrSelect('bg', b.dataset.bg, b);
    if (b.dataset.fx) return buyOrSelect('fx', b.dataset.fx, b);
    if (b.dataset.i2 !== undefined) { const key = b.parentElement.id === 'swHair' ? 'hair' : 'eye'; S[key] = +b.dataset.i2; saveSettings(); qsa('#' + b.parentElement.id + ' button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); draw2d(); }
  });
  sb.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset.k) { S[t.dataset.k] = +t.value; S.preset = 'custom'; qsa('#sPreset button').forEach(x => x.setAttribute('aria-pressed', 'false')); }
    else if (t.id === 'sRate') S.rate = +t.value;
    else if (t.id === 'sLight') { S.light = +t.value; if (dirLight) { dirLight.intensity = 2.2 * S.light; ambLight.intensity = 0.25 * S.light; } }
    else if (t.id === 'sMotion') S.motion = +t.value;
    else if (t.id === 'sPitch') S.pitch = +t.value;
    else if (t.id === 'sMouth') S.mouth = +t.value;
    else if (t.id === 'sArm') S.arm = +t.value;
    else if (t.id === 'sName') { if (t.value.trim()) { S.name = t.value.trim().slice(0, 24); renderHeader(); } }
    else if (t.id === 'sNick') S.nick = t.value.trim().slice(0, 24);
    else return;
    clearTimeout(sb._t); sb._t = setTimeout(saveSettings, 400);
  });
  sb.addEventListener('change', e => {
    const t = e.target;
    if (t.id === 'sName' || t.id === 'sNick') { saveSettings(); renderModes(); renderActHome(); renderJournal(); return; }
    const map = { sLang: 'lang', sVoice: 'voice', sFrame: 'frame', sStyle: 'style', sAcc: 'acc', sBreak: 'breakMin' };
    if (map[t.id]) { S[map[t.id]] = t.id === 'sBreak' ? +t.value : t.value; }
    else if (t.id === 'sVoiceOn') { S.voiceOn = t.checked; updateMuteBtn(); if (!S.voiceOn) stopSpeech(); }
    else if (t.id === 'sFollow') S.follow = t.checked;
    else if (t.id === 'sCamPrev') { FT.preview = t.checked; $('camPrev').hidden = !(FT.on && FT.preview); return; }
    else if (t.id === 'sDevVoice') { S.devVoice = t.value; saveSettings(); renderVoiceCard(); return; }
    else return;
    saveSettings();
    if (t.id === 'sFrame') { $('frameLbl').textContent = FRAMES[S.frame]; frameCamera(S.frame); }
    if (t.id === 'sStyle' || t.id === 'sAcc') draw2d();
  });

  // photo modal
  qsa('[data-close]').forEach(b => b.addEventListener('click', () => { $(b.dataset.close).hidden = true; }));
  $('photoMark').addEventListener('change', () => { S.mark = $('photoMark').checked; saveSettings(); if (photo.base) showPhoto(); });
  $('photoRetake').onclick = takePhoto;
  $('photoSave').onclick = savePhoto;
  $('mPhoto').addEventListener('click', e => { if (e.target.id === 'mPhoto') $('mPhoto').hidden = true; });

  // onboarding
  $('onbBox').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.p) { onbCollect(); applyPreset(b.dataset.p); onbRender(); return; }
    if (b.dataset.gd) { onbCollect(); applyGender(b.dataset.gd); draw2d(); onbRender(); return; }
    if (b.id === 'oNext') { onbCollect(); if (onb < 2) { onb++; onbRender(); } else onbFinish(); return; }
    if (b.id === 'oBack') { onbCollect(); onb = Math.max(0, onb - 1); onbRender(); return; }
    if (b.id === 'oSkip') return onbFinish();
    if (b.id === 'oUp') $('file').click();
  });
  $('onbBox').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); $('oNext').click(); } });

  // keyboard
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (!$('mPhoto').hidden) { e.preventDefault(); $('mPhoto').hidden = true; return; }
      if (!$('popE').hidden || !$('popG').hidden || !$('popT').hidden) { e.preventDefault(); closePops(); return; }
      if (isMob() && document.body.classList.contains('hist')) { e.preventDefault(); setHist(false); return; }
      if (isMob() && document.body.dataset.tab && document.body.dataset.tab !== 'chat') { e.preventDefault(); switchTab('chat'); return; }
      if (document.body.classList.contains('live')) { e.preventDefault(); setLive(false); return; }
    }
    if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && $('mOnb').hidden) { e.preventDefault(); switchTab('chat'); $('txt').focus(); }
  });
}
/* ---------- boot ---------- */
function renderAll() {
  renderHeader(); renderModes(); renderChat(); renderActHome(); renderJournal(); renderStudio();
  drawBg(); fxReset(); updateMuteBtn();
  $('frameLbl').textContent = FRAMES[S.frame] || FRAMES.upper;
  $('photoMark').checked = !!S.mark;
  if (!vrm) draw2d();
}
function greet() {
  const last = LS.get('lastSeen', 0); LS.set('lastSeen', Date.now());
  if (Date.now() - last < 30 * 60000) return;
  const t = line('hello');
  setTimeout(() => { setEmotion('senang', 4000); playGesture('melambai'); speak(t, 'senang', { silent: true }); }, 800);
}
function setupDictation(d) {
  const mic = $('mic'); mic.hidden = false; let base = '';
  d.onPartial(({ text }) => { $('txt').value = (base + ' ' + text).trim(); autosize(); typingAt = tAcc; });
  d.onFinal(({ text }) => { base = (base + ' ' + text).trim(); $('txt').value = base; autosize(); });
  d.onState(({ state }) => { const on = state === 'listening'; mic.setAttribute('aria-pressed', String(on)); if (!on && base) { const v = base; base = ''; $('txt').value = ''; autosize(); sendChat(v); } });
  mic.onclick = () => {
    if (mic.getAttribute('aria-pressed') === 'true') { d.stop().catch(() => {}); return; }
    base = $('txt').value.trim();
    d.start().catch(err => { if (err && err.code === 'not_granted') mic.hidden = true; });
  };
}
function connectCaps() {
  let tries = 0;
  (function wait() {
    if (window.claude && window.claude.use) setupCaps();
    else if (++tries < 40) setTimeout(wait, 100);
  })();
}
function setupCaps() {
  const use = n => window.claude.use(n).catch(() => null);
  use('sample').then(s => { AI.sample = s; });
  use('tts').then(t => {
    AI.tts = t; renderStudio();
    if (!t) return;
    const lineNo = (line, id) => (id && /^l\d+$/.test(id) ? +id.slice(1) : line);
    t.onState(({ state, reason }) => {
      if (lip.engine !== 'claude') return;
      if (state === 'speaking') { setSpeaking(true); if (!lip.active) lipLineStart(0); }
      else if (state === 'paused') setSpeaking(false);
      else if (state === 'idle' && reason !== 'replaced') { setSpeaking(false); lipStop(); subEnd(); if (reason === 'not_granted') { voiceBlocked = true; S.voiceOn = false; saveSettings(); updateMuteBtn(); } }
    });
    if (t.onLine) t.onLine(({ line, id }) => { if (lip.engine === 'claude') lipLineStart(lineNo(line, id)); });
    if (t.onPosition) t.onPosition(({ ms, line, id }) => { if (lip.engine === 'claude' && speaking) lipSyncMs(lineNo(line, id), ms); });
  });
  use('dictation').then(d => { AI.dict = d; if (d) setupDictation(d); });
  use('downloads').then(d => { AI.downloads = d; });
  Promise.all([use('db'), use('user')]).then(([db, user]) => initSync(db, user));
}
async function boot() {
  fillIcons(); ensureDay(); wire(); document.body.dataset.tab = 'chat'; renderAll(); mobLayout();
  new ResizeObserver(() => { drawBg(); fxResize(); resizeGL(); }).observe($('stage'));
  requestAnimationFrame(t => { lastFrame = t; requestAnimationFrame(frame); });
  connectCaps();
  if (!S.onboarded) openOnboarding(); else greet();
  const bgBlob = await idbGet('bgimg');
  if (bgBlob) { customBg = await blobImage(bgBlob); if (S.bg === 'custom') drawBg(); const g = $('galBg'); if (g) g.innerHTML = galleryHTML('bg'); }
  let m = await idbGet('vrm');
  if (!m) { m = await idbGet('vrm', 'kawan'); if (m && m.buf) await idbPut('vrm', m); }
  hasCustom = !!(m && m.buf);
  // Users who uploaded a model before built-in avatars existed keep seeing their own model.
  if (hasCustom && !LS.get('settings', {}).avatar) { S.avatar = 'custom'; saveSettings(); }
  syncAvatar();
}
boot();
