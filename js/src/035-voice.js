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
