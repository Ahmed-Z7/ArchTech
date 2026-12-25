# ArchTech

Hold the building in your hands. ArchTech shows a building as a 3D hologram that you turn, slice and pull apart with hand gestures and an ordinary webcam.

Project owner: Malak Mohamed

The site is in Egyptian Arabic and English. The button at the top of every page switches between them.

## Run it

You need [Node.js](https://nodejs.org) 20.9 or newer.

```bash
cd frontend
npm ci
npm run build
npm start
```

Open http://localhost:3000. For development, use `npm run dev` instead of the last two commands.

Hand control works at this point. The browser tracks your hands by itself, and the picture never leaves the page. No camera? Choose **Demo hand**.

## The Python engine (optional)

The same tracking, running in Python 3.10 or newer:

```bash
cd backend
python -m venv venv
venv\Scripts\activate        # macOS and Linux: source venv/bin/activate
pip install -r requirements.txt
python gesture_server.py
```

Then choose **Python** in the hand control panel. If the server does not answer, the site switches to the browser engine and says so.

| Variable | What it does | Default |
| --- | --- | --- |
| `ARCHTECH_SOURCE` | Camera number, or the path of a video file | `0` |
| `ARCHTECH_ORIGINS` | Sites allowed to read the hand data, separated by commas | localhost:3000 and archtech-eg.vercel.app |

## Pages

| Page | What it is for |
| --- | --- |
| `/onboarding` | The story. Every opening of the site starts here, whichever page was opened |
| `/` | Landing page, once the story is finished or skipped |
| `/workspace` | The 3D model and hand control |
| `/projects` | Sample buildings and your uploads |
| `/explorer` | Building, floor, apartment, room |
| `/blueprints-2d-3d` | The plan and the model side by side |
| `/collaboration` | Notes, clash check and sign-off |
| `/analytics` | Quantities, progress, programme and steel cutting |
| `/gesture-lab` | Live tracking view, tuning and a drill |
| `/guide` | Lessons for students and every gesture |
| `/settings` | Engine, theme, units, stored data |
| `/brand` | Logo, colours and type |

## Gestures

| Hand | Action |
| --- | --- |
| Open palm, move | Turn the model |
| Pinch, raise or lower | Zoom |
| Fist, raise or lower | Pull the floors apart |
| Two fingers, raise or lower | Slice |
| Point and hold | Press what you point at |
| Four fingers | Walk through every floor |
| Three fingers | Back to the start view |
| Pinch with both hands | Zoom by stretching |
| Open palm plus a count of 1 to 4 | Go to that floor |
| Both palms open | Reset and stop the camera |

A gesture counts after 6 matching frames, and only one command is live at a time, so zoom and turn cannot fight. Change both numbers in the gesture lab.

## Good to know

- Uploads (`.glb`, `.gltf`, `.obj`, up to 150 MB), notes and settings are kept in this browser. They are not shared between computers.
- Quantities are measured from the sample models. Steel ratios are typical planning values. Do not build from them.
- Browsers open the camera only on `localhost` or `https`.
- The Iron Man 3 scene plays from YouTube, so it needs internet.
- Sounds are generated in the browser (`frontend/lib/sound.ts`). The speaker button at the top turns them off.
- Text lives next to its translation as `tr('English', 'عربي')`. Change both when you edit one.

## Check the code

```bash
cd frontend
npm run typecheck
npm test
```

## Credits

- `frontend/public/models/house.glb`: by local.yany, CC BY.
- Hand tracking: Google MediaPipe. Typefaces: Archivo and Alexandria, SIL Open Font License.
- `reference/hand_gesture_ar.py` is the original gesture script. Its authors are named at the top of the file.
