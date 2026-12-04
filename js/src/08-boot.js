/* ---------- boot ---------- */
function renderAll() {
  renderHeader(); renderModes(); renderChat(); renderActHome(); renderJournal(); renderStudio();
  drawBg(); fxReset(); updateMuteBtn();
  $('frameLbl').textContent = FRAMES[S.frame] || FRAMES.upper;
  $('photoMark').checked = !!S.mark;
  if (!vrm) draw2d();
}
function greet() {
  const last = LS.get('lastSeen', 0); LS.set('lastSeen', Date.now());
  if (Date.now() - last < 30 * 60000) return;
  const t = line('hello');
  setTimeout(() => { setEmotion('senang', 4000); playGesture('melambai'); speak(t, 'senang', { silent: true }); }, 800);
}
function setupDictation(d) {
  const mic = $('mic'); mic.hidden = false; let base = '';
  d.onPartial(({ text }) => { $('txt').value = (base + ' ' + text).trim(); autosize(); typingAt = tAcc; });
  d.onFinal(({ text }) => { base = (base + ' ' + text).trim(); $('txt').value = base; autosize(); });
  d.onState(({ state }) => { const on = state === 'listening'; mic.setAttribute('aria-pressed', String(on)); if (!on && base) { const v = base; base = ''; $('txt').value = ''; autosize(); sendChat(v); } });
  mic.onclick = () => {
    if (mic.getAttribute('aria-pressed') === 'true') { d.stop().catch(() => {}); return; }
    base = $('txt').value.trim();
    d.start().catch(err => { if (err && err.code === 'not_granted') mic.hidden = true; });
  };
}
function connectCaps() {
  let tries = 0;
  (function wait() {
    if (window.claude && window.claude.use) setupCaps();
    else if (++tries < 40) setTimeout(wait, 100);
  })();
}
function setupCaps() {
  const use = n => window.claude.use(n).catch(() => null);
  use('sample').then(s => { AI.sample = s; });
  use('tts').then(t => {
    AI.tts = t; renderStudio();
    if (!t) return;
    const lineNo = (line, id) => (id && /^l\d+$/.test(id) ? +id.slice(1) : line);
    t.onState(({ state, reason }) => {
      if (lip.engine !== 'claude') return;
      if (state === 'speaking') { setSpeaking(true); if (!lip.active) lipLineStart(0); }
      else if (state === 'paused') setSpeaking(false);
      else if (state === 'idle' && reason !== 'replaced') { setSpeaking(false); lipStop(); subEnd(); if (reason === 'not_granted') { voiceBlocked = true; S.voiceOn = false; saveSettings(); updateMuteBtn(); } }
    });
    if (t.onLine) t.onLine(({ line, id }) => { if (lip.engine === 'claude') lipLineStart(lineNo(line, id)); });
    if (t.onPosition) t.onPosition(({ ms, line, id }) => { if (lip.engine === 'claude' && speaking) lipSyncMs(lineNo(line, id), ms); });
  });
  use('dictation').then(d => { AI.dict = d; if (d) setupDictation(d); });
  use('downloads').then(d => { AI.downloads = d; });
  Promise.all([use('db'), use('user')]).then(([db, user]) => initSync(db, user));
}
async function boot() {
  fillIcons(); ensureDay(); wire(); document.body.dataset.tab = 'chat'; renderAll(); mobLayout();
  new ResizeObserver(() => { drawBg(); fxResize(); resizeGL(); }).observe($('stage'));
  requestAnimationFrame(t => { lastFrame = t; requestAnimationFrame(frame); });
  connectCaps();
  if (!S.onboarded) openOnboarding(); else greet();
  const bgBlob = await idbGet('bgimg');
  if (bgBlob) { customBg = await blobImage(bgBlob); if (S.bg === 'custom') drawBg(); const g = $('galBg'); if (g) g.innerHTML = galleryHTML('bg'); }
  let m = await idbGet('vrm');
  if (!m) { m = await idbGet('vrm', 'kawan'); if (m && m.buf) await idbPut('vrm', m); }
  hasCustom = !!(m && m.buf);
  // Users who uploaded a model before built-in avatars existed keep seeing their own model.
  if (hasCustom && !LS.get('settings', {}).avatar) { S.avatar = 'custom'; saveSettings(); }
  syncAvatar();
}
boot();
