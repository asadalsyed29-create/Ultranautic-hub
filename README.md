# UltraNautic Hub

Free apps and games, no paywalls. Download the hub and every app inside it plays, even offline.

Open it: https://asadalsyed29-create.github.io/Ultranautic-hub/

- `index.html`, `manifest.webmanifest`, `sw.js`, `icons/`: the hub (the one app you download)
- `nautic/`: Nautic Editor (video, drawing and photo editor). Edit `nautic/src/`, then run `sh nautic/build.sh`.
- `music/`: Nautic Music (music maker: 500 instrument sounds in 20 kinds, drums, piano roll, audio cutting, WAV export). Edit `music/src/`, then run `sh music/build.sh`.
- `nauticx/`: NauticX (3D game maker)
- Nautic Online is in online/ (moved here from the Funz-online repository, with its history).
- `aero/`: the Frutiger Aero look (Outernautica's beta only). `aero/aero.js` is loaded in each app's `<head>` with `data-app`; for that account it adds `html.aero`, `aero/aero.css` and `aero/<app>.css` (and `aero/<app>.js`). The sky pictures are painted by `aero/source/paint.html`. Chess Sandbox is left out on purpose.
