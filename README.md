# Kokoro.AI 心

An AI companion ("personal buddy") for the web with VTuber-style avatars. Chat with a character that talks back with voice, lip-sync, facial expressions and natural body language, and customize it like a VTuber: your own VRM/VRoid model, a 2D fallback avatar, scenes, effects, personality and voice.

## Features

- **Built-in 3D avatars**: Irelin (female) and Krisna (male) chibi models. The model follows the selected character gender.
- **Your own 3D avatar (VRM 0.x and 1.0)**: upload any `.vrm` exported from VRoid Studio or UniVRM. Includes automatic framing (works for chibi models), a procedural layered body pose (idle, listening, thinking, talking, gestures), and blinking, gaze and expression blending.
- **2D fallback avatar**: girl and boy characters with several hair styles, eye colors and accessories.
- **Chat**: streamed AI replies with a persona (name, nickname, preset, personality sliders), modes (santai / curhat / belajar), message queueing, and a hidden `@@META` channel the model uses to pick emotions and gestures, remember facts and set reminders.
- **Voice and lip-sync**: Claude voices when available, with the device Web Speech voice (male/female, pitch) as a fallback. Text-driven visemes are re-synced to playback position, and mouth opening is capped and adjustable.
- **Subtitles and transcript**: subtitles per sentence, full, or hidden, plus an on-stage transcript.
- **Activities**: mood check-in, quiz, guess-the-word, Pomodoro focus, guided breathing, journal with an AI draft, reminders and memory.
- **Progression**: XP, levels, streaks, coins and daily missions. Coins unlock scenes and items in the Studio.
- **Face tracking (webcam)**: MediaPipe Face Landmarker mirrors your head turn, nod and tilt, per-eye blinks, mouth and smile/brow cues onto the avatar. It runs fully in the browser; video never leaves the device.
- **Phone layout**: one screen with no page scroll. Floating chat over the stage, tool rail, and bottom sheets for activities, journal, studio and chat history.
- **Photo mode, live mode and fullscreen**: live mode gives a clean stage for streaming or recording.
- **Indonesian UI** with light and dark themes and a responsive layout down to phones.

## How it runs

Kokoro.AI is a static page (no build framework, no backend) designed to run as a **Claude artifact**. It uses the artifact runtime (`window.claude`) for:

| Capability | Used for |
|---|---|
| `sample` | AI replies, on the viewer's own Claude account |
| `tts` | Claude voices |
| `dictation` | voice input |
| `db` + `user` | private per-user sync of progress, journal and settings |
| `downloads` | saving photos |

Each viewer uses their own Claude account, so no API key is stored anywhere in this repo. Outside that runtime (for example opened from a plain web server), the app still loads: it falls back to local replies, the device voice and `localStorage`/IndexedDB persistence.

Libraries are loaded from jsDelivr through an import map: `three@0.186.1` and `@pixiv/three-vrm@3.5.5`. Face tracking lazy-loads `@mediapipe/tasks-vision@1.2.3` from jsDelivr and the `face_landmarker.task` model from Google's MediaPipe model storage only when the user turns the camera on.

### Face tracking and hosting

The Claude artifact preview blocks the camera, so face tracking only works on a self-hosted copy served over HTTPS (for example Vercel). The browser asks for camera permission; the stream stops when the user turns it off or leaves the tab.

> To host this as a standalone public site with real AI replies, put a small server-side proxy in front of the model API and keep the API key on the server. Never ship a key in client code.

## Project layout

```
index.html        page shell, import map
css/app.css       styles (design tokens, light/dark, responsive)
js/src/*.js       source modules, concatenated in order
js/app.js         built bundle loaded by index.html
build.sh          builds js/app.js and a local test page
dev/mock.js       mock of window.claude for local testing
thumb.png         artifact thumbnail
assets/models/    built-in avatars, not committed (see below)
```

## Development

```sh
./build.sh                      # concatenates js/src/0*.js into js/app.js and runs node --check
python3 -m http.server 8000     # then open http://localhost:8000/
```

`build.sh` also writes `test.html` and `js/app.test.js` (git-ignored). They use `dev/mock.js` and a local `node_modules` copy of three and three-vrm (`npm i three@0.186.1 @pixiv/three-vrm@3.5.5`) for offline testing.

Edit files in `js/src/`, not `js/app.js`.

## VRM models

The built-in avatars Irelin and Krisna are **not** in this repository: their VRM license is "OnlyAuthor" with redistribution prohibited. In the Claude artifact they are served as private artifact assets (`/_blob/...`). For a self-hosted copy, put the files at `assets/models/irelin.vrm` and `assets/models/krisna.vrm` (git-ignored). Without them the app falls back to the 2D avatar.

Apart from those, users can upload their own `.vrm` at runtime. The file is stored only in that browser's IndexedDB. Respect each model's license (the VRM meta shows it in the app). Do not commit models whose license forbids redistribution.
