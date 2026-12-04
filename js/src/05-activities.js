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
