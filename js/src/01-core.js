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
