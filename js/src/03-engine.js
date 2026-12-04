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
