#!/bin/sh
# Concatenate module parts into one ES module and make a local test page with a mocked window.claude.
set -e
cd "$(dirname "$0")"
cat js/src/0*.js > js/app.js
python3 - <<'PY'
s = open('index.html').read()
s = s.replace("https://cdn.jsdelivr.net/npm/three@0.186.1/", "/node_modules/three/").replace("https://cdn.jsdelivr.net/npm/@pixiv/three-vrm@3.5.5/", "/node_modules/@pixiv/three-vrm/")
s = s.replace('<script type="module" src="js/app.js"></script>', '<script src="dev/mock.js"></script>\n<script type="module" src="js/app.js"></script>')
open('test.html', 'w').write(s)
PY
cp js/app.js js/app.test.js && echo 'window.__k = { focus, breath, quiz, guess, get ST() { return ST; }, S, get chat() { return chat; }, setLive, frameCamera, get vrm() { return vrm; }, playGesture, setEmotion, get ex() { return ex; }, lip, sub, speak, get speaking() { return speaking; }, FT, get cur() { return cur; } };' >> js/app.test.js
sed -i 's#src="js/app.js"#src="js/app.test.js"#' test.html
cp js/app.js /tmp/app_check.mjs && node --check /tmp/app_check.mjs && echo "build ok: $(wc -l < js/app.js) lines"
