// Test-only mock of the artifact runtime (window.claude). Not published.
(function () {
  const M = window.__mock = { prompts: [], saved: null, db: {}, ttsLog: [] };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const pad = n => String(n).padStart(2, '0');
  async function sample(input, opts = {}) {
    const p = typeof input === 'string' ? input : JSON.stringify(input);
    M.prompts.push(p.slice(0, 200));
    await wait(300);
    if (p.includes('kuis pilihan ganda')) return { text: JSON.stringify({ judul: 'Statistika dasar', soal: [
      { q: 'Nilai tengah data terurut disebut…', a: ['Modus', 'Median', 'Mean', 'Kuartil'], benar: 1, jelas: 'Median membagi data terurut menjadi dua bagian sama besar.' },
      { q: 'Ukuran yang paling tahan pencilan adalah…', a: ['Mean', 'Rentang', 'Median', 'Varians'], benar: 2, jelas: 'Median tidak terpengaruh nilai ekstrem.' },
      { q: 'Akar dari varians disebut…', a: ['Simpangan baku', 'Modus', 'Rentang', 'Kuartil'], benar: 0, jelas: 'Simpangan baku adalah akar kuadrat varians.' },
      { q: 'Nilai yang paling sering muncul adalah…', a: ['Mean', 'Median', 'Persentil', 'Modus'], benar: 3, jelas: 'Modus = frekuensi tertinggi.' },
      { q: 'Rata-rata hitung disebut juga…', a: ['Mean', 'Median', 'Modus', 'Range'], benar: 0, jelas: 'Mean adalah jumlah data dibagi banyaknya data.' }] }) };
    if (p.includes('permainan tebak kata')) return { text: '{"jawaban":"kopi","kategori":"Makanan","petunjuk":["Aku sering menemani lembur.","Aku bisa disajikan panas atau dingin.","Bijiku disangrai.","Aceh Gayo dan Toraja terkenal karena aku.","Minuman berkafein berwarna hitam."],"alternatif":["coffee"]}' };
    if (p.includes('draf jurnal')) return { text: 'Hari ini aku belajar statistika dan menyelesaikan satu sesi fokus. Rasanya capek tapi puas. Besok aku ingin mengulang materi median.' };
    let reply = 'Wah, menarik! Ceritakan lebih banyak dong, aku penasaran.', meta = { emosi: 'senang', gestur: 'mengangguk', ingat: '', pengingat: null };
    const userMsg = (p.match(/Pesan baru dari [^:]*: """([\s\S]*?)"""/) || [])[1] || '';
    if (/ingatkan/i.test(userMsg)) { const d = new Date(Date.now() + 120000); meta.pengingat = { teks: 'Rapat kelompok', waktu: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}` }; reply = 'Siap, pengingat rapat kelompok sudah kubuat ya.'; meta.gestur = 'semangat'; }
    if (/Check-in mood/.test(p)) { reply = 'Terima kasih sudah check-in. Capek itu wajar, istirahat sebentar yuk.'; meta = { emosi: 'sedih', gestur: 'tangan_di_dada', ingat: 'sedang sibuk kuliah', pengingat: null }; }
    const full = reply + '\n@@META ' + JSON.stringify(meta);
    if (opts.onText) { opts.onText({ text: 'Thinking...', delta: '' }); await wait(150); for (let i = 8; i <= full.length; i += 8) { opts.onText({ text: full.slice(0, i), delta: '' }); await wait(25); } }
    return { text: full, truncated: false };
  }
  sample.json = async () => ({}); sample.limits = async () => ({ images: false });
  let stateCb = null, lineCb = null, posCb = null, act = false, gen = 0;
  const tts = {
    async speak(what, opts = {}) {
      const my = ++gen; const lines = Array.isArray(what) ? what : [{ text: String(what) }];
      M.ttsLog.push(lines.map(l => l.text).join(' ').slice(0, 60)); M.ttsOpts = opts; M.ttsLines = lines.length;
      act = true; stateCb && stateCb({ state: 'starting' }); await wait(120); if (my !== gen) throw { code: 'stopped', reason: 'replaced' };
      stateCb && stateCb({ state: 'speaking' });
      for (let i = 0; i < lines.length; i++) {
        lineCb && lineCb({ line: i, id: lines[i].id });
        const dur = Math.max(400, lines[i].text.length * 55);
        for (let ms = 0; ms < dur; ms += 100) { if (my !== gen) throw { code: 'stopped', reason: 'replaced' }; posCb && posCb({ ms, line: i, id: lines[i].id }); await wait(100); }
      }
      if (my !== gen) throw { code: 'stopped', reason: 'replaced' };
      act = false; stateCb && stateCb({ state: 'idle', reason: 'completed' }); return { playedMs: 1000 };
    },
    onState(cb) { stateCb = cb; return () => {}; }, onLine(cb) { lineCb = cb; return () => {}; }, onPosition(cb) { posCb = cb; return () => {}; },
    async stop() { gen++; act = false; stateCb && stateCb({ state: 'idle', reason: 'stopped' }); }, active() { return act; }, setRate() {}
  };
  const docRef = path => ({ id: path.split('/').pop(), path, async get() { const d = M.db[path]; return { id: path, exists: !!d, data: () => d && JSON.parse(JSON.stringify(d)), metadata: { fromCache: false, hasPendingWrites: false } }; }, async set(d) { await wait(50); M.db[path] = JSON.parse(JSON.stringify(d)); } });
  const db = { doc: docRef, collection: p => ({ path: p, doc: id => docRef(p + '/' + id) }) };
  const caps = { sample, tts, dictation: null, downloads: { async save(r) { M.saved = r.filename; return { status: 'saved' }; } }, db, user: { id: async () => 'u_test' } };
  window.claude = { use: async n => (n in caps ? caps[n] : null) };
})();
