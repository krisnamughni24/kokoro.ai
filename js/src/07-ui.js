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
