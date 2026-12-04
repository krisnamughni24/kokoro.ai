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
