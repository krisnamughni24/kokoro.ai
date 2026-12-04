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
