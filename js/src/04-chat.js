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
