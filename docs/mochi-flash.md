# MOCHI installer (`/flash`)

Customers choose a MOCHI and install its firmware from Chrome or Edge over USB (Web Serial and `esptool-js`). Each firmware has a folder in `public/firmware/` with a `manifest.json`, a version folder and `LICENSES.txt`.

| Folder | Robot | Source |
|---|---|---|
| `mochi-mini` | Small MOCHI: ESP32-C3, 0.96" OLED, TTP223 | `mochi-ai-chatbot-journey/MochiMini` |
| `mochi-ai` | MOCHI AI chatbot: ESP32-S3 Zero, XiaoZhi, TTP223, no servos | `printpro3d-flash/firmware` on Dileepa's Mac (XiaoZhi 2.6.0, environment `zibo_zero`) |

## Release a new firmware
1. Raise the version in the source and build it. The files are public, so never build in a Wi-Fi password or an API key.
2. Copy the build into `public/firmware/<folder>/<version>/`, using the file names in `scripts/firmware-manifest.mjs`.
3. Run `node scripts/firmware-manifest.mjs <folder> <version>` and delete the old version's folder.
4. Install it on a real robot before you publish.

## Wiring diagrams
`node scripts/mochi-wiring.mjs` draws `public/flash/mochi-mini-wiring.svg`. `mochi-ai-wiring.svg` comes from `firmware/branding/make_wiring.py` in the XiaoZhi project. The tables are in `src/pages/FlashPage.vue`.
