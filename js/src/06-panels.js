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
    <div class="card"><h3>${ic('camera', 18)}Ikuti wajah (webcam)</h3><p class="note">Pratinjau artifact memblokir kamera, jadi pelacakan wajah belum bisa berjalan di sini. Fitur ini butuh versi Kokoro.AI yang di-deploy sendiri, misalnya di Vercel dengan MediaPipe.</p></div>`;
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
